/* SPDX-License-Identifier: BSD-3-Clause AND Zlib
 * Renderer ownership and direct callbacks for the first compiled SDL host.
 * The VDU framing, palette lookup and packed character conversion preserve
 * the behavior of R. T. Russell's pinned BBCSDL bbcmos.c. That upstream
 * source retains its Zlib license and is included in the build notices.
 * Graphics execution itself uses the hash-checked, patched BBCSDL modules.
 * This is an altered adaptation, not the original BBCSDL source file.
 * Original CrispBASIC integration code is BSD-3-Clause.
 *
 * BBCSDL portions:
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
#include "renderer.h"
#include "input.h"
#include "mouse.h"
#include "line-input.h"
#include <SDL_ttf.h>
#include <limits.h>
#include <stddef.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include "SDL2_gfxPrimitives.h"
#include "bbcsdl.h"

/* Own only the renderer state. Linking bbdata would also retain interpreter
 * function tables, so no interpreter data object belongs in this provider. */
SDL_Renderer *memhdc;
SDL_Window *hwndProg;
SDL_Rect ClipRect;
int bChanged;
unsigned int platform;
unsigned int palette[256];
SDL_Texture *TTFcache[65536];
short *chrmap;
unsigned int zoom;

int origx, origy, lastx, lasty, prevx, prevy;
int textwl, textwr, textwt, textwb;
int pixelx, pixely, textx, texty;
TTF_Font *hfont;
SDL_Rect *hrect;
unsigned short forgnd, bakgnd;
unsigned char cursa, cursb, txtfor, txtbak;
signed char modeno;
unsigned char colmsk, vflags;
signed char scroln;
int sizex, sizey, charx, chary;
int prchx, prchy, prntx, prnty;
unsigned char cursx, lthick, cmcflg;
signed char tweak;
char sclflg;
unsigned char flags;
int panx, pany, offsetx, offsety;
char *usrchr;

void (*glEnableBBC)(int);
void (*glLogicOpBBC)(int);
void (*glDisableBBC)(int);
int (*SDL_RenderFlushBBC)(SDL_Renderer *);

/* These exact scalar signatures are defined by the pinned renderer, unlike
 * the event-pointer declarations used by the full BBCSDL dispatcher. */
extern void xeqvdu_(int, int, int);
extern void vduchr_(short);
extern int vtint_(int, int);
extern int getcsr_(void);
extern int getchar_(int, int);
extern int getwid_(int, char *);
extern int copkey_(int *, int);
extern void flip7(void);

static SDL_Texture *screen;
static SDL_Cursor *owned_cursor, *original_cursor;
static int original_visibility = -1;
static SDL_threadID owner_thread;
static int sdl_started, ttf_started;
static uint8_t vdu_queue[11];
static char error_text[512];
static uint32_t last_blink, last_flash;
static int blink;

/* Parameter counts, including VDU 23's nine-byte payload. Framing is kept
 * separate from execution so a readback between partial commands observes
 * only commands already complete, just as on the reference VDU stream. */
static const uint8_t vdu_length[32] = {
    0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
    0, 1, 2, 5, 0, 0, 1, 9, 8, 5, 0, 1, 4, 4, 0, 2
};

static int fail(const char *message)
{
    snprintf(error_text, sizeof error_text, "%s", message);
    return -1;
}

static int sdl_fail(const char *message)
{
    snprintf(error_text, sizeof error_text, "%s: %s", message, SDL_GetError());
    return -1;
}

static int ready(void)
{
    if (!memhdc || !screen) return fail("SDL renderer is not initialized");
    if (SDL_ThreadID() != owner_thread)
        return fail("SDL renderer accessed outside its display thread");
    return 0;
}

static uint32_t word_le(const uint8_t *bytes)
{
    return (uint32_t)bytes[0] | ((uint32_t)bytes[1] << 8) |
        ((uint32_t)bytes[2] << 16) | ((uint32_t)bytes[3] << 24);
}

