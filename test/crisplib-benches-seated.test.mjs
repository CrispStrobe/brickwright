import test from 'node:test';
import assert from 'node:assert/strict';
import {readdirSync, readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {loadCircuitModel} from '../scripts/lib/polarity-oracle.mjs';
import {crispLibCircuitAvailability, reseatCrispLibCircuit} from '../overlay/scratch-gui/src/lib/code-example-crisplib-board.js';

// The CrispLib benches are seated with bw-circuit-ui's scripts/seat-examples.mjs
// (with bw-circuit-ui#200 for the 3V3-fed Pico benches): parts sit on breadboards
// and take power from the rails. The authored versions drew every supply
// connection from one VCC and one GND symbol, a fan of up to 36 wires.
const {Circuit} = await loadCircuitModel(fileURLToPath(new URL('..', import.meta.url)));
const dir = new URL('../overlay/scratch-gui/static/code-examples/', import.meta.url);
const benches = readdirSync(dir).filter(name => /^crisplib-.*bench.*\.json$/.test(name));
const {devices, transformRefused} = crispLibCircuitAvailability();
const machines = devices.map(device => typeof device === 'string' ? device : device.id).filter(id => !transformRefused[id]);

test('every CrispLib bench is a seated breadboard build', () => {
    assert.ok(benches.length >= 18, `found ${benches.length} benches`);
    for (const name of benches) {
        const data = JSON.parse(readFileSync(new URL(name, dir), 'utf8'));
        const circuit = Circuit.fromJSON(data);
        assert.equal(circuit.netlistError, null, name);
        assert.ok(data.parts.some(part => part.kind === 'breadboard'), `${name} has a breadboard`);
        assert.ok(data.parts.some(part => part.seat), `${name} seats its parts`);
        assert.ok((data.holeWires || []).some(jumper => /^[tb][+-]\d+$/.test(jumper.b) || /^[tb][+-]\d+$/.test(jumper.a)),
            `${name} feeds parts from the rails`);
        // Brickwright's own bench transforms read wire.from.part / wire.to.part.
        for (const wire of data.wires) {
            for (const end of [wire.from, wire.to]) assert.equal(typeof end, 'object', `${name}: ${JSON.stringify(wire)}`);
        }
    }
});

test('seated Uno benches still reseat onto every supported machine', () => {
    for (const name of benches) {
        const authored = JSON.parse(readFileSync(new URL(name, dir), 'utf8'));
        if (!authored.parts.some(part => part.id === 'uno')) continue;
        for (const machine of machines) {
            const data = reseatCrispLibCircuit(structuredClone(authored), 'bench', machine);
            assert.equal(Circuit.fromJSON(data).netlistError, null, `${name} on ${machine}`);
        }
    }
});
