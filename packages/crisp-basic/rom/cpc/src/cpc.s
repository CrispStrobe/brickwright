; SPDX-License-Identifier: BSD-3-Clause
; CrispBASIC CPC, ROM 0 side of the platform layer for the BBCZ80 interpreter.
;
; BBCZ80's Acorn module (ACORN.Z80, the Z80 second processor version) turns
; the graphics, sound, TIME and cursor statements into BBC MOS calls: VDU
; codes through OSWRCH, OSBYTE and OSWORD. This file gives the interpreter
; those MOS entries; they are gates into upper ROM 1 (src/os.s), which holds
; the BBC VDU driver, OSBYTE, OSWORD, OSCLI, the files and BBCZ80's inline
; assembler, all on the documented CPC firmware jumpblock. Only the Escape
; polling and the start-up stay here. Written for Brickwright; not derived
; from Amstrad code.

        .module cpc
        .include "src/layout.inc"

        .globl  OSINIT, OSRDCH, OSWRCH, OSLINE, PROMPT, TRAP, LTRAP, RESET, BYE, OSCLI
        .globl  OSBYTE, OSWORD, OSVEC
        .globl  OSOPEN, OSSHUT, OSBGET, OSBPUT, OSSTAT, GETEXT, GETPTR, PUTPTR, OSLOAD, OSSAVE
        .globl  ASSEM, SCRAP
        .globl  START, ESCAPE, EXTERR, USER, ACCS

; ---- ROM header: a foreground ROM, entered at &C006 -----------------------
        .area   _HEADER (ABS)
        .org    0xC000
        .db     0, 0, 6, 0      ; type 0 (foreground), mark, version, modification
        .dw     0xC000          ; external command names: an empty list (the 0 above)
        jp      START

        .area   _CODE

; A gate into ROM 1: push hl / ld hl, #entry / jp EXT. Every register and
; flag goes in and comes back as ROM 1 leaves them.
        .macro  GATE entry
        push    hl
        ld      hl, #entry
        jp      EXT
        .endm

; OSINIT: DE = HIMEM, HL = PAGE, Z set (no auto-run).
OSINIT:
        xor     a
        ld      (esc_flag), a
        ld      a, #20
        ld      (trap_cnt), a
        ld      a, #CR
        ld      (ACCS), a       ; empty command tail
        ld      hl, #ext_blob   ; the gate runs from RAM: code that switches
        ld      de, #EXT        ; upper ROMs must not run from one of them
        ld      bc, #ext_end - ext_blob
        ldir
        call    EXT_PROBE
        cp      #0xC3           ; ROM 1 starts with JP
        jr      nz, no_rom1
        call    r1_init
        ld      de, #0x0040     ; start the background ROMs (Open CPC
        ld      hl, #0xABFF     ;   firmware's extension ROM in slot 7), as
        call    KL_ROM_WALK     ;   Locomotive BASIC does; HIMEM below what
        ld      de, #0x0080 - 1 ;   they leave and the 16 SYMBOL AFTER 240
        or      a               ;   characters (HL + 1 - &80: &AB80 when
        sbc     hl, de          ;   they take nothing)
        ex      de, hl
        ld      hl, #USER
        xor     a
        ret
no_rom1:
        ld      hl, #rom1_msg
nr_loop:
        ld      a, (hl)
        or      a
nr_halt:
        jr      z, nr_halt
        call    TXT_OUTPUT
        inc     hl
        jr      nr_loop
rom1_msg:
        .ascii  "CrispBASIC CPC needs its ROM 1 in slot 1"
        .db     0

r1_init: GATE   R1_INIT
OSWRCH: GATE    R1_WRCH
OSRDCH: GATE    R1_RDCH
OSBYTE: GATE    R1_BYTE
OSWORD: GATE    R1_WORD
OSCLI:  GATE    R1_CLI
OSLOAD: GATE    R1_LOAD
OSSAVE: GATE    R1_SAVE
OSVEC:  GATE    R1_OSVEC
ASSEM:  GATE    R1_ASSEM
OSBGET:
OSBPUT:
OSSTAT:
GETEXT:
GETPTR:
PUTPTR: GATE    R1_CHAN         ; random-access files: "Channel"

; OSLINE: read a line into the buffer at HL, CR-terminated; A = 0.
; ROM 1 sets the Escape flag if ESC ended it.
OSLINE:
        call    osline1
        jr      LTRAP
osline1: GATE   R1_LINE

PROMPT:
        ld      a, #62          ; '>'
        jr      OSWRCH

; TRAP: every 20th call look at the ESC key; then as LTRAP. Keeps HL
; (the Acorn module's WAIT holds the end time in DEHL across it). KM TEST
; KEY also reports a tap made since the last look (Open CPC firmware). The
; firmware has queued that ESC as a character too: wait for its release,
; then flush the keys, so the prompt does not read it as a second Escape.
TRAP:
        push    hl
        ld      hl, #trap_cnt
        dec     (hl)
        jr      nz, trap_done
        ld      (hl), #20
        push    bc
        ld      a, #ESC_KEY
        call    KM_TEST_KEY
        jr      z, trap_up
trap_held:
        ld      a, #ESC_KEY
        call    KM_TEST_KEY
        jr      nz, trap_held
        call    KM_FLUSH
        ld      a, #0x80
        ld      (esc_flag), a
trap_up:
        pop     bc
trap_done:
        pop     hl
; LTRAP: abort with "Escape" if the flag is set; else A = 0.
LTRAP:
        ld      a, (esc_flag)
        or      a
        ret     p
        xor     a
        ld      (esc_flag), a
        jp      ESCAPE

RESET:
OSSHUT:
        ret
OSOPEN:
        xor     a               ; channel 0: cannot open
        ret
BYE:
        rst     0x00

; The gate, copied to EXT (RAM). Offsets are fixed: see layout.inc.
ext_blob:
        ld      (EXT + ext_j - ext_blob + 1), hl
        pop     hl
        push    bc
        ld      bc, #0xDF01     ; select upper ROM 1
        out     (c), c
        pop     bc
        call    EXT + ext_j - ext_blob
        push    bc
        ld      bc, #0xDF00     ; and ROM 0 again
        out     (c), c
        pop     bc
        ret
ext_j:
        jp      0
; EXT_PROBE: A = the first byte of ROM 1
        push    bc
        ld      bc, #0xDF01
        out     (c), c
        ld      a, (0xC000)
        ld      bc, #0xDF00
        out     (c), c
        pop     bc
        ret
; EXT_RERR: ROM 1 raises error A with the message copied to RAM at HL
        ld      bc, #0xDF00
        out     (c), c
        push    hl              ; EXTERR takes the message from its "return address"
        jp      EXTERR
ext_end:
