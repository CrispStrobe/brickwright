/* SPDX-License-Identifier: BSD-3-Clause
 * Qualification-only launcher. The production executable has neither this
 * wrapper nor the host's test hook. All removals use SDL's real event queue;
 * the device ID comes from a successful real SDL_OpenAudioDevice call.
 */
#include "host.h"
#include <SDL.h>
#include <inttypes.h>
#include <stdio.h>
#include <string.h>

static SDL_AudioDeviceID output_device;
static int opened, closed, phase, failed;

SDL_AudioDeviceID __real_SDL_OpenAudioDevice(const char *, int,
    const SDL_AudioSpec *, SDL_AudioSpec *, int);
void __real_SDL_CloseAudioDevice(SDL_AudioDeviceID);

SDL_AudioDeviceID __wrap_SDL_OpenAudioDevice(const char *name, int capture,
        const SDL_AudioSpec *want, SDL_AudioSpec *have, int changes) {
    SDL_AudioDeviceID device = __real_SDL_OpenAudioDevice(name, capture, want, have, changes);
    if (device && !capture) {
        if (output_device || opened) failed = 1;
        output_device = device;
        ++opened;
    }
    return device;
}

void __wrap_SDL_CloseAudioDevice(SDL_AudioDeviceID device) {
    if (device == output_device && device) {
        if (phase != 3 || closed) failed = 1;
        __real_SDL_CloseAudioDevice(device);
        ++closed;
        fprintf(stderr, "audio removal: owned callback closed\n");
        return;
    }
    __real_SDL_CloseAudioDevice(device);
}

struct probe {
    uint64_t sequence;
    unsigned sounds;
    Uint32 pending_since;
};

static void failure(const char *message) {
    SDL_Event event;
    fprintf(stderr, "test audio removal failure: %s\n", message);
    failed = 1;
    SDL_zero(event);
    event.type = SDL_QUIT;
    (void)SDL_PushEvent(&event);
}

static int removal(SDL_AudioDeviceID device, Uint8 capture) {
    SDL_Event event;
    SDL_zero(event);
    event.type = SDL_AUDIODEVICEREMOVED;
    event.adevice.which = device;
    event.adevice.iscapture = capture;
    if (SDL_PushEvent(&event) != 1) {
        failure(SDL_GetError());
        return 0;
    }
    return 1;
}

static void pump(void *context, uint32_t window, int32_t operation,
        uint64_t sequence) {
    struct probe *probe = context;
    (void)window;
    if (failed || phase == 3) return;
    if (operation != 7) {
        if (phase) failure("the blocked SOUND advanced after an unrelated removal");
        return;
    }
    if (sequence != probe->sequence) {
        probe->sequence = sequence;
        ++probe->sounds;
        probe->pending_since = SDL_GetTicks();
    }
    if (probe->sounds < 5) return;
    if (probe->sounds != 5 || !output_device || opened != 1 || closed) {
        failure("expected the fifth SOUND with one live output device");
        return;
    }
    if (SDL_GetAudioDeviceStatus(output_device) != SDL_AUDIO_PLAYING) {
        failure("the real SDL output device stopped before the owned removal");
        return;
    }
    /* Permit at least one service attempt to establish that the indefinite
     * channel is actually full. No callback can retire its first note. */
    if (SDL_GetTicks() - probe->pending_since < 20) return;
    /* A previous event must have left SDL's queue before we declare that
     * the provider ignored it. This also tolerates a bounded event pump. */
    if (SDL_HasEvent(SDL_AUDIODEVICEREMOVED)) return;
    if (phase == 0) {
        SDL_AudioDeviceID unrelated = output_device == UINT32_MAX ? output_device - 1 : output_device + 1;
        if (removal(unrelated, 0)) phase = 1;
    } else if (phase == 1) {
        fprintf(stderr, "audio removal: unrelated output event ignored\n");
        if (removal(output_device, 1)) phase = 2;
    } else if (phase == 2) {
        fprintf(stderr, "audio removal: capture event ignored\n");
        if (removal(output_device, 0)) {
            phase = 3;
            fprintf(stderr, "audio removal: owned output event submitted at SOUND 5\n");
        }
    }
}

int main(int argc, char **argv) {
    struct cb_sdl_app_options options;
    struct probe probe;
    int result;
    if (argc != 3) return 64;
    memset(&options, 0, sizeof options);
    memset(&probe, 0, sizeof probe);
    options.capture_vdu = argv[1];
    options.capture_requests = argv[2];
    options.test_pump = pump;
    options.test_context = &probe;
    result = cb_sdl_app_main(&options);
    fprintf(stderr, "audio removal checks: sounds=%u phase=%d opens=%d closes=%d status=%d\n",
        probe.sounds, phase, opened, closed, result);
    if (failed || phase != 3 || probe.sounds != 5 || opened != 1 || closed != 1)
        return 71;
    return result;
}
