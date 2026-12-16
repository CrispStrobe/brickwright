/* SPDX-License-Identifier: BSD-3-Clause
 * Qualification launcher: all injection uses SDL's real event queue. The
 * production launcher and provider are built without the test hook macro.
 */
#include "host.h"
#include "renderer.h"
#include <SDL.h>
#include <inttypes.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

struct probe {
    const char *scenario;
    uint64_t sequence;
    Uint32 pending_since;
    int sent, failed, emit, escaped, mouse_step;
};

static void push(struct probe *probe, SDL_Event *event) {
    if (probe->emit) {
        const unsigned char *bytes = (const unsigned char *)event;
        size_t i;
        for (i = 0; i < sizeof *event; ++i)
            printf("Q%%%%?%u=%u\n", (unsigned)i, (unsigned)bytes[i]);
        puts("SYS \"SDL_PushEvent\", Q%%");
    } else if (SDL_PushEvent(event) != 1) {
        fprintf(stderr, "test injection failed: %s\n", SDL_GetError());
        probe->failed = 1;
    }
}

static void text(struct probe *probe, Uint32 window, const char *value) {
    SDL_Event event;
    SDL_zero(event);
    event.type = SDL_TEXTINPUT;
    event.text.windowID = window;
    SDL_strlcpy(event.text.text, value, sizeof event.text.text);
    push(probe, &event);
}

static void key(struct probe *probe, Uint32 window, Uint32 type,
        SDL_Scancode scancode, SDL_Keycode code, Uint16 modifiers) {
    SDL_Event event;
    SDL_zero(event);
    event.type = type;
    event.key.windowID = window;
    event.key.state = type == SDL_KEYDOWN ? SDL_PRESSED : SDL_RELEASED;
    event.key.keysym.scancode = scancode;
    event.key.keysym.sym = code;
    event.key.keysym.mod = modifiers;
    push(probe, &event);
}

static void tap(struct probe *probe, Uint32 window, SDL_Scancode scancode,
        SDL_Keycode code, Uint16 modifiers) {
    key(probe, window, SDL_KEYDOWN, scancode, code, modifiers);
    key(probe, window, SDL_KEYUP, scancode, code, modifiers);
}

static void focus_loss(struct probe *probe, Uint32 window) {
    SDL_Event event;
    SDL_zero(event);
    event.type = SDL_WINDOWEVENT;
    event.window.windowID = window;
    event.window.event = SDL_WINDOWEVENT_FOCUS_LOST;
    push(probe, &event);
}

static void batch(struct probe *probe, Uint32 window) {
    /* A printable KEYDOWN must not duplicate the separate text event. */
    tap(probe, window, SDL_SCANCODE_A, SDLK_a, 0);
    text(probe, window, "A\303\251");
    tap(probe, window, SDL_SCANCODE_LEFT, SDLK_LEFT, 0);
    tap(probe, window, SDL_SCANCODE_F1, SDLK_F1, KMOD_LSHIFT);
    tap(probe, window, SDL_SCANCODE_C, SDLK_c, KMOD_LCTRL);
    tap(probe, window, SDL_SCANCODE_TAB, SDLK_TAB, KMOD_LSHIFT);
    tap(probe, window, SDL_SCANCODE_RETURN, SDLK_RETURN, 0);
    tap(probe, window, SDL_SCANCODE_BACKSPACE, SDLK_BACKSPACE, 0);
}

/* GET is a barrier. Enqueue the byte last so that MOUSE always samples
 * after the requested events, even when SDL splits a batch across pumps. */
