/**
 * The Blink starters of the three families Blink 0 runs on (8051, 6502, Z80).
 *
 * Their own module, not part of `examples.js`: `blink-machines.js` (and so the
 * Code tab on every activation) needs only these three, while the full starter
 * tables (~110 KB with the 8086 corpus) load when ASM or Examples asks for them.
 * `examples.js` lists these same objects in its tables.
 *
 * @module
 */

export const STC_BLINK = {
    id: 'blink',
    label: 'Blink P1.0',
    labelDe: 'P1.0 blinken',
    source: `; Blink the LED on P1.0.
; 8051 pins are active LOW with the usual LED-to-VCC wiring, so clearing
; the bit lights it.
    .area CODE (ABS)
    .org 0x0000

main:
    cpl  P1.0           ; toggle just that pin
    acall delay
    sjmp main

; Hold each state for a visible interval on the fast STC12 core.
; The third loop makes the LED easy to follow on the breadboard.
delay:
    mov  r5, #48
hold_state:
    mov  r7, #200
outer:
    mov  r6, #250
inner:
    djnz r6, inner
    djnz r7, outer
    djnz r5, hold_state
    ret
`
};

export const EATER6502_BLINK = {
    id: 'blink',
    label: 'Blink PB0 (65C22 port B)',
    labelDe: 'PB0 blinken (65C22 Port B)',
    source: `; Blink a LED on port B bit 0 of the 65C22 VIA.
; The VIA sits at $6000: DDRB decides direction, ORB drives the pins.
PORTB = $6000
DDRB  = $6002

    .segment "CODE"

reset:
    lda #%11111111      ; every port B pin an output
    sta DDRB

loop:
    lda #%00000001
    sta PORTB
    jsr delay
    lda #%00000000
    sta PORTB
    jsr delay
    jmp loop

; Two nested 8-bit loops. A 6502 has no 16-bit counter, so this is how
; you wait for anything a human can see.
delay:
    ldx #$ff
outer:
    ldy #$ff
inner:
    dey
    bne inner
    dex
    bne outer
    rts

; Point the reset vector at this program so the CPU starts at reset.
    .segment "VECTORS"
    .word reset, reset, reset
`
};

export const Z80_BLINK = {
    id: 'blink',
    label: 'Toggle an output port',
    labelDe: 'Ausgabeport umschalten',
    source: `; Toggle bit 0 of output port 0x00 with a delay between.
; The Z80 talks to ports with IN/OUT rather than memory addresses, which
; is the first thing that surprises anyone arriving from the 6502.
    .area CODE (ABS)
    .org 0x0000

    ld   sp, #0xfffe

main:
    ld   a, #0x01
    out  (0x00), a
    call delay
    ld   a, #0x00
    out  (0x00), a
    call delay
    jr   main

; BC counts down to zero: the Z80 does have a 16-bit register pair, so
; one loop is enough where the 8051 and 6502 both need two.
delay:
    ld   bc, #0x4000
wait:
    dec  bc
    ld   a, b
    or   c
    jr   nz, wait
    ret
`
};
