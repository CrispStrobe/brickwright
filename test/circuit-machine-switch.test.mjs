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