static void mouse_batch(struct probe *probe, Uint32 window) {
    SDL_Event event;
    SDL_zero(event);
    switch (++probe->mouse_step) {
    case 1:
        event.type = SDL_MOUSEMOTION;
        event.motion.windowID = window;
        event.motion.x = 17;
        event.motion.y = 22;
        event.motion.state = SDL_BUTTON_LMASK | SDL_BUTTON_X1MASK;
        push(probe, &event);
        event.motion.windowID = window + 1;
        event.motion.x = 555;
        event.motion.state = SDL_BUTTON_RMASK;
        push(probe, &event);
        break;
    case 2:
    case 3:
        event.type = probe->mouse_step == 2 ? SDL_MOUSEBUTTONDOWN : SDL_MOUSEBUTTONUP;
        event.button.windowID = window;
        event.button.x = 40;
        event.button.y = 51;
        event.button.button = probe->mouse_step == 2 ? SDL_BUTTON_RIGHT : SDL_BUTTON_LEFT;
        push(probe, &event);
        event.button.windowID = window + 1;
        event.button.x = 120;
        event.button.button = SDL_BUTTON_X2;
        push(probe, &event);
        break;
    case 4:
        focus_loss(probe, window);
        break;
    case 5:
        /* 640x512 in a 1100x768 display uses 1.5x scale and a centred
         * horizontal margin. Check that a foreign resize has no effect. */
        event.type = SDL_WINDOWEVENT;
        event.window.event = SDL_WINDOWEVENT_RESIZED;
        event.window.windowID = window;
        event.window.data1 = 1100;
        event.window.data2 = 768;
        push(probe, &event);
        event.window.windowID = window + 1;
        event.window.data1 = 640;
        event.window.data2 = 512;
        push(probe, &event);
        SDL_zero(event);
        event.type = SDL_MOUSEMOTION;
        event.motion.windowID = window;
        event.motion.x = 220;
        event.motion.y = 151;
        event.motion.state = SDL_BUTTON_MMASK;
        push(probe, &event);
        break;
    default:
        probe->failed = 1;
    }
    text(probe, window, "M");
}

/* Exercise the unchanged paint example between frames. A WAIT keeps the
 * event loop active through the next pump. The following INKEY provides
 * an observation point after the compiled program has drawn its stroke. */
static void paint(struct probe *probe, Uint32 window, int32_t operation) {
    if (operation == 6 && probe->mouse_step < 3) {
        SDL_Event event;
        int step = ++probe->mouse_step;
        SDL_zero(event);
        event.button.windowID = window;
        event.button.x = step == 3 ? 360 : 200;
        event.button.y = 301;
        if (step > 1) {
            event.type = SDL_MOUSEBUTTONUP;
            event.button.button = step == 2 ? SDL_BUTTON_LEFT : SDL_BUTTON_RIGHT;
            push(probe, &event);
        }
        event.type = SDL_MOUSEBUTTONDOWN;
        event.button.button = step == 2 ? SDL_BUTTON_RIGHT : SDL_BUTTON_LEFT;
        event.button.state = SDL_PRESSED;
        push(probe, &event);
        if (step == 3) text(probe, window, "Q");
    } else if (operation == 3 && probe->mouse_step > 0) {
        int32_t pixels[2] = {-1, -1};
        for (int i = 0; i < 2; ++i) {
            int32_t point[2] = {i ? 720 : 400, 420};
            if (cb_sdl_renderer_request(NULL, 1, point, 2, &pixels[i], 1))
                probe->failed = 1;
        }
        fprintf(stderr, "test paint %d: %d,%d\n", probe->mouse_step, pixels[0], pixels[1]);
    }
}

