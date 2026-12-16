/* SPDX-License-Identifier: BSD-3-Clause AND Zlib
 * CrispBASIC SDL input ownership and nonblocking queue adapter.
 *
 * The BBC scancode table and event-to-byte mappings are adapted from
 * BBCSDL bbcmos.c and bbcsdl.c at commit
 * 6c302988ee2a08c5f9a65fa3eb8e76bcacc6079f (R. T. Russell, 2017-2026).
 * This is an altered implementation: provider-owned state replaces global
 * interpreter storage; events are window-scoped and string reads bounded.
 * New ownership/queue glue is BSD-3-Clause; see the CrispBASIC LICENSE.
 * The original BBCSDL license for the adapted mappings follows:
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
#include "input.h"
#include <string.h>

static const unsigned char bbc_scancodes[128] = {
	225,		// -1 (SHIFT)
	224,		// -2 (CTRL)
	226,		// -3 (ALT)
	225,		// -4 (left SHIFT)
	224,		// -5 (left CTRL)
	226,		// -6 (left ALT)
	229,		// -7 (right SHIFT)
	228,		// -8 (right CTRL)
	230,		// -9 (right ALT)
	0,		// -10 (left button)
	0,		// -11 (middle button)
	0,		// -12 (right button)
	155,		// -13 (CANCEL)
	0,		// -14
	0,		// -15
	0,		// -16
	0x14,		// -17 (Q)
	0x20,		// -18 (3)
	0x21,		// -19 (4)
	0x22,		// -20 (5)
	0x3D,		// -21 (f4)
	0x25,		// -22 (8)
	0x40,		// -23 (f7)
	0x2D,		// -24 (-)
	0,		// -25
	0x50,		// -26 (LEFT)
	0x5E,		// -27 (keypad 6)
	0x5F,		// -28 (keypad 7)
	0x44,		// -29 (f11)
	0x45,		// -30 (f12)
	0x43,		// -31 (f10)
	0x47,		// -32 (SCROLL LOCK)
	0x46,		// -33 (PRINT SCREEN)
	0x1A,		// -34 (W)
	0x08,		// -35 (E)
	0x17,		// -36 (T)
	0x24,		// -37 (7)
	0x0C,		// -38 (I)
	0x26,		// -39 (9)
	0x27,		// -40 (0)
	0,		// -41
	0x51,		// -42 (DOWN)
	0x60,		// -43 (keypad 8)
	0x61,		// -44 (keypad 9)
	0x48,		// -45 (BREAK/PAUSE)
	0x35,		// -46 (`)
	0x31,		// -47 (#)
	0x2A,		// -48 (BACKSPACE)
	0x1E,		// -49 (1)
	0x1F,		// -50 (2)
	0x07,		// -51 (D)
	0x15,		// -52 (R)
	0x23,		// -53 (6)
	0x18,		// -54 (U)
	0x12,		// -55 (O)
	0x13,		// -56 (P)
	0x2F,		// -57 ([)
	0x52,		// -58 (UP)
	0x57,		// -59 (keypad +)
	0x56,		// -60 (keypad -)
	0x58,		// -61 (keypad ENTER)
	0x49,		// -62 (INSERT)
	0x4A,		// -63 (HOME)
	0x4B,		// -64 (PAGE UP)
	0x39,		// -65 (CAPS LOCK)
	0x04,		// -66 (A)
	0x1B,		// -67 (X)
	0x09,		// -68 (F)
	0x1C,		// -69 (Y)
	0x0D,		// -70 (J)
	0x0E,		// -71 (K)
	0,		// -72
	0x77,		// -73 (SELECT)
	0x28,		// -74 (RETURN)
	0x54,		// -75 (keypad /)
	0,		// -76
	0x63,		// -77 (keypad .)
	0x53,		// -78 (NUM LOCK)
	0x4E,		// -79 (PAGE DOWN)
	0x34,		// -80 (')
	0,		// -81 (was SHIFT LOCK)
	0x16,		// -82 (S)
	0x06,		// -83 (C)
	0x0A,		// -84 (G)
	0x0B,		// -85 (H)
	0x11,		// -86 (N)
	0x0F,		// -87 (L)
	0x33,		// -88 (;)
	0x30,		// -89 (])
	0x4C,		// -90 (DELETE)
	0x31,		// -91 (#)
	0x55,		// -92 (keypad *)
	117,		// -93 (HELP)
	0x2E,		// -94 (=)
	0,		// -95
	0,		// -96
	0x2B,		// -97 (TAB)
	0x1D,		// -98 (Z)
	0x2C,		// -99 (SPACE)
	0x19,		// -100 (V)
	0x05,		// -101 (B)
	0x10,		// -102 (M)
	0x36,		// -103 (,)
	0x37,		// -104 (.)
	0x38,		// -105 (/)
	0x4D,		// -106 (END) (COPY)
	0x62,		// -107 (keypad 0)
	0x59,		// -108 (keypad 1)
	0x5B,		// -109 (keypad 3)
	227,		// -110 (left Windows key)
	231,		// -111 (right Windows key)
	101,		// -112 (context menu key)
	0x29,		// -113 (ESCAPE)
	0x3A,		// -114 (f1)
	0x3B,		// -115 (f2)
	0x3C,		// -116 (f3)
	0x3E,		// -117 (f5)
	0x3F,		// -118 (f6)
	0x41,		// -119 (f8)
	0x42,		// -120 (f9)
	0x64,		// -121 (\)
	0x4F,		// -122 (RIGHT)
	0x5C,		// -123 (keypad 4)
	0x5D,		// -124 (keypad 5)
	0x5A,		// -125 (keypad 2)
	0x68,		// -126 (f13)
	0x69,		// -127 (f14)
	0x6A		// -128 (f15)
};

static void enqueue(struct cb_sdl_input *input, uint8_t byte) {
    uint8_t next = (uint8_t)(input->write_index + 1u);
    if (next == input->read_index) return;
    input->bytes[input->write_index] = byte;
    input->write_index = next;
}

void cb_sdl_input_init(struct cb_sdl_input *input) {
    const Uint8 *held;
    int count = 0;
    memset(input, 0, sizeof *input);
    held = SDL_GetKeyboardState(&count);
    if (held && count > 0) {
        if (count > SDL_NUM_SCANCODES) count = SDL_NUM_SCANCODES;
        memcpy(input->held, held, (size_t)count);
    }
    input->held[SDL_SCANCODE_UNKNOWN] = 0;
    input->mouse_buttons = SDL_GetMouseState(&input->mouse_x, &input->mouse_y);
}

/* Printable keydowns deliberately produce no byte: their SDL_TEXTINPUT
 * event carries the actual keyboard layout / UTF-8 bytes exactly once. */
