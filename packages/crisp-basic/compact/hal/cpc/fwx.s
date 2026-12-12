;; fwx.s -- call a CPC firmware jumpblock entry with a register block, for
;; the Locomotive extension hooks (hal_fwx.c). ROM 3 (upper slot 2): the
;; firmware keeps the upper ROM selection, so ROM 3 stays paged in across
;; the call.
;;   void fw_call(u16 entry, u8 *regs)   HL = entry, DE = regs
;; regs: A, F, C, B, E, D, L, H on entry (F too); replaced by their values on exit;
;; then IX (two bytes), loaded for the call (the firmware entries ignore it).
        .module fwx
        .globl  _fw_call

        .area   _DATA
fwc_entry:      .ds 2
fwc_regs:       .ds 2

        .area   _ROM3
_fw_call:
        ld      (fwc_entry), hl
        ld      (fwc_regs), de
        push    ix
        push    iy
        ld      ix, (fwc_regs)
        ld      c, 2 (ix)
        ld      b, 3 (ix)
        ld      e, 4 (ix)
        ld      d, 5 (ix)
        ld      l, 1 (ix)               ; F
        ld      h, 0 (ix)               ; A
        push    hl
        ld      l, 8 (ix)
        ld      h, 9 (ix)
        push    hl
        ld      l, 6 (ix)
        ld      h, 7 (ix)
        pop     ix
        pop     af
        call    1$
        push    af
        ld      ix, (fwc_regs)
        ld      2 (ix), c
        ld      3 (ix), b
        ld      4 (ix), e
        ld      5 (ix), d
        ld      6 (ix), l
        ld      7 (ix), h
        pop     bc                      ; B = A, C = F
        ld      0 (ix), b
        ld      1 (ix), c
        pop     iy
        pop     ix
        ret
1$:     push    hl                      ; jump to the entry, HL intact
        ld      hl, (fwc_entry)
        ex      (sp), hl
        ret
