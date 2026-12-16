/* SPDX-License-Identifier: BSD-3-Clause */
#ifndef CRISPBASIC_SDL_APP_HOST_H
#define CRISPBASIC_SDL_APP_HOST_H
#include <stdint.h>

/* Development bootstrap for one compiled program per process. All rendering
 * and event handling belongs to the calling (main) thread. This is not a
 * restartable instance API: generated BASIC storage remains process-owned. */
struct cb_sdl_app_options {
    const char *title;
    const char *capture_vdu;
    const char *capture_requests;
    const char *snapshot;
    uint32_t close_after_ms;
    int32_t close_on_request;
#ifdef CRISPBASIC_SDL_APP_TEST_HOOK
    /* Qualification-only event injection. Called on the display thread,
     * outside the mailbox lock, before pumping actual SDL events. This is
     * absent from the normal development executable and its build receipt. */
    void (*test_pump)(void *context, uint32_t window_id,
                     int32_t pending_operation, uint64_t request_sequence);
    void *test_context;
#endif
};

/* Returns a process status: BASIC 0..255, 130 for controlled cancellation,
 * or 70 for bootstrap/renderer/diagnostic-output failure. The worker is
 * joined before any callback context or renderer state is destroyed. */
int cb_sdl_app_main(const struct cb_sdl_app_options *options);
#endif
