// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {isArduboySketch} from '../overlay/scratch-gui/src/lib/bw-debug/arduino-sketch.js';
import {codeDocumentEditorClass, codeEditorMethod} from './helpers/code-document-editor.mjs';

const source = readFileSync(new URL('../overlay/scratch-gui/src/components/tw-pseudocode/pseudocode-importer.jsx',
    import.meta.url), 'utf8');
const signatures = [
    'chooseEditorMachine (device) {',
    'async setDevice (deviceId, {freshLanguage = null, pythonProfile = null} = {}) {',
    'async applyDeviceSelection (deviceId, {preserveHistory = false, keepCircuit = false, preserveWiring = false,\n        keepPythonDraft = false} = {}) {',
    'syncCodeRunRoute () {',
    'setCodeActionPreference (key, selected) {',
    'arduboySourceMismatch (source, device) {',
    'beginCodeCBuild (source) {',
    'async runCOnZ80 () {',
    'async runSketchOnAvr () {'
];
const methods = signatures.map(signature => codeEditorMethod(source, signature)).join('\n');
const sketch = '#include <Arduboy2.h>\nArduboy2 console;\nvoid setup() {}\nvoid loop() {}\n';
const c = 'int main(void) { return 0; }\n';

function fixture ({device = 'arduboy', code = sketch, dock = 'arduboy'} = {}) {
    const events = [], builds = [], launches = [], history = [];
    const storage = new Map([['bw-debug-dock', dock]]);
    const window = {
        __bwArduboyPending: {hex: 'old', name: 'Arduboy'},
        dispatchEvent(event) { events.push(event); }
    };
    const vm = {runtime: {stc: {device: 'arduboy'}, bwDeviceId: 'arduboy'}, stopAll() {}};
    const Editor = codeDocumentEditorClass(source, methods, {
        isArduboySketch, DEVICE_BY_ID: {arduboy: {label: 'Arduboy', core: 'avr'}, z80: {label: 'Z80 bench', core: 'z80'}},
        pickLocale: () => 'en', window,
        localStorage: {getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value)},
        CustomEvent: class { constructor(type, {detail}) { Object.assign(this, {type, detail}); } },
        requestSketchBuild: async ({source, compile}) => {
            await compile(source, 'arduboy', 'hex', 'arduino', {});
            return {kind: 'arduboy', hex: 'built', bytes: 42, libraries: []};
        }
    });
    const editor = new Editor();
    editor.props = {vm, locale: 'en'};
    editor.L = {noChips: 'Stage', arduboySourceTarget: 'Select Arduboy or open C for this machine.',
        runCZ80Building: 'Building Z80', runCZ80Built: bytes => `Built ${bytes}`,
        runCZ80Refused: String, runCZ80Unavailable: String, runSketchBuilding: 'Building sketch',
        runSketchBuiltArduboy: () => 'Running Arduboy'};
    editor.state = {lang: 'c', buffers: {c: ''}};
    Object.assign(editor.state, editor.authoredCodeState('c', code, device));
    editor.setState = (patch, done) => {
        Object.assign(editor.state, typeof patch === 'function' ? patch(editor.state) : patch);
        editor.syncCodeRunRoute();
        done?.();
    };
    editor.machinePermitsEditorMode = () => true;
    editor.machineHistorySnapshot = () => ({editor: {...editor.state}});
    editor.recordMachineHistory = (...args) => history.push(args);
    editor.loadCatalog = editor.stopCodeRun = () => {};
    editor.hostedCompileC = async (...args) => { builds.push(args); return {base64: 'AAEC'}; };
    editor.runArduboyProgram = (...args) => launches.push(args);
    editor.syncCodeRunRoute();
    return {editor, vm, window, storage, events, builds, launches, history};
}

