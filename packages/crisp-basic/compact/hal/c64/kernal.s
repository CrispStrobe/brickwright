; kernal.s -- KERNAL jump-table wrappers for the C64 HAL (ca65, cc65 fastcall:
; last argument in A/X, result in A/X, 32-bit results with the high word in sreg;
; for llvm-mos translated by tools/ca65-gnu.mjs: 32-bit results with the high
; word in __rc2/__rc3, the rest as cc65).
; Only the documented jump table ($FF81-$FFF3) and documented hardware registers
; are used, so this works on any KERNAL that implements the table.

        .export _k_chrout, _k_chrin, _k_getin, _k_plot_get, _k_plot_set
        .export _k_rdtim, _k_stopkey, _hal_mark, _k_nmi_off
.ifndef LLVM_MOS
        .importzp sreg
.endif

CHROUT  = $FFD2
CHRIN   = $FFCF
GETIN   = $FFE4
PLOT    = $FFF0
RDTIM   = $FFDE
NMINV   = $0318         ; NMI vector (RESTORE key)
NMIRAM  = $FFFA         ; hardware NMI vector, RAM under the KERNAL ROM

        .code

; void k_chrout(u8 c)
_k_chrout:
        jmp CHROUT

; u8 k_chrin(void): next character of the current screen-editor input line
_k_chrin:
        jsr CHRIN
        ldx #0
        rts

; u8 k_getin(void): one key from the keyboard buffer, 0 if none
_k_getin:
        jsr GETIN
        ldx #0
        rts

; u16 k_plot_get(void): cursor row in the high byte, column in the low byte
_k_plot_get:
        sec
        jsr PLOT        ; X = row, Y = column
        tya
        rts

; void k_plot_set(u16 rowcol)
_k_plot_set:
        tay             ; column
        clc
        jmp PLOT        ; X = row already

; u32 k_rdtim(void): jiffy clock (1/60 s)
_k_rdtim:
        jsr RDTIM       ; A = low, X = middle, Y = high
.ifdef LLVM_MOS
        sty mos8(__rc2) ; llvm-mos: bits 16-31 in __rc2/__rc3
        ldy #0
        sty mos8(__rc3)
.else
        sty sreg
        ldy #0
        sty sreg+1
.endif
        rts

; u8 k_stopkey(void): 1 while RUN/STOP is held. Reads the keyboard matrix
; directly (CIA 1, row 7 column 7) instead of calling STOP ($FFE1), which on
; some KERNALs jumps into the BASIC ROM that is banked out under Compact.
_k_stopkey:
        php
        sei
        ldx $DC00
        lda #$7F
        sta $DC00
        lda $DC01
        stx $DC00
        plp
        ldx #0
        and #$80
        bne @up
        lda #1
        rts
@up:    txa
        rts

; void k_nmi_off(void): RESTORE does nothing while Compact runs (the KERNAL's
; NMI handler would warm-start the banked-out BASIC ROM).
_k_nmi_off:
        lda #<nmi_rti
        ldx #>nmi_rti
        sei
        sta NMINV
        stx NMINV+1
        sta NMIRAM      ; the same while graphics code banks the ROM out
        stx NMIRAM+1    ; (writes reach the RAM under the ROM)
        cli
        rts
nmi_rti:
        rti

        .code

; void hal_mark(void): breakpoint target of the test harness (run start/stop)
_hal_mark:
        nop
        rts
