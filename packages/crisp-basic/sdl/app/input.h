/* SPDX-License-Identifier: BSD-3-Clause */
#ifndef CRISPBASIC_APP_SDL_INPUT_H
#define CRISPBASIC_APP_SDL_INPUT_H

#include <stdint.h>
#include <SDL.h>

/* Single-owner input state. Every function runs on the SDL main thread.
 * The 256-cell ring has 255 usable entries, matching pinned BBCSDL. When
 * full, newly arriving bytes are dropped; acknowledged bytes never move.
 * Held-key/button queries do not consume the text queue. */
struct cb_sdl_input {
    uint8_t bytes[256];
    uint8_t read_index, write_index;
    uint8_t held[SDL_NUM_SCANCODES];
    int mouse_x, mouse_y;
    uint32_t mouse_buttons;
    int escape_pending;
};

void cb_sdl_input_init(struct cb_sdl_input *input);
void cb_sdl_input_event(struct cb_sdl_input *input, const SDL_Event *event,
                        Uint32 window_id);
/* -1 when empty; otherwise the next byte as 0..255. */
int cb_sdl_input_get(struct cb_sdl_input *input);
/* Pinned BBCSDL negative INKEY semantics. Call with -1..-255. */
int cb_sdl_input_held(const struct cb_sdl_input *input, int32_t key);
/* Acknowledge one pending enabled Escape and discard queued input, as the
 * reference trap does. The host reports BASIC error 17, not cancellation. */
int cb_sdl_input_take_escape(struct cb_sdl_input *input);

#endif
