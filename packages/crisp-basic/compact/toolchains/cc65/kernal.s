; kernal.s -- the two KERNAL calls of toolchains/hal/hal_c64.c for cc65
; (ca65; cc65 fastcall: the last argument in A/X, the result in A/X).
        .export _k_chrout, _k_chrin
        .code
_k_chrout:                      ; void k_chrout(u8 c)
        jmp $FFD2               ; CHROUT
_k_chrin:                       ; u8 k_chrin(void)
        jsr $FFCF               ; CHRIN
        ldx #0
        rts
