/**
 * A device-only example is not a broken one, and the surface must say so.
 *
 * `mb05-lesson` ships no circuit file because a micro:bit IS the board. The
 * Circuit tab used to answer that with "lists no circuit file, so there is
 * nothing to place on the board" — a fault report about a state that is correct
 * by design, reached by a lesson that sends learners straight to it.
 *
 * What made it possible is worth stating, because it is not the shape it looks
 * like: the gate and the surface did not hold two DIFFERENT definitions of
 * "device-only". `test/declared-pins-wired.test.mjs` had one and the surface had
 * NONE — it tested file presence alone. So the fix is not a flag on the entry
 * (mb05-lesson qualifies through `authored`, and setting `deviceOnly: true`
 * would change nothing); it is one predicate, imported by both.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';

import {isDeviceOnlyExample, noCircuitMessage} from
    '../overlay/scratch-gui/src/lib/example-device-only.js';

const ROOT = path.resolve(import.meta.dirname, '..');
const EXAMPLES = path.join(ROOT, 'overlay/scratch-gui/examples');
const index = JSON.parse(readFileSync(path.join(EXAMPLES, 'index.json'), 'utf8'));
const entries = Array.isArray(index) ? index : index.examples || [];

test('every example with no circuit file is device-only, and gets an explanation not a fault', () => {
    const noCircuit = entries.filter(e => !(e.files && e.files.circuit));
    assert.ok(noCircuit.length > 0, 'no example ships without a circuit — this gate would assert nothing');
    const complained = noCircuit.filter(e => !noCircuitMessage(e).deviceOnly);
    assert.deepEqual(complained.map(e => e.id), [],
        'example(s) with no circuit that the surface would call a fault:\n  ' +
        complained.map(e => e.id).join('\n  '));
    // and the explanation names the device rather than the missing file
    for (const e of noCircuit) {
        const {message} = noCircuitMessage(e);
        assert.doesNotMatch(message, /lists no circuit file/, `${e.id}: still reads as a fault report`);
        assert.match(message, /micro:bit|SPIKE hub|CARDIAC machine/, `${e.id}: the explanation does not name the device`);
    }
});

test('mb05-lesson is the case the owner hit, and it qualifies WITHOUT a deviceOnly flag', () => {
    const entry = entries.find(e => e.id === 'mb05-lesson');
    assert.ok(entry, 'mb05-lesson is gone from the index');
    assert.equal(entry.files.circuit, undefined, 'mb05-lesson ships a circuit now — this gate needs re-aiming');
    assert.equal('deviceOnly' in entry, false,
        'mb05-lesson now declares deviceOnly; the predicate still holds, but the note in ' +
        'example-device-only.js about it qualifying through `authored` is stale');
    assert.equal(entry.authored, 'microbit');
    assert.equal(isDeviceOnlyExample(entry), true);
    assert.match(noCircuitMessage(entry).message, /the device is the whole board/);
});

test('CARDIAC strip programs are self-contained, while the wired adapter example still needs its circuit', () => {
    const standalone = entries.filter(e => e.target === 'cardiac' && e.deviceOnly === true);
    assert.deepEqual(standalone.map(e => e.id).sort(), [
        'cardiac-add', 'cardiac-bootstrap', 'cardiac-countdown', 'cardiac-echo', 'cardiac-self-modify'
    ], 'only the five standalone strip examples declare device-only ownership');
    for (const example of standalone) {
        assert.equal(typeof example.files.cardiac, 'string', example.id + ' has no CARDIAC program');
        assert.ok(example.files.cardiac.length > 0, example.id + ' has an empty CARDIAC program');
        assert.equal(example.files.circuit, undefined, example.id + ' now requires a circuit');
        assert.equal(isDeviceOnlyExample(example), true, example.id);
        assert.match(noCircuitMessage(example).message, /CARDIAC machine.*input and output strips/);
    }
    const wired = entries.find(e => e.id === 'cardiac-night-light');
    assert.ok(wired?.files.circuit, 'the CARDIAC adapter example no longer supplies a circuit');
    assert.notEqual(wired.deviceOnly, true);
    assert.equal(isDeviceOnlyExample(wired), false);
    const {circuit, ...missingCircuitFiles} = wired.files;
    const missingCircuit = {...wired, files: missingCircuitFiles};
    assert.equal(isDeviceOnlyExample(missingCircuit), false,
        'losing the night-light circuit must not reclassify it as a standalone example');
    assert.equal(noCircuitMessage(missingCircuit).deviceOnly, false);
    assert.match(noCircuitMessage(missingCircuit).message, /lists no circuit file/);
    const {deviceOnly, ...example} = standalone[0];
    assert.equal(isDeviceOnlyExample(example), false, 'the CARDIAC target and program do not imply device-only ownership');
    for (const broken of [
        {...example, target: 'unknown-machine'},
        {...example, files: {}},
        {...example, files: {cardiac: ''}},
        {...example, files: {cardiac: true}},
        {...example, files: {...example.files, circuit: 'missing/circuit.json'}}
    ]) {
        assert.equal(isDeviceOnlyExample(broken), false);
        assert.equal(noCircuitMessage(broken).deviceOnly, false);
    }
});

test('an example that really is missing its circuit still gets the fault (mutation)', () => {
    const broken = {id: 'not-a-device', files: {program: 'x/program.bw'}};
    assert.equal(isDeviceOnlyExample(broken), false);
    const {deviceOnly, message} = noCircuitMessage(broken);
    assert.equal(deviceOnly, false);
    assert.match(message, /lists no circuit file/,
        'a genuinely missing circuit must still be reported as one');
    // and each way of qualifying works on its own
    assert.equal(isDeviceOnlyExample({deviceOnly: true}), true);
    assert.equal(isDeviceOnlyExample({authored: 'spike'}), true);
    assert.equal(isDeviceOnlyExample({authored: 'arduino-uno'}), false);
    assert.equal(isDeviceOnlyExample(null), false);
    assert.match(noCircuitMessage({id: 'x', authored: 'spike'}).message, /SPIKE hub/);
});

test('the surface and the gate share one predicate, not two copies of it', () => {
    const surface = readFileSync(
        path.join(ROOT, 'overlay/scratch-gui/src/components/tw-pseudocode/circuit-tab.jsx'), 'utf8');
    const gate = readFileSync(path.join(ROOT, 'test/declared-pins-wired.test.mjs'), 'utf8');
    // Firmware routing for a wired nRF52833 image also looks at ex.authored.
    // Only the decision before returning a missing-circuit result must be shared.
    const decision = surface.match(/async loadExample \([^)]*\)[\s\S]*?^([ \t]*)if \(!path\) \{[\s\S]*?^\1\}/m);
    assert.match(surface, /import \{noCircuitMessage\} from ['"][^'"]*\/example-device-only\.js['"]/);
    assert.match(gate, /\/example-device-only\.js['"]/);
    assert.ok(decision, 'missing the Circuit tab decision for an example without a circuit');
    assert.match(decision[0], /if \(!path\) \{[\s\S]*noCircuitMessage\(ex, this\.props\.locale\)/,
        'the Circuit tab no longer asks the shared predicate');
    assert.match(gate, /isDeviceOnlyExample\(e\)/, 'the wiring gate no longer asks the shared predicate');
    for (const [name, source] of [['circuit-tab.jsx', decision[0]], ['declared-pins-wired.test.mjs', gate]]) {
        assert.doesNotMatch(source, /\bauthored\s*===\s*['"](?:microbit|spike)['"]/,
            `${name} restates the predicate instead of importing it — two copies drift`);
    }
});

test('device-only and missing-circuit messages follow the selected locale with English fallback', () => {
    const cases = [
        [{id: 'cardiac-demo', target: 'cardiac', deviceOnly: true, files: {cardiac: 'demo.cardiac'}}, true,
            '"cardiac-demo" runs on the CARDIAC machine with its input and output strips, ' +
                'so there is no external circuit to place. Open the CARDIAC workspace to run it.',
            '"cardiac-demo" läuft auf der CARDIAC-Maschine mit Eingabe- und Ausgabestreifen. ' +
                'Daher gibt es keine externe Schaltung zu platzieren. Öffne den CARDIAC-Arbeitsbereich, um das Programm auszuführen.'],
        [{id: 'mb', authored: 'microbit'}, true,
            '"mb" runs on the micro:bit itself — the device is the whole board, ' +
                'so there is no circuit to place. Open it from the Code tab and run it there.',
            '"mb" läuft direkt auf dem micro:bit; das Gerät ist die ganze Platine. ' +
                'Daher gibt es keine Schaltung zu platzieren. Öffne das Beispiel im Code-Tab und führe es dort aus.'],
        [{id: 'hub', authored: 'spike'}, true,
            '"hub" runs on the SPIKE hub itself — the device is the whole board, ' +
                'so there is no circuit to place. Open it from the Code tab and run it there.',
            '"hub" läuft direkt auf dem SPIKE Hub; das Gerät ist die ganze Platine. ' +
                'Daher gibt es keine Schaltung zu platzieren. Öffne das Beispiel im Code-Tab und führe es dort aus.'],
        [{id: 'missing', files: {}}, false,
            '"missing" lists no circuit file, so there is nothing to place on the board.',
            '"missing" enthält keine Schaltungsdatei. Daher gibt es nichts auf der Platine zu platzieren.']
    ];
    for (const [example, deviceOnly, en, de] of cases) {
        for (const locale of [undefined, 'en', 'en-GB', 'fr']) {
            assert.deepEqual(noCircuitMessage(example, locale), {deviceOnly, message: en}, example.id + ': ' + locale);
        }
        for (const locale of ['de', 'de-CH', 'DE-at']) {
            assert.deepEqual(noCircuitMessage(example, locale), {deviceOnly, message: de}, example.id + ': ' + locale);
        }
    }
    assert.match(noCircuitMessage(null, 'de').message, /^"dieses Beispiel"/);
    assert.match(noCircuitMessage(null).message, /^"that example"/);
});
