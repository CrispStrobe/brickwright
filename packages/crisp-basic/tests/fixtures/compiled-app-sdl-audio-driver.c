/* SPDX-License-Identifier: BSD-3-Clause
 * Linked only into qualification binaries. The production executable has no
 * event injection hook. Escape arrives through the real SDL event queue. */
#include "host.h"
#include <SDL.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

struct scenario {
    const char *name;
    uint64_t sequence;
    unsigned sounds, pending_pumps;
    int sent;
};

static void pump(void *context, uint32_t window, int32_t operation, uint64_t sequence) {
    struct scenario *scenario = context;
    if (operation == 7 && sequence != scenario->sequence) {
        scenario->sequence = sequence;
        ++scenario->sounds;
        scenario->pending_pumps = 0;
    }
    if (scenario->sent) return;
    int ready = !strcmp(scenario->name, "escape-full") ? operation == 7 && scenario->sounds == 5 :
        !strcmp(scenario->name, "escape-line") ? operation == -1 : 0;
    if (ready && ++scenario->pending_pumps >= 4) {
        SDL_Event event;
        SDL_zero(event);
        event.type = SDL_KEYDOWN;
        event.key.windowID = window;
        event.key.keysym.scancode = SDL_SCANCODE_ESCAPE;
        event.key.keysym.sym = SDLK_ESCAPE;
        if (SDL_PushEvent(&event) != 1) {
            fprintf(stderr, "test audio Escape injection failed: %s\n", SDL_GetError());
            exit(90);
        }
        scenario->sent = 1;
    }
}

int main(int argc, char **argv) {
    struct cb_sdl_app_options options;
    struct scenario scenario;
    if (argc != 4) return 64;
    memset(&options, 0, sizeof options);
    memset(&scenario, 0, sizeof scenario);
    scenario.name = argv[1];
    options.title = "Compiled sound Escape qualification";
    options.capture_vdu = argv[2];
    options.capture_requests = argv[3];
    options.test_pump = pump;
    options.test_context = &scenario;
    int status = cb_sdl_app_main(&options);
    if (!scenario.sent) { fputs("test audio Escape injection did not execute\n", stderr); return 90; }
    return status;
}
