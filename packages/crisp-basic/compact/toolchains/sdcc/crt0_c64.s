;; crt0_c64.s -- SDCC mos6502 start-up for CrispBASIC Compact on the C64
;; machine of compact/harness/c64.mjs (toolchain comparison, TOOLCHAINS.md).
;; A PRG loaded at $0801 with a one-line BASIC stub (10 SYS 2061); the
;; start-up banks the BASIC ROM out ($01 = $36: RAM to $CFFF, KERNAL and
;; I/O stay), copies the initialised data (XINIT -> DATA), clears BSS and
;; calls main(). Interrupts stay on (the KERNAL's keyboard/screen editor).
;; Written for this comparison; SDCC's own mos6502 crt0 is a bare-metal
;; reset-vector start-up.
        .module crt0
        .globl  _main
        .globl  s_DATA, l_XINIT, s_XINIT, s_BSS, l_BSS

        ;; Ordering of segments for the linker: the code from $080D, then
        ;; the data right after it (one PRG; DATA/BSS are not in the file)
        .area ZP      (PAG)
        .area OSEG    (PAG, OVR)
        .area _CODE
        .area GSINIT
        .area GSFINAL
        .area CODE
        .area RODATA
        .area XINIT
        .area _DATA
        .area DATA
        .area BSS

        ;; first in _CODE, which is linked at $0801 (--code-loc)
        .area   _CODE
        .dw     0x080b          ; next BASIC line
        .dw     10              ; line 10
        .db     0x9e            ; SYS
        .ascii  "2061"
        .db     0, 0, 0         ; end of line, end of program
start:                          ; 0x080d
        cld
        lda     #0x36           ; BASIC ROM out
        sta     *0x01
        ;; copy XINIT (l_XINIT bytes) to DATA
        lda     #<s_XINIT
        sta     *ptr_s
        lda     #>s_XINIT
        sta     *ptr_s+1
        lda     #<s_DATA
        sta     *ptr_d
        lda     #>s_DATA
        sta     *ptr_d+1
        ldx     #>l_XINIT       ; whole pages
        ldy     #0
1$:     cpx     #0
        beq     3$
2$:     lda     [*ptr_s],y
        sta     [*ptr_d],y
        iny
        bne     2$
        inc     *ptr_s+1
        inc     *ptr_d+1
        dex
        jmp     1$
3$:     cpy     #<l_XINIT       ; the last partial page
        beq     4$
        lda     [*ptr_s],y
        sta     [*ptr_d],y
        iny
        jmp     3$
4$:     ;; clear BSS (l_BSS bytes)
        lda     #<s_BSS
        sta     *ptr_d
        lda     #>s_BSS
        sta     *ptr_d+1
        lda     #0
        ldx     #>l_BSS
        ldy     #0
5$:     cpx     #0
        beq     7$
6$:     sta     [*ptr_d],y
        iny
        bne     6$
        inc     *ptr_d+1
        dex
        jmp     5$
7$:     cpy     #<l_BSS
        beq     8$
        sta     [*ptr_d],y
        iny
        jmp     7$
8$:     jsr     _main
9$:     jmp     9$

        .area   ZP      (PAG)
ptr_s:  .ds     2
ptr_d:  .ds     2
        .area   GSINIT
        .area   GSFINAL
