; SPDX-License-Identifier: BSD-3-Clause
; Entered by MOS *RUN at $0e00. Preserve the original return stack.
        .export __STARTUP__ : absolute = 1
        .export _exit
        .import _main, zerobss, initlib
        .importzp sp
        .segment "STARTUP"
start:
        cld
        tsx
        stx saved_sp
        lda #$00
        sta sp
        lda #$80
        sta sp+1
        jsr zerobss
        jsr initlib
        jsr _main
_exit:
        ldx saved_sp
        txs
        rts
        .segment "DATA"
saved_sp:
        .byte 0
