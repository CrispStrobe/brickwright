// SPDX-License-Identifier: BSD-3-Clause

import {asmExamplesFor} from './bw-asm/examples.js';
import {ARDUINO_SKETCH_BOARDS} from './bw-debug/arduino-sketch.js';
import {ackActionPrefix, ackInAppRoutes, ackUsesPackagedCompiler} from './bw-lang/ack.js';

const makeExample = (id, en, de, language, machine, route, runProfile, source, options = {}) => ({
    id, title: {en, de}, language, machine, kind: machine ? 'simulator' : 'stage', routes: [route],
    runProfile, source: source.trim() + '\n', ...options
});

const directC = (id, en, de, machine, source, options) =>
    makeExample('c-direct-' + id, en, de, 'c', machine, 'direct-c', 'bw-run-direct-c', source, options);

const digital8051 = `
/* Inspect P1 in the debugger. Bits 0 and 1 have opposite levels. */
__sfr __at (0x90) port1;

void main(void) {
    port1 = 0xfe;  /* P1.0 low, P1.1 high */
    for (;;) {}
}
`;

const directBoardExamples = [
    directC('stage-message', 'Say a message from C via Blocks', 'Eine Nachricht aus C über Blöcke sagen', null, String.raw`
#include <stdio.h>

int main(void) {
    puts("A message from C via Blocks!");
    return 0;
}
`),
    directC('8051-pin-pattern', 'Set a two-pin 8051 pattern', 'Ein 8051-Muster aus zwei Pins setzen', 'stc12c5a60s2',
        digital8051, {machines: ['stc12c5a16s2', 'stc15f2k60s2', 'stc15w408as', 'stc89c52', 'stc89c52rc']}),
    directC('pico-gpio25', 'Turn on Pico GP25 from C', 'Pico GP25 aus C einschalten', 'pico', `
#define REG32(address) (*(volatile unsigned long *)(address))

int main(void) {
    const unsigned long pin = 1UL << 25;
    REG32(0x400140cc) = 5;   /* GPIO25_CTRL selects the SIO peripheral. */
    REG32(0xd0000014) = pin; /* SIO GPIO_OUT_SET sets GP25 high. */
    REG32(0xd0000024) = pin; /* SIO GPIO_OE_SET enables the output driver. */
    for (;;) {}
}
`),
    directC('stm32-pa5', 'Turn on STM32 PA5 from C', 'STM32 PA5 aus C einschalten', 'stm32f030', `
#define REG32(address) (*(volatile unsigned long *)(address))

int main(void) {
    REG32(0x40021014) |= 1UL << 17; /* RCC_AHBENR enables the GPIOA clock. */
    REG32(0x48000000) = (REG32(0x48000000) & ~(3UL << 10)) | (1UL << 10);
    REG32(0x48000018) = 1UL << 5;   /* GPIOA_BSRR sets PA5 high. */
    for (;;) {}
}
`),
    directC('eater-via-mask', 'Drive a 6502 VIA port from C', 'Einen 6502-VIA-Port aus C ansteuern', 'eater6502', `
#define PORT_B (*(volatile unsigned char *)0x6000)
#define DIR_B (*(volatile unsigned char *)0x6002)

int main(void) {
    DIR_B = 0xff;           /* Make all eight port B pins outputs. */
    PORT_B = 0x2a;          /* LEDs 1, 3 and 5 light on the Circuit bench. */
    for (;;) {}
}
`, {machines: ['w65c02'], kind: 'circuit', circuitId: 'eater6502-blink'}),
    directC('esp8266-gpio5', 'Turn on ESP8266 GPIO5 from C', 'ESP8266 GPIO5 aus C einschalten', 'esp8266', `
#include <Arduino.h>

void setup(void) {
    pinMode(5, OUTPUT);
    digitalWrite(5, HIGH);
}

void loop(void) {}
`)
];

