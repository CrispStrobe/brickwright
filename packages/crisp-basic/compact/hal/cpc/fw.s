;; fw.s -- CrispBASIC Compact HAL calls into the CPC firmware jumpblock (the
;; documented entry addresses). Common code (RAM). SDCC __sdcccall(1): first
;; 8-bit argument in A, second in L; 16-bit arguments in HL, DE; 8-bit result
;; in A, 16-bit in DE, 32-bit in HL:DE (high:low).
        .module halfw
        .globl  _hal_putc, _hal_getc, _hal_mark, _hal_inkey, _hal_time
        .globl  _hal_cls, _hal_mode, _hal_ink, _hal_border, _hal_pen, _hal_paper
        .globl  _hal_locate, _hal_gpen, _hal_move, _hal_plot, _hal_draw
        .globl  _fw_sound_queue, _fw_envelope, _hal_break, _hal_waiting, _fw_peek

KM_WAIT_CHAR    = 0xBB06
KM_READ_CHAR    = 0xBB09
KM_TEST_KEY     = 0xBB1E
TXT_OUTPUT      = 0xBB5A
TXT_CLEAR_WIN   = 0xBB6C
TXT_SET_CURSOR  = 0xBB75
TXT_GET_CURSOR  = 0xBB78
TXT_VALIDATE    = 0xBB87
TXT_CUR_ON      = 0xBB81
TXT_CUR_OFF     = 0xBB84
TXT_SET_PEN     = 0xBB90
TXT_SET_PAPER   = 0xBB96
GRA_MOVE_ABS    = 0xBBC0
GRA_SET_PEN     = 0xBBDE
GRA_PLOT_ABS    = 0xBBEA
GRA_LINE_ABS    = 0xBBF6
SCR_SET_MODE    = 0xBC0E
SCR_GET_MODE    = 0xBC11
SCR_SET_INK     = 0xBC32
SCR_SET_BORDER  = 0xBC38
SOUND_QUEUE     = 0xBCAA
SOUND_AMPL_ENV  = 0xBCBC
SOUND_TONE_ENV  = 0xBCBF
KL_TIME_PLEASE  = 0xBD0D

        .area   _DATA
;; 1 while hal_getc waits for a key: the test harness types only then.
_hal_waiting::  .ds 1
;; 1 after a CR left out because the cursor already waited past the right
;; edge (see hal_putc): the LF after it is left out too.
_hal_nl:        .ds 1

        .area   _CODE
;; void hal_putc(char c): TXT OUTPUT obeys CR and LF separately, as the core
;; sends them. (The test harness breaks here to collect the output.) After a
;; character in the last column the firmware leaves the cursor past the right
;; edge, and brings it to the next line before it obeys CR, LF or prints (as
;; the original firmware does, so CR LF would leave an empty line): then the
;; CR LF of a new line is left out, the pending wrap is the new line.
_hal_putc:
        ld      hl, #_hal_nl
        cp      a, #10
        jr      z, 2$
        ld      (hl), #0
        cp      a, #13
        jp      nz, TXT_OUTPUT
        push    af
        call    TXT_GET_CURSOR          ; H = column, L = row (in the window)
        ld      b, h
        push    bc
        call    TXT_VALIDATE            ; H = the column it would print at
        pop     bc
        ld      a, h
        cp      a, b
        jr      nc, 1$                  ; no wrap pending: CR as it is
        ld      a, #1
        ld      (_hal_nl), a
        pop     af
        ret
1$:     pop     af
        jp      TXT_OUTPUT
2$:     ld      a, (hl)
        ld      (hl), #0
        or      a, a
        ld      a, #10
        ret     nz
        jp      TXT_OUTPUT

;; int hal_getc(void): KM WAIT CHAR, with the cursor blob shown while it
;; waits (TXT CUR ON / TXT CUR OFF). ESC (&FC) is no input character: it
;; stops a running program (hal_break) and is passed over here.
_hal_getc:
        ld      a, #1
        ld      (_hal_waiting), a
        call    TXT_CUR_ON