static int key_byte(const SDL_KeyboardEvent *event) {
    SDL_Keycode key = event->keysym.sym;
    Uint16 mod = event->keysym.mod;
    int byte;
    switch (key) {
    case SDLK_KP_7: byte = mod & KMOD_NUM ? 0 : 130; break;
    case SDLK_HOME: byte = 130; break;
    case SDLK_KP_1: byte = mod & KMOD_NUM ? 0 : 131; break;
    case SDLK_END: byte = 131; break;
    case SDLK_KP_9: byte = mod & KMOD_NUM ? 0 : 132; break;
    case SDLK_PAGEUP: byte = 132; break;
    case SDLK_KP_3: byte = mod & KMOD_NUM ? 0 : 133; break;
    case SDLK_PAGEDOWN: byte = 133; break;
    case SDLK_KP_0: byte = mod & KMOD_NUM ? 0 : 134; break;
    case SDLK_INSERT: byte = 134; break;
    case SDLK_KP_PERIOD: byte = mod & KMOD_NUM ? 0 : 135; break;
    case SDLK_DELETE: byte = 135; break;
    case SDLK_KP_4: byte = mod & KMOD_NUM ? 0 : 136; break;
    case SDLK_LEFT: byte = 136; break;
    case SDLK_KP_6: byte = mod & KMOD_NUM ? 0 : 137; break;
    case SDLK_RIGHT: byte = 137; break;
    case SDLK_KP_2: byte = mod & KMOD_NUM ? 0 : 138; break;
    case SDLK_DOWN: byte = 138; break;
    case SDLK_KP_8: byte = mod & KMOD_NUM ? 0 : 139; break;
    case SDLK_UP: byte = 139; break;
    case SDLK_TAB:
        /* The reference's Ctrl-Tab screen-capture side effect is outside
         * this application's input API; it likewise queues no character. */
        byte = mod & KMOD_SHIFT ? 155 : mod & KMOD_CTRL ? 0 : 9;
        break;
    case SDLK_BACKSPACE: byte = 8; break;
    case SDLK_MENU: byte = 9; break;
    case SDLK_RETURN:
    case SDLK_SELECT:
    case SDLK_KP_ENTER: byte = 13; break;
    case SDLK_AUDIOPLAY: byte = 32; break;
    case SDLK_ESCAPE:
    case SDLK_AC_BACK: byte = 0; break; /* enabled Escape is separate state */
    default:
        if (key >= SDLK_F1 && key <= SDLK_F12) {
            byte = (int)(key - SDLK_F1) + 145;
            if (mod & KMOD_SHIFT) byte += 16;
            if (mod & KMOD_CTRL) byte += 32;
        } else if (key >= SDLK_F13 && key <= SDLK_F15) {
            byte = (int)(key - SDLK_F13) + 157;
            if (mod & KMOD_SHIFT) byte += 16;
            if (mod & KMOD_CTRL) byte += 32;
        } else if ((mod & KMOD_CTRL) && !(mod & KMOD_ALT) &&
                    key >= SDLK_a && key <= SDLK_z) {
            byte = (int)(key - SDLK_a) + 1;
        } else if ((mod & KMOD_GUI) && (key == SDLK_a || key == SDLK_c ||
                    key == SDLK_f || key == SDLK_v || key == SDLK_x || key == SDLK_z)) {
            byte = (int)(key - SDLK_a) + 1;
        } else if (event->keysym.scancode == SDL_SCANCODE_AUDIOREWIND) {
            byte = 128;
        } else if (event->keysym.scancode == SDL_SCANCODE_AUDIOFASTFORWARD) {
            byte = 129;
        } else {
            byte = 0;
        }
        break;
    }
    if (byte >= 130 && byte <= 133 && (mod & KMOD_CTRL)) byte += 26;
    if (byte >= 136 && byte <= 137 && (mod & KMOD_CTRL)) byte -= 8;
    if (byte >= 136 && byte <= 137 && (mod & KMOD_GUI)) byte -= 6;
    if (byte >= 138 && byte <= 139 && (mod & KMOD_GUI)) byte ^= 23;
    return byte;
}

