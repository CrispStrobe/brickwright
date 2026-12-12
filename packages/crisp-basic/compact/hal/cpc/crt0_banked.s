;; crt0_banked.s -- start-up for the two-ROM (banked) CPC build.
;; Copies the lower ROM (common code) into the RAM underneath, switches the
;; lower ROM off and the upper ROM on, selects slot 0 and starts main().
        .module crt0
        .globl  _main, bank_init
        .globl  l__INITIALIZER, s__INITIALIZER, s__INITIALIZED
        .globl  l__DATA, s__DATA
        .area   _HEADER (ABS)
        .org    0x0000
        di
        jp      boot
        .org    0x0038
        ei
        ret
boot:   ld      hl, #0                  ; reads see the ROM,
        ld      de, #0                  ; writes go to the RAM below it
        ld      bc, #0x4000
        ldir
        ld      bc, #0x7F85             ; mode 1, lower ROM off, upper ROM on
        out     (c), c                  ; (now running from the RAM copy)
        ld      sp, #0xBD00
        jp      init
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
        call    bank_init
        call    _main
        halt
        .area   _GSINIT
gsinit:
        .area   _GSFINAL
        ret
