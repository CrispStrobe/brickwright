// SPDX-License-Identifier: BSD-3-Clause
import {CARDIAC_EXAMPLES} from './cardiac-examples.js';
import {calliopePseudocodeExamples, microbitPseudocodeExamples} from './code-example-calliope-pseudocode.js';
import {stm32f030CExamples} from './code-example-stm32f030-c.js';
import {attiny85CExamples} from './code-example-attiny85-c.js';

const set = (language, machine, targets, rows) => rows.map(([id, title, source, kind = 'simulator', options = {}]) => ({
    id: `${machine}-starter-${id}`, title, source: source.trim() + '\n', language, machine, kind, ...targets, ...options
}));

// The Calliope Code dock uses the same micro:bit Python simulator. These
// examples use that shared API. Real-board MicroPython export is micro:bit only.
const microbit = [
    ['hello', 'Scroll a greeting', 'from microbit import *\ndisplay.scroll("HELLO")'],
    ['heart', 'Show a heart', 'from microbit import *\ndisplay.show(Image.HEART)'],
    ['pixels', 'Draw a diagonal', 'from microbit import *\nfor i in range(5):\n    display.set_pixel(i, i, 9)'],
    ['count', 'Count down from three', 'from microbit import *\nfor count in range(3, 0, -1):\n    display.show(str(count))\n    sleep(400)\ndisplay.show(Image.YES)'],
    ['button', 'Choose an icon with A or B', 'from microbit import *\ndisplay.show("?")\nwhile True:\n    if button_a.was_pressed():\n        display.show(Image.YES)\n    if button_b.was_pressed():\n        display.show(Image.NO)\n    sleep(30)'],
    ['light', 'Use light to choose an icon', 'from microbit import *\nwhile True:\n    level = display.read_light_level()\n    display.show(Image.ASLEEP if level < 80 else Image.HAPPY)\n    sleep(200)'],
    ['shake', 'Count shakes', 'from microbit import *\nshakes = 0\ndisplay.show("0")\nwhile True:\n    if accelerometer.was_gesture("shake"):\n        shakes = (shakes + 1) % 10\n        display.show(str(shakes))\n    sleep(30)'],
    ['temperature', 'Read temperature on demand', 'from microbit import *\ndisplay.show("T")\nwhile True:\n    if button_a.was_pressed():\n        display.scroll(str(temperature()) + " C")\n    sleep(30)'],
    ['pin-in', 'Read the edge connector', 'from microbit import *\npin0.set_pull(pin0.PULL_DOWN)\nwhile True:\n    display.set_pixel(2, 2, 9 * pin0.read_digital())\n    sleep(40)', 'circuit'],
    ['button-counter', 'Count button A presses', 'from microbit import *\ncount = 0\ndisplay.show("0")\nwhile True:\n    count = (count + button_a.get_presses()) % 10\n    display.show(str(count))\n    sleep(100)'],
    ['fill-display', 'Fill the display one column at a time', 'from microbit import *\nfor x in range(5):\n    for y in range(5):\n        display.set_pixel(x, y, 3 + x)\n    sleep(150)'],
    ['pin-out', 'Pulse a digital output', 'from microbit import *\nfor pulse in range(5):\n    pin1.write_digital(1)\n    display.show(Image.DIAMOND)\n    sleep(250)\n    pin1.write_digital(0)\n    display.clear()\n    sleep(250)\nprint("Pulse train done")', 'circuit']
];

