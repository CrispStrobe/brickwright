; SPDX-License-Identifier: BSD-3-Clause
; CP/M loads this image at 0100h. Preserve the OS-provided hardware stack.
        .module crispbasic_cpm_start
        .globl _main
        .area _HEADER (ABS)
        .org 0x0100
        jp cb_start
        .area _HOME
        .area _CODE
        .area _INITIALIZER
        .area _GSINIT
        .area _GSFINAL
        .area _DATA
        .area _INITIALIZED
        .area _BSEG
        .area _BSS
        .area _HEAP
        .area _CODE
cb_start:
        ld bc, #l__DATA
        ld a, b
        or c
        jr z, cb_copy
        ld hl, #s__DATA
cb_zero:
        ld (hl), #0
        inc hl
        dec bc
        ld a, b
        or c
        jr nz, cb_zero
cb_copy:
        ld bc, #l__INITIALIZER
        ld a, b
        or c
        jr z, cb_run
        ld hl, #s__INITIALIZER
        ld de, #s__INITIALIZED
        ldir
cb_run:
        call _main
        jp 0
