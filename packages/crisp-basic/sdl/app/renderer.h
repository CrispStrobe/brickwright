/* SPDX-License-Identifier: BSD-3-Clause */
#ifndef CRISPBASIC_APP_SDL_RENDERER_H
#define CRISPBASIC_APP_SDL_RENDERER_H

#include <stdint.h>
#include <SDL.h>

/* Renderer-only Linux bootstrap. Call every function on the SDL main thread.
 * This owns a single window and the pinned BBCSDL renderer globals. It is not
 * a resettable or concurrent renderer-instance API. The caller must join its
 * compiled worker before destroying this state. */
int cb_sdl_renderer_init(const char *title, int software);
int cb_sdl_renderer_write_byte(uint8_t byte);
/* Line editor state stays on the display thread. The bitmask is declared in
 * line-input.h; both functions fail if the renderer is not ready. */
int cb_sdl_renderer_line_flags(void);
int cb_sdl_renderer_line_insert(void);
struct cb_sdl_input;
void cb_sdl_renderer_resize(int width, int height);
int cb_sdl_renderer_request(struct cb_sdl_input *input, int32_t operation,
                            const int32_t *args,
                            int32_t count, int32_t *results,
                            int32_t result_count);
int cb_sdl_renderer_present(void);
int cb_sdl_renderer_snapshot(const char *bmp_path);
void cb_sdl_renderer_destroy(void);
const char *cb_sdl_renderer_error(void);
SDL_Window *cb_sdl_renderer_window(void);

#endif
