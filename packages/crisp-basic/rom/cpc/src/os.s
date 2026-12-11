; SPDX-License-Identifier: BSD-3-Clause
; CrispBASIC CPC, ROM 1: the BBC MOS side of the platform layer.
;
; The interpreter in ROM 0 (BBCZ80 with its Acorn module) speaks BBC MOS:
; every character and VDU sequence goes through OSWRCH, the rest through
; OSBYTE, OSWORD and OSCLI. This ROM implements those calls on the
; documented CPC firmware jumpblock (so on the Open CPC firmware too):
;
; - a BBC VDU driver: text and graphics colours (VDU 17, 18, 19, 20), MODE
;   (VDU 22, BBC and BBC BASIC for SDL mode numbers mapped by text width),
;   text windows (VDU 26, 28), cursor (VDU 23,1 and 31), origin (VDU 29)
;   and PLOT (VDU 25) in BBC graphics units (1280 x 1024): lines, points,
;   triangles, rectangles, parallelograms, circles and ellipses
; - OSBYTE: INKEY with a time limit, negative INKEY (BBC key numbers mapped
;   to CPC keys), INKEY(-256), POS/VPOS, MODE
; - OSWORD: TIME, TIME$, SOUND, ENVELOPE, POINT, graphics cursor
; - OSCLI: *CAT, *FX, *HELP and the harmless BBC settings commands
; - line input, LOAD/SAVE/*CAT through the host doorbell
; - CALL/USR to the MOS entries &FFE0..&FFF7
;
; Written for Brickwright from the published BBC MOS / BBC BASIC and CPC
; firmware documentation; not derived from Acorn or Amstrad code.

        .module os
        .include "src/layout.inc"
dpen     = 0xAEBA               ; pen of the shape being drawn
SCR_GET_MODE = 0xBC11
        .globl  ASSEM, cb_blob, cb_size

        .area   _HEADER (ABS)
        .org    0xC000
        jp      ASSEM           ; R1_ASSEM: also the signature ROM 0 checks
        jp      r1_init
        jp      wrch
        jp      rdch
        jp      osline
        jp      osbyte
        jp      osword
        jp      oscli
        jp      osload
        jp      ossave
        jp      chan_err
        jp      osvec

        .area   _CODE

; ---- VDU driver state (VDU_RAM) ----------------------------------------------
vq_need  = VDU_RAM + 0          ; parameter bytes still to come
vq_cmd   = VDU_RAM + 1
vq_pos   = VDU_RAM + 2
vq_buf   = VDU_RAM + 3          ; 9 bytes
vflags   = VDU_RAM + 12         ; bit 0 VDU 5, bit 1 VDU 21 (output off)
bbc_mode = VDU_RAM + 13
cmask    = VDU_RAM + 14         ; logical colours - 1 of the CPC mode
gfg      = VDU_RAM + 15
gbg      = VDU_RAM + 16
ncols    = VDU_RAM + 17         ; text columns - 1
org_x    = VDU_RAM + 18
org_y    = VDU_RAM + 20
cur_x    = VDU_RAM + 22         ; graphics cursor and the two points before
cur_y    = VDU_RAM + 24         ; (BBC units, origin included)
prv_x    = VDU_RAM + 26
prv_y    = VDU_RAM + 28
pr2_x    = VDU_RAM + 30
pr2_y    = VDU_RAM + 32
; scratch for the drawing routines (CPC user coordinates)
t_x0     = VDU_RAM + 34
t_y0     = VDU_RAM + 36
t_x1     = VDU_RAM + 38
t_y1     = VDU_RAM + 40
t_x2     = VDU_RAM + 42
t_y2     = VDU_RAM + 44
e_cx     = VDU_RAM + 46
e_cy     = VDU_RAM + 48
e_rx     = VDU_RAM + 50
e_ry     = VDU_RAM + 52
e_i      = VDU_RAM + 54
e_fill   = VDU_RAM + 55
e_px     = VDU_RAM + 56
e_py     = VDU_RAM + 58
t_y      = VDU_RAM + 60
t_tmp    = VDU_RAM + 62

OP_LOAD         = 1
OP_SAVE         = 2
OP_CAT          = 3

; ---- start-up ------------------------------------------------------------------
r1_init:
        ld      hl, #cb_blob    ; the assembler's callbacks into ROM 0
        ld      de, #CB_BASE
        ld      bc, #cb_size
        ldir
        ld      hl, #plot_blob  ; the screen byte routine
        ld      de, #PLOT_RAM
        ld      bc, #plot_end - plot_blob
        ldir
        ld      hl, #VDU_RAM
        ld      b, #64
ri_clr:
        ld      (hl), #0
        inc     hl
        djnz    ri_clr
        ld      a, #1           ; the firmware starts in mode 1: BBC MODE 1
        ld      (bbc_mode), a
        ld      a, #3
        ld      (cmask), a
        ld      (gfg), a
        ld      a, #39
        ld      (ncols), a
        call    KL_TIME_PLEASE  ; TIME = 0
        ld      (time_base), hl
        ld      (time_base + 2), de
        ret

; PLOT_RAM (copied to RAM): HL = screen byte, B = pixel mask, C = pen byte,
; E = gate array mode/ROM value. With the upper ROM out (interrupts off) set the masked pixels: old ^ ((old ^ C) & B).
PLOT_RAM = 0xADE4
plot_blob:
        di
        ld      a, e
        or      #0x08           ; upper ROM off
        push    bc
        ld      bc, #0x7F00
        out     (c), a
        pop     bc
        ld      a, (hl)
        xor     c
        and     b
        xor     (hl)
        ld      (hl), a
        push    bc
        ld      bc, #0x7F00
        out     (c), e          ; upper ROM on again
        pop     bc
        ei
        ret
plot_end:

; ---- errors ----------------------------------------------------------------------
; raise: A = error number, HL = zero-terminated message in this ROM.
raise:
        ld      de, #ERRBUF
        ld      b, a
rs_copy:
        ld      a, (hl)
        ld      (de), a
        inc     hl
        inc     de
        or      a
        jr      nz, rs_copy
        ld      a, b
        ld      hl, #ERRBUF
        jp      EXT_RERR

chan_err:
        ld      a, #222
        ld      hl, #m_channel
        jr      raise
bad_command:
        ld      a, #254
        ld      hl, #m_badcmd
        jr      raise
no_fs:
        ld      a, #214
        ld      hl, #m_nofs
        jr      raise
m_channel:
        .ascii  "Channel"
        .db     0
m_badcmd:
        .ascii  "Bad command"
        .db     0
m_nofs:
        .ascii  "No filing system"
        .db     0
m_notfound:
        .ascii  "File not found"
        .db     0
m_cantsave:
        .ascii  "Can't save"
        .db     0

; ---- keyboard ----------------------------------------------------------------------
; rdch: A = next character; ESC also raises the Escape flag.
rdch:
        call    KM_WAIT_CHAR
esc_check:
        cp      #ESC_TOKEN      ; the firmware reports ESC as &FC
        jr      nz, rd_esc
        ld      a, #ESC
rd_esc:
        cp      #ESC
        ret     nz
set_esc:
        push    af
        ld      a, #0x80
        ld      (esc_flag), a
        pop     af
        ret

; osline: read a line into the buffer at HL (L = 0), terminated by CR.
; ESC leaves the flag set for ROM 0 to report.
osline:
        ld      b, #0
osl_loop:
        call    rdch
        cp      #ESC
        jr      z, osl_escape
        cp      #CR
        jr      z, osl_end
        cp      #0x7F
        jr      z, osl_delete
        cp      #8
        jr      z, osl_delete
        cp      #32
        jr      c, osl_loop     ; other control keys are ignored
        ld      c, a
        ld      a, b
        cp      #254
        jr      nc, osl_loop    ; buffer full
        ld      a, c
        ld      (hl), a
        inc     hl
        inc     b
        call    R1_WRCH
        jr      osl_loop
osl_delete:
        ld      a, b
        or      a
        jr      z, osl_loop
        dec     hl
        dec     b
        ld      a, #0x7F        ; back one and blank it
        call    R1_WRCH
        jr      osl_loop
osl_end:
        ld      (hl), #CR
        ld      a, #CR
        call    R1_WRCH
        ld      a, #LF
        jp      R1_WRCH
osl_escape:
        ld      (hl), #CR
        ret

; wait about one centisecond (three 300 Hz ticks)
wait_cs:
        call    wait_tick
        call    wait_tick
wait_tick:
        push    bc
        push    de
        push    hl
        call    KL_TIME_PLEASE
        ld      c, l
wt_loop:
        call    KL_TIME_PLEASE
        ld      a, l
        cp      c
        jr      z, wt_loop
        pop     hl
        pop     de
        pop     bc
        ret

; ---- OSBYTE: A, L = X, H = Y -> L, H ------------------------------------------------
osbyte:
        push    bc
        push    de
        call    osbyte1
        pop     de
        pop     bc
        ret
osbyte1:
        cp      #129
        jr      z, ob_inkey
        cp      #134
        jr      z, ob_pos
        cp      #135
        jr      z, ob_mode
        cp      #19
        jr      z, ob_vsync
        cp      #128
        jr      z, ob_zero
        cp      #130
        jr      z, ob_zero
        or      a
        ret     nz              ; the others: no effect, X and Y unchanged
        ld      l, #6           ; OSBYTE 0: OS version
        ret
ob_zero:
        ld      hl, #0
        ret
ob_vsync:                       ; *FX 19: wait for the next frame (1/50 s)
        call    wait_cs
        jp      wait_cs
ob_pos:
        call    TXT_GET_WINDOW  ; window width = D - H + 1
        ld      a, d
        sub     h
        inc     a
        push    af
        call    TXT_GET_CURSOR  ; H = column, L = row, from 1
        dec     h
        dec     l
        pop     af
        cp      h               ; past the last column (a wrap is pending):
        jr      nz, obp_in      ; the BBC reports the start of the next line
        ld      h, #0
        inc     l
obp_in:
        ld      a, h
        ld      h, l
        ld      l, a
        ret
ob_mode:
        ld      a, (bbc_mode)
        ld      h, a
        ld      l, #0
        ret
ob_inkey:
        bit     7, h
        jr      nz, ob_scan
        ld      b, h            ; wait up to HL centiseconds for a key
        ld      c, l
obi_loop:
        call    KM_READ_CHAR
        jr      c, obi_got
        ld      a, b
        or      c
        jr      z, obi_none
        call    wait_cs
        dec     bc
        jr      obi_loop
obi_got:
        call    esc_check
        ld      l, a
        ld      h, #0
        ret
obi_none:
        ld      hl, #0xFF00     ; Y = &FF: no key in time
        ret
ob_scan:
        ld      a, l
        or      a
        jr      nz, obs_key
        ld      hl, #0x0043     ; INKEY(-256): 'C' for CrispBASIC CPC
        ret
obs_key:
        neg                     ; BBC key number 1..128 (-INKEY argument)
        dec     a
        cp      #128
        jr      nc, obs_up
        ld      e, a
        ld      d, #0
        ld      hl, #bbc_keys
        add     hl, de
        ld      a, (hl)
        cp      #0xFF
        jr      z, obs_up
        call    KM_TEST_KEY
        jr      z, obs_up
        ld      hl, #0xFFFF
        ret
obs_up:
        ld      hl, #0
        ret

; CPC key numbers for the BBC negative INKEY numbers -1 .. -128 (&FF: none),
; from the published key tables of both machines.
bbc_keys:
        .db     21, 23, 0xFF, 21, 23, 0xFF, 21, 23              ; -1..-8 Shift Ctrl Alt
        .db     0xFF, 0xFF, 0xFF, 0xFF, 0xFF, 0xFF, 0xFF, 0xFF  ; -9..-16
        .db     67, 57, 56, 49, 20, 40, 10, 25                  ; -17 Q 3 4 5 f4 8 f7 -
        .db     24, 8, 0xFF, 0xFF, 0xFF, 0xFF, 0xFF, 0xFF       ; -25 ^ LEFT
        .db     0xFF, 59, 58, 51, 41, 35, 33, 32                ; -33 . W E T 7 I 9 0
        .db     0xFF, 2, 0xFF, 0xFF, 0xFF, 0xFF, 0xFF, 79       ; -41 . DOWN ... BACKSPACE
        .db     64, 65, 61, 50, 48, 42, 34, 27                  ; -49 1 2 D R 6 U O P
        .db     17, 0, 0xFF, 0xFF, 0xFF, 0xFF, 16, 0xFF         ; -57 [ UP ... HOME(CLR)
        .db     70, 69, 63, 53, 43, 45, 37, 26                  ; -65 CAPS A X F Y J K @
        .db     0xFF, 18, 0xFF, 0xFF, 0xFF, 0xFF, 0xFF, 0xFF    ; -73 . RETURN
        .db     0xFF, 60, 62, 52, 44, 46, 36, 28                ; -81 . S C G H N L ;
        .db     19, 79, 0xFF, 0xFF, 0xFF, 0xFF, 0xFF, 0xFF      ; -89 ] DELETE
        .db     68, 71, 47, 55, 54, 38, 39, 31                  ; -97 TAB Z SPACE V B M , .
        .db     30, 9, 0xFF, 0xFF, 0xFF, 0xFF, 0xFF, 0xFF       ; -105 / COPY
        .db     0xFF, 66, 13, 14, 5, 12, 4, 11                  ; -113 ESC f1 f2 f3 f5 f6 f8
        .db     3, 22, 1, 0xFF, 0xFF, 0xFF, 0xFF, 0xFF          ; -120 f9 \ RIGHT

; ---- OSWORD: A, HL = parameter block ---------------------------------------------
osword:
        push    af
        push    bc
        push    de
        push    hl
        push    ix
        push    iy
        push    hl
        pop     ix
        call    osword1
        pop     iy
        pop     ix
        pop     hl
        pop     de
        pop     bc
        pop     af
        ret
osword1:
        cp      #1
        jr      z, ow_gettime
        cp      #2
        jp      z, ow_puttime
        cp      #7
        jp      z, ow_sound
        cp      #8
        jp      z, ow_envelope
        cp      #9
        jp      z, ow_point
        cp      #13
        jp      z, ow_cursors
        cp      #14
        jp      z, ow_timestr
        ret

; centiseconds since TIME was set -> DEHL
get_time:
        call    KL_TIME_PLEASE
        ld      bc, (time_base)
        or      a
        sbc     hl, bc
        ex      de, hl
        ld      bc, (time_base + 2)
        sbc     hl, bc
        ex      de, hl
        xor     a               ; DEHL / 3
        ld      b, #32
gt_div:
        add     hl, hl
        rl      e
        rl      d
        rla
        cp      #3
        jr      c, gt_next
        sub     #3
        inc     l
gt_next:
        djnz    gt_div
        ret

ow_gettime:
        call    get_time
        ld      0(ix), l
        ld      1(ix), h
        ld      2(ix), e
        ld      3(ix), d
        ld      4(ix), #0
        ret

ow_puttime:
        ld      l, 0(ix)
        ld      h, 1(ix)
        ld      e, 2(ix)
        ld      d, 3(ix)
        push    de              ; DEHL * 3
        push    hl
        add     hl, hl
        ex      de, hl
        adc     hl, hl
        ex      de, hl
        pop     bc
        add     hl, bc
        ex      de, hl
        pop     bc
        adc     hl, bc
        ex      de, hl
        push    de              ; base = ticks - DEHL * 3
        push    hl
        call    KL_TIME_PLEASE
        pop     bc
        or      a
        sbc     hl, bc
        ex      de, hl
        pop     bc
        sbc     hl, bc
        ex      de, hl
        ld      (time_base), hl
        ld      (time_base + 2), de
        ret

; TIME$: "Sat,01 Jan 2000.hh:mm:ss" from the time since start (no clock)
ow_timestr:
        push    ix
        pop     de
        ld      hl, #ts_date
        ld      bc, #16
        ldir
        push    de
        call    KL_TIME_PLEASE  ; seconds = ticks / 300
        ld      bc, #300
        call    div32_16
        ld      bc, #60
        call    div32_16        ; A = seconds
        push    af
        ld      bc, #60
        call    div32_16        ; A = minutes, DEHL = hours
        push    af
        ld      bc, #24
        call    div32_16        ; A = hours
        pop     bc              ; B = minutes
        pop     de              ; D = seconds
        pop     hl              ; destination
        call    put2
        ld      (hl), #':'
        inc     hl
        ld      a, b
        call    put2
        ld      (hl), #':'
        inc     hl
        ld      a, d
        ; fall into put2
put2:                           ; two decimal digits of A at HL
        ld      c, #'0' - 1
p2_tens:
        inc     c
        sub     #10
        jr      nc, p2_tens
        add     a, #'0' + 10
        ld      (hl), c
        inc     hl
        ld      (hl), a
        inc     hl
        ret
ts_date:
        .ascii  "Sat,01 Jan 2000."

; DEHL = DEHL / BC, A = low byte of the remainder. Keeps BC and the
; alternate registers.
div32_16:
        exx
        push    bc
        push    hl
        exx
        push    bc
        exx
        pop     bc              ; BC' = divisor
        ld      hl, #0          ; HL' = remainder
        exx
        ld      a, #32
d32_loop:
        add     hl, hl
        rl      e
        rl      d
        exx
        adc     hl, hl
        or      a
        sbc     hl, bc
        jr      nc, d32_fit
        add     hl, bc
        exx
        jr      d32_next
d32_fit:
        exx
        inc     l
d32_next:
        dec     a
        jr      nz, d32_loop
        exx
        ld      a, l
        pop     hl
        pop     bc
        exx
        ret

; OSWORD 13: last two graphics cursor positions, user units
ow_cursors:
        ld      hl, (prv_x)
        ld      de, (org_x)
        or      a
        sbc     hl, de
        ld      0(ix), l
        ld      1(ix), h
        ld      hl, (prv_y)
        ld      de, (org_y)
        or      a
        sbc     hl, de
        ld      2(ix), l
        ld      3(ix), h
        ld      hl, (cur_x)
        ld      de, (org_x)
        or      a
        sbc     hl, de
        ld      4(ix), l
        ld      5(ix), h
        ld      hl, (cur_y)
        ld      de, (org_y)
        or      a
        sbc     hl, de
        ld      6(ix), l
        ld      7(ix), h
        ret

; OSWORD 9: POINT x, y -> byte 4 = logical colour, &FF off the screen
ow_point:
        ld      l, 0(ix)
        ld      h, 1(ix)
        ld      de, (org_x)
        add     hl, de
        call    to_cx
        push    hl
        ld      l, 2(ix)
        ld      h, 3(ix)
        ld      de, (org_y)
        add     hl, de
        call    to_cy
        pop     de              ; DE = x, HL = y
        ld      4(ix), #0xFF
        bit     7, d
        ret     nz
        bit     7, h
        ret     nz
        push    hl
        ld      hl, #639
        or      a
        sbc     hl, de
        pop     hl
        ret     c
        push    de
        ex      de, hl
        ld      hl, #399
        or      a
        sbc     hl, de
        ex      de, hl
        pop     de
        ret     c
        call    GRA_TEST_ABS
        ld      4(ix), a
        ret

; ---- SOUND (OSWORD 7) and ENVELOPE (OSWORD 8) ----------------------------------------
; BBC block: channel, amplitude, pitch, duration (16 bits each). Channel &HSFC:
; C = 0 noise, 1..3 tone; F = flush. Amplitude -15..0 = volume, 1..16 =
; envelope. Pitch in quarter semitones (89 = A 440 Hz); duration in 1/20 s.
ow_sound:
        ld      hl, #snd_blk
        ld      b, #9
os_clr:
        ld      (hl), #0
        inc     hl
        djnz    os_clr
        ld      a, 0(ix)        ; channel
        and     #3
        ld      c, a
        jr      nz, os_tone
        inc     a               ; noise plays on channel A
os_tone:
        ld      b, a            ; mask = 1 << (channel - 1)
        ld      a, #1
os_mask:
        dec     b
        jr      z, os_masked
        add     a, a
        jr      os_mask
os_masked:
        bit     4, 0(ix)        ; F: flush the channel first
        jr      z, os_noflush
        or      #0x80
os_noflush:
        ld      (snd_blk), a
        ld      a, 2(ix)        ; amplitude
        bit     7, 3(ix)
        jr      nz, os_vol
        or      a
        jr      z, os_vol0      ; 0: silent
        cp      #16             ; an envelope number: its own levels
        jr      c, os_env
        ld      a, #15
os_env:
        ld      (snd_blk + 1), a
        ld      (snd_blk + 2), a
        xor     a
        jr      os_vol0
os_vol:
        neg
        and     #0x0F
os_vol0:
        ld      (snd_blk + 6), a
        ld      a, 4(ix)        ; pitch
        inc     c
        dec     c
        jr      nz, os_pitch
        and     #3              ; noise: a period from the low bits
        inc     a
        add     a, a
        add     a, a
        add     a, a
        ld      (snd_blk + 5), a
        jr      os_dur
os_pitch:
        call    pitch_period
        ld      (snd_blk + 3), hl
os_dur:
        ld      l, 6(ix)        ; duration in 1/20 s -> 1/100 s
        ld      h, 7(ix)
        bit     7, h
        jr      nz, os_long
        ld      a, h
        or      a
        jr      nz, os_long
        ld      a, l
        cp      #255
        jr      z, os_long
        ld      d, h
        ld      e, l
        add     hl, hl
        add     hl, hl
        add     hl, de
        jr      os_set
os_long:
        ld      hl, #0x7FFF
os_set:
        ld      (snd_blk + 7), hl
os_retry:
        ld      hl, #snd_blk
        call    SOUND_QUEUE
        ret     c
        ld      a, #ESC_KEY     ; queue full: wait, unless ESC is pressed
        call    KM_TEST_KEY
        jp      nz, set_esc
        call    wait_cs
        jr      os_retry

; HL = tone period for pitch A: period_tab[A mod 48] >> (A div 48)
pitch_period:
        ld      b, #0
pp_div:
        cp      #48
        jr      c, pp_have
        sub     #48
        inc     b
        jr      pp_div
pp_have:
        ld      e, a
        ld      d, #0
        ld      hl, #period_tab
        add     hl, de
        add     hl, de
        ld      a, (hl)
        inc     hl
        ld      h, (hl)
        ld      l, a
        ld      a, b
        or      a
        ret     z
pp_shift:
        srl     h
        rr      l
        djnz    pp_shift
        ret
; periods (62.5 kHz / f) for pitches 0..47, f = 440 * 2^((p - 89) / 48)
period_tab:
        .dw     514, 506, 499, 492, 485, 478, 471, 464
        .dw     458, 451, 445, 438, 432, 426, 420, 414
        .dw     408, 402, 396, 390, 385, 379, 374, 368
        .dw     363, 358, 353, 348, 343, 338, 333, 328
        .dw     324, 319, 314, 310, 305, 301, 297, 292
        .dw     288, 284, 280, 276, 272, 268, 264, 261

; ENVELOPE N, T, PI1, PI2, PI3, PN1, PN2, PN3, AA, AD, AS, AR, ALA, ALD
; becomes CPC amplitude envelope N (attack to ALA, decay to ALD, then the
; sustain slope; the release is not available) and tone envelope N (three
; sections, a quarter semitone taken as 4 period units). Levels 0..126 are
; volumes 0..15.
ow_envelope:
        ld      a, 0(ix)
        and     #0x0F
        jr      nz, oe_num
        ld      a, #15
oe_num:
        ld      (t_tmp), a
        ld      a, 1(ix)
        and     #0x7F
        jr      nz, oe_t
        inc     a
oe_t:
        ld      (t_tmp + 1), a  ; T: centiseconds per step
        ; amplitude: up to 3 sections of (count, step, pause)
        ld      hl, #env_blk
        ld      b, #16
oe_clr:
        ld      (hl), #0
        inc     hl
        djnz    oe_clr
        ld      iy, #env_blk + 1
        ld      c, #0           ; sections
        ld      e, #0           ; current volume
        ld      a, 12(ix)       ; attack to ALA at AA per step
        ld      d, 8(ix)
        call    oe_section
        ld      a, 13(ix)       ; decay to ALD at AD per step
        ld      d, 9(ix)
        call    oe_section
        ld      a, 10(ix)       ; sustain: towards 0 (AS < 0) or held
        bit     7, a
        jr      z, oe_amp_done
        ld      d, a
        xor     a
        call    oe_section
oe_amp_done:
        ld      a, c
        ld      (env_blk), a
        ld      a, (t_tmp)
        ld      hl, #env_blk
        call    SOUND_AMPL_ENV
        ; tone: three sections of PN steps of -4 * PI period units, T each
        ld      hl, #env_blk
        ld      b, #16
oe_clr2:
        ld      (hl), #0
        inc     hl
        djnz    oe_clr2
        ld      hl, #env_blk + 1
        ld      c, #0
        ld      b, #3
        push    ix
oe_tone:
        ld      a, 5(ix)        ; PN
        or      a
        jr      z, oe_tnext
        ld      (hl), a
        inc     hl
        ld      a, 2(ix)        ; PI
        add     a, a
        add     a, a
        neg
        ld      (hl), a
        inc     hl
        ld      a, (t_tmp + 1)
        ld      (hl), a
        inc     hl
        inc     c
oe_tnext:
        inc     ix
        djnz    oe_tone
        pop     ix
        ld      a, c
        ld      (env_blk), a
        ld      a, (t_tmp)
        ld      hl, #env_blk
        jp      SOUND_TONE_ENV

; one amplitude section from volume E towards level A (0..126) in BBC steps
; of D per T; writes count, +/-1, pause at IY and counts it in C.
oe_section:
        srl     a
        srl     a
        srl     a               ; target volume 0..15
        cp      #16
        jr      c, oes_t
        ld      a, #15
oes_t:
        sub     e               ; A = volume change
        ret     z
        ld      b, a
        ld      a, d
        or      a
        ret     z               ; no rate: the level does not change
        ld      a, b
        add     a, e
        ld      e, a            ; new current volume
        ld      a, b
        ld      b, #1
        bit     7, a
        jr      z, oes_pos
        neg
        ld      b, #0xFF
oes_pos:
        ld      0(iy), a        ; count of 1-volume steps
        ld      1(iy), b
        push    bc              ; pause per step = T * 8 / |D|
        push    de
        ld      a, d
        bit     7, a
        jr      z, oes_d
        neg
oes_d:
        ld      c, a
        ld      a, (t_tmp + 1)
        ld      l, a
        ld      h, #0
        add     hl, hl
        add     hl, hl
        add     hl, hl
        call    div16_8
        ld      a, h
        or      a
        jr      z, oes_p
        ld      l, #255
oes_p:
        ld      a, l
        or      a
        jr      nz, oes_p1
        inc     a
oes_p1:
        ld      2(iy), a
        pop     de
        pop     bc
        inc     iy
        inc     iy
        inc     iy
        inc     c
        ret

; HL = HL / C (C > 0)
div16_8:
        xor     a
        ld      b, #16
d168:
        add     hl, hl
        rla
        cp      c
        jr      c, d168n
        sub     c
        inc     l
d168n:
        djnz    d168
        ret

; ---- OSCLI: HL = command text after the '*' -----------------------------------------
oscli:
        ld      a, (hl)
        cp      #32
        jr      z, oc_skip
        cp      #'*'
        jr      nz, oc_word
oc_skip:
        inc     hl
        jr      oscli
oc_word:
        cp      #CR
        ret     z
        ld      de, #cli_table
oc_try:
        ld      a, (de)
        or      a
        jp      z, bad_command
        push    hl
oc_cmp:
        ld      a, (de)
        and     #0x7F
        ld      c, a
        ld      a, (hl)
        cp      #'a'
        jr      c, oc_up
        sub     #32
oc_up:
        cp      c
        jr      nz, oc_next
        ld      a, (de)
        inc     de
        inc     hl
        bit     7, a
        jr      z, oc_cmp
        ex      de, hl          ; matched: (HL) = handler, DE = arguments
        ld      a, (hl)
        inc     hl
        ld      h, (hl)
        ld      l, a
        pop     af              ; drop the saved start
        ex      de, hl
        push    de
        ret                     ; jump to the handler with HL = arguments
oc_next:
        pop     hl
oc_skipname:
        ld      a, (de)
        inc     de
        bit     7, a
        jr      z, oc_skipname
        inc     de
        inc     de
        jr      oc_try

        .macro  CMD name, last, handler
        .ascii  name
        .db     last + 0x80
        .dw     handler
        .endm
cli_table:
        CMD     "CA", 'T', cli_cat
        CMD     "F", 'X', cli_fx
        CMD     "HEL", 'P', cli_help
        CMD     "KE", 'Y', cli_nop
        CMD     "T", 'V', cli_nop
        CMD     "ES", 'C', cli_nop
        CMD     "OP", 'T', cli_nop
        CMD     "SPOO", 'L', cli_nop
        CMD     "REFRES", 'H', cli_nop
        CMD     "FON", 'T', cli_nop
        CMD     "MARGIN", 'S', cli_nop
        CMD     "HE", 'X', cli_nop
        CMD     "LOC", 'K', cli_nop
        CMD     "QUIE", 'T', cli_nop
        CMD     "FLOA", 'T', cli_nop   ; BBC BASIC for SDL: 64-bit floats (40 here)
        CMD     "TEMP", 'O', cli_nop
        CMD     "", '|', cli_nop        ; a comment
        CMD     "", '.', cli_cat
        .db     0
cli_nop:
        ret

cli_help:
        ld      hl, #m_help
cl_print:
        ld      a, (hl)
        or      a
        ret     z
        call    R1_WRCH
        inc     hl
        jr      cl_print
m_help:
        .db     CR, LF
        .ascii  "CrispBASIC CPC (BBCZ80 on CPC firmware)"
        .db     CR, LF, 0

; *FX a[,x[,y]]
cli_fx:
        call    num_arg
        push    de
        call    num_arg
        push    de
        call    num_arg
        pop     bc              ; X
        ld      h, e            ; Y
        ld      l, c
        pop     de
        ld      a, e
        jp      osbyte
; DE = next decimal number at HL (0 if none), past a comma
num_arg:
        ld      de, #0
na_skip:
        ld      a, (hl)
        cp      #32
        jr      z, na_next
        cp      #','
        jr      nz, na_dig
na_next:
        inc     hl
        jr      na_skip
na_dig:
        ld      a, (hl)
        sub     #'0'
        ret     c
        cp      #10
        ret     nc
        push    hl
        ld      h, d
        ld      l, e
        add     hl, hl
        add     hl, hl
        add     hl, de
        add     hl, hl
        ld      e, a
        ld      d, #0
        add     hl, de
        ex      de, hl
        pop     hl
        inc     hl
        jr      na_dig

; ---- files, served by the emulator host ---------------------------------------
; The request block at host_blk is a doorbell: status 0xFE means pending. A
; host (Brickwright) checks it between frames, serves the request and writes
; the status; without a host the wait times out (about a second) as 0xFF.
; A = op, HL = name (CR-terminated), DE = address, BC = length.
; Returns A = status: 0 done, 1 not found, 2 no room, 3 failed, 0xFF no host.
host_call:
        ld      (host_blk + 2), hl
        ld      (host_blk + 4), de
        ld      (host_blk + 6), bc
        ld      (host_blk), a
        ld      a, #0xFE
        ld      (host_blk + 1), a
        ld      bc, #0
hc_wait:
        ld      a, (host_blk + 1)
        cp      #0xFE
        ret     nz
        dec     bc
        ld      a, b
        or      c
        jr      nz, hc_wait
        ld      a, #0xFF
        ld      (host_blk + 1), a
        ret

osload:
        ld      a, #OP_LOAD
        call    host_call
        or      a
        jr      z, osload_ok
        cp      #2
        ret     z               ; carry clear: no room
        cp      #1
        jp      nz, no_fs
        ld      a, #214
        ld      hl, #m_notfound
        jp      raise
osload_ok:
        scf
        ret

ossave:
        ld      a, #OP_SAVE
        call    host_call
        or      a
        ret     z
        cp      #0xFF
        jp      z, no_fs
        ld      a, #198
        ld      hl, #m_cantsave
        jp      raise

cli_cat:
        ld      a, #OP_CAT
        ld      de, #CAT_BUF
        ld      bc, #255
        call    host_call
        or      a
        jp      nz, no_fs
        ld      hl, #CAT_BUF
cat_print:
        ld      a, (hl)
        cp      #CR
        jr      z, cat_end
        call    R1_WRCH
        inc     hl
        jr      cat_print
cat_end:
        ld      a, #CR
        call    R1_WRCH
        ld      a, #LF
        jp      R1_WRCH

; ---- CALL / USR &FFxx: IY = address; A, L = X%, H = Y% -------------------------
osvec:
        push    bc
        push    iy
        pop     bc
        ld      b, a
        ld      a, c
        cp      #0xEE
        jr      z, ov_wrch
        cp      #0xE3
        jr      z, ov_asci
        cp      #0xE7
        jr      z, ov_newl
        cp      #0xE0
        jr      z, ov_rdch
        cp      #0xF4
        jr      z, ov_byte
        cp      #0xF1
        jr      z, ov_word
        cp      #0xF7
        jr      z, ov_cli
        ld      a, b
        pop     bc
        ret
ov_byte:
        ld      a, b
        pop     bc
        jp      osbyte
ov_word:
        ld      a, b
        pop     bc
        jp      osword
ov_cli:
        pop     bc
        jp      oscli
ov_rdch:
        pop     bc
        call    rdch
        cp      #ESC            ; carry set after an escape
        scf
        ret     z
        or      a
        ret
ov_asci:
        ld      a, b
        cp      #CR
        jr      z, ov_newl
        pop     bc
        jp      R1_WRCH
ov_newl:
        pop     bc
        ld      a, #LF
        call    R1_WRCH
        ld      a, #CR
        jp      R1_WRCH
ov_wrch:
        ld      a, b
        pop     bc
        jp      R1_WRCH

; ---- the VDU driver ------------------------------------------------------------
; wrch: A = character or VDU byte; preserves every register.
wrch:
        push    af
        push    bc
        push    de
        push    hl
        push    ix
        push    iy
        call    wrch1
        pop     iy
        pop     ix
        pop     hl
        pop     de
        pop     bc
        pop     af
        ret
wrch1:
        ld      c, a
        ld      a, (vq_need)
        or      a
        jr      z, wr_new
        dec     a
        ld      (vq_need), a
        ld      b, a
        ld      a, (vq_pos)
        ld      e, a
        inc     a
        ld      (vq_pos), a
        ld      d, #0
        ld      hl, #vq_buf
        add     hl, de
        ld      (hl), c
        ld      a, b
        or      a
        ret     nz
        jr      vdu_exec
wr_new:
        ld      a, (vflags)
        bit     1, a
        jr      z, wr_on
        ld      a, c            ; VDU 21: everything is ignored until VDU 6
        cp      #6
        ret     nz
        ld      hl, #vflags
        res     1, (hl)
        ret
wr_on:
        ld      a, c
        cp      #32
        jp      nc, TXT_OUTPUT  ; printable (127 is delete, as on the BBC)
        ld      (vq_cmd), a
        ld      e, a
        ld      d, #0
        ld      hl, #vdu_params
        add     hl, de
        ld      a, (hl)
        or      a
        jr      z, vdu_exec
        ld      (vq_need), a
        xor     a
        ld      (vq_pos), a
        ret
vdu_exec:
        ld      a, (vq_cmd)
        add     a, a
        ld      e, a
        ld      d, #0
        ld      hl, #vdu_table
        add     hl, de
        ld      a, (hl)
        inc     hl
        ld      h, (hl)
        ld      l, a
        jp      (hl)

vdu_params:
        .db     0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0
        .db     0, 1, 2, 5, 0, 0, 1, 9, 8, 5, 0, 0, 4, 4, 0, 2
vdu_table:
        .dw     v_nop, v_nop, v_nop, v_nop, v_4, v_5, v_nop, v_pass
        .dw     v_pass, v_pass, v_pass, v_pass, v_12, v_pass, v_nop, v_nop
        .dw     v_16, v_17, v_18, v_19, v_20, v_21, v_22, v_23
        .dw     v_nop, v_25, v_26, v_nop, v_28, v_29, v_pass, v_31

v_pass:
        ld      a, (vq_cmd)     ; 7, 8-11, 13, 30 mean the same on the CPC
        jp      TXT_OUTPUT
v_nop:
        ret
v_4:
        ld      hl, #vflags
        res     0, (hl)
        ret
v_5:                            ; text at the graphics cursor: not available,
        ld      hl, #vflags     ; text stays at the text cursor
        set     0, (hl)
        ret
v_21:
        ld      hl, #vflags
        set     1, (hl)
        ret
v_12:
        jp      TXT_CLEAR_WIN

; VDU 16 (CLG): clear the screen in the graphics background colour; the text
; window, cursor and paper are kept.
v_16:
        call    TXT_GET_CURSOR
        push    hl
        call    TXT_GET_WINDOW
        push    hl
        push    de
        call    TXT_GET_PAPER
        push    af
        ld      a, (gbg)
        call    TXT_SET_PAPER
        call    full_window
        call    TXT_CLEAR_WIN
        pop     af
        call    TXT_SET_PAPER
        pop     de
        pop     hl
        call    TXT_WIN_ENABLE
        pop     hl
        jp      TXT_SET_CURSOR

full_window:
        ld      a, (ncols)
        ld      d, a
        ld      hl, #0
        ld      e, #24
        jp      TXT_WIN_ENABLE

; VDU 17, c: text colour (128 + c: background)
v_17:
        ld      a, (cmask)
        ld      b, a
        ld      a, (vq_buf)
        ld      c, a
        and     b
        bit     7, c
        jp      z, TXT_SET_PEN
        jp      TXT_SET_PAPER

; VDU 18, k, c: graphics colour (plot modes other than 0 are not available)
v_18:
        ld      a, (cmask)
        ld      b, a
        ld      a, (vq_buf + 1)
        bit     7, a
        jr      nz, v18_bg
        and     b
        ld      (gfg), a
        jp      GRA_SET_PEN
v18_bg:
        and     b
        ld      (gbg), a
        ret

; VDU 19, l, p, r, g, b: logical colour l shows physical colour p (0..15)
; or, with p = 16 (or 255), the colour r, g, b.
v_19:
        ld      a, (vq_buf + 1)
        cp      #16
        jr      c, v19_phys
        ld      hl, #vq_buf + 2
        ld      a, (hl)         ; red
        call    level3
        ld      c, a
        add     a, a
        add     a, c
        ld      c, a            ; 3R
        inc     hl
        ld      a, (hl)         ; green
        call    level3
        ld      b, a
        add     a, a
        add     a, a
        add     a, a
        add     a, b            ; 9G
        add     a, c
        ld      c, a
        inc     hl
        ld      a, (hl)         ; blue
        call    level3
        add     a, c
        ld      b, a
        ld      c, a
        jr      v19_set
v19_phys:
        ld      e, a
        ld      d, #0
        ld      hl, #bbc_inks
        add     hl, de
        add     hl, de
        ld      b, (hl)
        inc     hl
        ld      c, (hl)
v19_set:
        ld      a, (cmask)
        ld      e, a
        ld      a, (vq_buf)
        and     e
        jp      SCR_SET_INK
level3:                         ; 0..255 -> 0, 1, 2
        cp      #85
        jr      c, l3_0
        cp      #170
        ld      a, #1
        ret     c
        inc     a
        ret
l3_0:
        xor     a
        ret

; CPC firmware colours for the BBC physical colours 0..15 (8..15 flash
; between two colours on the BBC; the CPC shows the first)
bbc_inks:
        .db     0, 0, 6, 6, 18, 18, 24, 24, 1, 1, 8, 8, 20, 20, 26, 26
        .db     0, 26, 6, 20, 18, 8, 24, 1, 1, 24, 8, 18, 20, 6, 26, 0

; VDU 20: default colours and palette
v_20:
        call    default_palette
        ld      a, (cmask)
        cp      #7
        jr      c, v20_fg
        ld      a, #7
v20_fg:
        ld      (gfg), a
        push    af
        call    TXT_SET_PEN
        pop     af
        call    GRA_SET_PEN
        xor     a
        ld      (gbg), a
        jp      TXT_SET_PAPER

default_palette:
        ld      a, (cmask)
        ld      hl, #pal2
        cp      #1
        jr      z, dp_set
        ld      hl, #pal4
        cp      #3
        jr      z, dp_set
        ld      hl, #bbc_inks
dp_set:
        inc     a
        ld      e, a            ; inks to set
        xor     a
dp_loop:
        ld      b, (hl)
        inc     hl
        ld      c, (hl)
        inc     hl
        push    af
        push    hl
        push    de
        call    SCR_SET_INK
        pop     de
        pop     hl
        pop     af
        inc     a
        cp      e
        jr      nz, dp_loop
        ld      bc, #0
        jp      SCR_SET_BORDER
pal2:
        .db     0, 0, 26, 26
pal4:
        .db     0, 0, 6, 6, 24, 24, 26, 26

; VDU 22, n: MODE. BBC (and BBC BASIC for SDL) modes go to the CPC mode with
; the nearest text width: 80 or more columns -> 2, 40.. -> 1, 20 -> 0.
v_22:
        ld      a, (vq_buf)
        and     #0x7F
        ld      (bbc_mode), a
        cp      #34
        jr      c, v22_tab
        ld      a, #1
        jr      set_cpc_mode
v22_tab:
        ld      e, a
        ld      d, #0
        ld      hl, #mode_map
        add     hl, de
        ld      a, (hl)
; A = CPC mode: set it, BBC default colours, windows, origin and cursors
set_cpc_mode:
        push    af
        call    SCR_SET_MODE
        pop     af
        ld      hl, #mode_info
        ld      e, a
        ld      d, #0
        add     hl, de
        add     hl, de
        ld      a, (hl)
        ld      (cmask), a
        inc     hl
        ld      a, (hl)
        ld      (ncols), a
        ld      hl, #org_x      ; origin and graphics cursors to 0
        ld      b, #16
scm_clr:
        ld      (hl), #0
        inc     hl
        djnz    scm_clr
        xor     a
        ld      (vflags), a
        call    v_20
        jp      TXT_CLEAR_WIN
mode_map:
        .db     2, 1, 0, 2, 1, 0, 1, 1, 2, 1, 2, 1, 2, 1, 2, 2
        .db     2, 1, 2, 1, 2, 1, 2, 1, 2, 1, 2, 2, 2, 2, 2, 2
        .db     2, 1
mode_info:                      ; colour mask, columns - 1
        .db     15, 19, 3, 39, 1, 79

; VDU 23, n, ...: 23,1 cursor; 23,22 (BBC BASIC for SDL window) picks a mode
; by its width in characters; character definitions are not available.
v_23:
        ld      a, (vq_buf)
        cp      #1
        jr      z, v23_cursor
        cp      #22
        ret     nz
        ld      hl, (vq_buf + 1)   ; width in pixels / character width
        ld      a, (vq_buf + 5)
        or      a
        ret     z
        ld      c, a
        call    div16_8
        ld      a, h
        or      a
        jr      nz, v23_80
        ld      a, l
        cp      #80
        jr      nc, v23_80
        cp      #40
        ld      a, #1
        jr      nc, v23_set
        dec     a
        jr      v23_set
v23_80:
        ld      a, #2
v23_set:
        push    af
        ld      b, a            ; a BBC mode for MODE: 2 - CPC mode
        ld      a, #2
        sub     b
        ld      (bbc_mode), a
        pop     af
        jp      set_cpc_mode
v23_cursor:
        ld      a, (vq_buf + 1)
        or      a
        jp      z, TXT_CUR_DISABLE
        jp      TXT_CUR_ENABLE

; VDU 26: whole-screen windows, origin 0
v_26:
        ld      hl, #0
        ld      (org_x), hl
        ld      (org_y), hl
        jp      full_window

; VDU 28, left, bottom, right, top: text window
v_28:
        ld      a, (vq_buf + 1)
        call    scale_row
        ld      (vq_buf + 1), a
        ld      a, (vq_buf + 3)
        call    scale_row
        ld      (vq_buf + 3), a
        ld      hl, (vq_buf)    ; L = left, H = bottom
        ld      de, (vq_buf + 2)    ; E = right, D = top
        ld      a, (ncols)
        cp      e
        ret     c
        ld      a, e
        cp      l
        ret     c
        ld      a, h
        cp      #25
        ret     nc
        cp      d
        ret     c
        ld      a, h            ; bottom
        ld      h, l            ; H = left
        ld      l, d            ; L = top
        ld      d, e            ; D = right
        ld      e, a            ; E = bottom
        jp      TXT_WIN_ENABLE

; VDU 29, x; y;: graphics origin
v_29:
        ld      hl, (vq_buf)
        ld      (org_x), hl
        ld      hl, (vq_buf + 2)
        ld      (org_y), hl
        ret

; VDU 31, x, y: text cursor. The CPC has 25 rows; a BBC mode with more
; (32 in MODE 0, 1, 2, 4, 5) has its rows spread over them.
v_31:
        ld      a, (vq_buf + 1)
        call    scale_row
        inc     a
        ld      l, a
        ld      a, (vq_buf)
        inc     a
        ld      h, a
        jp      TXT_SET_CURSOR

; A = BBC text row -> CPC row (row * 25 / rows of the BBC mode)
scale_row:
        push    bc
        push    de
        push    hl
        ld      c, a
        ld      a, (bbc_mode)
        cp      #34
        jr      nc, sr_same
        ld      e, a
        ld      d, #0
        ld      hl, #mode_rows
        add     hl, de
        ld      a, (hl)
        cp      #26
        jr      c, sr_same
        ld      b, a            ; rows
        ld      l, c
        ld      h, #0
        add     hl, hl
        add     hl, hl
        add     hl, hl
        ld      d, h
        ld      e, l
        add     hl, hl
        add     hl, de          ; * 24
        ld      e, c
        ld      d, #0
        add     hl, de          ; * 25
        ld      c, b
        call    div16_8
        ld      a, l
        jr      sr_done
sr_same:
        ld      a, c
sr_done:
        pop     hl
        pop     de
        pop     bc
        ret
mode_rows:                      ; text rows of the BBC and BBC BASIC for SDL modes
        .db     32, 32, 32, 25, 32, 32, 25, 25, 32, 32, 36, 36, 48, 48, 64, 64
        .db     25, 25, 30, 30, 30, 30, 48, 48, 54, 54, 60, 60, 54, 54, 75, 75
        .db     25, 25

; ---- graphics ---------------------------------------------------------------------
; BBC units (1280 x 1024) -> CPC user coordinates (640 x 400)
to_cx:                          ; HL = HL / 2 (signed)
        sra     h
        rr      l
        ret
to_cy:                          ; HL = HL * 25 / 64 (signed, 24-bit product)
        ld      a, h
        add     a, a
        sbc     a, a
        ld      c, a            ; C:HL = y
        ld      (t_tmp), hl
        ld      b, c            ; B:(t_tmp) = y
        add     hl, hl
        rl      c
        add     hl, hl
        rl      c
        add     hl, hl
        rl      c               ; 8y
        ld      d, h
        ld      e, l
        ld      a, c            ; A:DE = 8y
        add     hl, hl
        rl      c               ; C:HL = 16y
        add     hl, de
        adc     a, c
        ld      c, a            ; C:HL = 24y
        ld      de, (t_tmp)
        add     hl, de
        ld      a, c
        adc     a, b            ; A:HL = 25y
        ld      b, #6
tcy_shift:
        sra     a
        rr      h
        rr      l
        djnz    tcy_shift
        ret

; VDU 25, k, x; y;: PLOT
v_25:
        ld      hl, (vq_buf + 1)    ; x
        ld      de, (vq_buf + 3)    ; y
        ld      a, (vq_buf)
        bit     2, a
        jr      nz, v25_abs
        ld      bc, (cur_x)     ; relative to the graphics cursor
        add     hl, bc
        ex      de, hl
        ld      bc, (cur_y)
        add     hl, bc
        ex      de, hl
        jr      v25_have
v25_abs:
        ld      bc, (org_x)
        add     hl, bc
        ex      de, hl
        ld      bc, (org_y)
        add     hl, bc
        ex      de, hl
v25_have:
        push    hl
        push    de
        ld      hl, #prv_x      ; pr2 <- prv <- cur
        ld      de, #pr2_x
        ld      bc, #4
        ldir
        ld      hl, #cur_x
        ld      de, #prv_x
        ld      bc, #4
        ldir
        pop     de
        pop     hl
        ld      (cur_x), hl
        ld      (cur_y), de
        ld      a, (vq_buf)
        and     #3
        ret     z               ; a move
        cp      #3
        ld      a, (gbg)
        jr      z, v25_pen
        ld      a, (gfg)
v25_pen:
        ld      (dpen), a
        call    GRA_SET_PEN
        call    v25_draw
        ld      a, (gfg)
        jp      GRA_SET_PEN
v25_draw:
        ld      a, (vq_buf)
        and     #0xF8
        cp      #64
        jr      c, pl_line
        jr      z, pl_point
        cp      #80
        jp      z, pl_triangle
        cp      #96
        jp      z, pl_rect
        cp      #112
        jp      z, pl_para
        cp      #144
        jp      z, pl_circle
        cp      #152
        jp      z, pl_fcircle
        cp      #192
        jp      z, pl_ellipse
        cp      #200
        jp      z, pl_fellipse
        cp      #72             ; 72..79 and the fills: the point itself
        jr      z, pl_point
        ret

; DE, HL = CPC x, y of a point in BBC units at (IX)
cpc_point:
        ld      l, 0(ix)
        ld      h, 1(ix)
        call    to_cx
        push    hl
        ld      l, 2(ix)
        ld      h, 3(ix)
        call    to_cy
        pop     de
        ret

pl_point:
        ld      ix, #cur_x
        call    cpc_point
        jp      GRA_PLOT_ABS

pl_line:
        ld      ix, #prv_x
        call    cpc_point
        ld      (t_x0), de
        ld      (t_y0), hl
        ld      ix, #cur_x
        call    cpc_point
        ld      bc, (t_y0)      ; on one row: the fast span
        or      a
        sbc     hl, bc
        jr      nz, pl_slant
        ld      hl, (t_x0)
        jp      hline
pl_slant:
        add     hl, bc
        ld      (t_x1), de
        ld      (t_y1), hl
        ; both ends on the screen: our own line; else the firmware's
        call    on_screen
        jr      c, pl_fw
        ld      de, (t_x0)
        ld      hl, (t_y0)
        call    on_screen
        jp      nc, fast_line
pl_fw:
        ld      de, (t_x0)
        ld      hl, (t_y0)
        call    GRA_MOVE_ABS
        ld      de, (t_x1)
        ld      hl, (t_y1)
        jp      GRA_LINE_ABS

; carry set unless 0 <= DE <= 639 and 0 <= HL <= 399
on_screen:
        bit     7, d
        scf
        ret     nz
        bit     7, h
        scf
        ret     nz
        push    hl
        ld      hl, #639
        or      a
        sbc     hl, de
        pop     hl
        ret     c
        push    de
        ex      de, hl
        ld      hl, #399
        or      a
        sbc     hl, de
        ex      de, hl
        pop     de
        ret

; Bresenham line in screen pixels from (t_x0, t_y0) to (t_x1, t_y1) (CPC
; user coordinates, both on the screen) in the pen at dpen. Each pixel is
; set by plot_ram, a RAM routine that maps the upper ROM out for the
; read-modify-write of its screen byte.
l_x     = SCRAP + 0
l_r     = SCRAP + 2
l_x1    = SCRAP + 4
l_r1    = SCRAP + 6
l_dx    = SCRAP + 8
l_dy    = SCRAP + 10
l_err   = SCRAP + 12
l_sx    = SCRAP + 14
l_sy    = SCRAP + 15
l_shift = SCRAP + 16            ; user x -> pixel: 2, 1, 0 (modes 0, 1, 2)
l_ga    = SCRAP + 17            ; gate array: mode, upper ROM on, lower off
l_pen   = SCRAP + 18
fast_line:
        call    pen_byte
        ld      a, c
        ld      (l_pen), a
        call    SCR_GET_MODE
        ld      b, a
        or      #0x84           ; a foreground ROM's state: lower ROM off
        ld      (l_ga), a
        ld      a, #2
        sub     b
        ld      (l_shift), a
        ld      hl, (t_x0)
        ld      de, (t_y0)
        call    to_pixel
        ld      (l_x), hl
        ld      (l_r), de
        ld      hl, (t_x1)
        ld      de, (t_y1)
        call    to_pixel
        ld      (l_x1), hl
        ld      (l_r1), de
        ; dx = |x1 - x0|, sx
        ld      de, (l_x)
        or      a
        sbc     hl, de
        ld      a, #1
        jr      nc, fl_sx
        call    neg_hl
        ld      a, #0xFF
fl_sx:
        ld      (l_sx), a
        ld      (l_dx), hl
        ; dy = -|r1 - r0|, sy
        ld      hl, (l_r1)
        ld      de, (l_r)
        or      a
        sbc     hl, de
        ld      a, #1
        jr      nc, fl_sy
        call    neg_hl
        ld      a, #0xFF
fl_sy:
        ld      (l_sy), a
        call    neg_hl
        ld      (l_dy), hl      ; dy <= 0
        ld      de, (l_dx)
        add     hl, de
        ld      (l_err), hl     ; err = dx + dy
fl_loop:
        call    fl_plot
        ld      hl, (l_x)
        ld      de, (l_x1)
        or      a
        sbc     hl, de
        jr      nz, fl_step
        ld      hl, (l_r)
        ld      de, (l_r1)
        or      a
        sbc     hl, de
        ret     z
fl_step:
        ld      hl, (l_err)
        add     hl, hl          ; e2
        push    hl
        ld      de, (l_dy)
        call    cmp_hl_de       ; e2 >= dy: step in x
        jr      c, fl_noxs
        ld      hl, (l_err)
        add     hl, de
        ld      (l_err), hl
        ld      a, (l_sx)
        ld      e, a
        rla
        sbc     a, a
        ld      d, a
        ld      hl, (l_x)
        add     hl, de
        ld      (l_x), hl
fl_noxs:
        pop     hl
        ld      de, (l_dx)
        call    cmp_hl_de       ; e2 <= dx: step in y
        jr      z, fl_ys
        jr      nc, fl_loop
fl_ys:
        ld      hl, (l_err)
        add     hl, de
        ld      (l_err), hl
        ld      a, (l_sy)
        ld      e, a
        rla
        sbc     a, a
        ld      d, a
        ld      hl, (l_r)
        add     hl, de
        ld      (l_r), hl
        jr      fl_loop

; HL = user x, DE = user y -> HL = pixel column, DE = screen row
to_pixel:
        ld      a, (l_shift)
        or      a
        jr      z, tp_y
tp_x:
        srl     h
        rr      l
        dec     a
        jr      nz, tp_x
tp_y:
        srl     d
        rr      e
        ld      a, #199
        sub     e
        ld      e, a
        ld      d, #0
        ret

neg_hl:
        xor     a
        sub     l
        ld      l, a
        sbc     a, a
        sub     h
        ld      h, a
        ret

; set pixel (l_x, l_r)
fl_plot:
        ld      a, (l_r)
        ld      b, a
        and     #7
        add     a, a
        add     a, a
        add     a, a
        or      #0xC0
        ld      d, a            ; high byte of the line's 2 KiB block
        ld      a, b
        rrca
        rrca
        rrca
        and     #0x1F
        ld      l, a
        ld      h, #0
        add     hl, hl
        add     hl, hl
        add     hl, hl
        add     hl, hl
        ld      b, h
        ld      c, l
        add     hl, hl
        add     hl, hl
        add     hl, bc          ; (row >> 3) * 80
        push    hl
        ld      hl, (l_x)       ; byte column and mask by mode
        ld      a, (l_shift)
        cp      #2
        jr      z, fp_m0
        dec     a
        jr      z, fp_m1
        ld      a, l            ; mode 2: 8 pixels
        and     #7
        ld      b, #0x80
        call    shr3
        jr      fp_shift
fp_m1:
        ld      a, l
        and     #3
        ld      b, #0x88
        srl     h
        rr      l
        srl     h
        rr      l
        jr      fp_shift
fp_m0:
        ld      a, l
        and     #1
        ld      b, #0xAA
        srl     h
        rr      l
fp_shift:
        or      a
        jr      z, fp_mask
fp_m:
        srl     b
        dec     a
        jr      nz, fp_m
fp_mask:
        pop     de              ; (row >> 3) * 80
        add     hl, de
        ld      a, (l_r)
        and     #7
        add     a, a
        add     a, a
        add     a, a
        or      #0xC0
        add     a, h
        ld      h, a
        ld      a, (l_pen)
        ld      c, a
        ld      a, (l_ga)
        ld      e, a
        jp      PLOT_RAM


; triangle pr2, prv, cur
pl_triangle:
        ld      ix, #pr2_x
        call    cpc_point
        ld      (t_x0), de
        ld      (t_y0), hl
        ld      ix, #prv_x
        call    cpc_point
        ld      (t_x1), de
        ld      (t_y1), hl
        ld      ix, #cur_x
        call    cpc_point
        ld      (t_x2), de
        ld      (t_y2), hl
        jp      fill_triangle

; parallelogram pr2, prv, cur and pr2 + cur - prv
pl_para:
        call    pl_triangle
        ld      hl, (pr2_x)
        ld      de, (cur_x)
        add     hl, de
        ld      de, (prv_x)
        or      a
        sbc     hl, de
        call    to_cx
        ld      (t_x1), hl
        ld      hl, (pr2_y)
        ld      de, (cur_y)
        add     hl, de
        ld      de, (prv_y)
        or      a
        sbc     hl, de
        call    to_cy
        ld      (t_y1), hl
        ld      ix, #pr2_x
        call    cpc_point
        ld      (t_x0), de
        ld      (t_y0), hl
        ld      ix, #cur_x
        call    cpc_point
        ld      (t_x2), de
        ld      (t_y2), hl
        jp      fill_triangle

; rectangle with corners prv and cur
pl_rect:
        ld      ix, #prv_x
        call    cpc_point
        ld      (t_x0), de
        ld      (t_y0), hl
        ld      ix, #cur_x
        call    cpc_point
        ld      (t_x1), de      ; t_x0..t_x1 on rows t_y0..HL
        ex      de, hl          ; DE = y1
        ld      hl, (t_y0)
        call    sort_hl_de      ; HL <= DE
        ld      (t_y), hl
        ld      (t_y1), de
pr_row:
        ld      hl, (t_x0)
        ld      de, (t_x1)
        ld      bc, (t_y)
        call    hline
        ld      hl, (t_y)
        inc     hl
        inc     hl
        ld      (t_y), hl
        ld      de, (t_y1)
        call    cmp_hl_de       ; signed: carry if HL < DE
        jr      c, pr_row
        ret     nz
        jr      pr_row          ; HL = DE: the last row too

; HL, DE signed: set carry if HL < DE, Z if equal
cmp_hl_de:
        push    hl
        or      a
        sbc     hl, de
        jr      z, chd_eq
        ld      a, h
        pop     hl
        jp      pe, chd_ov      ; overflow: the sign is reversed
        rla                     ; carry = sign of HL - DE
        ret
chd_ov:
        rla
        ccf
        ret
chd_eq:
        pop     hl
        ret

; HL, DE signed -> HL = min, DE = max
sort_hl_de:
        call    cmp_hl_de
        ret     c
        ret     z
        ex      de, hl
        ret

; horizontal line from x HL to x DE on row BC (CPC user coordinates) in
; the pen at dpen. The whole screen bytes between the ends are written
; directly (in every mode a byte covers 8 user x units); the ends, and short
; lines, go through GRA LINE ABSOLUTE.
h_x0    = SCRAP + 16
h_x1    = SCRAP + 18
h_y     = SCRAP + 20
hline:
        bit     7, b            ; rows 0..399 only
        ret     nz
        push    hl
        ld      hl, #399
        or      a
        sbc     hl, bc
        pop     hl
        ret     c
        call    sort_hl_de      ; HL <= DE
        bit     7, d
        ret     nz              ; all left of the screen
        bit     7, h
        jr      z, hl_left
        ld      hl, #0
hl_left:
        push    hl
        ld      hl, #639
        or      a
        sbc     hl, de
        pop     hl
        jr      nc, hl_right
        ld      de, #639
hl_right:
        push    de
        ex      de, hl
        ld      hl, #639
        or      a
        sbc     hl, de          ; x0 > 639: nothing
        ex      de, hl
        pop     de
        ret     c
        ld      (h_x0), hl
        ld      (h_x1), de
        ld      (h_y), bc
        ; byte columns x0 >> 3 and x1 >> 3
        call    shr3            ; HL = x0 >> 3
        push    hl
        ex      de, hl
        call    shr3
        ex      de, hl          ; DE = x1 >> 3
        pop     hl
        push    hl
        push    de
        ex      de, hl
        or      a
        sbc     hl, de          ; bytes apart
        ld      a, h
        or      a
        jr      nz, hl_fast
        ld      a, l
        cp      #2
        jr      nc, hl_fast
        pop     de
        pop     hl
        ld      hl, (h_x0)      ; short: the firmware draws it all
        ld      de, (h_x1)
        jr      hl_fw
hl_fast:
        ; ends through the firmware
        pop     de              ; x1 byte column
        pop     hl              ; x0 byte column
        push    hl
        push    de
        add     hl, hl
        add     hl, hl
        add     hl, hl
        ld      de, #7
        add     hl, de          ; last x of the first byte
        ex      de, hl
        ld      hl, (h_x0)
        call    hl_fw
        pop     hl              ; x1 byte column
        push    hl
        add     hl, hl
        add     hl, hl
        add     hl, hl          ; first x of the last byte
        ld      de, (h_x1)
        call    hl_fw
        ; the bytes between: from column x0b + 1, x1b - x0b - 1 of them
        pop     de
        pop     hl
        inc     hl
        ex      de, hl
        or      a
        sbc     hl, de          ; count
        ld      b, l
        push    bc
        push    de              ; first column
        call    pen_byte        ; C = byte for the pen
        ld      a, (h_y)        ; screen row 199 - y / 2
        ld      h, a
        ld      a, (h_y + 1)
        rra
        ld      a, h
        rra
        cpl
        add     a, #200         ; 199 - (y >> 1)
        ld      b, a
        and     #7
        add     a, a
        add     a, a
        add     a, a            ; (row & 7) * 8 -> * &800 as the high byte
        ld      (h_y), a
        ld      a, b
        rrca
        rrca
        rrca
        and     #0x1F           ; row >> 3
        ld      l, a
        ld      h, #0
        add     hl, hl
        add     hl, hl
        add     hl, hl
        add     hl, hl          ; * 16
        ld      d, h
        ld      e, l
        add     hl, hl
        add     hl, hl
        add     hl, de          ; * 80
        pop     de
        add     hl, de          ; + first column
        ld      a, h            ; within the 2 KiB block of the row line
        and     #7
        ld      h, a
        ld      a, (h_y)
        or      #0xC0           ; screen at &C000 (the firmware does not scroll)
        or      h
        ld      h, a
        pop     af              ; A = count (from B)
        ld      b, a
hl_fill:
        ld      (hl), c         ; writes reach RAM under the ROM
        inc     hl
        djnz    hl_fill
        ret
hl_fw:                          ; firmware line from x HL to x DE on row h_y
        push    de
        ex      de, hl
        ld      hl, (h_y)
        call    GRA_MOVE_ABS
        pop     de
        ld      hl, (h_y)
        jp      GRA_LINE_ABS
shr3:
        srl     h
        rr      l
        srl     h
        rr      l
        srl     h
        rr      l
        ret

; C = a screen byte of the pen at dpen in the current mode
pen_byte:
        call    SCR_GET_MODE    ; carry: mode 0, Z: mode 1
        ld      a, (dpen)
        ld      b, a
        jr      c, pb_mode0
        jr      z, pb_mode1
        rra                     ; mode 2: 8 pixels of bit 0
        sbc     a, a
        ld      c, a
        ret
pb_mode1:
        ld      c, #0
        rra
        jr      nc, pb1a
        ld      c, #0xF0
pb1a:
        rra
        ret     nc
        ld      a, c
        or      #0x0F
        ld      c, a
        ret
pb_mode0:                       ; pen bits 0, 1, 2, 3 at bits 7, 3, 5, 1 (and 6, 2, 4, 0)
        ld      c, #0
        bit     0, b
        jr      z, pb0a
        set     7, c
        set     6, c
pb0a:
        bit     1, b
        jr      z, pb0b
        set     3, c
        set     2, c
pb0b:
        bit     2, b
        jr      z, pb0c
        set     5, c
        set     4, c
pb0c:
        bit     3, b
        ret     z
        set     1, c
        set     0, c
        ret

; fill the triangle (t_x0, t_y0), (t_x1, t_y1), (t_x2, t_y2), CPC user units
fill_triangle:
        ; sort the three points by y: bubble the pairs
        ld      ix, #t_x0
        call    ft_swap01
        ld      ix, #t_x1
        call    ft_swap01
        ld      ix, #t_x0
        call    ft_swap01
        ld      hl, (t_y0)
        ld      (t_y), hl
ft_row:
        ; x on the long edge 0-2 and on 0-1 (below y1) or 1-2
        ld      ix, #t_x0
        ld      iy, #t_x2
        call    edge_x
        push    hl
        ld      hl, (t_y)
        ld      de, (t_y1)
        call    cmp_hl_de
        jr      nc, ft_upper
        ld      ix, #t_x0
        ld      iy, #t_x1
        jr      ft_e2
ft_upper:
        ld      ix, #t_x1
        ld      iy, #t_x2
ft_e2:
        call    edge_x
        pop     de
        ld      bc, (t_y)
        call    hline
        ld      hl, (t_y)
        inc     hl
        inc     hl
        ld      (t_y), hl
        ld      de, (t_y2)
        call    cmp_hl_de
        jr      c, ft_row
        ret     nz
        jr      ft_row

; swap points (IX) and (IX + 4) if the first is higher
ft_swap01:
        ld      l, 2(ix)
        ld      h, 3(ix)
        ld      e, 6(ix)
        ld      d, 7(ix)
        call    cmp_hl_de
        ret     c
        ret     z
        ld      b, #4
fs_loop:
        ld      a, 0(ix)
        ld      c, 4(ix)
        ld      4(ix), a
        ld      0(ix), c
        inc     ix
        djnz    fs_loop
        ret

; HL = x of the edge from point (IX) to point (IY) at row t_y:
;   x0 + (x1 - x0) * (y - y0) / (y1 - y0)
edge_x:
        ld      l, 2(iy)
        ld      h, 3(iy)
        ld      e, 2(ix)
        ld      d, 3(ix)
        or      a
        sbc     hl, de          ; dy = y1 - y0 (>= 0)
        jr      nz, ex_slope
        ld      l, 0(ix)        ; flat: x0
        ld      h, 1(ix)
        ret
ex_slope:
        push    hl              ; dy
        ld      hl, (t_y)
        or      a
        sbc     hl, de          ; t = y - y0
        push    hl
        ld      l, 0(iy)
        ld      h, 1(iy)
        ld      e, 0(ix)
        ld      d, 1(ix)
        or      a
        sbc     hl, de          ; dx
        pop     de              ; t
        pop     bc              ; dy
        call    muldiv          ; HL = dx * t / dy
        ld      e, 0(ix)
        ld      d, 1(ix)
        add     hl, de
        ret

; HL = HL * DE / BC: HL signed, DE and BC positive, |HL * DE| < 2^23
muldiv:
        ld      a, h
        push    af              ; the sign
        bit     7, h
        jr      z, md_pos
        xor     a
        sub     l
        ld      l, a
        sbc     a, a
        sub     h
        ld      h, a
md_pos:
        ; A:HL = HL * DE (24 bits)
        push    bc
        ld      b, h
        ld      c, l
        ld      hl, #0
        xor     a
        push    af              ; high byte on the stack
        ld      a, #16
md_mul:
        add     hl, hl
        ex      (sp), hl        ; H = high byte (as AF on the stack: A)
        rl      h
        ex      (sp), hl
        sla     e
        rl      d
        jr      nc, md_skip
        add     hl, bc
        jr      nc, md_skip
        ex      (sp), hl
        inc     h
        ex      (sp), hl
md_skip:
        dec     a
        jr      nz, md_mul
        pop     af              ; A:HL = product
        pop     bc
        ; HL = A:HL / BC
        ld      e, a
        ld      d, #0           ; DE:HL = dividend (24 bits) -> quotient in HL
        push    ix
        ld      ix, #0          ; remainder
        ld      a, #24
        ; shift the 24-bit dividend E:HL left, bits into the remainder
md_div:
        add     hl, hl
        rl      e
        push    af
        add     ix, ix
        jr      nc, md_d1
md_d1:
        pop     af
        jr      nc, md_d2
        inc     ix
md_d2:
        push    hl
        push    ix
        pop     hl
        or      a
        sbc     hl, bc
        jr      c, md_d3
        push    hl
        pop     ix
        pop     hl
        inc     l
        jr      md_d4
md_d3:
        pop     hl
md_d4:
        dec     a
        jr      nz, md_div
        pop     ix
        pop     af
        bit     7, a
        ret     z
        xor     a
        sub     l
        ld      l, a
        sbc     a, a
        sub     h
        ld      h, a
        ret

; ---- circles and ellipses: 64-sided polygons ---------------------------------
; circle: centre prv, radius |cur - prv| (the larger offset plus 3/8 of the
; smaller one)
pl_circle:
        xor     a
        jr      circ
pl_fcircle:
        ld      a, #1
circ:
        ld      (e_fill), a
        ld      hl, (cur_x)
        ld      de, (prv_x)
        call    abs_diff
        push    hl
        ld      hl, (cur_y)
        ld      de, (prv_y)
        call    abs_diff
        pop     de
        call    sort_hl_de      ; HL = min, DE = max
        ld      b, h
        ld      c, l
        srl     h
        rr      l               ; min / 2
        srl     h
        rr      l               ; min / 4
        push    hl
        srl     h
        rr      l               ; min / 8
        pop     bc
        add     hl, bc          ; 3/8 min
        add     hl, de          ; radius (BBC units)
        push    hl
        call    to_cx
        ld      (e_rx), hl
        pop     hl
        call    to_cy
        ld      (e_ry), hl
        ld      ix, #prv_x
        jr      ell_draw

; ellipse: centre pr2, horizontal semi-axis prv.x - pr2.x, vertical cur.y - pr2.y
pl_ellipse:
        xor     a
        jr      ell
pl_fellipse:
        ld      a, #1
ell:
        ld      (e_fill), a
        ld      hl, (prv_x)
        ld      de, (pr2_x)
        call    abs_diff
        call    to_cx
        ld      (e_rx), hl
        ld      hl, (cur_y)
        ld      de, (pr2_y)
        call    abs_diff
        call    to_cy
        ld      (e_ry), hl
        ld      ix, #pr2_x
ell_draw:
        call    cpc_point
        ld      (e_cx), de
        ld      (e_cy), hl
        ld      a, (e_fill)
        or      a
        jp      nz, fill_ell
        xor     a
        call    ell_vertex      ; vertex 0 -> e_px, e_py
        ld      de, (e_px)
        ld      hl, (e_py)
        call    GRA_MOVE_ABS
        ld      a, #1
ed_loop:
        ld      (e_i), a
        ld      hl, (e_px)      ; previous vertex for the fill
        ld      (t_x1), hl
        ld      hl, (e_py)
        ld      (t_y1), hl
        call    ell_vertex
        ld      a, (e_fill)
        or      a
        jr      nz, ed_fill
        ld      de, (e_px)
        ld      hl, (e_py)
        call    GRA_LINE_ABS
        jr      ed_next
ed_fill:
        ld      hl, (e_cx)
        ld      (t_x0), hl
        ld      hl, (e_cy)
        ld      (t_y0), hl
        ld      hl, (e_px)
        ld      (t_x2), hl
        ld      hl, (e_py)
        ld      (t_y2), hl
        call    fill_triangle
ed_next:
        ld      a, (e_i)
        inc     a
        cp      #65
        jr      c, ed_loop
        ret

; filled ellipse: one span per pixel row, half width rx * sqrt(R^2 - d^2) / R
; for the row d pixels from the centre (R = ry in pixel rows)
f_r     = SCRAP + 22
f_rr    = SCRAP + 23
f_bit   = SCRAP + 25
f_n     = SCRAP + 26
f_hw    = SCRAP + 28
fill_ell:
        ld      hl, (e_ry)
        srl     h
        rr      l               ; rows
        ld      a, h
        or      a
        jr      z, fe_r
        ld      l, #255
fe_r:
        ld      a, l
        ld      (f_r), a
        ld      e, a
        call    mul8
        ld      (f_rr), hl
        xor     a
fe_row:
        ld      (e_i), a
        ld      e, a
        call    mul8            ; d * d
        ex      de, hl
        ld      hl, (f_rr)
        or      a
        sbc     hl, de
        call    isqrt           ; A = sqrt(R^2 - d^2)
        ld      e, a
        ld      d, #0
        ld      a, (f_r)
        or      a
        ld      hl, (e_rx)
        jr      z, fe_hw
        ld      c, a
        ld      b, #0
        call    muldiv          ; half width
fe_hw:
        ld      (f_hw), hl
        ld      a, (e_i)        ; y offset 2d
        ld      l, a
        ld      h, #0
        add     hl, hl
        push    hl
        ld      de, (e_cy)
        add     hl, de
        call    fe_span
        pop     de
        ld      hl, (e_cy)
        or      a
        sbc     hl, de
        ld      a, d
        or      e
        call    nz, fe_span
        ld      a, (f_r)
        ld      b, a
        ld      a, (e_i)
        cp      b
        ret     nc
        inc     a
        jr      fe_row
; span on row HL, half width f_hw
fe_span:
        ld      b, h
        ld      c, l
        ld      de, (f_hw)
        ld      hl, (e_cx)
        add     hl, de
        push    hl
        ld      hl, (e_cx)
        or      a
        sbc     hl, de
        pop     de
        jp      hline

; A * E -> HL
mul8:
        ld      h, a
        ld      l, #0
        ld      d, l
        ld      b, #8
m8_loop:
        add     hl, hl
        jr      nc, m8_skip
        add     hl, de
m8_skip:
        djnz    m8_loop
        ret

; A = floor(sqrt(HL)), HL < 65536
isqrt:
        ld      (f_n), hl
        ld      c, #0
        ld      a, #0x80
is_loop:
        ld      (f_bit), a
        or      c
        ld      e, a
        push    bc
        call    mul8
        pop     bc
        ex      de, hl
        ld      hl, (f_n)
        or      a
        sbc     hl, de
        jr      c, is_no
        ld      a, (f_bit)
        or      c
        ld      c, a
is_no:
        ld      a, (f_bit)
        srl     a
        jr      nz, is_loop
        ld      a, c
        ret

; vertex A (0..64) of the ellipse -> e_px, e_py
ell_vertex:
        push    af
        call    sin64           ; A = |sin| * 255, carry = negative
        ld      hl, (e_ry)
        call    mul_frac
        ld      de, (e_cy)
        add     hl, de
        ld      (e_py), hl
        pop     af
        add     a, #16          ; cos = sin of a quarter turn later
        call    sin64
        ld      hl, (e_rx)
        call    mul_frac
        ld      de, (e_cx)
        add     hl, de
        ld      (e_px), hl
        ret

; A = angle in 64ths of a turn -> A = |sin| * 255, carry set if negative
sin64:
        and     #63
        ld      c, #0
        cp      #32
        jr      c, s64_top
        sub     #32
        inc     c               ; lower half: negative
s64_top:
        cp      #17
        jr      c, s64_q
        ld      b, a
        ld      a, #32
        sub     b
s64_q:
        ld      e, a
        ld      d, #0
        ld      hl, #sine_tab
        add     hl, de
        ld      a, (hl)
        srl     c               ; carry = negative
        ret
sine_tab:                       ; 255 * sin(k * 90 / 16 degrees), k = 0..16
        .db     0, 25, 50, 74, 98, 120, 142, 162, 180, 197, 212, 225, 236, 244, 250, 254, 255

; HL = HL * A / 255 (HL >= 0), negated if carry was set on entry
mul_frac:
        push    af              ; carry = sign
        ld      b, h
        ld      c, l
        ld      e, a
        ld      d, #0
        ld      hl, #0
        ld      a, #8
mf_loop:                        ; A:HL... HL*E >> 8 with 24-bit sum
        add     hl, hl
        rl      d
        sla     e
        jr      nc, mf_skip
        add     hl, bc
        jr      nc, mf_skip
        inc     d
mf_skip:
        dec     a
        jr      nz, mf_loop
        ld      l, h            ; >> 8
        ld      h, d
        pop     af
        ret     nc
        xor     a
        sub     l
        ld      l, a
        sbc     a, a
        sub     h
        ld      h, a
        ret

; HL = |HL - DE|
abs_diff:
        or      a
        sbc     hl, de
        bit     7, h
        ret     z
        xor     a
        sub     l
        ld      l, a
        sbc     a, a
        sub     h
        ld      h, a
        ret