static void pump(void *context, uint32_t window, int32_t operation,
        uint64_t sequence) {
    struct probe *probe = context;
    Uint32 elapsed;
    if (!operation) return;
    if (probe->sequence != sequence) {
        probe->sequence = sequence;
        probe->pending_since = SDL_GetTicks();
        probe->sent = 0;
    }
    if (probe->sent) return;
    elapsed = SDL_GetTicks() - probe->pending_since;
    if (!strcmp(probe->scenario, "batch") && sequence == 1 && operation == 4) {
        batch(probe, window);
    } else if (!strcmp(probe->scenario, "paint")) {
        paint(probe, window, operation);
    } else if (!strcmp(probe->scenario, "mouse") && operation == 4) {
        if (SDL_ShowCursor(SDL_QUERY) != (probe->mouse_step ? SDL_ENABLE : SDL_DISABLE))
            probe->failed = 1;
        if (probe->mouse_step && !strcmp(SDL_GetCurrentVideoDriver(), "x11") &&
                (!SDL_GetCursor() || SDL_GetCursor() == SDL_GetDefaultCursor()))
            probe->failed = 1;
        mouse_batch(probe, window);
    } else if (!strcmp(probe->scenario, "held")) {
        switch (sequence) {
            case 1: key(probe, window, SDL_KEYDOWN, SDL_SCANCODE_A, SDLK_a, 0); break;
            case 3: key(probe, window, SDL_KEYUP, SDL_SCANCODE_A, SDLK_a, 0); break;
            case 5: key(probe, window, SDL_KEYDOWN, SDL_SCANCODE_RSHIFT, SDLK_RSHIFT, KMOD_RSHIFT); break;
            case 7: focus_loss(probe, window); break;
            case 9: {
                SDL_Event event;
                SDL_zero(event);
                event.type = SDL_MOUSEBUTTONDOWN;
                event.button.windowID = window;
                event.button.button = SDL_BUTTON_LEFT;
                event.button.state = SDL_PRESSED;
                push(probe, &event);
                break;
            }
            case 11: focus_loss(probe, window); break;
            case 13: text(probe, window + 1, "X"); text(probe, window, "N"); break;
            default: return;
        }
    } else if (!strcmp(probe->scenario, "delayed") && sequence <= 2 &&
            ((sequence == 1 && operation == 4) || (sequence == 2 && operation == 3))) {
        if (elapsed < 40) return;
        text(probe, window, sequence == 1 ? "G" : "I");
        fprintf(stderr, "test delayed input at request %" PRIu64 " after %u ms\n", sequence, elapsed);
    } else if (!strcmp(probe->scenario, "queue")) {
        if (sequence == 1 && operation == 4) {
            char full[32];
            int i;
            memset(full, 'A', sizeof full - 1); full[sizeof full - 1] = 0;
            for (i = 0; i < 10; ++i) text(probe, window, full);
        } else if (sequence == 257 && operation == 4) {
            SDL_Event event;
            SDL_zero(event);
            event.type = SDL_TEXTINPUT;
            event.text.windowID = window;
            /* Deliberately malformed SDL text is bounded by the event payload. */
            memset(event.text.text, 'B', sizeof event.text.text);
            push(probe, &event);
        } else return;
    } else if (!strncmp(probe->scenario, "cancel-", 7)) {
        if (sequence == 1 && operation == 4) {
            const char *which = probe->scenario + 7;
            text(probe, window, !strcmp(which, "get") ? "G" : !strcmp(which, "inkey") ? "I" : "W");
        } else if (sequence > 1 && (operation == 3 || operation == 4 || operation == 6)) {
            SDL_Event event;
            if (elapsed < 40) return;
            SDL_zero(event); event.type = SDL_QUIT;
            push(probe, &event);
            fprintf(stderr, "test close at active operation %d after %u ms\n", operation, elapsed);
        } else return;
    } else if (!strcmp(probe->scenario, "escape") && operation == 4) {
        if (elapsed < 40) return;
        if (!probe->escaped) {
            text(probe, window, "Q");
            tap(probe, window, SDL_SCANCODE_ESCAPE, SDLK_ESCAPE, 0);
            text(probe, window, "R");
            probe->escaped = 1;
        } else text(probe, window, "N");
    } else return;
    probe->sent = 1;
}

int main(int argc, char **argv) {
    struct cb_sdl_app_options options;
    struct probe probe;
    int result;
    memset(&options, 0, sizeof options);
    memset(&probe, 0, sizeof probe);
    if (argc == 2 && !strcmp(argv[1], "--reference-events")) {
        probe.emit = 1;
        printf("DIM Q%%%% %u\n", (unsigned)sizeof(SDL_Event) - 1);
        batch(&probe, 0);
        puts("WAIT 2");
        return 0;
    }
    if (argc != 4) return 64;
    probe.scenario = argv[1];
    options.capture_vdu = argv[2];
    options.capture_requests = argv[3];
    options.test_pump = pump;
    options.test_context = &probe;
    result = cb_sdl_app_main(&options);
    return probe.failed ? 71 : result;
}
