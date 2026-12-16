/* SPDX-License-Identifier: BSD-3-Clause AND Zlib
 * Altered, nonblocking line editor from BBCSDL bbcmos.c at
 * 6c302988ee2a08c5f9a65fa3eb8e76bcacc6079f. Owned state, callbacks, checked
 * byte offsets and explicit unsupported operations are BSD-3-Clause.
 * Original notice follows:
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
#include "line-input.h"
#include <stddef.h>
#include <string.h>

void cb_sdl_line_input_init(struct cb_sdl_line_input *line)
{
    if (!line) return;
    memset(line, 0, sizeof *line);
    line->bytes[0] = 13;
}

static int fail(struct cb_sdl_line_input *line, int status)
{
    line->failure = status;
    return status;
}

static int render_flags(struct cb_sdl_line_input *line,
                        const struct cb_sdl_line_ops *ops)
{
    int flags = ops->flags(ops->context);
    if (flags < 0 || (flags & ~(CB_SDL_LINE_UTF8 | CB_SDL_LINE_OVERTYPE |
                                CB_SDL_LINE_VDU_PENDING)))
        return fail(line, CB_SDL_LINE_IO_ERROR);
    return flags;
}

static int emit(struct cb_sdl_line_input *line,
                const struct cb_sdl_line_ops *ops, uint8_t byte)
{
    if (ops->write_byte(ops->context, byte))
        return fail(line, CB_SDL_LINE_IO_ERROR);
    return 0;
}

/* These byte steps intentionally retain the reference's UTF-8 boundaries.
 * Bounds also cover malformed input beginning with continuation bytes. */
static uint16_t previous(const struct cb_sdl_line_input *line, int flags)
{
    uint16_t p = line->position;
    if (p) --p;
    while (p && (flags & CB_SDL_LINE_UTF8) &&
            (line->bytes[p] & 0xC0u) == 0x80u) --p;
    return p;
}

static uint16_t following(const struct cb_sdl_line_input *line,
                            uint16_t p, int flags)
{
    if (p < line->end) ++p;
    while (p < line->end && (flags & CB_SDL_LINE_UTF8) &&
            (line->bytes[p] & 0xC0u) == 0x80u) ++p;
    return p;
}

static void remove_bytes(struct cb_sdl_line_input *line,
                            uint16_t begin, uint16_t end)
{
    memmove(line->bytes + begin, line->bytes + end,
        (size_t)line->end - end + 1u);
    line->end = (uint16_t)(line->end - (end - begin));
}

static int cursor(struct cb_sdl_line_input *line,
                    const struct cb_sdl_line_ops *ops, uint8_t visible)
{
    if (emit(line, ops, 23) || emit(line, ops, 1) || emit(line, ops, visible))
        return CB_SDL_LINE_IO_ERROR;
    for (unsigned i = 0; i < 7; ++i)
        if (emit(line, ops, 0)) return CB_SDL_LINE_IO_ERROR;
    return 0;
}

static int redraw(struct cb_sdl_line_input *line,
                    const struct cb_sdl_line_ops *ops)
{
    uint16_t p = line->position;
    int flags = render_flags(line, ops);
    if (flags < 0) return flags;
    if (flags & CB_SDL_LINE_VDU_PENDING) return CB_SDL_LINE_PENDING;
    if (cursor(line, ops, 128)) return CB_SDL_LINE_IO_ERROR;
    while (p < line->end) {
        if (emit(line, ops, line->bytes[p])) return CB_SDL_LINE_IO_ERROR;
        ++p;
    }
    for (uint16_t i = p; i < line->painted_end; ++i)
        if (emit(line, ops, 32)) return CB_SDL_LINE_IO_ERROR;
    for (uint16_t i = p; i < line->painted_end; ++i)
        if (emit(line, ops, 8)) return CB_SDL_LINE_IO_ERROR;
    line->painted_end = p;
    while (p > line->position) {
        flags = render_flags(line, ops);
        if (flags < 0) return flags;
        if (!(flags & CB_SDL_LINE_UTF8) || (line->bytes[p] & 0xC0u) != 0x80u)
            if (emit(line, ops, 8)) return CB_SDL_LINE_IO_ERROR;
        --p;
    }
    if (cursor(line, ops, 129)) return CB_SDL_LINE_IO_ERROR;
    return CB_SDL_LINE_PENDING;
}