const arduboy = [
    ['hello', 'Show a greeting', `console.setCursor(4, 8);
console.print(F("Hello, Arduboy!"));`],
    ['pixel', 'Plot one pixel', `console.drawPixel(64, 32, WHITE);`],
    ['lines', 'Draw crossing lines', `console.drawLine(1, 1, 126, 62, WHITE);
console.drawLine(1, 62, 126, 1, WHITE);`],
    ['shapes', 'Compare outline and filled shapes', `console.drawRect(8, 8, 24, 24, WHITE);
console.fillRect(44, 8, 24, 24, WHITE);`],
    ['circle', 'Draw concentric circles', `for (int radius = 4; radius <= 28; radius += 4) console.drawCircle(64, 32, radius, WHITE);`],
    ['button', 'Light a square with A', `if (console.pressed(A_BUTTON)) console.fillRect(54, 22, 20, 20, WHITE);
else console.drawRect(54, 22, 20, 20, WHITE);`],
    ['grid', 'Draw a grid of dots', `for (int x = 8; x < 128; x += 8) {
    for (int y = 8; y < 64; y += 8) console.drawPixel(x, y, WHITE);
}`],
    ['bar', 'Animate a growing bar', `int width = console.frameCount % 101;
console.drawRect(13, 26, 102, 12, WHITE);
console.fillRect(14, 27, width, 10, WHITE);`],
    ['bounce', 'Bounce a dot from side to side', `int x = console.frameCount % 240;
if (x > 120) x = 240 - x;
console.fillCircle(x + 3, 32, 3, WHITE);`],
    ['score', 'Count presses with an on-screen score', `static unsigned int score;
static bool held;
bool down = console.pressed(A_BUTTON);
if (down && !held) ++score;
held = down;
console.setCursor(8, 24);
console.print(F("Score: "));
console.print(score);`],
    ['controls', 'Move a marker with the D-pad', `static int x = 64, y = 32;
if (console.pressed(LEFT_BUTTON) && x > 2) --x;
if (console.pressed(RIGHT_BUTTON) && x < 125) ++x;
if (console.pressed(UP_BUTTON) && y > 2) --y;
if (console.pressed(DOWN_BUTTON) && y < 61) ++y;
console.fillCircle(x, y, 2, WHITE);`]
].map(([id, title, body]) => [id, title, `#include <Arduboy2.h>

Arduboy2 console;

void setup() {
    console.begin();
    console.setFrameRate(30);
}

void loop() {
    if (!console.nextFrame()) return;
    console.clear();
${body.split('\n').map(line => '    ' + line).join('\n')}
    console.display();
}`, 'simulator', {runProfile: 'bw-run-arduino-sketch'}]);

const nqc = [
    ['pulse', 'Pulse motor A', 'OnFwd(OUT_A);\nWait(25);\nOff(OUT_A);'],
    ['reverse', 'Reverse motor C', 'OnRev(OUT_C);\nWait(35);\nOff(OUT_C);'],
    ['differential', 'Turn with opposite motor directions', 'OnFwd(OUT_A);\nOnRev(OUT_C);\nWait(25);\nOff(OUT_AC);'],
    ['loop', 'Repeat three short moves', 'repeat(3) {\n    OnFwd(OUT_AC);\n    Wait(10);\n    Off(OUT_AC);\n    Wait(15);\n}'],
    ['power', 'Use two motor power levels', 'SetPower(OUT_A, 2);\nOnFwd(OUT_A);\nWait(20);\nSetPower(OUT_A, 7);\nWait(20);\nOff(OUT_A);'],
    ['brake', 'Compare coasting and braking', 'OnFwd(OUT_C);\nWait(30);\nFloat(OUT_C);\nWait(30);\nOff(OUT_C);'],
    ['touch', 'Back away when a touch sensor is pressed', 'SetSensor(SENSOR_1, SENSOR_TOUCH);\nif (SENSOR_1 == 1) {\n    OnRev(OUT_AC);\n} else {\n    OnFwd(OUT_AC);\n}\nWait(25);\nOff(OUT_AC);'],
    ['light', 'Slow down on a darker surface', 'SetSensor(SENSOR_2, SENSOR_LIGHT);\nif (SENSOR_2 < 45) {\n    SetPower(OUT_A, 2);\n} else {\n    SetPower(OUT_A, 6);\n}\nOnFwd(OUT_A);\nWait(20);\nOff(OUT_A);'],
    ['counter', 'Use a variable to count moves', 'int move;\nfor (move = 0; move < 4; move++) {\n    OnFwd(OUT_C);\n    Wait(10);\n    Off(OUT_C);\n    Wait(10);\n}'],
    ['pivot', 'Pivot left, then pivot right', 'OnFwd(OUT_A);\nWait(15);\nOff(OUT_A);\nOnFwd(OUT_C);\nWait(15);\nOff(OUT_C);'],
    ['phases', 'Run two motors at staggered times', 'OnFwd(OUT_A);\nWait(10);\nOnFwd(OUT_C);\nWait(15);\nOff(OUT_A);\nWait(10);\nOff(OUT_C);'],
    ['timer', 'End a move with a timer', 'ClearTimer(0);\nOnFwd(OUT_AC);\nwhile (Timer(0) < 3) {\n    Wait(1);\n}\nOff(OUT_AC);']
].map(([id, title, body]) => [id, title,
    `task main() {\n${body.split('\n').map(line => '    ' + line).join('\n')}\n}`]);