static int execute_command(void)
{
    int command = vdu_queue[9];
    /* A renderer-only provider cannot promise printer output, an audible
     * bell or a paged keyboard wait through the raw VDU byte channel. */
    if (command == 1 || command == 2 || command == 3)
        return fail("Printer VDU output is unavailable in the renderer-only host");
    if (command == 7)
        return fail("VDU bell is unavailable in the renderer-only host");
    if (command == 14)
        return fail("Paged keyboard output is unavailable in the renderer-only host");
    if (command == 23 && vdu_queue[0] == 22) {
        unsigned width = vdu_queue[1] | ((unsigned)vdu_queue[2] << 8);
        unsigned height = vdu_queue[3] | ((unsigned)vdu_queue[4] << 8);
        unsigned cell_width = vdu_queue[5] < 8 ? 8 : vdu_queue[5];
        unsigned cell_height = vdu_queue[6] < 8 ? 8 : vdu_queue[6];
        if (width < cell_width || height < cell_height || width > XSCREEN || height > YSCREEN)
            return fail("Custom VDU mode must fit a character cell within 2048 by 2048");
    }
    xeqvdu_((int32_t)word_le(vdu_queue),
            (int32_t)word_le(vdu_queue + 4),
            vdu_queue[8] | ((int)vdu_queue[9] << 8));
    return 0;
}

int cb_sdl_renderer_init(const char *title, int software)
{
    SDL_version version;
    SDL_RendererInfo info;
    error_text[0] = 0;
    if (memhdc || hwndProg || sdl_started)
        return fail("SDL renderer has already been initialized");
    owner_thread = SDL_ThreadID();
    if (SDL_InitSubSystem(SDL_INIT_VIDEO | SDL_INIT_EVENTS | SDL_INIT_TIMER) != 0)
        return sdl_fail("Cannot initialize SDL video");
    sdl_started = 1;
    if (TTF_Init() != 0) {
        sdl_fail("Cannot initialize SDL_ttf");
        goto failed;
    }
    ttf_started = 1;
    original_cursor = SDL_GetCursor();
    original_visibility = SDL_ShowCursor(SDL_QUERY);
    SDL_GetVersion(&version);
    platform = ((unsigned)version.major << 24) |
        ((unsigned)version.minor << 16) | ((unsigned)version.patch << 8) | 1u;
    SDL_SetHint(SDL_HINT_RENDER_SCALE_QUALITY, "nearest");
    if (software) SDL_SetHint(SDL_HINT_RENDER_DRIVER, "software");
    hwndProg = SDL_CreateWindow(title ? title : "CrispBASIC compiled application",
        SDL_WINDOWPOS_CENTERED, SDL_WINDOWPOS_CENTERED,
        SCREEN_WIDTH, SCREEN_HEIGHT, SDL_WINDOW_RESIZABLE);
    if (!hwndProg) {
        sdl_fail("Cannot create SDL window");
        goto failed;
    }
    /* VDU 26 derives its extent from the window. Keep that extent inside the
     * provider's owned backing texture and character map after user resize. */
    SDL_SetWindowMaximumSize(hwndProg, XSCREEN, YSCREEN);
    memhdc = SDL_CreateRenderer(hwndProg, -1, SDL_RENDERER_TARGETTEXTURE |
        (software ? SDL_RENDERER_SOFTWARE : 0));
    if (!memhdc || !SDL_RenderTargetSupported(memhdc)) {
        sdl_fail("Cannot create SDL target-texture renderer");
        goto failed;
    }
    /* The software renderer uses the repository's bitwise rectangle patch.
     * GL callbacks are used only with an actual GL renderer/context. */
    glEnableBBC = NULL;
    glDisableBBC = NULL;
    glLogicOpBBC = NULL;
    if (SDL_GetRendererInfo(memhdc, &info) == 0 &&
        info.name && strcmp(info.name, "opengl") == 0 && SDL_GL_GetCurrentContext()) {
        glEnableBBC = (void (*)(int))SDL_GL_GetProcAddress("glEnable");
        glDisableBBC = (void (*)(int))SDL_GL_GetProcAddress("glDisable");
        glLogicOpBBC = (void (*)(int))SDL_GL_GetProcAddress("glLogicOp");
        if (!glEnableBBC || !glDisableBBC || !glLogicOpBBC) {
            fail("OpenGL renderer lacks required BBC graphics logic operations");
            goto failed;
        }
    }
    SDL_RenderFlushBBC = SDL_RenderFlush;
    screen = SDL_CreateTexture(memhdc, SDL_PIXELFORMAT_ARGB8888,
        SDL_TEXTUREACCESS_TARGET, XSCREEN, YSCREEN);
    if (!screen || SDL_SetTextureBlendMode(screen, SDL_BLENDMODE_NONE) != 0 ||
        SDL_SetRenderTarget(memhdc, screen) != 0) {
        sdl_fail("Cannot create SDL backing texture");
        goto failed;
    }
    chrmap = calloc(((XSCREEN + 7) >> 3) * ((YSCREEN + 7) >> 3), sizeof *chrmap);
    usrchr = calloc(256, 1);
    if (!chrmap || !usrchr) {
        fail("Cannot allocate renderer character state");
        goto failed;
    }
    memset(TTFcache, 0, sizeof TTFcache);
    memset(palette, 0, sizeof palette);
    memset(vdu_queue, 0, sizeof vdu_queue);
    memset(&ClipRect, 0, sizeof ClipRect);
    vflags = flags = cmcflg = 0;
    scroln = sclflg = 0;
    panx = pany = offsetx = offsety = 0;
    zoom = 32768;
    sizex = SCREEN_WIDTH;
    sizey = SCREEN_HEIGHT;
    charx = 8;
    chary = 20;
    cursa = cursx = 0;
    gfxPrimitivesSetFont(bbcfont, 8, 8);
    gfxPrimitivesSetFontRotation(0);
    gfxPrimitivesSetFontZoom(charx >> 3, chary >> 3);
    /* The same VDU 23,31 initialization the pinned bbcmos entry submits. */
    xeqvdu_(31, 0, 23 << 8);
    last_blink = last_flash = SDL_GetTicks();
    blink = 0;
    return 0;
failed:
    cb_sdl_renderer_destroy();
    return -1;
}

