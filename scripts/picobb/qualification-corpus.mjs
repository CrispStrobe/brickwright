// SPDX-License-Identifier: BSD-3-Clause
// Fixed expected anchors for running CrispBASIC on PicoBB/RP2040.
//
// Each entry names a committed program, the wired Pico circuit it needs and
// the reference-host configuration that describes the same experiment. The
// anchors are literal values written from the library contract; they are not
// produced by either implementation at test time. Two independent checks
// consume them:
//   tests/picobb-reference.test.mjs  the real WASM interpreter with the
//                                    deterministic reference host;
//   ../../../test/crispbasic-picobb-rp2040.test.mjs  unmodified PicoBB
//                                    firmware on bw-board's rp2040js RP2040.
//
// A transition is a pad configuration the pin enters: `Low`/`High` for an
// output driving its latch, `Input` for a released input and `InputPullUp`.
// Writes that leave the pad unchanged produce no transition. `atMs` is the
// reference host's simulated time. On the emulated chip, a transition with
// anchor A must happen no earlier than A ms after the library's time origin
// and before the program's next PROCdelay deadline after A.

export const PICOBB_CORPUS = Object.freeze([
    {
        id: 'circuit-blink',
        file: 'examples/circuit-blink.bas',
        circuit: {leds: [13], buttons: []},
        inputs: [],
        text: 'Simulated 2000 ms\r\n',
        deadlines: [250, 500, 750, 1000, 1250, 1500, 1750, 2000],
        transitions: [
            [0, 13, 'Low'], [0, 13, 'High'], [250, 13, 'Low'], [500, 13, 'High'], [750, 13, 'Low'],
            [1000, 13, 'High'], [1250, 13, 'Low'], [1500, 13, 'High'], [1750, 13, 'Low']
        ]
    },
    {
        id: 'procedure-pulses',
        file: 'examples/procedure-pulses.bas',
        circuit: {leds: [13], buttons: []},
        inputs: [],
        text: '         5\r\n',
        deadlines: [2, 5],
        transitions: [[0, 13, 'Low'], [0, 13, 'High'], [2, 13, 'Low'], [2, 13, 'High'], [5, 13, 'Low']]
    },
    {
        id: 'board-target-pico',
        file: 'examples/board-targets/pico.bas',
        circuit: {leds: [25], buttons: [2]},
        // value 0 = button closed to GND; null = released (reference: stimulus released).
        inputs: [{pin: 2, value: 0, atMs: 25}, {pin: 2, value: null, atMs: 30}],
        text: '1:1:0\r\n0:0:25\r\n1:1:30\r\n',
        deadlines: [25, 30],
        transitions: [[0, 25, 'Low'], [0, 2, 'InputPullUp'], [0, 25, 'High'], [25, 25, 'Low'], [30, 25, 'High']],
        // rp2040js (via bw-board's adapter) updates GPIO_IN only for pins the
        // chip is NOT driving, so reading back an output pad returns a stale 0.
        // Silicon and the Circuit host read the driven pad level. This first
        // column is therefore not qualified by the emulator; it is reported,
        // not adjusted.
        emulatedText: '0:1:0\r\n0:0:25\r\n0:1:30\r\n',
        emulatorGap: 'output-pad read-back'
    },
    {
        id: 'latch',
        file: 'pico/examples/latch.bas',
        circuit: {leds: [15], buttons: [3]},
        inputs: [{pin: 3, value: 0, atMs: 35}],
        text: '         1\r\n         0\r\n         0\r\n        50\r\n',
        deadlines: [10, 20, 30, 50],
        transitions: [
            [0, 15, 'Low'], [0, 15, 'High'], [10, 15, 'InputPullUp'], [20, 15, 'High'],
            [30, 15, 'Low'], [30, 3, 'InputPullUp'], [50, 3, 'Input']
        ]
    },
    {
        id: 'errors',
        file: 'pico/examples/errors.bas',
        circuit: {leds: [13], buttons: []},
        inputs: [],
        text: [
            '202 Simulation invalid-mode: expected input, output or input-pullup',
            '201 Simulation invalid-pin: unknown or invalid logical pin',
            '201 Simulation invalid-pin: unknown or invalid logical pin',
            '203 Simulation invalid-level: expected numeric 0 or 1',
            '205 Simulation pin-not-output: pin is not configured as output',
            '205 Simulation pin-not-output: pin is not configured as output',
            '204 Simulation invalid-time: expected nonnegative integer milliseconds',
            '204 Simulation invalid-time: expected nonnegative integer milliseconds',
            '201 Simulation invalid-pin: unknown or invalid logical pin',
            'Elapsed: 0', ''
        ].join('\r\n'),
        deadlines: [],
        transitions: []
    }
]);

/**
 * The console pins are a deliberate narrowing of the pi_pico profile, not a
 * shared anchor: the reference host admits logical 0/1, this firmware build
 * owns them for UART0. The refusal is a normal untrapped BASIC error; its ERL
 * is the library line that raised it (the reference reports the caller).
 */
export const PICOBB_CONSOLE_REFUSAL = Object.freeze({
    id: 'simulation-console-pins',
    file: 'examples/simulation.bas',
    emulatedText: '\r\nSimulation invalid-pin: unknown or invalid logical pin at line 65288\r\n',
    transitions: []
});

/** Reference-host trace -> the pad transitions the same requests imply. */
export function referenceTransitions (trace) {
    const pins = new Map();
    const pad = ({mode, latch}) => mode === 'output' ? (latch ? 'High' : 'Low') :
        mode === 'input-pullup' ? 'InputPullUp' : 'Input';
    const result = [];
    for (const event of trace) {
        if (!['pin-mode', 'digital-write', 'digital-toggle'].includes(event.type)) continue;
        const state = pins.get(event.pin) || {mode: 'input', latch: 0};
        const before = pad(state);
        if (event.type === 'pin-mode') state.mode = event.mode;
        else state.latch = event.value;
        pins.set(event.pin, state);
        const after = pad(state);
        if (after !== before) result.push([event.atMs, event.pin, after]);
    }
    return result;
}
