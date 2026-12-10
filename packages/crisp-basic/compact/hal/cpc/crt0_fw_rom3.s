;; crt0_fw_rom3.s -- header of ROM 3 (upper slot 2) in the firmware-hosted
;; build: like ROM 2, a background ROM that claims no memory. ROM 3 holds
;; the machine keywords (machine.c) and their firmware hooks (hal_fwx.c,
;; fwx.s), and at its end the stored copy of the common code, which
;; crt0_fw.s copies into RAM at start. Must be the first module in the
;; _ROM3 area.
        .module crt0fwrom3
        .area   _ROM3                   ; &C000 of ROM 3
        .db     1                       ; background ROM
        .db     1, 0, 0
        .dw     names
        jp      init                    ; &C006: initialisation entry
names:
        .ascii  "CBASIC"
        .db     '3' + 0x80
        .db     0
init:   scf                             ; DE, HL (free memory) unchanged
        ret