int cb_sdl_renderer_write_byte(uint8_t byte)
{
    if (ready()) return -1;
    if (vdu_queue[10]) {
        vdu_queue[9 - vdu_queue[10]] = byte;
        if (--vdu_queue[10]) return 0;
        byte = vdu_queue[9];
        if (byte >= 0x80) {
            unsigned count = (byte >> 4) & 3u;
            unsigned code = byte & 0x1Fu;
            if (!count) count = 1;
            for (unsigned i = 9 - count; i < 9; ++i)
                code = (code << 6) | (vdu_queue[i] & 0x3Fu);
            vduchr_((short)code);
            return 0;
        }
    } else if (byte >= 0x20) {
        if (byte >= 0x80 && (vflags & UTF8)) {
            unsigned count = (byte >> 4) & 3u;
            vdu_queue[10] = count ? count : 1;
            vdu_queue[9] = byte;
            return 0;
        }
        vduchr_((short)byte);
        return 0;
    } else {
        vdu_queue[10] = vdu_length[byte];
        vdu_queue[9] = byte;
        if (vdu_queue[10]) return 0;
    }
    return execute_command();
}

int cb_sdl_renderer_line_flags(void)
{
    if (ready()) return -1;
    return ((vflags & UTF8) ? CB_SDL_LINE_UTF8 : 0) |
        ((vflags & IOFLAG) ? CB_SDL_LINE_OVERTYPE : 0) |
        (vdu_queue[10] ? CB_SDL_LINE_VDU_PENDING : 0);
}

int cb_sdl_renderer_line_insert(void)
{
    int copy_cursor = -1;
    if (ready()) return -1;
    /* Reuse the pinned cursor-shape update together with IOFLAG. No screen
     * copy cursor is created by the bounded line editor. */
    (void)copkey_(&copy_cursor, 134);
    bChanged = 1;
    return 0;
}

