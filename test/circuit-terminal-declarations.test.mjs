import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import {auditCircuits, auditFailures, readCircuitTree, SUPPLY_BASELINE, undeclaredEndpoints}
    from '../scripts/lib/circuit-terminal-audit.mjs';
import {packageSourceRoot} from './helpers/package-source.mjs';

const examples = path.resolve(import.meta.dirname, '../overlay/scratch-gui/examples');
const load = rel => JSON.parse(readFileSync(path.join(examples, rel), 'utf8'));
const circuitUi = packageSourceRoot('bw-circuit-ui');

test('every wired Uno, Nano, Mega and Pico header has a physical drawing anchor', async () => {
    const {boardTerminalOffsets} = await import(pathToFileURL(path.join(circuitUi, 'model/board-geometry.js')).href);
    const {wireEndpoint} = await import(pathToFileURL(path.join(circuitUi, 'model/wire-endpoints.js')).href);
    const kinds = ['arduino_uno', 'arduino_nano', 'arduino_mega', 'pi_pico'];
    const anchors = new Map(kinds.map(kind => {
        const sidecar = JSON.parse(readFileSync(path.join(circuitUi, 'parts-data', `${kind}.json`), 'utf8'));
        return [kind, boardTerminalOffsets(kind, sidecar)];
    }));
    const seen = new Set();
    const missing = [];
    for (const [file, {parts, wires}] of readCircuitTree(examples)) {
        const partKinds = new Map(parts.map(part => [part.id, part.kind]));
        for (const wire of wires || []) {
            for (const side of ['from', 'to']) {
                const endpoint = wireEndpoint(wire, side);
                const kind = partKinds.get(endpoint?.part);
                if (!anchors.has(kind)) continue;
                seen.add(kind);
                const offset = anchors.get(kind)[endpoint.terminal.toLowerCase()];
                if (!Number.isFinite(offset?.dx) || !Number.isFinite(offset?.dy)) {
                    missing.push(`${file}: ${endpoint.part}.${endpoint.terminal}`);
                }
            }
        }
    }
    assert.deepEqual([...seen].sort(), [...kinds].sort());
    assert.deepEqual(missing, []);
});

test('no shipped bench wires a signal or supply pin its part does not declare', () => {
    const report = auditCircuits(readCircuitTree(examples));
    assert.ok(report.files > 2000, `only ${report.files} circuit files found`);
    assert.deepEqual(report.signal, []);
    assert.deepEqual(report.supply, {endpoints: 0, files: 0});
    assert.deepEqual(auditFailures(report), []);
});

// Each row is a confirmed regression: the pin that the generator dropped from the
// part's terminals while the wire still named it. Removing the pin from today's
// fixed bench must reproduce exactly that finding.
const regressions = [
    // 22f2399c9c reseat pass
    ['mega01-blink/circuit.json', 'mega1', 'D13'],
    ['mega02-adc-print/circuit.json', 'mega1', 'A9'],
    ...['D22', 'D23', 'D24', 'D25', 'D26', 'D27', 'D28', 'D29']
        .map(pin => ['mega03-port-current/circuit.json', 'mega1', pin]),
    // retargeted ultrasonic benches
    ['arduino-06-ping/circuit.arduino-mega.json', 'board', 'd22'],
    ['arduino-06-ping/circuit.atmega168p.json', 'board', 'd12'],
    ...['stc12c5a60s2', 'stc15f2k60s2', 'stc89c52rc'].flatMap(machine => [
        [`arduino-06-ping/circuit.${machine}.json`, 'board', 'P1.1'],
        [`arduino-06-ping/circuit-flat.${machine}.json`, 'board', 'P1.1']
    ]),
    // c726c7d8a5 moved the STC12 PWM LED to P1.4 without its terminal
    ['arduino-05-while-statement/circuit.stc12c5a60s2.json', 'board', 'P1.4'],
    ['arduino-05-while-statement/circuit-flat.stc12c5a60s2.json', 'board', 'P1.4']
];