const nativeCExamples = [
    makeExample('c-smallerc-triangular', 'Sum a range with Smaller C', 'Einen Zahlenbereich mit Smaller C summieren',
        'c', 'i8086', 'smallerc', 'bw-run-c-8086', String.raw`
/* Add 1 through 6. The DOS console should show 21. */
void bw_print_num(int value);

int main(void) {
    int i, sum = 0;
    for (i = 1; i <= 6; i++) sum += i;
    bw_print_num(sum);
    return 0;
}
`),
    makeExample('c-sdcc-z80-port-mask', 'Send a Z80 arithmetic result with SDCC', 'Ein Z80-Rechenergebnis mit SDCC senden',
        'c', 'z80', 'sdcc-z80', 'bw-run-c-z80', String.raw`
/* Read the result in Serial. A wired output latch on port 0 also shows 0x2a. */
__sfr __at (0x00) output_latch;
__sfr __at (0x80) acia_status_control;
__sfr __at (0x81) acia_data;

static void send_char(unsigned char value) {
    while (!(acia_status_control & 2)) {}
    acia_data = value;
}

void main(void) {
    unsigned char mask = (1u << 5) | (1u << 3) | (1u << 1);
    output_latch = mask;
    acia_status_control = 0x03; /* Reset the MC6850 serial interface. */
    acia_status_control = 0x15; /* 8 data bits, no parity, 1 stop bit. */
    send_char('0' + mask / 10);
    send_char('0' + mask % 10);
    send_char('\r');
    send_char('\n');
    for (;;) {}
}
`),
    makeExample('c-shecc-array-sum', 'Sum an array with shecc', 'Ein Array mit shecc summieren',
        'c', 'riscv32', 'shecc', 'bw-run-c-riscv', String.raw`
/* Use the in-app shecc compiler and read the RISC-V console. */
int main(void) {
    int values[4];
    values[0] = 4;
    values[1] = 7;
    values[2] = 12;
    values[3] = 19;
    int total = 0;
    for (int i = 0; i < 4; i++) total += values[i];
    printf("Array total: %d\n", total);
    return 0;
}
`, {riscvCRoute: 'browser'}),
    makeExample('c-arduino-encoded-pulse', 'Encode a number as Arduino pin pulses', 'Eine Zahl mit Arduino-Pinimpulsen darstellen',
        'c', 'arduino-uno', 'arduino', 'bw-run-arduino-sketch', `
/* Watch digital pin 0. Three short pulses are followed by a longer pause. */
const int outputPin = 0;

void setup() {
    pinMode(outputPin, OUTPUT);
}

void loop() {
    for (int pulse = 0; pulse < 3; pulse++) {
        digitalWrite(outputPin, HIGH);
        delay(150);
        digitalWrite(outputPin, LOW);
        delay(150);
    }
    delay(700);
}
`, {machines: Object.keys(ARDUINO_SKETCH_BOARDS).filter(machine => !['arduino-uno', 'arduboy'].includes(machine))})
];

const ackConsoleC = `
#include <stdio.h>

int main(void) {
    volatile unsigned int answer = 6;
    if (answer * 7 == 42) puts("ACK execution 42");
    return 0;
}
`;

const ackCompactStcC = `
/* The compact C runtime uses the 8051 serial registers directly. */
#define SCON (*(volatile unsigned char *)0xFF98)
#define SBUF (*(volatile unsigned char *)0xFF99)

static void send(unsigned char b) {
    while (!(SCON & 2)) {}
    SCON &= 253;
    SBUF = b;
}

int main(void) {
    volatile unsigned int x = 21;
    send(x + x == 42 ? 'O' : 'X');
    send('K');
    send(10);
    return 0;
}
`;

const qualifiedAckPlatforms = new Set(['msdos86', 'z80bench', 'linux68k', 'msdos386', 'pc86',
    'stc12', 'stc15', 'stc15w', 'stc89']);
const compactAckPlatforms = new Set(['stc12', 'stc15w', 'stc89']);
const ackCExamples = ackInAppRoutes('c')
    .filter(route => qualifiedAckPlatforms.has(route.platform) && ackUsesPackagedCompiler(route))
    .flatMap(route => {
        const compact = compactAckPlatforms.has(route.platform);
        return (route.device ? [null, route.device] : [null]).map(machine => makeExample(
            `c-ack-${machine || 'in-app'}-${route.platform}`,
            compact ? 'Check a sum over 8051 serial (ACK C)' : 'Check a product on the console (ACK C)',
            compact ? 'Eine Summe über den 8051-Seriellport prüfen (ACK C)' : 'Ein Produkt in der Konsole prüfen (ACK C)',
            'c', machine, `ack:${route.platform}`, `${ackActionPrefix(route, machine)}-run`,
            compact ? ackCompactStcC : ackConsoleC, {routeLabel: route.label}
        ));
    });

const boardAssemblyExamples = [
    makeExample('asm-uno-nano-toggle', 'Toggle an AVR output with assembly', 'Einen AVR-Ausgang mit Assembler umschalten',
        'asm', 'arduino-uno', 'atmega328p', 'bw-asm-assemble', asmExamplesFor('arduino-uno')[0].source,
        {machines: ['arduino-nano']}),
    makeExample('asm-stc89c52-port-pattern', 'Set an STC89C52 output pattern', 'Ein STC89C52-Ausgangsmuster setzen',
        'asm', 'stc89c52', 'stc89c52', 'bw-asm-assemble', `
; Inspect P1 in the debugger after the single byte has been written.
    .area CODE (ABS)
    .org 0x0000
    mov 0x90, #0x2a
hold:
    sjmp hold
`)
];

export default [...directBoardExamples, ...nativeCExamples, ...ackCExamples, ...boardAssemblyExamples];