static int32_t pixel_colour(int x, int y)
{
    /* Avoid signed overflow in the upstream coordinate conversion, and do
     * not let an oversized graphics viewport read outside our texture. */
    int64_t px = (int64_t)x + origx;
    int64_t py = (int64_t)y + origy;
    if (px < INT_MIN || px > INT_MAX || py < INT_MIN || py > INT_MAX)
        return -1;
    px >>= 1;
    py = sizey - 1 - (py >> 1);
    if (px < 0 || py < 0 || px >= XSCREEN || py >= YSCREEN) return -1;
    return vtint_(x, y);
}

static int32_t nearest_colour(int x, int y)
{
    int colour = pixel_colour(x, y);
    unsigned best = UINT_MAX;
    int32_t nearest = -1;
    if (colour < 0) return colour;
    for (unsigned i = 0; i <= colmsk; ++i) {
        unsigned squared = 0;
        for (unsigned shift = 0; shift < 24; shift += 8) {
            int difference = (int)((unsigned)colour >> shift & 255u) -
                (int)(palette[i] >> shift & 255u);
            squared += (unsigned)(difference * difference);
        }
        if (squared < best) {
            best = squared;
            nearest = (int32_t)i;
        }
    }
    return nearest;
}

static int32_t packed_character(int x, int y)
{
    int character;
    int64_t px, py;
    uint32_t code, packed;
    if (charx <= 0 || chary <= 0) return -1;
    if (x == INT_MIN) {
        px = textx;
        py = texty;
    } else {
        int64_t column = x, row = y;
        int columns = (textwr - textwl) / charx;
        int rows = (textwb - textwt) / chary;
        if (cmcflg & BIT3) {
            int64_t swap = column;
            column = row;
            row = swap;
        }
        if (column < 0 || column > columns || row < 0 || row > rows) return -1;
        if (cmcflg & BIT1) column = columns - column - 1;
        if (cmcflg & BIT2) row = rows - row - 1;
        px = textwl + column * charx;
        py = textwt + row * chary;
    }
    /* The reference allows a pending cursor just beyond the text viewport.
     * Preserve it when still inside the character map; reject an address
     * beyond the owned map instead of dereferencing the full-extent edge. */
    if (px < 0 || py < 0 || (py / chary) * ((XSCREEN + 7) >> 3) + px / charx >=
        ((XSCREEN + 7) >> 3) * ((YSCREEN + 7) >> 3)) return -1;
    character = getchar_(x, y);
    if (character < 0) return -1;
    code = (uint32_t)character & 0xFFFFu;
    if (code < 0x80 || !(vflags & UTF8)) return (int32_t)code;
    /* Preserve BBCSDL's packed UTF-8 bytes, first byte in the low word. */
    if (code < 0x800)
        packed = (0xC0u | (code >> 6)) | ((0x80u | (code & 63u)) << 8);
    else
        packed = (0xE0u | (code >> 12)) | ((0x80u | ((code >> 6) & 63u)) << 8) |
            ((0x80u | (code & 63u)) << 16);
    return (int32_t)packed;
}

/* Use the same rectangle for both painting and hit testing, including
 * immediately after a MODE or resize, before the next display refresh. */
static SDL_Rect destination_rect(void)
{
    float scale = (float)zoom / 32768.0f;
    return (SDL_Rect){(int)(-panx * scale), (int)(-pany * scale),
        (int)(sizex * scale), (int)(sizey * scale)};
}

void cb_sdl_renderer_resize(int width, int height)
{
    int wx = 0, wy = 0, px = 0, py = 0;
    int64_t w, h;
    if (ready() || width <= 0 || height <= 0 || sizex <= 0 || sizey <= 0) return;
    SDL_GetWindowSize(hwndProg, &px, &py);
    SDL_GL_GetDrawableSize(hwndProg, &wx, &wy);
    if (px <= 0 || py <= 0 || wx <= 0 || wy <= 0) return;
    /* Desktop BBCSDL fits and centres the display, with 1:1 minimum zoom.
     * As in its resize handler, apply the integer drawable ratio first. */
    w = (int64_t)width * (wx / px);
    h = (int64_t)height * (wy / py);
    if (w <= 0 || h <= 0 || w > XSCREEN || h > YSCREEN) return;
    zoom = (unsigned)(w * sizey > h * sizex ? 32768 * h / sizey : 32768 * w / sizex);
    if (zoom < 32768) zoom = 32768;
    panx = (int)((sizex - 32768 * w / zoom) / 2);
    pany = (int)((sizey - 32768 * h / zoom) / 2);
    bChanged = 1;
}