test('the audit reproduces every confirmed reseat and retarget terminal loss', () => {
    for (const [rel, partId, pin] of regressions) {
        const data = load(rel);
        assert.deepEqual(undeclaredEndpoints(data), undeclaredEndpoints(data).filter(item => item.supply),
            `${rel} is clean today`);
        const part = data.parts.find(item => item.id === partId);
        assert.ok(part, `${rel}: ${partId}`);
        const before = part.terminals.length;
        part.terminals = part.terminals.filter(t => String(t).toLowerCase() !== pin.toLowerCase());
        assert.equal(part.terminals.length, before - 1, `${rel} declares ${pin} today`);
        const signal = undeclaredEndpoints(data).filter(item => !item.supply);
        assert.ok(signal.length > 0, `${rel}: dropping ${pin} is detected`);
        assert.ok(signal.every(item => item.part === partId && item.terminal.toLowerCase() === pin.toLowerCase()),
            `${rel}: only ${pin} is reported`);
        assert.equal(auditFailures(auditCircuits([[rel, data]])).length, signal.length, rel);
    }
});

test('both endpoint spellings are audited and breadboard holes are not', () => {
    const data = {
        parts: [{id: 'u', kind: 'mcu', terminals: ['P1.0', 'VCC']}, {id: 'led', kind: 'led'}],
        wires: [
            {from: 'u', fromTerminal: 'p1.0', to: 'led', toTerminal: 'anode'},
            {from: {part: 'u', terminal: 'P1.4'}, to: {part: 'led', terminal: 'cathode'}},
            {from: 'u', fromTerminal: 'GND', to: {board: 'bb1', hole: 'b-1'}},
            {from: {board: 'bb1', hole: 'a1'}, to: {part: 'u', terminal: 'P3.7'}}
        ]
    };
    const found = undeclaredEndpoints(data).map(item => `${item.terminal}:${item.supply}`);
    assert.deepEqual(found, ['P1.4:false', 'GND:true', 'P3.7:false']);
});

test('an undeclared supply fails like a signal loss', () => {
    const grown = {files: 1, signal: [], supply: {endpoints: SUPPLY_BASELINE.endpoints + 1, files: 1}};
    assert.equal(auditFailures(grown).length, 1);
    assert.deepEqual(auditFailures({files: 1, signal: [], supply: {endpoints: 0, files: 0}}), []);
});

test('the flat gallery exposes the power and ground pins of each repaired controller family', () => {
    const variants = [
        ['01-blink/circuit-flat.arduino-nano.json', 'arduino_nano', '5v', 'gnd'],
        ['02-dimmer/circuit-flat.pico.json', 'pi_pico', 'vbus', 'gnd_1'],
        ['05-counter/circuit-flat.attiny85.json', 'attiny85', 'vcc', 'gnd'],
        ['56-logical-on-pin-level/circuit-flat.attiny88.json', 'attiny88', 'avcc', 'gnd2'],
        ['13-sos-morse/circuit-flat.stc12c5a60s2.json', 'mcu', 'VCC', 'GND'],
        ['14-traffic-light/circuit-flat.stc15f2k60s2.json', 'stc15_mcu', 'VCC', 'GND'],
        ['56-logical-on-pin-level/circuit-flat.stm32f030.json', 'stm32f030', 'vcc', 'gnd']
    ];
    for (const [file, kind, ...pins] of variants) {
        const original = load(file);
        const part = original.parts.find(item => item.kind === kind);
        assert.ok(part, `${file}: ${kind}`);
        for (const pin of pins) {
            assert.ok(part.terminals.includes(pin), `${file}: ${pin}`);
        }
        part.terminals = part.terminals.filter(pin => !pins.includes(pin));
        const omissions = undeclaredEndpoints(original);
        assert.deepEqual([...new Set(omissions.map(item => item.terminal))].sort(), pins.sort(), file);
        assert.ok(omissions.every(item => item.part === part.id && item.supply), file);
        assert.equal(auditFailures(auditCircuits([[file, original]])).length, 1, file);
    }
});