const cp1 = [
    ['display', 'Display a constant', 'AKO 42\nshow: ANZ\nSPU show'],
    ['add', 'Add two numbers', 'AKO 19\nADD value\nshow: ANZ\nSPU show\nvalue: DATA 23'],
    ['subtract', 'Subtract from the accumulator', 'AKO 80\nSUB value\nshow: ANZ\nSPU show\nvalue: DATA 17'],
    ['memory', 'Store and read a cell', 'AKO 42\nABS saved\nAKO 0\nLDA saved\nshow: ANZ\nSPU show\nsaved: DATA 0'],
    ['double', 'Double a number by adding it to itself', 'LDA value\nADD value\nshow: ANZ\nSPU show\nvalue: DATA 21'],
    ['branch', 'Branch when two values match', 'AKO 42\nVGL answer\nSPB show\nAKO 0\nshow: ANZ\nSPU show\nanswer: DATA 42'],
    ['compare', 'Compare with a larger number', 'AKO 80\nVGR threshold\nSPB high\nAKO 0\nSPU show\nhigh: AKO 1\nshow: ANZ\nSPU show\nthreshold: DATA 50'],
    ['sum-three', 'Add three stored measurements', 'LDA first\nADD second\nADD third\nshow: ANZ\nSPU show\nfirst: DATA 12\nsecond: DATA 16\nthird: DATA 14'],
    ['countdown', 'Display a countdown to zero', 'AKO 3\nloop: ANZ\nVZG 25\nVGL zero\nSPB stop\nSUB one\nSPU loop\nstop: SPU stop\nzero: DATA 0\none: DATA 1'],
    ['paced', 'Alternate between two displayed values', 'again: AKO 0\nANZ\nVZG 25\nAKO 1\nANZ\nVZG 25\nSPU again'],
    ['output', 'Set a port output', 'AKO 1\nP2A 1\nshow: ANZ\nSPU show', 'circuit'],
    ['input', 'Read a port input', 'again: P1E 1\nANZ\nSPU again', 'circuit']
];

const cardiac = [
    ...Object.values(CARDIAC_EXAMPLES).map(example => [
        example.id, example.title, example.source, example.id === 'cardiac-night-light' ? 'circuit' : 'simulator',
        {inputDeck: example.input.join('\n')}
    ]),
    ['literal', 'Print a stored constant', 'ENTRY start\nORG 01\nstart: OUT sample\nHRS\nORG 80\nsample: DAT 42'],
    ['subtract', 'Find the difference', 'ENTRY start\nORG 01\nstart: CLA high\nSUB low\nSTO result\nOUT result\nHRS\nORG 80\nhigh: DAT 72\nlow: DAT 30\nresult: DAT 0'],
    ['scale', 'Multiply by ten with a shift', 'ENTRY start\nORG 01\nstart: CLA digit\nSFT 10\nSTO result\nOUT result\nHRS\nORG 80\ndigit: DAT 4\nresult: DAT 0'],
    ['double', 'Double a stored number', 'ENTRY start\nORG 01\nstart: CLA sample\nADD sample\nSTO result\nOUT result\nHRS\nORG 80\nsample: DAT 21\nresult: DAT 0'],
    ['rotate-digits', 'Move the tens digit into the units place', 'ENTRY start\nORG 01\nstart: CLA sample\nSFT 01\nSTO result\nOUT result\nHRS\nORG 80\nsample: DAT 42\nresult: DAT 0'],
    ['positive', 'Report the sign of a number', 'ENTRY start\nORG 01\nstart: CLA sample\nTAC negative\nOUT yes\nHRS\nnegative: OUT no\nHRS\nORG 80\nsample: DAT -4\nyes: DAT 1\nno: DAT 0']
];

