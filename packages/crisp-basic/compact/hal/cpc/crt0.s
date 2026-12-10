;; crt0.s -- synthetic CPC lower-ROM startup for CrispBASIC Compact
        .module crt0
        .globl  _main
        .globl  l__INITIALIZER, s__INITIALIZER, s__INITIALIZED
        .globl  l__DATA, s__DATA
        .area   _HEADER (ABS)
        .org    0x0000
        di
        ld      bc, #0x7F8D     ; gate array: mode 1, lower+upper ROM off
        out     (c), c          ; (RAM holds an identical copy of this image)
        ld      sp, #0xBD00
        jp      init
        .org    0x0038
        ei
        ret
        .area   _HOME
        .area   _CODE
        .area   _INITIALIZER
        .area   _GSINIT
        .area   _GSFINAL
        .area   _DATA
        .area   _INITIALIZED
        .area   _BSEG
        .area   _BSS
        .area   _HEAP
        .area   _CODE
init:
        ld      hl, #s__DATA            ; zero _DATA
        ld      bc, #l__DATA
        ld      a, b
        or      a, c
        jr      z, 1$
        ld      (hl), #0
        dec     bc
        ld      a, b
        or      a, c
        jr      z, 1$
        ld      d, h
        ld      e, l
        inc     de
        ldir
1$:     ld      bc, #l__INITIALIZER     ; copy initialised data
        ld      a, b
        or      a, c
        jr      z, 2$
        ld      de, #s__INITIALIZED
        ld      hl, #s__INITIALIZER
        ldir
2$:     call    gsinit
        call    _main
        halt
        .area   _GSINIT
gsinit:
        .area   _GSFINAL
        ret