void cb_sdl_input_event(struct cb_sdl_input *input, const SDL_Event *event,
                        Uint32 window_id) {
    switch (event->type) {
    case SDL_TEXTINPUT:
        if (event->text.windowID != window_id) return;
        /* SDL supplies a NUL-terminated UTF-8 string. Bound even malformed
         * synthetic events so they cannot read beyond the SDL structure. */
        for (size_t i = 0; i < sizeof event->text.text && event->text.text[i]; ++i)
            enqueue(input, (uint8_t)(unsigned char)event->text.text[i]);
        break;
    case SDL_KEYDOWN:
    case SDL_KEYUP: {
        int scancode, byte;
        if (event->key.windowID != window_id) return;
        scancode = (int)event->key.keysym.scancode;
        if (scancode > SDL_SCANCODE_UNKNOWN && scancode < SDL_NUM_SCANCODES)
            input->held[scancode] = event->type == SDL_KEYDOWN;
        if (event->type == SDL_KEYUP) break;
        if (event->key.keysym.sym == SDLK_ESCAPE || event->key.keysym.sym == SDLK_AC_BACK) {
            input->escape_pending = 1;
            break;
        }
        byte = key_byte(&event->key);
        if (byte) enqueue(input, (uint8_t)byte);
        break;
    }
    case SDL_MOUSEMOTION:
        if (event->motion.windowID != window_id) return;
        input->mouse_x = event->motion.x;
        input->mouse_y = event->motion.y;
        input->mouse_buttons = event->motion.state;
        break;
    case SDL_MOUSEBUTTONDOWN:
    case SDL_MOUSEBUTTONUP:
        if (event->button.windowID != window_id ||
                event->button.button < 1 || event->button.button > 32) return;
        input->mouse_x = event->button.x;
        input->mouse_y = event->button.y;
        if (event->type == SDL_MOUSEBUTTONDOWN)
            input->mouse_buttons |= UINT32_C(1) << (event->button.button - 1);
        else
            input->mouse_buttons &= ~(UINT32_C(1) << (event->button.button - 1));
        break;
    case SDL_MOUSEWHEEL:
        if (event->wheel.windowID != window_id) return;
        if (event->wheel.y > 0) enqueue(input, 0x8D);
        if (event->wheel.y < 0) enqueue(input, 0x8C);
        break;
    case SDL_WINDOWEVENT:
        if (event->window.windowID == window_id &&
                event->window.event == SDL_WINDOWEVENT_FOCUS_LOST) {
            memset(input->held, 0, sizeof input->held);
            input->mouse_buttons = 0;
        }
        break;
    default:
        break;
    }
}

int cb_sdl_input_get(struct cb_sdl_input *input) {
    int byte;
    if (input->read_index == input->write_index) return -1;
    byte = input->bytes[input->read_index];
    input->read_index = (uint8_t)(input->read_index + 1u);
    return byte;
}

int cb_sdl_input_held(const struct cb_sdl_input *input, int32_t key) {
    unsigned index, state;
    if (key >= 0 || key < -255) return 0;
    if (key < -128) return 's';
    if (key <= -10 && key >= -12) {
        unsigned button = (unsigned)(-key - 9); /* left=1, middle=2, right=3 */
        return -(int)((input->mouse_buttons & (UINT32_C(1) << (button - 1))) != 0);
    }
    index = bbc_scancodes[(unsigned)(-key - 1)];
    state = input->held[index] != 0;
    if (key >= -3) state |= input->held[index + 4] != 0;
    return -(int)state;
}

int cb_sdl_input_take_escape(struct cb_sdl_input *input) {
    if (!input->escape_pending) return 0;
    input->escape_pending = 0;
    input->read_index = input->write_index;
    return 1;
}