const kim1 = [
    ['memory', 'Store a byte in zero page', 'A9 2A 85 10 00'],
    ['addition', 'Add with carry cleared', '18 A9 13 69 17 85 10 00'],
    ['subtraction', 'Subtract with carry set', '38 A9 4B E9 21 85 10 00'],
    ['loop', 'Count down in X', 'A2 04 CA D0 FD 86 10 00'],
    ['index', 'Read a byte from a table', 'A2 01 BD 08 02 85 10 00 11 2A 33'],
    ['stack', 'Save and restore the accumulator', 'A9 2A 48 A9 00 68 85 10 00'],
    ['square', 'Double a byte with a bit shift', 'A9 15 0A 85 10 00'],
    ['mask', 'Keep the low nibble', 'A9 AA 29 0F 85 10 00'],
    ['increment', 'Increment a byte in memory', 'A9 29 85 10 E6 10 00'],
    ['subroutine', 'Call a subroutine', 'A9 21 20 08 02 85 10 00 18 69 09 60'],
    ['output', 'Light the first output bit', 'A9 FF 8D 01 17 A9 01 8D 00 17 00', 'circuit'],
    ['input', 'Copy the lower four input bits', 'A9 FF 8D 01 17 A9 00 8D 03 17 AD 02 17 29 0F 8D 00 17 00', 'circuit']
].map(([id, title, bytes, kind]) => [id, title, `; ${title}.${kind ? ' Inspect port A after BRK.' : ' Inspect $0010 after BRK.'}\n0200: ${bytes}`, kind]);

const microtronic = [
    ['number', 'Display one hex digit', '1A0 F10 F00'],
    ['digits', 'Display two digits', '140 121 F20 F00'],
    ['sum', 'Add two registers', '120 131 410 F10 F00'],
    ['mask', 'Keep one bit with AND', '1D0 340 F10 F00'],
    ['compare', 'Branch on equality', '130 930 E05 100 C06 1F0 F10 F00'],
    ['subroutine', 'Call a subroutine', '140 B06 F10 F00\n06: 510 F07'],
    ['loop', 'Count down through zero', '140 F10 710 E05 C01 F10 F00'],
    ['increment', 'Increment a register twice', '150 510 510 F10 F00'],
    ['counter', 'Count in binary on the outputs', '100 FE0 510 C01', 'circuit'],
    ['compare-different', 'Display a different result when values differ', '130 940 E05 120 C06 170 F10 F00'],
    ['keypad', 'Read a keypad digit', 'FF0 F10 F00'],
    ['output', 'Set a digital output pattern', '1A0 FE0 F00', 'circuit'],
    ['input', 'Copy the digital input to output', 'FD0 FE0 C00', 'circuit']
].map(([id, title, words, kind]) => [id, title, `; ${title}.\n00: ${words}`, kind]);

export const hardwareCodeExamples = [
    ...set('c', 'stm32f030', {routes: ['direct-c']}, [
        ['pa5', {en: 'Turn on STM32 PA5 from C', de: 'STM32 PA5 mit C einschalten'}, `#define REG32(address) (*(volatile unsigned long *)(address))

int main(void) {
    REG32(0x40021014) |= 1UL << 17; /* RCC_AHBENR enables the GPIOA clock. */
    REG32(0x48000000) = (REG32(0x48000000) & ~(3UL << 10)) | (1UL << 10);
    REG32(0x48000018) = 1UL << 5;   /* GPIOA_BSRR sets PA5 high. */
    for (;;) {}
}`, 'circuit', {circuitPath: 'stm32f030-pa5-c.json', runProfile: 'bw-run-direct-c'}],
        ...stm32f030CExamples
    ]),
    ...set('c', 'arduboy', {routes: ['arduino']}, arduboy),
    ...set('c', 'attiny85', {routes: ['arduino']}, attiny85CExamples),
    ...set('micropython', 'microbit', {routes: ['microbit-python-simulator', 'microbit-hardware']}, microbit),
    ...set('micropython', 'calliopemini', {routes: ['microbit-python-simulator']}, microbit),
    ...calliopePseudocodeExamples, ...microbitPseudocodeExamples,
    ...set('nqc', 'stage', {machine: null, routes: ['robot-lab-rcx']},
        nqc.map(([id, title, source]) => [id, title, source, 'stage'])),
    ...set('nqc', 'rcx', {routes: ['robot-lab-rcx', 'rcx2-hardware']}, nqc),
    ...set('cp1', 'kosmos-cp1', {routes: ['cp1-monitor']}, cp1),
    ...set('cardiac', 'cardiac', {routes: ['cardiac-simulator']}, cardiac),
    ...set('kim1', 'kim1', {routes: ['kim1-simulator']}, kim1),
    ...set('microtronic', 'microtronic', {routes: ['microtronic-behavioral', 'microtronic-tms1600']}, microtronic)
];

export default hardwareCodeExamples;