static struct cb_sdl_mouse_view mouse_view(void)
{
    struct cb_sdl_mouse_view view = {destination_rect(), sizex, sizey,
        offsetx, offsety, origx, origy, 0, 0, 0, 0};
    /* SDL_GetRendererOutputSize here would measure the backing texture. */
    SDL_GetWindowSize(hwndProg, &view.ptsx, &view.ptsy);
    SDL_GL_GetDrawableSize(hwndProg, &view.winx, &view.winy);
    return view;
}

static int show_pointer(int type)
{
    int mapped = cb_sdl_mouse_cursor(type);
    SDL_Cursor *next;
    if (mapped < 0 || mapped >= SDL_NUM_SYSTEM_CURSORS)
        return fail("Unsupported MOUSE ON cursor type");
    next = SDL_CreateSystemCursor((SDL_SystemCursor)mapped);
    if (next) {
        SDL_SetCursor(next);
        if (owned_cursor) SDL_FreeCursor(owned_cursor);
        owned_cursor = next;
    } else if (SDL_GetDefaultCursor()) {
        return sdl_fail("Cannot create SDL system cursor");
    } else {
        /* Headless SDL drivers have visibility state but no cursor image. */
        fprintf(stderr, "CrispBASIC SDL: no system cursors on %s, visibility only.\n",
            SDL_GetCurrentVideoDriver());
    }
    if (SDL_ShowCursor(SDL_ENABLE) < 0) return sdl_fail("Cannot show SDL cursor");
    return 0;
}

int cb_sdl_renderer_request(struct cb_sdl_input *input, int32_t operation,
                            const int32_t *args,
                            int32_t count, int32_t *results,
                            int32_t result_count)
{
    if (ready()) return -1;
    if (count < 0 || result_count < 0 || (count && !args) ||
        (result_count && !results)) return fail("Invalid graphics request buffers");
    switch (operation) {
    case 1:
    case 2:
    case 15:
        if (count != 2 || result_count != 1)
            return fail("Invalid pixel or character request shape");
        results[0] = operation == 1 ? nearest_colour(args[0], args[1]) :
            operation == 2 ? pixel_colour(args[0], args[1]) : packed_character(args[0], args[1]);
        return 0;
    case 5: {
        struct cb_sdl_mouse_view view;
        if (!input || count != 0 || result_count != 3)
            return fail("Invalid MOUSE request shape");
        view = mouse_view();
        if (cb_sdl_mouse_read(&view, input->mouse_x, input->mouse_y,
                input->mouse_buttons, results))
            return fail("Invalid MOUSE geometry");
        return 0;
    }
    case 10:
        if (count != 1 || result_count != 0) return fail("Invalid MOUSE ON request shape");
        return show_pointer(args[0]);
    case 11:
        if (count != 0 || result_count != 0) return fail("Invalid MOUSE OFF request shape");
        if (SDL_ShowCursor(SDL_DISABLE) < 0) return sdl_fail("Cannot hide SDL cursor");
        return 0;
    case 12: {
        struct cb_sdl_mouse_view view;
        int position[2];
        if (!input || count != 2 || result_count != 0)
            return fail("Invalid MOUSE TO request shape");
        view = mouse_view();
        if (cb_sdl_mouse_warp(&view, args[0], args[1], position))
            return fail("Invalid MOUSE TO geometry");
        SDL_WarpMouseInWindow(hwndProg, position[0], position[1]);
        /* A compositor may constrain or defer the warp. Sample SDL's actual
         * position now and consume any later motion on the next event pump. */
        SDL_GetMouseState(&input->mouse_x, &input->mouse_y);
        return 0;
    }
    case 13:
    case 14:
        if (count != 0 || result_count != 1)
            return fail("Invalid cursor request shape");
        results[0] = ((uint32_t)getcsr_() >> (operation == 13 ? 0 : 16)) & 65535u;
        return 0;
    case 16: {
        const uint8_t *bytes = (const uint8_t *)args;
        char *printable;
        size_t used = 0;
        if (count > 65536 || result_count != 1)
            return fail("Invalid WIDTH request shape");
        printable = malloc((size_t)count + 1);
        if (!printable) return fail("Cannot allocate WIDTH request buffer");
        /* WIDTH excludes control bytes and their parameters, including an
         * incomplete trailing command. It never uses strlen on guest bytes. */
        for (size_t i = 0; i < (size_t)count; ++i) {
            uint8_t value = bytes[i];
            if (value >= 32) printable[used++] = (char)value;
            else i += vdu_length[value];
        }
        printable[used] = 0;
        results[0] = getwid_((int)used, printable);
        free(printable);
        return 0;
    }
    case 21:
        if (count != 1 || result_count != 0 || (args[0] != 0 && args[0] != 1))
            return fail("Invalid Escape-report request shape");
        /* Keyboard Escape belongs to the event-loop host, which reports it
         * at a typed request boundary. Window close uses the control ABI
         * independently of BASIC error-handler state. */
        return 0;
    default:
        return fail("Graphics operation unavailable in the renderer-only host");
    }
}

