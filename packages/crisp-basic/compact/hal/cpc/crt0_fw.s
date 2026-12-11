;; crt0_fw.s -- start-up of the firmware-hosted CPC build (build.sh cpc-fw).
;;
;; The firmware (Open CPC firmware, or any with the documented jumpblock)
;; stays in the lower ROM, its RAM from &B100 and its jumpblocks at &B900 and
;; &BB00, as on a CPC 6128. CrispBASIC Compact is three upper ROMs:
;;   ROM 1, upper slot 0: this foreground ROM header and the hot core;
;;   ROM 2, upper slot 1: the cold code, with a background-ROM header;
;;   ROM 3, upper slot 2: the machine keywords, with a background-ROM
;;          header, and at its end a copy of the common code (put there by
;;          tools/bank.mjs split-fw, which also fills in common_src/len).
;; RAM follows the 6128's memory map. The firmware enters this ROM with the
;; upper ROM on and the lower ROM off, the memory pool &0040-&ABFF and the
;; static area &AC00-&B0FF. The common code (start-up, HAL, console output,
;; SDCC runtime, bank trampolines) is linked to run at &4000 and copied there
;; at start by a few bytes of loader run from RAM (ROM 3 replaces ROM 1 at
;; &C000 while it reads); the data follows it, then the program arena, which
;; ends at &AC80 so that HIMEM is &AB7F as on a 6128 (build.sh); the stack
;; grows down from &B100 through the static area. RAM below &4000 is not
;; used: data passed to the firmware must lie in the central 32K. Screen
;; memory &C000-&FFFF is read only by firmware routines, which switch the
;; upper ROM out while they do.
        .module crt0fw
        .globl  _main, bank_init, s__HEAP
        .globl  l__INITIALIZER, s__INITIALIZER, s__INITIALIZED
        .globl  l__DATA, s__DATA, s__CODE
        ; area order: the common block (_CODE first) is contiguous
        .area   _CODE
        .area   _HOME
        .area   _INITIALIZER
        .area   _GSINIT
        .area   _GSFINAL
        .area   _DATA
        .area   _INITIALIZED
        .area   _BSEG
        .area   _BSS
        .area   _HEAP

        .area   _HOT                    ; &C000, first in ROM 1
        .db     0                       ; foreground ROM
        .db     1, 0, 0                 ; mark 1, version 0, modification 0
        .dw     rom_names
        jp      rom_start               ; &C006: the entry the firmware calls
common_src::    .dw     0               ; &C009: filled in by bank.mjs split-fw
common_len::    .dw     0               ; &C00B (the copy is in ROM 3)
rom_names:
        .ascii  "CBASI"
        .db     'C' + 0x80
        .db     0
STACK_TOP = 0xB100                      ; the static area's top
ARENA_TOP = 0xAC80                      ; build.sh ARENA_TOP
rom_start:
        ld      sp, #STACK_TOP          ; the stack in the static area
        ld      hl, #loader             ; the loader into RAM (_DATA, cleared below)
        ld      de, #s__DATA
        ld      bc, #loader_end - loader
        ldir
        ld      hl, (common_src)        ; copy the common code from ROM 3
        ld      bc, (common_len)
        ld      de, #s__CODE
        call    s__DATA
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
2$:     ld      hl, #ARENA_TOP          ; zero the RAM above the data, the
        ld      de, #s__HEAP            ;   arena included, up to ARENA_TOP
        or      a, a
        sbc     hl, de
        ld      b, h
        ld      c, l
        ld      h, d
        ld      l, e
        ld      (hl), #0
        inc     de
        dec     bc
        ldir
        call    gsinit
        ld      de, #0x0040             ; start the background ROMs (Open CPC
        ld      hl, #0xABFF             ;   firmware's extension ROM in slot 7,
        call    0xBCCB                  ;   ROMs 2 and 3, which take nothing):
        call    bank_init               ;   KL ROM WALK; slot 0 selected, empty bank stack
        jp      _main

;; run from RAM: select ROM 3, copy BC bytes from HL to DE, back to ROM 1
loader:
        push    bc
        ld      bc, #0xDF02
        out     (c), c
        pop     bc
        ldir
        ld      bc, #0xDF00
        out     (c), c
        ret
loader_end:

        .area   _GSINIT
gsinit:
        .area   _GSFINAL
        ret
