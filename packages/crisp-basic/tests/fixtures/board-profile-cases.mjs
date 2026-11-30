// SPDX-License-Identifier: BSD-3-Clause
// Independent logical-board fixtures shared by real interpreter and compiled
// WASM qualification. This module has no target-registry or Node dependency.
export const BOARD_PROFILE_EXPECTED_TEXT = '1:1:0\r\n0:0:25\r\n1:1:30\r\n';

// Independent pin/package anchors: never derive these from the target registry
// being tested. Aliases must execute the same committed program and fixture.
export const BOARD_PROFILE_CASES = Object.freeze([
    {name: '8051', id: 'mcu', file: '8051', out: 8, input: 9, outName: 'P1.0', inputName: 'P1.1', excluded: 64},
    {name: 'stc15', id: 'stc15_mcu', file: 'stc15', out: 44, input: 45, outName: 'P5.4', inputName: 'P5.5', excluded: 32},
    {name: 'stm32', id: 'stm32f030', file: 'stm32', out: 17, input: 0, outName: 'PB1', inputName: 'PA0', excluded: 8},
    {name: 'pico', id: 'pi_pico', file: 'pico', out: 25, input: 2, outName: 'GP25', inputName: 'GP2', excluded: 23},
    {name: 'nano', id: 'arduino_nano', file: 'nano', out: 13, input: 2, outName: 'D13', inputName: 'D2', excluded: 20},
    {name: 'esp8266', id: 'esp8266', file: 'esp8266', out: 12, input: 0, outName: 'GPIO12', inputName: 'GPIO0', excluded: 6},
    {name: 'microbit', id: 'microbit', file: 'microbit', out: 0, input: 2, outName: 'P0', inputName: 'P2', excluded: 3},
    {name: 'microbit-breakout', id: 'microbit_breakout', file: 'microbit-breakout', out: 8, input: 16, outName: 'P8', inputName: 'P16', excluded: 3},
    {name: 'uno', id: 'arduino_uno', out: 13, input: 2, outName: 'D13', inputName: 'D2', excluded: 20},
    {name: 'mega', id: 'arduino_mega', out: 69, input: 53, outName: 'A15', inputName: 'D53', excluded: 70},
    {name: 'calliope', id: 'calliopemini', out: 3, input: 0, outName: 'P3', inputName: 'P0', excluded: 4},
    {name: 'circuit-playground-express', id: 'circuit_playground_express', out: 7, input: 0,
        outName: 'A7', inputName: 'A0', excluded: 8},
    {name: 'pybadge', id: 'pybadge', out: 28, input: 7, outName: 'SCK', inputName: 'FREE', excluded: 4},
    {name: 'esp32-4848s040', id: 'esp32_4848s040', out: 44, input: 40,
        outName: 'GPIO44', inputName: 'GPIO40', excluded: 3},
    {name: 'attiny85', id: 'attiny85', out: 13, input: 8, outName: 'PB5', inputName: 'PB0', excluded: 14},
    {name: 'attiny88', id: 'attiny88', out: 31, input: 16, outName: 'PD7', inputName: 'PC0', excluded: 0},
    {name: 'attiny88-qfn32', id: 'attiny88_qfn32', out: 3, input: 24, outName: 'PA3', inputName: 'PD0', excluded: 4},
    {name: 'eater6502', id: 'eater6502', out: 15, input: 0, outName: 'VIA1.PB7', inputName: 'VIA1.PA0', excluded: 16}
].map(value => Object.freeze(value)));

export const BOARD_PROFILE_ALIAS_CASES = Object.freeze([
    {name: 'rp2040', id: 'pi_pico', file: 'pico', out: 25, input: 2, outName: 'GP25', inputName: 'GP2', excluded: 23},
    {name: '8266', id: 'esp8266', file: 'esp8266', out: 12, input: 0, outName: 'GPIO12', inputName: 'GPIO0', excluded: 6},
].map(value => Object.freeze(value)));

export function boardProfileExample(target) {
    // Both numeric BASIC IDs and named fixture terminals are independent
    // anchors above; do not generate either expectation from the catalog.
    return {
        source: `REM Logical GPIO qualification; no MCU firmware or physical I/O
signal%=${target.out}
sense%=${target.input}
PROCpinMode(signal%,"output")
PROCpinMode(sense%,"input-pullup")
PROCdigitalWrite(signal%,1)
PRINT STR$(FNdigitalRead(signal%))+":"+STR$(FNdigitalRead(sense%))+":"+STR$(FNmillis)
PROCdelay(25)
PROCdigitalToggle(signal%)
PRINT STR$(FNdigitalRead(signal%))+":"+STR$(FNdigitalRead(sense%))+":"+STR$(FNmillis)
PROCdelay(5)
PROCdigitalToggle(signal%)
PRINT STR$(FNdigitalRead(signal%))+":"+STR$(FNdigitalRead(sense%))+":"+STR$(FNmillis)
END
`,
        fixture: {schemaVersion: 1, pins: [target.outName, target.inputName],
            maxRequests: 32, maxTimeMs: 100, maxTraceEvents: 32, maxScheduledInputs: 4,
            inputs: [{pin: target.inputName, value: 0, atMs: 25},
                {pin: target.inputName, value: null, atMs: 30}]}
    };
}


export function boardProfileExpectedTrace(out, input) {
    return [
        {sequence: 1, atMs: 0, type: 'pin-mode', pin: out, mode: 'output'},
        {sequence: 2, atMs: 0, type: 'pin-mode', pin: input, mode: 'input-pullup'},
        {sequence: 3, atMs: 0, type: 'digital-write', pin: out, value: 1},
        {sequence: 4, atMs: 0, type: 'digital-read', pin: out, value: 1},
        {sequence: 5, atMs: 0, type: 'digital-read', pin: input, value: 1},
        {sequence: 6, atMs: 25, type: 'input', pin: input, value: 0},
        {sequence: 7, atMs: 25, type: 'delay', fromMs: 0, milliseconds: 25},
        {sequence: 8, atMs: 25, type: 'digital-toggle', pin: out, value: 0},
        {sequence: 9, atMs: 25, type: 'digital-read', pin: out, value: 0},
        {sequence: 10, atMs: 25, type: 'digital-read', pin: input, value: 0},
        {sequence: 11, atMs: 30, type: 'input', pin: input, value: null},
        {sequence: 12, atMs: 30, type: 'delay', fromMs: 25, milliseconds: 5},
        {sequence: 13, atMs: 30, type: 'digital-toggle', pin: out, value: 1},
        {sequence: 14, atMs: 30, type: 'digital-read', pin: out, value: 1},
        {sequence: 15, atMs: 30, type: 'digital-read', pin: input, value: 1}
    ];
}

