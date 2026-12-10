;; crt0_fw_cold.s -- header of ROM 2 (upper slot 1) in the firmware-hosted
;; build: a background ROM that claims no memory, so a firmware that
;; initialises background ROMs passes over it harmlessly. Must be the first
;; module in the _COLD area.
        .module crt0fwcold
        .area   _COLD                   ; &C000 of ROM 2
        .db     1                       ; background ROM
        .db     1, 0, 0
        .dw     names
        jp      init                    ; &C006: initialisation entry
names:
        .ascii  "CBASIC"
        .db     '2' + 0x80
        .db     0
init:   scf                             ; DE, HL (free memory) unchanged
        ret
