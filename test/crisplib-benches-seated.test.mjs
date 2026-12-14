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
const peripheralTopology = JSON.parse(readFileSync(new URL('./fixtures/crisplib-peripheral-topology.json', import.meta.url), 'utf8'));

// These terminal partitions were captured from the five original authored
// benches before seating. Count an unconnected terminal as its own net: a
// physical footprint may expose a previously omitted, unused chip output.
function authoredTerminalNets (circuit, expected) {
    const terminals = new Set(expected.flat());
    const groups = circuit.resolvedNets.map(net => net.terminals
        .map(({part, terminal}) => `${part}.${terminal}`)
        .filter(terminal => terminals.has(terminal)).sort()).filter(group => group.length);
    const seen = new Set(groups.flat());
    for (const terminal of terminals) if (!seen.has(terminal)) groups.push([terminal]);
    return groups.sort((a, b) => a.join('|').localeCompare(b.join('|')));
}

function assertPeripheralSeats (data, name) {
    const circuit = Circuit.fromJSON(data);
    assert.equal(circuit.netlistError, null, name);
    const reopened = Circuit.fromJSON(JSON.parse(JSON.stringify(circuit.toJSON())));
    assert.equal(reopened.netlistError, null, `${name} reopened`);
    const offBoard = new Set(['vcc', 'gnd', 'breadboard', 'arduino_uno']);
    for (const part of data.parts.filter(part => !offBoard.has(part.kind))) {
        assert.ok(part.seat, `${name}/${part.id} has an authored physical seat`);
        for (const model of [circuit, reopened]) {
            assert.deepEqual(model.parts.find(candidate => candidate.id === part.id)?.seat,
                part.seat, `${name}/${part.id} retains its accepted seat after load and reopen`);
        }
    }
    const expected = peripheralTopology.fixtures[name].nets;
    for (const model of [circuit, reopened]) {
        assert.deepEqual(authoredTerminalNets(model, expected), expected,
            `${name} preserves the original terminal connectivity`);
    }
}

for (const name of Object.keys(peripheralTopology.fixtures)) {
    test(`${name} retains accepted physical seats and original nets across save/reopen`, () => {
        assertPeripheralSeats(JSON.parse(readFileSync(new URL(name, dir), 'utf8')), name);
    });
}

test('the membrane keypad requires its explicit carrier and cannot hide a new row short', () => {
    const name = 'crisplib-keypad-4x4-bench.json';
    const authored = JSON.parse(readFileSync(new URL(name, dir), 'utf8'));
    assert.equal(authored.parts.find(part => part.id === 'keypad').carrier, 'keypad-ribbon-header8');
    for (const carrier of [undefined, 'unknown-keypad-carrier']) {
        const missing = structuredClone(authored);
        const keypad = missing.parts.find(part => part.id === 'keypad');
        if (carrier === undefined) delete keypad.carrier;
        else keypad.carrier = carrier;
        assert.throws(() => assertPeripheralSeats(missing, name), /retains its accepted seat/);
    }
    const shorted = structuredClone(authored);
    shorted.wires.push({id: 'unexpected-row-short', from: {part: 'keypad', terminal: 'r0'},
        to: {part: 'keypad', terminal: 'r1'}});
    assert.throws(() => assertPeripheralSeats(shorted, name), /original terminal connectivity/);
    for (const jumper of authored.holeWires) {
        const disconnected = structuredClone(authored);
        disconnected.holeWires = disconnected.holeWires.filter(wire => wire.ref !== jumper.ref);
        assert.throws(() => assertPeripheralSeats(disconnected, name), /original terminal connectivity/,
            `${jumper.ref} supplies the controller through the physical rail`);
    }
});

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
