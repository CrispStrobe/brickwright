/* SPDX-License-Identifier: BSD-3-Clause
 * Qualification-only launcher. All input travels through SDL's event queue;
 * the ordinary executable is linked without this driver or the test hook.
 * --reference-events emits the same initialized SDL events as BBC BASIC SYS
 * calls, for execution by the independently pinned interpreter.
 */
#include "host.h"
#include "renderer.h"
#include <SDL.h>
#include <inttypes.h>
#include <stdio.h>
#include <string.h>

struct probe {
    const char *scenario;
    uint64_t sequence, escape_sequence;
    Uint32 pending_since, last_chunk;
    int stage, failed, emit, length;
};

static void push(struct probe *probe, SDL_Event *event) {
    if (probe->emit) {
        const unsigned char *bytes = (const unsigned char *)event;
        for (size_t i = 0; i < sizeof *event; ++i)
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

static void tap(struct probe *probe, Uint32 window, SDL_Scancode scancode,
        SDL_Keycode code, Uint16 modifiers) {
    SDL_Event event;
    SDL_zero(event);
    event.key.windowID = window;
    event.key.keysym.scancode = scancode;
    event.key.keysym.sym = code;
    event.key.keysym.mod = modifiers;
    event.type = SDL_KEYDOWN;
    event.key.state = SDL_PRESSED;
    push(probe, &event);
    event.type = SDL_KEYUP;
    event.key.state = SDL_RELEASED;
    push(probe, &event);
}

#define KEY(name) tap(probe, window, SDL_SCANCODE_##name, SDLK_##name, 0)

static void fields(struct probe *probe, Uint32 window) {
    text(probe, window, "12,\"blue, sky\"");
    KEY(RETURN);
    text(probe, window, "red, green");
    KEY(RETURN);
    text(probe, window, "Z");
}

static void edits(struct probe *probe, Uint32 window) {
    text(probe, window, "abcde");
    KEY(LEFT); KEY(LEFT); KEY(DELETE); KEY(BACKSPACE);
    text(probe, window, "XY");
    KEY(HOME); KEY(RIGHT);
    text(probe, window, "!");
    KEY(END); KEY(BACKSPACE); KEY(RETURN);
    text(probe, window, "prefix-tail");
    KEY(HOME); KEY(RIGHT); KEY(RIGHT);
    tap(probe, window, SDL_SCANCODE_U, SDLK_u, KMOD_LCTRL);
    text(probe, window, "!");
    KEY(END); KEY(BACKSPACE); KEY(RETURN);
    /* Editing an empty line must neither underflow nor read a preceding byte. */
    KEY(HOME); KEY(END); KEY(LEFT); KEY(RIGHT); KEY(DELETE); KEY(BACKSPACE);
    KEY(RETURN);
}

static void termination(struct probe *probe, Uint32 window) {
    text(probe, window, "first\n");
    KEY(RETURN);
    text(probe, window, "\nsecond");
    KEY(RETURN); KEY(RETURN);
    text(probe, window, "T");
}

static void overtype(struct probe *probe, Uint32 window) {
    text(probe, window, "abcdef");
    KEY(HOME); KEY(RIGHT); KEY(RIGHT); KEY(INSERT);
    text(probe, window, "XY");
    KEY(INSERT);
    text(probe, window, "!");
    KEY(END); KEY(RETURN);
}

static void utf8(struct probe *probe, Uint32 window) {
    text(probe, window, "A\303\274B");
    KEY(LEFT); KEY(BACKSPACE);
    text(probe, window, "\303\251");
    KEY(END); KEY(BACKSPACE);
    text(probe, window, "!");
    KEY(RETURN);
}

static void form(struct probe *probe, Uint32 window) {
    text(probe, window, "Chrix"); KEY(BACKSPACE); text(probe, window, "s"); KEY(RETURN);
    text(probe, window, "30"); KEY(BACKSPACE); KEY(RETURN);
    text(probe, window, "Native form"); KEY(RETURN);
    text(probe, window, "X");
}

static int batch(struct probe *probe, Uint32 window) {
    if (!strcmp(probe->scenario, "fields")) fields(probe, window);
    else if (!strcmp(probe->scenario, "edits")) edits(probe, window);
    else if (!strcmp(probe->scenario, "termination")) termination(probe, window);
    else if (!strcmp(probe->scenario, "overtype")) overtype(probe, window);
    else if (!strcmp(probe->scenario, "utf8")) utf8(probe, window);
    else if (!strcmp(probe->scenario, "form")) form(probe, window);
    else return 0;
    return 1;
}

#ifndef CRISPBASIC_SDL_LINE_REFERENCE
static void pump(void *context, uint32_t window, int32_t operation,
        uint64_t sequence) {
    struct probe *probe = context;
    Uint32 elapsed;
    if (!operation) return;
    if (probe->sequence != sequence) {
        probe->sequence = sequence;
        probe->pending_since = SDL_GetTicks();
    }
    if (!strcmp(probe->scenario, "form") && operation == 4 && probe->stage == 1) {
        int32_t pixels[4] = {-1, -1, -1, -1};
        for (int i = 0; i < 4; ++i) {
            int32_t point[2] = {(i + 1) * 130, 400};
            if (cb_sdl_renderer_request(NULL, 1, point, 2, &pixels[i], 1))
                probe->failed = 1;
        }
        fprintf(stderr, "test form pixels: %d,%d,%d,%d\n", pixels[0], pixels[1], pixels[2], pixels[3]);
        probe->stage = 2;
    }
    if (operation != -1) return;
    elapsed = SDL_GetTicks() - probe->pending_since;
    if (!probe->stage && batch(probe, window)) {
        probe->stage = 1;
    } else if (!strcmp(probe->scenario, "limit") && !probe->stage) {
        /* Pace the text so this tests the editor's limit independently of
         * the separate 255-byte keyboard-queue overflow policy. */
        if (probe->length < 257) {
            char chunk[32];
            int count = 257 - probe->length;
            if (probe->length && SDL_GetTicks() - probe->last_chunk < 30u) return;
            if (count > 31) count = 31;
            memset(chunk, 'A', (size_t)count); chunk[count] = 0;
            text(probe, window, chunk);
            probe->length += count;
            probe->last_chunk = SDL_GetTicks();
        } else {
            KEY(HOME); text(probe, window, "B"); KEY(END); KEY(RETURN);
            text(probe, window, "Q");
            probe->stage = 1;
        }
    } else if (!strcmp(probe->scenario, "escape")) {
        if (!probe->stage) {
            text(probe, window, "discard");
            probe->stage = 1;
        } else if (probe->stage == 1 && elapsed >= 40u) {
            KEY(ESCAPE);
            text(probe, window, "stale");
            probe->stage = 2;
            probe->escape_sequence = sequence;
            fprintf(stderr, "test Escape at active line input after %u ms\n", elapsed);
        } else if (probe->stage == 2 && sequence != probe->escape_sequence) {
            /* A new read after the caught error has a new request sequence. */
            text(probe, window, "fresh"); KEY(RETURN); text(probe, window, "G");
            probe->stage = 3;
        }
    } else if (!strcmp(probe->scenario, "close")) {
        if (!probe->stage) {
            text(probe, window, "unfinished");
            probe->stage = 1;
        } else if (probe->stage == 1 && elapsed >= 40u) {
            SDL_Event event;
            SDL_zero(event);
            event.type = SDL_WINDOWEVENT;
            event.window.windowID = window;
            event.window.event = SDL_WINDOWEVENT_CLOSE;
            push(probe, &event);
            probe->stage = 2;
            fprintf(stderr, "test close at active line input after %u ms\n", elapsed);
        }
    } else if (!strcmp(probe->scenario, "unsupported") && !probe->stage) {
        KEY(TAB);
        probe->stage = 1;
    }
}

int main(int argc, char **argv) {
    struct cb_sdl_app_options options;
    struct probe probe;
    int result;
    memset(&options, 0, sizeof options);
    memset(&probe, 0, sizeof probe);
    if (argc == 3 && !strcmp(argv[1], "--reference-events")) {
        probe.emit = 1;
        probe.scenario = argv[2];
        printf("DIM Q%%%% %u\n", (unsigned)sizeof(SDL_Event) - 1);
        if (!batch(&probe, 0)) return 64;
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
#else
/* Loaded only into the independent interpreter for its live Escape replay.
 * The interpreter keeps its own unchanged osline, event pump and error trap.
 * Waiting 200 ms lets it echo the partial line and block for further input;
 * exact output comparison verifies that the partial line was consumed. */
static SDL_atomic_t reference_failed;

static Uint32 escape_tick(Uint32 interval, void *context) {
    struct probe probe;
    (void)interval; (void)context;
    memset(&probe, 0, sizeof probe);
    tap(&probe, 0, SDL_SCANCODE_ESCAPE, SDLK_ESCAPE, 0);
    if (probe.failed) SDL_AtomicSet(&reference_failed, 1);
    fprintf(stderr, "test reference Escape timer fired\n");
    return 0;
}

int cb_line_reference_arm(void) {
    struct probe probe;
    memset(&probe, 0, sizeof probe);
    SDL_AtomicSet(&reference_failed, 0);
    text(&probe, 0, "discard");
    if (probe.failed || !SDL_AddTimer(200, escape_tick, NULL)) return -1;
    return 0;
}

int cb_line_reference_fresh(void) {
    struct probe probe;
    memset(&probe, 0, sizeof probe);
    text(&probe, 0, "fresh");
    tap(&probe, 0, SDL_SCANCODE_RETURN, SDLK_RETURN, 0);
    text(&probe, 0, "G");
    return probe.failed || SDL_AtomicGet(&reference_failed) ? -1 : 0;
}
#endif
