// SPDX-License-Identifier: BSD-3-Clause
// Each example is a standalone reset program for GNU AVR assembly with CPP.
const example = (id, label, labelDe, explanation, program) => ({
    id, label, labelDe,
    source: `${explanation}
#include <avr/io.h>

.text
.global _start
_start:
${program}`
});

const delay = `
; About 1/4 second at 16 MHz. Scratch registers: r17 and r24:r25.
wait_quarter_second:
    ldi r17, 16
delay_outer:
    ldi r24, 0xff
    ldi r25, 0xff
delay_inner:
    sbiw r24, 1
    brne delay_inner
    dec r17
    brne delay_outer
    ret
`;

const stack = `    ldi r16, hi8(RAMEND)
    out _SFR_IO_ADDR(SPH), r16
    ldi r16, lo8(RAMEND)
    out _SFR_IO_ADDR(SPL), r16
`;

export default [
    example('avr-add-carry', 'Add two 16-bit numbers', 'Zwei 16-Bit-Zahlen addieren',
        '; Add 0x00FA and 0x0008. Step ADD then ADC in the debugger.\n; The result is 0x0102 in r21:r20. ADC includes the low byte carry.', `    ldi r20, 0xfa
    ldi r21, 0
    ldi r22, 8
    ldi r23, 0
    add r20, r22
    adc r21, r23
finished:
    rjmp finished
`),
    example('avr-multiply', 'Multiply into two registers', 'In zwei Register multiplizieren',
        '; Multiply 18 by 19. MUL puts 0x0156 in r1:r0.\n; Copy the result into r21:r20 and clear r1 for convention with C callers.', `    ldi r18, 18
    ldi r19, 19
    mul r18, r19
    movw r20, r0
    clr r1
finished:
    rjmp finished
`),
    example('avr-copy-sram', 'Copy a table in SRAM', 'Eine Tabelle im SRAM kopieren',
        '; Copy four bytes from the start of SRAM to the next four locations.\n; Inspect SRAM in the debugger. X and Y advance with each LD and ST.', `    ldi r16, 11
    sts RAMSTART, r16
    ldi r16, 22
    sts RAMSTART+1, r16
    ldi r16, 33
    sts RAMSTART+2, r16
    ldi r16, 44
    sts RAMSTART+3, r16

    ldi r26, lo8(RAMSTART)
    ldi r27, hi8(RAMSTART)
    ldi r28, lo8(RAMSTART+4)
    ldi r29, hi8(RAMSTART+4)
    ldi r18, 4
copy_next:
    ld r16, X+
    st Y+, r16
    dec r18
    brne copy_next
finished:
    rjmp finished
`),
    example('avr-read-flash', 'Read a lookup table from flash', 'Eine Tabelle aus dem Flash lesen',
        '; Read the third table entry with LPM. Flash and SRAM use separate\n; address spaces. The result is 0x48 in r20.', `    ldi r30, lo8(table+2)
    ldi r31, hi8(table+2)
    lpm r20, Z
finished:
    rjmp finished

table:
    .byte 0x12, 0x24, 0x48, 0x81
`),
    example('avr-subroutine-stack', 'Save a register on the stack', 'Ein Register auf dem Stack sichern',
        '; Follow RCALL, PUSH, POP and RET in the debugger.\n; The caller keeps 0x35 in r18 and receives 0xA7 in r20.', `${stack}
    ldi r18, 0x35
    rcall read_value
finished:
    rjmp finished

read_value:
    push r18
    ldi r18, 0xa7
    mov r20, r18
    pop r18
    ret
`),
    example('avr-input-follow', 'Light an LED while a button is pressed', 'LED bei gedrückter Taste einschalten',
        '; Wire a button from PD2 to GND and an LED with resistor from PB0 to GND.\n; On an Uno or Nano, PD2 is D2 and PB0 is D8. The pull-up holds PD2 high\n; when the button is open. SBIC skips the next instruction for a low input.', `    cbi _SFR_IO_ADDR(DDRD), 2
    sbi _SFR_IO_ADDR(PORTD), 2
    sbi _SFR_IO_ADDR(DDRB), 0
sample_button:
    sbic _SFR_IO_ADDR(PIND), 2
    rjmp released
    sbi _SFR_IO_ADDR(PORTB), 0
    rjmp sample_button
released:
    cbi _SFR_IO_ADDR(PORTB), 0
    rjmp sample_button
`),
    example('avr-button-latch', 'Toggle an LED once per button press', 'LED pro Tastendruck einmal umschalten',
        '; Wire PD2 to GND through a button and PB0 to GND through an LED and resistor.\n; Uno and Nano use D2 and D8. Wait for release so a held button only toggles\n; once. With a physical button, contact bounce can cause extra transitions.', `    cbi _SFR_IO_ADDR(DDRD), 2
    sbi _SFR_IO_ADDR(PORTD), 2
    sbi _SFR_IO_ADDR(DDRB), 0
wait_press:
    sbic _SFR_IO_ADDR(PIND), 2
    rjmp wait_press
    sbi _SFR_IO_ADDR(PINB), 0
wait_release:
    sbis _SFR_IO_ADDR(PIND), 2
    rjmp wait_release
    rjmp wait_press
`),
    example('avr-led-counter', 'Count in binary with four LEDs', 'Mit vier LEDs binär zählen',
        '; Wire LEDs with resistors from PB0 through PB3 to GND.\n; On the Uno or Nano these are D8 through D11. Show 0 through 15 in binary.', `${stack}
    ldi r16, 0x0f
    out _SFR_IO_ADDR(DDRB), r16
    clr r18
display:
    out _SFR_IO_ADDR(PORTB), r18
    rcall wait_quarter_second
    inc r18
    andi r18, 0x0f
    rjmp display
${delay}`),
    example('avr-led-chase', 'Move one light across four LEDs', 'Ein Licht über vier LEDs wandern lassen',
        '; Wire LEDs with resistors from PB0 through PB3 to GND.\n; On the Uno or Nano these are D8 through D11. Shift a single bit across them.', `${stack}
    ldi r16, 0x0f
    out _SFR_IO_ADDR(DDRB), r16
    ldi r18, 1
display:
    out _SFR_IO_ADDR(PORTB), r18
    rcall wait_quarter_second
    lsl r18
    cpi r18, 0x10
    brlo display
    ldi r18, 1
    rjmp display
${delay}`),
    example('avr-timer-match', 'Count milliseconds with Timer0', 'Mit Timer0 Millisekunden zählen',
        '; At 16 MHz, Timer0 counts 250 ticks with a divide-by-64 prescaler\n; to make a 1 ms interval. Toggle the LED on PB0 every 250 matches.\n; In the debugger, watch r18 count the remaining matches.', `    sbi _SFR_IO_ADDR(DDRB), 0
    ldi r16, 249
    out _SFR_IO_ADDR(OCR0A), r16
    ldi r16, (1 << WGM01)
    out _SFR_IO_ADDR(TCCR0A), r16
    ldi r16, (1 << CS01) | (1 << CS00)
    out _SFR_IO_ADDR(TCCR0B), r16

    ldi r17, (1 << OCF0A)
    ldi r18, 250
wait_match:
    sbis _SFR_IO_ADDR(TIFR0), OCF0A
    rjmp wait_match
    out _SFR_IO_ADDR(TIFR0), r17
    dec r18
    brne wait_match
    sbi _SFR_IO_ADDR(PINB), 0
    ldi r18, 250
    rjmp wait_match
`),
    example('avr-uart-hello', 'Print a greeting over UART', 'Eine Begrüßung über UART ausgeben',
        '; Read the string from flash and send it to the Controller serial console.\n; USART0 uses 9600 baud, 8 data bits, no parity, 1 stop bit at 16 MHz.', String.raw`    clr r16
    sts UBRR0H, r16
    ldi r16, 103
    sts UBRR0L, r16
    ldi r16, (1 << UCSZ01) | (1 << UCSZ00)
    sts UCSR0C, r16
    ldi r16, (1 << TXEN0)
    sts UCSR0B, r16
    ldi r30, lo8(message)
    ldi r31, hi8(message)
send_next:
    lpm r20, Z+
    tst r20
    breq finished
wait_ready:
    lds r16, UCSR0A
    sbrs r16, UDRE0
    rjmp wait_ready
    sts UDR0, r20
    rjmp send_next
finished:
    rjmp finished

message:
    .asciz "AVR says hello!\r\n"
`),
    example('avr-pwm-led', 'Dim an LED with Timer0 PWM', 'Eine LED mit Timer0-PWM dimmen',
        '; Wire an LED and resistor from OC0A to GND. OC0A is PD6 on the\n; ATmega328P and ATmega168P (Uno/Nano D6) and PB7 on the Mega (D13).\n; Change OCR0A from 63 to 127 or 191 to try about 50% or 75% duty.', `#if defined(__AVR_ATmega2560__)
    sbi _SFR_IO_ADDR(DDRB), 7
#else
    sbi _SFR_IO_ADDR(DDRD), 6
#endif
    ldi r16, 63
    out _SFR_IO_ADDR(OCR0A), r16
    ldi r16, (1 << COM0A1) | (1 << WGM01) | (1 << WGM00)
    out _SFR_IO_ADDR(TCCR0A), r16
    ldi r16, (1 << CS00)
    out _SFR_IO_ADDR(TCCR0B), r16
finished:
    rjmp finished
`)
];
