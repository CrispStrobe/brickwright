import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {loadCircuitModel} from '../scripts/lib/polarity-oracle.mjs';
import {fileURLToPath} from 'node:url';
const {Circuit} = await loadCircuitModel(fileURLToPath(new URL('..', import.meta.url)));
import {planCircuitMachineSwitch} from '../overlay/scratch-gui/src/lib/circuit-machine-switch.js';

test('removing CP1 keeps the breadboard and unrelated wires', () => {
    const original = {vcc: 5, parts: [{id: 'cpu', kind: 'kosmos-cp1'}, {id: 'bench', kind: 'breadboard'},
        {id: 'a', kind: 'led'}, {id: 'b', kind: 'resistor'}], wires: [
        {from: {part: 'cpu', terminal: '1'}, to: {part: 'a', terminal: 'anode'}},
        {from: {part: 'a', terminal: 'cathode'}, to: {part: 'b', terminal: 'a'}}
    ]};
    const planned = planCircuitMachineSwitch(original, {from: 'kosmos-cp1', to: 'pico'});
    assert.deepEqual(planned.removed.parts.map(part => part.id), ['bench', 'a', 'b']);
    assert.deepEqual(planned.removed.wires, [original.wires[1]]);
    assert.equal(planned.rewired, undefined);
    assert.equal(original.parts.length, 4);
});

test('rewiring a breadboard preserves connected nets and rejects an incompatible supply', () => {
    const source = JSON.parse(readFileSync(new URL('../overlay/scratch-gui/examples/01-blink/circuit.stc12c5a60s2.json',
        import.meta.url)));
    const live = Circuit.fromJSON(source);
    const data = live.toJSON();
    const {rewired, removed} = planCircuitMachineSwitch(data, {from: 'stc12c5a60s2', to: 'arduino-uno',
        pinMap: [{from: 'P1.0', to: 'D13'}], nets: live.board.getNets()});
    assert.equal(removed.parts.some(part => part.id === 'MCU'), false);
    assert.ok(rewired);
    const next = Circuit.fromJSON(rewired);
    assert.equal(next.netlistError, null);
    const pin = next.board.getNets().find(net => net.terminals.some(end =>
        end.part === 'MCU' && end.terminal.toLowerCase() === 'd13'));
    assert.ok(pin.terminals.some(end => end.part === 'LED_led1' && end.terminal === 'cathode'));
    assert.equal(next.parts.find(part => part.id === 'MCU').kind, 'arduino_uno');
    assert.equal(planCircuitMachineSwitch(data, {from: 'stc12c5a60s2', to: 'pico',
        pinMap: [{from: 'P1.0', to: 'GP4'}], nets: live.board.getNets()}).rewired, undefined);
});

test('a trainer leaves the circuit even when Code reports a different machine it is leaving', () => {
    // Microtronic was loaded into Circuit and Controller while Code edited a
    // Cowgol program, so the machine Code leaves is not the trainer.
    const circuit = {vcc: 5, parts: [
        {id: 'trainer', kind: 'busch-microtronic'},
        {id: 'led', kind: 'led'}
    ], wires: [{from: {part: 'trainer', terminal: 'out1'}, to: {part: 'led', terminal: 'a'}}]};
    const plan = planCircuitMachineSwitch(circuit, {from: 'i8086', to: 'arduino-nano'});
    assert.deepEqual(plan.removed.parts.map(part => part.id), ['led']);
    assert.deepEqual(plan.removed.wires, []);
    assert.equal(plan.rewired, undefined);
    for (const kind of ['kim-1', 'cardiac', 'kosmos-cp1']) {
        const other = planCircuitMachineSwitch({vcc: 5, parts: [{id: 't', kind}], wires: []}, {from: null, to: 'pico'});
        assert.deepEqual(other.removed.parts, [], kind);
    }
    // The trainer that is the target stays.
    assert.equal(planCircuitMachineSwitch(circuit, {from: 'i8086', to: 'microtronic'}), null);
});

test('an example without its own circuit removes only stale trainers, never the bench chips', () => {
    const bench = {vcc: 5, parts: [{id: 'nano', kind: 'arduino_nano'}, {id: 'led', kind: 'led'}], wires: []};
    assert.equal(planCircuitMachineSwitch(bench, {from: 'code-example', to: null}), null);
    assert.equal(planCircuitMachineSwitch(bench, {from: 'code-example', to: 'pico'}), null);
    const withTrainer = {...bench, parts: [...bench.parts, {id: 'kim', kind: 'kim-1'}]};
    assert.deepEqual(planCircuitMachineSwitch(withTrainer, {from: 'code-example', to: null}).removed.parts.map(part => part.id),
        ['nano', 'led']);
});

test('an example without its own circuit exchanges an old circuit for its bare board', async () => {
    const {bareMachineCircuit} = await import('../overlay/scratch-gui/src/lib/circuit-machine-switch.js');
    // A restored project's Uno with wiring and extra parts is replaced by a bare Uno.
    const old = {vcc: 5, parts: [{id: 'uno', kind: 'arduino_uno', x: 0, y: 0, terminals: ['d13', 'gnd']},
        {id: 'led', kind: 'led'}], wires: [{from: {part: 'uno', terminal: 'd13'}, to: {part: 'led', terminal: 'anode'}}]};
    const bare = bareMachineCircuit('arduino-uno', old);
    assert.deepEqual(bare.parts.map(part => part.kind), ['arduino_uno']);
    assert.deepEqual(bare.wires, []);
    assert.equal(Circuit.fromJSON(bare).netlistError, null);
    // Already bare: nothing to exchange.
    assert.equal(bareMachineCircuit('arduino-uno', bare), null);
    // Each whole board gets its own kind; a different board is exchanged too.
    for (const [machine, kind] of [['arduino-nano', 'arduino_nano'], ['arduino-mega', 'arduino_mega'], ['pico', 'pi_pico']]) {
        assert.deepEqual(bareMachineCircuit(machine, old).parts.map(part => part.kind), [kind]);
        assert.equal(Circuit.fromJSON(bareMachineCircuit(machine)).netlistError, null);
    }
    // Bare chips need a supply and a seat; their benches own that circuit.
    for (const machine of ['stc12c5a60s2', 'atmega328p', 'kim1', null]) assert.equal(bareMachineCircuit(machine, old), null);
    assert.equal(old.parts.length, 2, 'the current circuit is not mutated');
});

test('an example without its own circuit clears what another machine left in Circuit', async () => {
    const {exampleCircuitWithoutBench} = await import('../overlay/scratch-gui/src/lib/circuit-machine-switch.js');
    const old = {vcc: 5, parts: [{id: 'u1', kind: 'stm32f030'}, {id: 'led', kind: 'led'}],
        wires: [{from: {part: 'u1', terminal: 'pa0'}, to: {part: 'led', terminal: 'anode'}}]};
    // A machine that is not a whole board runs on no circuit at all.
    for (const machine of ['stm32f030', 'z80', null]) {
        const next = exampleCircuitWithoutBench(machine, old);
        assert.deepEqual([next.parts, next.wires, next.holeWires], [[], [], []], String(machine));
        assert.equal(Circuit.fromJSON(next).netlistError, null);
        assert.equal(exampleCircuitWithoutBench(machine, next), null, 'already empty: nothing to load');
    }
    // A whole board keeps its bare board.
    assert.deepEqual(exampleCircuitWithoutBench('arduino-uno', old).parts.map(part => part.kind), ['arduino_uno']);
});
