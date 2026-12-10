;; crt0_fw.s -- start-up of the firmware-hosted CPC build (build.sh cpc-fw).
;;
;; The firmware (Open CPC firmware, or any with the documented jumpblock)
;; stays in the lower ROM with its interrupt handler at &0038 and its RAM
;; and jumpblock at &B800-&BFFF. CrispBASIC Compact is two upper ROMs:
;;   ROM 1, upper slot 0: this foreground ROM header, the hot core and, at
;;          its end, a copy of the common code (put there by
;;          tools/bank.mjs split-fw, which also fills in common_src/len);
;;   ROM 2, upper slot 1: the cold code, with a background-ROM header.
;; The common code (start-up, HAL, console output, SDCC runtime, bank
;; trampolines) is linked to run in RAM just below &B800 and copied there
;; at start; the stack grows down from it, data starts at &4000. The lower
;; ROM is never switched off, so RAM &0000-&3FFF is not used (reads there
;; see the firmware). Screen memory &C000-&FFFF is read only by firmware
;; routines, which switch the upper ROM out while they do.
        .module crt0fw
        .globl  _main, bank_init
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
common_len::    .dw     0               ; &C00B
rom_names:
        .ascii  "CBASI"
        .db     'C' + 0x80
        .db     0
rom_start:
        ld      sp, #s__CODE            ; stack below the common code
        ld      hl, (common_src)        ; copy the common code into RAM
        ld      bc, (common_len)
        ld      de, #s__CODE
        ldir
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
        call    bank_init               ; slot 0 selected, empty bank stack
        jp      _main

        .area   _GSINIT
gsinit:
        .area   _GSFINAL
        ret