test('retargeting Arduboy C to Z80 preserves source, clears the simulator, and prevents a wrong compiler request', async () => {
    const f = fixture();
    f.editor.state.output = 'previous compiler output';
    await f.editor.chooseEditorMachine('z80');
    f.editor.setCodeActionPreference('run:c:z80', 'bw-run-c-z80');
    assert.equal(f.editor.codeDevice(), 'z80');
    assert.equal(f.editor.state.buffers.c, sketch);
    assert.deepEqual(f.vm.runtime.bwCodeDebuggerTarget, {device: 'z80', core: 'z80'});
    assert.equal(f.vm.runtime.bwDeviceId, 'arduboy', 'the saved project device remains independent');
    assert.equal(f.vm.runtime.bwCodeRunRoute.profile, 'bw-run-c-z80');
    assert.equal(f.window.__bwArduboyPending, undefined);
    assert.equal(f.storage.get('bw-debug-dock'), 'right');
    assert.ok(f.events.some(event => event.type === 'bw-settings-change' && event.detail.key === 'bw-debug-dock' && event.detail.value === 'right'));
    assert.equal(f.editor.state.output, null);
    await f.editor.runCOnZ80();
    assert.equal(f.editor.state.status, f.editor.L.arduboySourceTarget);
    assert.equal(f.builds.length, 0);
    assert.equal(f.window.__bwPendingMedia, undefined);

    f.editor.setState(f.editor.authoredCodeState('c', c, 'z80'));
    await f.editor.runCOnZ80();
    assert.deepEqual(f.builds, [[c, 'z80', 'bin']]);
    assert.deepEqual([...f.window.__bwPendingMedia.detail.rom], [0, 1, 2]);
    assert.equal(f.window.__bwPendingMedia.detail.codeRoute, f.vm.runtime.bwCodeRunRoute);
});

test('a late Arduboy sketch build cannot reopen the console after changing machine', async () => {
    const f = fixture();
    const pending = Promise.withResolvers();
    f.editor.hostedCompileC = () => pending.promise;
    const run = f.editor.runSketchOnAvr();
    assert.equal(f.editor.state.busy, true);
    await f.editor.chooseEditorMachine('z80');
    assert.equal(f.editor.state.busy, false);
    pending.resolve({base64: 'AAEC'});
    await run;
    assert.deepEqual(f.launches, []);
    assert.equal(f.window.__bwArduboyPending, undefined);
    assert.equal(f.storage.get('bw-debug-dock'), 'right');
});

for (const outcome of ['ROM', 'error']) test(`changing the C profile retires a late Z80 ${outcome} without touching the current pane`, async () => {
    const f = fixture({device: 'z80', code: c, dock: 'controller'});
    const pending = Promise.withResolvers();
    f.editor.setCodeActionPreference('run:c:z80', 'bw-run-c-z80');
    f.editor.hostedCompileC = () => pending.promise;
    const run = f.editor.runCOnZ80();
    f.editor.setCodeActionPreference('run:c:z80', 'bw-ack-in-app-cpm-run');
    assert.equal(f.editor.state.busy, false);
    assert.equal(f.storage.get('bw-debug-dock'), 'controller');
    assert.equal(f.events.at(-1).detail.deviceChanged, false);
    if (outcome === 'ROM') pending.resolve({base64: 'AAEC'});
    else pending.reject(new Error('late compiler refusal'));
    await run;
    assert.equal(f.window.__bwPendingMedia, undefined);
    assert.equal(f.editor.state.output, null);
    assert.equal(f.editor.state.status, '');
});

test('an unchanged Arduboy route still compiles and launches the original sketch', async () => {
    const f = fixture();
    await f.editor.runSketchOnAvr();
    assert.deepEqual(f.builds, [[sketch, 'arduboy', 'hex', 'arduino', {}]]);
    assert.deepEqual(f.launches, [['built', 'sketch.hex']]);
});

test('portable C and commented-out includes are allowed to change machine', () => {
    assert.equal(isArduboySketch(c), false);
    assert.equal(isArduboySketch('// #include <Arduboy2.h>\n/*\n#include "Arduboy2.h"\n*/\n' + c), false);
    assert.equal(isArduboySketch('  # include "Arduboy2Core.h"'), true);
    assert.equal(isArduboySketch(sketch), true);
    assert.match(source, /if \(arduboySourceMismatch\) primary\.run\.forEach/);
    assert.match(source, /data-testid="bw-code-source-target-mismatch"/);
});

test('editing the C buffer while its build runs suppresses the obsolete binary and clears its busy state', async () => {
    const f = fixture({device: 'z80', code: c, dock: 'right'});
    const pending = Promise.withResolvers();
    f.editor.hostedCompileC = () => pending.promise;
    const run = f.editor.runCOnZ80();
    f.editor.setState(f.editor.authoredCodeState('c', c.replace('0', '1'), 'z80'));
    pending.resolve({base64: 'AAEC'});
    await run;
    assert.equal(f.editor.state.busy, false);
    assert.equal(f.editor.state.status, '');
    assert.equal(f.window.__bwPendingMedia, undefined);
});