/* Invert only the displayed pixels under the caret, as BBCSDL's FlipCaret
 * does. Clipping and checked allocations also cover a resized window. */
static int flip_caret(SDL_Rect caret)
{
    SDL_Rect bounds = {0, 0, 0, 0};
    SDL_Texture *texture;
    uint32_t *pixels;
    int status;
    if (SDL_GetRendererOutputSize(memhdc, &bounds.w, &bounds.h) != 0) return -1;
    if (!SDL_IntersectRect(&caret, &bounds, &caret)) return 0;
    pixels = malloc((size_t)caret.w * (size_t)caret.h * sizeof *pixels);
    if (!pixels) return SDL_SetError("Cannot allocate text caret overlay");
    texture = SDL_CreateTexture(memhdc, SDL_PIXELFORMAT_ABGR8888,
        SDL_TEXTUREACCESS_STATIC, caret.w, caret.h);
    if (!texture) {
        free(pixels);
        return -1;
    }
    status = SDL_RenderReadPixels(memhdc, &caret, SDL_PIXELFORMAT_ABGR8888,
        pixels, caret.w * 4);
    if (status == 0) {
        for (size_t i = 0; i < (size_t)caret.w * (size_t)caret.h; ++i)
            pixels[i] ^= 0xFFFFFFu;
        status = SDL_UpdateTexture(texture, NULL, pixels, caret.w * 4);
        if (status == 0) status = SDL_RenderCopy(memhdc, texture, NULL, &caret);
    }
    SDL_DestroyTexture(texture);
    free(pixels);
    return status;
}

