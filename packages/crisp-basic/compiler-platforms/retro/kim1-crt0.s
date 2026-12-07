; SPDX-License-Identifier: BSD-3-Clause
; The KIM-1 TTY monitor GO command transfers control to RAM at $2000.
        .export __STARTUP__ : absolute = 1
        .export _exit
        .import _main, zerobss, initlib
        .importzp sp
        .segment "STARTUP"
start:
        cld
        lda #$00
        sta sp
        lda #$40
        sta sp+1
        jsr zerobss
        jsr initlib
        jsr _main
_exit:
        jmp $1c4f
