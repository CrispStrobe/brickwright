import test from 'node:test';
import assert from 'node:assert/strict';
import {readdirSync, readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {loadCircuitModel} from '../scripts/lib/polarity-oracle.mjs';
import {crispLibCircuitAvailability, reseatCrispLibCircuit} from '../overlay/scratch-gui/src/lib/code-example-crisplib-board.js';
import {peripheralFixtures} from '../overlay/scratch-gui/src/lib/code-example-crisplib-bench.js';

// The CrispLib benches are seated with bw-circuit-ui's scripts/seat-examples.mjs
// (with the 3V3-fed Pico fix, the 74HCT sidecar fallback and the BH1750 module): parts sit on breadboards
// and take power from the rails. The authored versions drew every supply
// connection from one VCC and one GND symbol, a fan of up to 36 wires.
const {Circuit} = await loadCircuitModel(fileURLToPath(new URL('..', import.meta.url)));
const dir = new URL('../overlay/scratch-gui/static/code-examples/', import.meta.url);
const benches = readdirSync(dir).filter(name => /^crisplib-.*bench.*\.json$/.test(name));

test('every CrispLib bench is a seated breadboard build', () => {
    assert.ok(benches.length >= 18, `found ${benches.length} benches`);
    for (const name of benches) {
        const data = JSON.parse(readFileSync(new URL(name, dir), 'utf8'));
        const circuit = Circuit.fromJSON(data);
        assert.equal(circuit.netlistError, null, name);
        assert.ok(data.parts.some(part => part.kind === 'breadboard'), `${name} has a breadboard`);
        assert.ok(data.parts.some(part => part.seat), `${name} seats its parts`);
        // Only the supply symbols and a whole development board stay off the board.
        const offBoard = ['vcc', 'gnd', 'breadboard', 'arduino_uno', 'arduino_nano', 'arduino_mega', 'pi_pico'];
        const floating = data.parts.filter(part => !part.seat && !offBoard.includes(part.kind)).map(part => `${part.id} (${part.kind})`);
        assert.deepEqual(floating, [], `${name} leaves parts off the breadboard`);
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
        const identities = Object.entries(peripheralFixtures).filter(([, fixture]) => fixture === name)
            .map(([bench]) => bench);
        assert.ok(identities.length, `${name} has no advertised CrispLib bench identity`);
        for (const bench of identities) {
            const {devices, targets, transformRefused} = crispLibCircuitAvailability(bench);
            assert.ok(targets.length, `${bench} has no supported target`);
            const machines = devices.map(device => typeof device === 'string' ? device : device.id);
            assert.deepEqual(machines.filter(machine => !transformRefused[machine]), targets);
            for (const machine of machines) {
                const label = `${name} (${bench}) on ${machine}`;
                if (transformRefused[machine]) {
                    assert.throws(() => reseatCrispLibCircuit(structuredClone(authored), bench, machine),
                        {message: transformRefused[machine]}, label);
                } else {
                    const data = reseatCrispLibCircuit(structuredClone(authored), bench, machine);
                    assert.equal(Circuit.fromJSON(data).netlistError, null, label);
                }
            }
        }
    }
});

test('the CrispLib machine benches in the native gallery seat every peripheral', async () => {
    const native = new URL('../overlay/scratch-gui/native-examples/', import.meta.url);
    const offBoard = ['vcc', 'gnd', 'breadboard'];
    for (const id of ['crisplib-via-spi-sensors', 'crisplib-z80-spi-sensors']) {
        const data = JSON.parse(readFileSync(new URL(`${id}/circuit.json`, native), 'utf8'));
        assert.equal(Circuit.fromJSON(data).netlistError, null, id);
        const floating = data.parts.filter(part => !part.seat && !offBoard.includes(part.kind)).map(part => `${part.id} (${part.kind})`);
        assert.deepEqual(floating, [], `${id} leaves parts off the breadboard`);
    }
    // bw-board's 6502 extractor reads the string wire form; the seated bench keeps it.
    const {importPackageSource} = await import('./helpers/package-source.mjs');
    const {extract6502Machine} = await importPackageSource('bw-board/m6502-extract.js');
    const via = JSON.parse(readFileSync(new URL('crisplib-via-spi-sensors/circuit.json', native), 'utf8'));
    const extracted = extract6502Machine(via);
    assert.ok(extracted.ok, extracted.reasons?.join('; '));
    assert.deepEqual(extracted.chips.find(chip => chip.kind === 'via')?.at, 0x6000);
});