int cb_sdl_renderer_present(void)
{
    SDL_Rect source, destination;
    Uint8 red, green, blue, alpha;
    uint32_t now;
    int status;
    if (ready()) return -1;
    now = SDL_GetTicks();
    if ((uint32_t)(now - last_blink) >= 400) {
        blink = !blink;
        last_blink = now;
        bChanged = 1;
    }
    if ((uint32_t)(now - last_flash) >= 250) {
        last_flash = now;
        flip7();
        bChanged = 1;
    }
    source = (SDL_Rect){offsetx, offsety, sizex, sizey};
    destination = destination_rect();
    SDL_GetRenderDrawColor(memhdc, &red, &green, &blue, &alpha);
    if (SDL_SetRenderTarget(memhdc, NULL) != 0)
        return sdl_fail("Cannot select SDL window target");
    SDL_SetRenderDrawColor(memhdc, 0, 0, 0, 255);
    status = SDL_RenderClear(memhdc);
    if (status == 0) status = SDL_RenderCopy(memhdc, screen, &source, &destination);
    /* The caret is a presentation overlay and never enters POINT/readback or
     * the bitmap snapshot. */
    if (status == 0 && blink && cursa < 32 && cursb > cursa) {
        SDL_Rect caret = {
            destination.x + (int)((int64_t)(textx - offsetx) * zoom / 32768),
            destination.y + (int)((int64_t)(texty - offsety + cursa) * zoom / 32768),
            (int)((int64_t)(cursx ? cursx : charx) * zoom / 32768),
            (int)((int64_t)(cursb - cursa) * zoom / 32768)
        };
        status = flip_caret(caret);
    }
    if (status == 0) SDL_RenderPresent(memhdc);
    if (SDL_SetRenderTarget(memhdc, screen) != 0)
        return sdl_fail("Cannot restore SDL backing target");
    SDL_SetRenderDrawColor(memhdc, red, green, blue, alpha);
    if (status != 0) return sdl_fail("Cannot present SDL frame");
    bChanged = 0;
    return 0;
}

int cb_sdl_renderer_snapshot(const char *bmp_path)
{
    SDL_Surface *surface;
    SDL_Rect area;
    int status;
    if (ready()) return -1;
    if (!bmp_path || !*bmp_path) return fail("Missing bitmap snapshot path");
    if (sizex <= 0 || sizey <= 0 || sizex > XSCREEN || sizey > YSCREEN)
        return fail("Invalid snapshot dimensions");
    surface = SDL_CreateRGBSurfaceWithFormat(0, sizex, sizey, 24, SDL_PIXELFORMAT_RGB24);
    if (!surface) return sdl_fail("Cannot allocate bitmap snapshot");
    area = (SDL_Rect){0, 0, sizex, sizey};
    status = SDL_RenderReadPixels(memhdc, &area, SDL_PIXELFORMAT_RGB24,
        surface->pixels, surface->pitch);
    if (status == 0) status = SDL_SaveBMP(surface, bmp_path);
    if (status != 0) sdl_fail("Cannot write bitmap snapshot");
    SDL_FreeSurface(surface);
    return status == 0 ? 0 : -1;
}

void cb_sdl_renderer_destroy(void)
{
    /* Clear renderer-owned texture pointers before SDL_DestroyRenderer frees
     * the backing resources, so no stale font cache survives shutdown. */
    if (memhdc) {
        gfxPrimitivesSetFont(NULL, 0, 0);
        for (size_t i = 0; i < sizeof TTFcache / sizeof *TTFcache; ++i) {
            if (TTFcache[i]) SDL_DestroyTexture(TTFcache[i]);
            TTFcache[i] = NULL;
        }
    }
    if (owned_cursor) {
        SDL_SetCursor(original_cursor ? original_cursor : SDL_GetDefaultCursor());
        SDL_FreeCursor(owned_cursor);
        owned_cursor = NULL;
    }
    original_cursor = NULL;
    if (original_visibility >= 0) SDL_ShowCursor(original_visibility);
    original_visibility = -1;
    if (hfont) TTF_CloseFont(hfont);
    hfont = NULL;
    if (screen) SDL_DestroyTexture(screen);
    screen = NULL;
    if (memhdc) SDL_DestroyRenderer(memhdc);
    memhdc = NULL;
    if (hwndProg) SDL_DestroyWindow(hwndProg);
    hwndProg = NULL;
    free(chrmap);
    chrmap = NULL;
    free(usrchr);
    usrchr = NULL;
    hrect = NULL;
    if (ttf_started) TTF_Quit();
    ttf_started = 0;
    if (sdl_started) SDL_QuitSubSystem(SDL_INIT_VIDEO | SDL_INIT_EVENTS | SDL_INIT_TIMER);
    sdl_started = 0;
}

const char *cb_sdl_renderer_error(void)
{
    return error_text;
}

SDL_Window *cb_sdl_renderer_window(void)
{
    return hwndProg;
}
