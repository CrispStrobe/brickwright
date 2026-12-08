#!/usr/bin/env node
// Seat the CrispLib I2C benches on a breadboard with power rails.
//
// The authored benches drew every supply connection from one VCC and one GND
// symbol, so 31 wires fanned out over the Uno's header. Here the parts sit on
// a full breadboard: the two symbols feed the top rails, the top rails feed the
// bottom ones, each part reaches its rail through a short jumper, and SDA/SCL
// run on two bus columns. The Uno and the symbols stay off the board, so
// reseatCrispLibCircuit still finds `uno`, `VCC` and `GND` as before.
//
// The script refuses to write unless the seated circuit connects exactly the
// same part terminals as the authored one.
//
//   node scripts/seat-crisplib-i2c-bench.mjs [--check]
import {readFileSync, writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {loadCircuitModel} from './lib/polarity-oracle.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const {Circuit} = await loadCircuitModel(root);
const BOARD = 'bb1';

// Hole leads per part. Columns: expander DIP 3-10, probe pulldowns 7-14,
// SDA bus 20, SCL bus 22, pull-ups 16-22, button 28, LED 27-32,
// backpack DIP 36-43, LCD header 46-61.
const seats = {
    sclR: {a: 'c18', b: 'c22'},
    sdaR: {a: 'd16', b: 'd20'},
    expander: {vcc: 'e3', sda: 'e4', scl: 'e5', int: 'e6', p7: 'e7', p6: 'e8', p5: 'e9', p4: 'e10',
        a0: 'f3', a1: 'f4', a2: 'f5', p0: 'f6', p1: 'f7', p2: 'f8', p3: 'f9', gnd: 'f10'},
    probeR7: {a: 'a7', b: 'a11'},
    probeR6: {a: 'b8', b: 'b12'},
    probeR5: {a: 'c9', b: 'c13'},
    probeR4: {a: 'd10', b: 'd14'},
    probeR1: {a: 'g7', b: 'g11'},
    probeR3: {a: 'h9', b: 'h13'},
    expButton: {a: 'e28', b: 'f28'},
    expLedR: {a: 'g27', b: 'g31'},
    expLed: {anode: 'h31', cathode: 'h32'},
    backpack: {vcc: 'e36', sda: 'e37', scl: 'e38', int: 'e39', p7: 'e40', p6: 'e41', p5: 'e42', p4: 'e43',
        a0: 'f36', a1: 'f37', a2: 'f38', p0: 'f39', p1: 'f40', p2: 'f41', p3: 'f42', gnd: 'f43'},
    lcd: {vss: 'a46', vdd: 'a47', v0: 'a48', rs: 'a49', rw: 'a50', e: 'a51', d0: 'a52', d1: 'a53', d2: 'a54',
        d3: 'a55', d4: 'a56', d5: 'a57', d6: 'a58', d7: 'a59', a: 'a60', k: 'a61'},
    lcdLedR: {a: 'h56', b: 'h60'}
};

// Jumpers on the board: [from hole, to hole, colour].
const jumpers = [
    // Top rails feed the bottom rails.
    ['t+63', 'b+63', 'red'], ['t-62', 'b-62', 'black'],
    // Pull-ups to 5 V.
    ['a16', 't+16', 'red'], ['a18', 't+18', 'red'],
    // Expander: supply, address A0-A2 low, ground, bus.
    ['a3', 't+3', 'red'], ['j3', 'b-3', 'black'], ['j4', 'b-4', 'black'], ['j5', 'b-5', 'black'],
    ['j10', 'b-10', 'black'], ['c4', 'b20', 'orange'], ['b5', 'b22', 'yellow'],
    // Probe pulldowns to ground.
    ['b11', 't-11', 'black'], ['c12', 't-12', 'black'], ['d13', 't-13', 'black'], ['e14', 't-14', 'black'],
    ['j11', 'b-11', 'black'], ['j13', 'b-13', 'black'],
    // P0 to the button, the button to ground; P2 sinks the LED, its resistor from 5 V.
    ['i6', 'a28', 'blue'], ['j28', 'b-28', 'black'], ['i8', 'i32', 'purple'], ['j27', 'b+27', 'red'],
    // Backpack: supply, address A0-A2 high, ground, bus.
    ['a36', 't+36', 'red'], ['j36', 'b+36', 'red'], ['j37', 'b+37', 'red'], ['j38', 'b+38', 'red'],
    ['j43', 'b-43', 'black'], ['a37', 'c20', 'orange'], ['a38', 'd22', 'yellow'],
    // LCD supply, contrast, unused D0-D3 and backlight cathode to ground.
    ['b46', 't-46', 'black'], ['b47', 't+47', 'red'], ['b48', 't-48', 'black'],
    ['b52', 't-52', 'black'], ['b53', 't-53', 'black'], ['b54', 't-54', 'black'], ['b55', 't-55', 'black'],
    ['b61', 't-61', 'black'],
    // Backpack outputs to the LCD.
    ['g39', 'c49', 'black'], ['g40', 'c50', 'green'], ['g41', 'c51', 'orange'],
    ['b43', 'c56', 'yellow'], ['b42', 'c57', 'blue'], ['b41', 'c58', 'purple'], ['b40', 'c59', 'red'],
    // Backlight: anode column down to its resistor, the resistor from 5 V.
    ['c60', 'g60', 'red'], ['j56', 'b+56', 'red']
];

// Off-board wires: the symbols into the rails, the Uno onto the rails and bus.
const offBoard = [
    [{part: 'VCC', terminal: 'vcc'}, 't+1', 'red'],
    [{part: 'GND', terminal: 'gnd'}, 't-1', 'black'],
    [{part: 'uno', terminal: 'a4'}, 'a20', 'orange'],
    [{part: 'uno', terminal: 'a5'}, 'a22', 'yellow']
];

/** Nets as sets of `part.terminal`, without the breadboard's own holes. */
function partNets (data) {
    const circuit = Circuit.fromJSON(data);
    if (circuit.netlistError) throw new Error(`netlist: ${circuit.netlistError}`);
    return circuit.board.getNets()
        .map(net => net.terminals.filter(end => !String(end.part).startsWith('@bb:')).map(end => `${end.part}.${end.terminal}`).sort())
        .filter(net => net.length > 1)
        .map(net => net.join(' '))
        .sort();
}

export function seatI2cBench (authored) {
    const source = authored.circuit || authored;
    const present = new Set(source.parts.map(part => part.id));
    const parts = [
        ...source.parts.filter(part => !seats[part.id]).map(part => {
            if (part.id === 'VCC') return {...part, x: 60, y: 470};
            if (part.id === 'GND') return {...part, x: 60, y: 640};
            return part;
        }),
        {id: BOARD, kind: 'breadboard', params: {}, terminals: [], x: 640, y: 560, rotation: 0},
        ...source.parts.filter(part => seats[part.id]).map(part => {
            const leadMap = Object.fromEntries(part.terminals.map(terminal => [terminal, seats[part.id][terminal]]));
            const missing = Object.entries(leadMap).filter(([, hole]) => !hole).map(([terminal]) => terminal);
            if (missing.length) throw new Error(`${part.id} has no hole for ${missing.join(', ')}`);
            return {...part, seat: {boardId: BOARD, leadMap}};
        })
    ];
    // Keep the two wires that power the Uno from the symbols.
    const kept = source.wires.filter(wire => [wire.from, wire.to].some(end => end.part === 'uno') &&
        [wire.from, wire.to].some(end => end.part === 'VCC' || end.part === 'GND'));
    // A jumper whose ends both sit on a part's strip only matters if that part exists.
    const usedHoles = new Set(parts.flatMap(part => Object.values(part.seat?.leadMap || {})));
    const column = hole => hole.replace(/^[a-e]/, 't').replace(/^[f-j]/, 'b');
    const usedStrips = new Set([...usedHoles].map(column));
    const wanted = ([a, b]) => [a, b].every(hole => /^[tb][+-]/.test(hole) || usedStrips.has(column(hole)) ||
        offBoard.some(([, target]) => column(target) === column(hole)));
    const holeWires = jumpers.filter(wanted).map(([a, b, color], index) =>
        ({ref: `bbw:${BOARD}:rail_${index}`, boardId: BOARD, a, b, color}));
    const wires = [
        ...kept,
        ...offBoard.filter(([end]) => present.has(end.part))
            .map(([from, hole, color], index) => ({id: `rail${index + 1}`, from, to: {board: BOARD, hole}, color}))
    ];
    const seated = {vcc: source.vcc, parts, wires, holeWires, generated: 'seat-crisplib-i2c-bench'};
    const before = partNets(source);
    const after = partNets(seated);
    const lost = before.filter(net => !after.includes(net));
    const gained = after.filter(net => !before.includes(net));
    if (lost.length || gained.length) {
        throw new Error(`the seated bench changes its nets:\n  lost: ${lost.join('\n        ')}\n  new:  ${gained.join('\n        ')}`);
    }
    return seated;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    const check = process.argv.includes('--check');
    for (const name of ['crisplib-i2c-bench', 'crisplib-i2c-held-bench']) {
        const file = `${root}overlay/scratch-gui/static/code-examples/${name}.json`;
        const authored = JSON.parse(readFileSync(file, 'utf8'));
        if (authored.generated === 'seat-crisplib-i2c-bench') {
            console.log(`${name}: already seated`);
            continue;
        }
        const seated = seatI2cBench(authored);
        console.log(`${name}: ${seated.parts.length} parts, ${seated.wires.length} wires, ${seated.holeWires.length} jumpers, nets unchanged`);
        if (!check) writeFileSync(file, `${JSON.stringify(seated, null, 2)}\n`);
    }
}