int cb_sdl_line_input_feed(struct cb_sdl_line_input *line, uint8_t key,
                          const struct cb_sdl_line_ops *ops)
{
    int flags;
    uint16_t old;
    if (!line) return CB_SDL_LINE_IO_ERROR;
    if (line->failure) return line->failure;
    if (!ops || !ops->write_byte || !ops->flags || !ops->toggle_insert)
        return fail(line, CB_SDL_LINE_IO_ERROR);
    if (line->ready) return CB_SDL_LINE_READY;
    flags = render_flags(line, ops);
    if (flags < 0) return flags;
    switch (key) {
    case 0:
        return CB_SDL_LINE_PENDING;
    case 13:
        line->ready = 1;
        return CB_SDL_LINE_READY;
    case 8:
    case 127:
        if (line->position) {
            old = line->position;
            line->position = previous(line, flags);
            if (emit(line, ops, 8)) return CB_SDL_LINE_IO_ERROR;
            remove_bytes(line, line->position, old);
        }
        break;
    case 21:
        while (line->position) {
            old = line->position;
            line->position = previous(line, flags);
            if (emit(line, ops, 8)) return CB_SDL_LINE_IO_ERROR;
            remove_bytes(line, line->position, old);
        }
        break;
    case 130:
        while (line->position) {
            if (emit(line, ops, 8)) return CB_SDL_LINE_IO_ERROR;
            line->position = previous(line, flags);
        }
        break;
    case 131:
        while (line->position < line->end) {
            if (emit(line, ops, 9)) return CB_SDL_LINE_IO_ERROR;
            line->position = following(line, line->position, flags);
        }
        break;
    case 134:
        if (ops->toggle_insert(ops->context)) return fail(line, CB_SDL_LINE_IO_ERROR);
        return CB_SDL_LINE_PENDING;
    case 135:
        if (line->position < line->end)
            remove_bytes(line, line->position, following(line, line->position, flags));
        break;
    case 136:
        if (line->position) {
            if (emit(line, ops, 8)) return CB_SDL_LINE_IO_ERROR;
            line->position = previous(line, flags);
        }
        break;
    case 137:
        if (line->position < line->end) {
            if (emit(line, ops, 9)) return CB_SDL_LINE_IO_ERROR;
            line->position = following(line, line->position, flags);
        }
        break;
    case 9:   /* Screen-copy cursor, not a literal tab. */
    case 138:
    case 139:
    case 155:
    case 22:  /* Clipboard paste requires a separate data/ownership policy. */
        return fail(line, CB_SDL_LINE_UNSUPPORTED);
    case 140:
    case 141:
        break;
    default:
        if (line->position < 255) {
            if (key != 10 && emit(line, ops, key)) return CB_SDL_LINE_IO_ERROR;
            if (key >= 32) {
                /* At a full line the pinned editor drops the final byte when
                 * inserting before it, and ignores more text at the end. */
                size_t count = line->end < 255 ?
                    (size_t)line->end - line->position + 1u :
                    255u - line->position;
                memmove(line->bytes + line->position + 1u,
                    line->bytes + line->position, count);
                line->bytes[line->position++] = key;
                if (line->end < 255) ++line->end;
                line->bytes[line->end] = 13;
                flags = render_flags(line, ops);
                if (flags < 0) return flags;
                if (line->position < line->end && (flags & CB_SDL_LINE_OVERTYPE) &&
                        !(flags & CB_SDL_LINE_VDU_PENDING))
                    remove_bytes(line, line->position,
                        following(line, line->position, flags));
            }
        }
        break;
    }
    return redraw(line, ops);
}

int cb_sdl_line_input_read(struct cb_sdl_line_input *line)
{
    int byte;
    if (!line || !line->ready || line->failure) return -1;
    byte = line->bytes[line->read_position++];
    if (line->read_position > line->end) cb_sdl_line_input_init(line);
    return byte;
}
