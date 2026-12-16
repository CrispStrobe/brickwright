/* SPDX-License-Identifier: BSD-3-Clause AND Zlib
 * Altered coordinate and cursor mappings from BBCSDL bbcsdl.c and bbcmos.c
 * at 6c302988ee2a08c5f9a65fa3eb8e76bcacc6079f. New range checks and
 * value-based adapters are BSD-3-Clause. Original notice follows:
 *
 * Copyright (c) 2021, Richard T. Russell, http://www.rtrussell.co.uk/
 *
 * This software is provided 'as-is', without any express or implied
 * warranty.  In no event will the authors be held liable for any damages
 * arising from the use of this software.
 *
 * Permission is granted to anyone to use this software for any purpose,
 * including commercial applications, and to alter it and redistribute it
 * freely, subject to the following restrictions:
 *
 * 1. The origin of this software must not be misrepresented; you must not
 *    claim that you wrote the original software.  If you use this software
 *    in a product, an acknowledgment in the product documentation would be
 *    appreciated but is not required.
 *
 * 2. Altered source versions must be plainly marked as such, and must not be
 *    misrepresented as being the original software.
 *
 * 3. This notice may not be removed or altered from any source distribution.
 */
#ifndef CRISPBASIC_APP_SDL_MOUSE_H
#define CRISPBASIC_APP_SDL_MOUSE_H

#include <SDL.h>
#include <stdint.h>

/* Keep both divisions in each direction. Combining window-to-drawable
 * scaling with BBC graphics conversion changes fractional zoom rounding. */
struct cb_sdl_mouse_view {
    SDL_Rect dest;
    int sizex, sizey, offsetx, offsety, origx, origy;
    int winx, winy, ptsx, ptsy;
};

static inline int cb_sdl_mouse_valid(const struct cb_sdl_mouse_view *v)
{
    return v && v->dest.w > 0 && v->dest.h > 0 && v->sizex > 0 && v->sizey > 0 &&
        v->winx > 0 && v->winy > 0 && v->ptsx > 0 && v->ptsy > 0;
}

static inline int cb_sdl_mouse_fits(int64_t n)
{
    return n >= INT32_MIN && n <= INT32_MAX;
}

static inline int cb_sdl_mouse_read(const struct cb_sdl_mouse_view *v,
        int x, int y, uint32_t buttons, int32_t out[3])
{
    int64_t px, py;
    if (!out || !cb_sdl_mouse_valid(v)) return -1;
    px = (int64_t)x * v->winx / v->ptsx;
    py = (int64_t)y * v->winy / v->ptsy;
    if (!cb_sdl_mouse_fits(px) || !cb_sdl_mouse_fits(py)) return -1;
    px = (px - v->dest.x) * v->sizex / v->dest.w;
    py = (py - v->dest.y) * v->sizey / v->dest.h;
    if (!cb_sdl_mouse_fits(px) || !cb_sdl_mouse_fits(py)) return -1;
    px = (px + v->offsetx) * 2 - v->origx;
    py = (v->sizey - 1 - py - v->offsety) * 2 - v->origy;
    if (!cb_sdl_mouse_fits(px) || !cb_sdl_mouse_fits(py)) return -1;
    out[0] = (int32_t)px;
    out[1] = (int32_t)py;
    /* BBC left/middle/right = 4/2/1. Preserve the two extension bits. */
    out[2] = (buttons & 0x1au) | ((buttons & 1u) << 2) | ((buttons & 4u) >> 2);
    return 0;
}

static inline int cb_sdl_mouse_warp(const struct cb_sdl_mouse_view *v,
        int32_t x, int32_t y, int out[2])
{
    uint64_t sx, sy;
    int64_t px, py;
    if (!out || !cb_sdl_mouse_valid(v)) return -1;
    /* The pinned Linux x64 handler widens signed BASIC words to size_t,
     * then narrows to an int before converting drawable to window points.
     * This matters for negative values and non-power-of-two modes. */
    sx = (((uint64_t)x + v->origx) >> 1) - v->offsetx;
    sy = (uint64_t)v->sizey - 1 - (((uint64_t)y + v->origy) >> 1) - v->offsety;
    px = (int32_t)(sx * v->dest.w / v->sizex + v->dest.x);
    py = (int32_t)(sy * v->dest.h / v->sizey + v->dest.y);
    px = px * v->ptsx / v->winx;
    py = py * v->ptsy / v->winy;
    if (!cb_sdl_mouse_fits(px) || !cb_sdl_mouse_fits(py)) return -1;
    out[0] = (int)px;
    out[1] = (int)py;
    return 0;
}

static inline int cb_sdl_mouse_cursor(int type)
{
    if (type >= 135) --type;
    if (type >= 130) type -= 125;
    return type;
}
#endif
