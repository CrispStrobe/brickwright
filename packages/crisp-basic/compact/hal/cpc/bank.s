;; bank.s -- cross-ROM calls for the two-ROM (banked) CPC build.
;;
;; Memory map of the banked build:
;;   &0000-&3FFF  common code: start-up, HAL, console output, the SDCC runtime,
;;                these trampolines. Lives in the (synthetic) lower ROM and is
;;                copied byte for byte into the RAM underneath at start-up;
;;                then the lower ROM is switched off, so it runs from RAM.
;;   &8000-&BCFF  data, program arena, stack (&BD00 down)
;;   &C000-&FFFF  upper ROM, selected by OUT (&DFxx),slot:
;;                slot 0 = ROM 1, the hot core; slot 1 = ROM 2, the cold code;
;;                in the firmware-hosted build (cpc-fw) also slot 2 = ROM 3,
;;                the machine keywords and the common code's stored copy.
;;
;; A call from one bank into another goes to a generated stub
;;      _b1_name:: ld bc,#_name / jp far1      (bank_stubs.s, tools/bank.mjs)
;; Everything that switches ROMs runs here, in RAM, never in the ROM that is
;; being switched out. far0/far1/far2 keep the arguments in A, HL, DE (and on the
;; stack) and the results in A/HL/DE/flags intact (SDCC __sdcccall(1)): the
;; caller's return address and bank go on a small bank stack in RAM, so the
;; callee sees its stack arguments exactly where it expects them.
        .module bank
        .globl  _bank_cur, far0, far1, far2, _bank_longjmp, bank_init, _longjmp

BANK_REPL = 1                   ; the bank of basic_main() (repl.c)
BSTACK_DEPTH = 32               ; nested cross-bank calls

        .area   _DATA
_bank_cur::     .ds 1
bsp:            .ds 2
bstack:         .ds 3 * BSTACK_DEPTH
ftarget:        .ds 2
sv_hl:          .ds 2
sv_de:          .ds 2

        .area   _CODE
;; bank_init: select slot 0, empty the bank stack (called once by crt0)
bank_init:
        ld      hl, #bstack
        ld      (bsp), hl
        xor     a, a
        ld      (_bank_cur), a
        ld      bc, #0xDF00
        out     (c), c
        ret

far0:   ld      (ftarget), bc
        ld      c, #0
        jr      far
far2:   ld      (ftarget), bc           ; ROM 3: cpc-fw only
        ld      c, #2
        jr      far
far1:   ld      (ftarget), bc
        ld      c, #1
far:    ex      (sp), hl                ; HL = caller's return, arg HL parked
        push    de
        push    af
        ex      de, hl                  ; DE = caller's return
        ld      hl, (bsp)
        ld      (hl), e
        inc     hl
        ld      (hl), d
        inc     hl
        ld      a, (_bank_cur)
        ld      (hl), a
        inc     hl
        ld      (bsp), hl
        ld      a, c
        ld      (_bank_cur), a
        ld      b, #0xDF
        out     (c), c                  ; select the callee's ROM
        pop     af
        pop     de
        pop     hl                      ; stack is now as the caller left it
        call    1$                      ;  minus its return address
        ld      (sv_hl), hl             ; results: A, HL, DE, flags
        ld      (sv_de), de
        push    af
        ld      hl, (bsp)
        dec     hl
        ld      a, (hl)
        ld      (_bank_cur), a
        ld      c, a
        ld      b, #0xDF
        out     (c), c                  ; back to the caller's ROM
        dec     hl
        ld      d, (hl)
        dec     hl
        ld      e, (hl)
        ld      (bsp), hl
        pop     af
        push    de                      ; caller's return address
        ld      de, (sv_de)
        ld      hl, (sv_hl)
        ret
1$:     ld      bc, (ftarget)
        push    bc
        ret

;; void bank_longjmp(jmp_buf jb, int v): error() unwinding to the REPL.
;; Selects the REPL's bank before longjmp() lands in basic_main(), and drops
;; every bank-stack entry except main() -> basic_main().
_bank_longjmp:
        ld      bc, #bstack + 3
        ld      (bsp), bc
        ld      a, #BANK_REPL
        ld      (_bank_cur), a
        ld      bc, #0xDF00 + BANK_REPL
        out     (c), c
        jp      _longjmp
