; SPDX-License-Identifier: BSD-3-Clause
; Independent cc65 startup for the fixed 1 MHz Eater ROM board.
        .export __STARTUP__ : absolute = 1
        .export _exit
        .import _main, zerobss, copydata, initlib
        .importzp sp
        .segment "STARTUP"
reset:
        sei
        cld
        ldx #$ff
        txs
        lda #$00
        sta sp
        lda #$40
        sta sp+1
        jsr zerobss
        jsr copydata
        jsr initlib
        jsr _main
_exit:
        jmp _exit
interrupt:
        rti
        .segment "VECTORS"
        .word interrupt, reset, interrupt
