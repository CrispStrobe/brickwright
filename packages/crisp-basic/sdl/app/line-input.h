/* SPDX-License-Identifier: BSD-3-Clause */
#ifndef CRISPBASIC_APP_SDL_LINE_INPUT_H
#define CRISPBASIC_APP_SDL_LINE_INPUT_H

#include <stdint.h>

/* Owned by the display thread. The compiler receives a completed line through
 * its byte-input callback; it owns the final newline and INPUT field parsing.
 * No partial line is exposed to the compiled worker. */
struct cb_sdl_line_input {
    uint8_t bytes[256];
    uint16_t position, end, painted_end, read_position;
    int ready, failure;
};

enum cb_sdl_line_flags {
    CB_SDL_LINE_UTF8 = 1,
    CB_SDL_LINE_OVERTYPE = 2,
    CB_SDL_LINE_VDU_PENDING = 4
};

struct cb_sdl_line_ops {
    void *context;
    /* Echo uses the same renderer/capture path as authored VDU bytes. */
    int (*write_byte)(void *context, uint8_t byte);
    /* Renderer flags after the last echo; return -1 on failure. */
    int (*flags)(void *context);
    /* Toggle the pinned renderer's insert/overtype state and cursor. */
    int (*toggle_insert)(void *context);
};

enum cb_sdl_line_result {
    CB_SDL_LINE_PENDING = 0,
    CB_SDL_LINE_READY = 1,
    CB_SDL_LINE_IO_ERROR = -1,
    CB_SDL_LINE_UNSUPPORTED = -2
};

void cb_sdl_line_input_init(struct cb_sdl_line_input *line);
/* Feed one translated SDL key byte. Enter completes without echoing a newline.
 * Keys for screen-copy editing and clipboard paste explicitly return -2.
 * An output failure returns -1. Either error requires init before reuse.
 * The caller must drain a ready line before consuming another key. */
int cb_sdl_line_input_feed(struct cb_sdl_line_input *line, uint8_t key,
                          const struct cb_sdl_line_ops *ops);
/* Return a completed byte (including its final CR), or -1 while pending.
 * Returning the final CR resets the line for the next INPUT. */
int cb_sdl_line_input_read(struct cb_sdl_line_input *line);

#endif