1$:     call    KM_WAIT_CHAR
        cp      a, #0xFC
        jr      z, 1$
        push    af
        call    TXT_CUR_OFF
        pop     af
        ld      e, a
        ld      d, #0
        xor     a, a
        ld      (_hal_waiting), a
        ret

;; int hal_inkey(void): KM READ CHAR, -1 if no key (or ESC, &FC)
_hal_inkey:
        call    KM_READ_CHAR
        jr      nc, 1$
        cp      a, #0xFC
        jr      z, 1$
        ld      e, a
        ld      d, #0
        ret
1$:     ld      de, #0xFFFF
        ret

;; u8 hal_break(void): ESC (key 66) pauses the program, as documented for
;; Locomotive BASIC: a second ESC breaks (returns 1), any other key carries
;; on (returns 0). KM TEST KEY reads the firmware's last keyboard scan, so
;; the check is cheap enough for every line.
ESC_KEY = 66
_hal_break:
        ld      a, #ESC_KEY
        call    KM_TEST_KEY
        ld      a, #0
        ret     z
        call    2$                      ; paused: wait for ESC's release,
3$:     call    KM_READ_CHAR            ; drop the keys the firmware buffered
        jr      c, 3$                   ; (this ESC among them),
1$:     call    KM_WAIT_CHAR            ; then wait for a key
        cp      a, #0xFC
        ld      a, #0
        ret     nz                      ; not ESC: carry on
        call    2$
        ld      a, #1
        ret
2$:     ld      a, #ESC_KEY
        call    KM_TEST_KEY
        jr      nz, 2$
        ret

;; u32 hal_time(void): KL TIME PLEASE returns DEHL (DE high)
_hal_time:
        call    KL_TIME_PLEASE
        ex      de, hl
        ret

_hal_mark:
        nop                     ; breakpoint target for timing
        ret

_hal_cls:
        jp      TXT_CLEAR_WIN
_hal_mode:                      ; A = mode
        jp      SCR_SET_MODE
_hal_ink:                       ; A = pen, L = colour (both flash colours)
        ld      b, l
        ld      c, l
        jp      SCR_SET_INK
_hal_border:                    ; A = colour
        ld      b, a
        ld      c, a
        jp      SCR_SET_BORDER
_hal_pen:                       ; A = pen
        jp      TXT_SET_PEN
_hal_paper:                     ; A = pen
        jp      TXT_SET_PAPER
_hal_locate:                    ; A = column, L = row (from 1)
        ld      h, a
        jp      TXT_SET_CURSOR
_hal_gpen:                      ; A = pen
        jp      GRA_SET_PEN
_hal_move:                      ; HL = x, DE = y -> DE = x, HL = y
        ex      de, hl
        jp      GRA_MOVE_ABS
_hal_plot:
        ex      de, hl
        jp      GRA_PLOT_ABS
_hal_draw:
        ex      de, hl
        jp      GRA_LINE_ABS

;; u8 fw_sound_queue(u8 *block): HL = block; 1 if queued (carry set)
_fw_sound_queue:
        call    SOUND_QUEUE
        ld      a, #0
        rla
        ret

;; void fw_envelope(u8 *req): req[0] = 0 volume / 1 tone envelope, req[1] =
;; number, req[2..17] = the envelope: SOUND AMPL / TONE ENVELOPE (A, HL)
_fw_envelope:
        ld      a, (hl)
        inc     hl
        ld      c, (hl)
        inc     hl
        or      a, a
        ld      a, c
        jp      z, SOUND_AMPL_ENV
        jp      SOUND_TONE_ENV
;; u8 fw_peek(u16 addr): the RAM byte at HL, also under the lower ROM and
;; the upper ROM (PEEK reads RAM, as documented), through the firmware's
;; RAM LAM restart, which reads RAM whatever the ROM state.
_fw_peek:
        rst     0x20                    ; RAM LAM: A = the RAM byte at HL
        ret
