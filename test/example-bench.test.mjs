import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {codeEditorMethod} from './helpers/code-document-editor.mjs';
import {
    circuitGalleryExample, isDrawingOnlyExample, normalizeDeviceId, resolveExampleBench
} from '../overlay/scratch-gui/src/lib/example-bench.js';
import {readPseudocodeImporterSource} from '../scripts/lib/pseudocode-importer-source.mjs';

const example = {
    id: 'comparator',
    files: {circuit: '17-comparator/circuit.json'},
    benches: {'arduino-uno': '17-comparator/circuit.arduino-uno.json'}
};

test('device ids normalize consistently across catalog and program dialects', () => {
    assert.equal(normalizeDeviceId('Arduino_Uno'), 'arduino-uno');
});

test('authored device always keeps the curated circuit', () => {
    assert.deepEqual(resolveExampleBench(example, 'arduino_uno', 'ARDUINO-UNO'), {
        path: '17-comparator/circuit.json', retargeted: false
    });
});

test('retarget uses a normalized matching bench', () => {
    assert.deepEqual(resolveExampleBench(example, 'ARDUINO_UNO', 'stc12c5a60s2'), {
        path: '17-comparator/circuit.arduino-uno.json', retargeted: true
    });
});

test('retarget refuses instead of pairing a new program with the authored circuit', () => {
    const resolved = resolveExampleBench(example, 'pico', 'stc12c5a60s2');
    assert.equal(resolved.path, null);
    assert.equal(resolved.retargeted, true);
    assert.match(resolved.error, /matching circuit bench is not available/);
});

test('simulator-only boards retarget without requiring a fictional circuit bench', () => {
    for (const device of ['microbit', 'calliopemini']) {
        assert.deepEqual(resolveExampleBench(example, device, 'stc12c5a60s2'), {
            path: null, retargeted: true
        });
    }
});

test('device switching refuses before committing firmware when its reseated bench is unavailable', () => {
    const importer = readPseudocodeImporterSource();
    const setDevice = codeEditorMethod(importer, 'async applyDeviceSelection (deviceId, {preserveHistory = false, ' +
        'keepCircuit = false, preserveWiring = false,\n        keepPythonDraft = false} = {}) {');
    assert.match(setDevice, /resolveExampleBench\(ex, deviceId, sourceDevice\)/);
    const refusal = setDevice.indexOf('if (resolvedBench && resolvedBench.error)');
    const commit = setDevice.indexOf('...this.retargetCodeState(pseudocode)');
    assert.ok(refusal >= 0, 'missing-bench refusal must exist');
    assert.ok(commit >= 0, 'retarget must atomically commit the authored source document');
    assert.ok(refusal < commit, 'missing-bench refusal must precede the source-document commit');
});

test('generated-only curated drawings remain loadable on their authored machine', () => {
    const row = {authored: 'Arduino_Uno', files: {program: 'input.bw'},
        devices: ['arduino_uno', 'PICO', 'pico', ' '],
        benches: {Arduino_Uno: 'uno.json', Pico: 'pico.json'}};
    assert.deepEqual(resolveExampleBench(row, 'arduino-uno'), {path: 'uno.json', retargeted: false});
    assert.deepEqual(circuitGalleryExample(row).targets, ['arduino-uno', 'pico']);
    assert.equal(circuitGalleryExample(row).files.circuit, 'uno.json');
});

test('an explicit wiring refusal outranks a cached generated path or override', () => {
    const row = {...example, authored: 'stc12c5a60s2', transformRefused: {Arduino_Uno: 'D7 is unwired'}};
    assert.deepEqual(resolveExampleBench(row, 'arduino-uno', undefined, 'override.json'),
        {path: null, retargeted: true, error: 'D7 is unwired'});
});

test('shipped drawing-only lessons carry circuit notes and keep executable sources classified as programs', () => {
    const folder = new URL('../overlay/scratch-gui/examples/', import.meta.url);
    const index = JSON.parse(readFileSync(new URL('index.json', folder), 'utf8'));
    const drawings = index.filter(row => row.files?.program && isDrawingOnlyExample(row));
    assert.ok(drawings.length >= 500);
    for (const example of drawings) {
        const source = readFileSync(new URL(example.files.program, folder), 'utf8');
        assert.ok(source.split(/\r?\n/).every(line => /^\s*(?:#.*)?$/.test(line)), example.id);
    }
    assert.equal(isDrawingOnlyExample(index.find(row => row.id === 'eater6502-bench')), false);
});

test('legacy x86 aliases resolve the declared bench and its refusal without changing the route', () => {
    const example = {authored: '8088', benches: {'8086': 'authored.json', 'RISC-V': 'other.json'}};
    assert.deepEqual(resolveExampleBench(example, 'i8086'), {path: 'authored.json', retargeted: false});
    assert.deepEqual(resolveExampleBench(example, 'riscv32'), {path: 'other.json', retargeted: true});
    assert.deepEqual(resolveExampleBench({...example, transformRefused: {rv32: 'No portable pins'}}, 'riscv32'),
        {path: null, retargeted: true, error: 'No portable pins'});
});
