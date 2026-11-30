// SPDX-License-Identifier: BSD-3-Clause
// Actual editor methods, document model, public checkbox callback and pinned
// generator. VM/storage and asynchronous React scheduling are controlled here;
// complete production browser execution remains a separate mandatory gate.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {codeDocumentEditorClass, codeEditorMethod} from './helpers/code-document-editor.mjs';
import {createCodeDocument, addCodeProjection, selectCodeDocumentLanguage}
    from '../overlay/scratch-gui/src/lib/code-source-document.js';
import {conversionFailure} from '../overlay/scratch-gui/src/lib/bw-conversion-error.js';
import SB3Creator from '../overlay/scratch-gui/src/lib/sb3-creator.js';

const source = readFileSync(new URL(
    '../overlay/scratch-gui/src/components/tw-pseudocode/pseudocode-importer.jsx', import.meta.url), 'utf8');
const signatures = ['setBasicPortableLibrary (enabled) {', 'setGenOpt (patch, {quiet = false} = {}) {',
    'activeCode () {', 'setActiveCode (text, onChange) {', 'async deriveBuffer (src, from, to) {',
    'async fromBlocks () {', 'writeAutosave () {'];
const methods = signatures.map(signature => codeEditorMethod(source, signature)).join('\n');
const portableInput = source.slice(source.lastIndexOf('<input', source.indexOf('data-testid="bw-basic-portable-library"')),
    source.indexOf('data-testid="bw-basic-portable-library"'));
const callback = portableInput.match(/onChange=\{(event => [^\n]+)\}/)?.[1];
assert.ok(callback, 'the production portable-library checkbox has an executable callback');
const choosePortable = (editor, enabled, expression = callback) =>
    new Function('event', `return (${expression})(event);`).call(editor, {target: {checked: enabled}});
const turn = () => new Promise(resolve => setImmediate(resolve));
const deferred = () => {
    let resolve;
    const promise = new Promise(done => { resolve = done; });
    return {promise, resolve};
};
const pseudocode = `DEVICE UNO
PIN lamp = D13 OUTPUT ACTIVE LOW
WHEN flag clicked:
  print "PREFERENCE"
  set lamp high
  toggle lamp
  print read lamp
`;

function fixture({authored = false, engine = 'crispbasic'} = {}) {
    const builder = new SB3Creator();
    builder.parse(pseudocode);
    const project = JSON.stringify(builder.project);
    const legacy = builder.generateBASIC(builder.project, {profile: 'bbc', lineNumbers: false}).basic;
    assert.match(legacy, /REM toggle lamp/);
    const storage = new Map(), updates = [];
    let libraryCalls = 0;
    const Editor = codeDocumentEditorClass(source, methods, {DOS_LANG: {}, conversionFailure,
        captureCodeArtwork: () => null, dosLangBuffersFor: async () => ({}),
        BW_AUTOSAVE_KEY: 'portable-preference',
        localStorage: {setItem: (key, value) => storage.set(key, value)}});
    const editor = new Editor();
    const apply = (update, callback) => {
        const patch = typeof update === 'function' ? update(editor.state) : update;
        if (patch) editor.state = {...editor.state, ...patch};
        callback?.();
    };
    Object.assign(editor, {
        _unmounted: false,
        state: {lang: 'basic', basicProfile: 'crispbasic', basicEngine: engine,
            basicLineNumbers: false, basicPortableLibrary: false, basicWarnings: [],
            basicGenerationFailed: false, basicFilename: 'retained.bas',
            basicConnectCircuit: false, basicConnectCad: false, running: false,
            libraryTarget: 'arduino-uno', authoredSources: {}, uploads: [],
            buffers: {pseudocode, basic: legacy}, status: 'retained status', output: 'retained output', busy: false},
        props: {vm: {toJSON: () => project, runtime: {targets: builder.project.targets,
            getTargetForStage: () => builder.project.targets.find(target => target.isStage)}}},
        L: {stReading: 'Reading blocks', stRegen: 'Regenerating', stError: message => `Error: ${message}`},
        invalidateArcadeReport() {},
        async lib() { libraryCalls++; return {default: SB3Creator}; },
        setState(update, callback) {
            if (this.deferUpdates) updates.push({update, callback});
            else apply(update, callback);
        },
        flushUpdates() {
            this.deferUpdates = false;
            let pending = this.state;
            const callbacks = [];
            // React evaluates functional updaters against the pending state,
            // then publishes this.state before invoking completion callbacks.
            for (const {update, callback} of updates.splice(0)) {
                const patch = typeof update === 'function' ? update(pending) : update;
                if (patch) pending = {...pending, ...patch};
                if (callback) callbacks.push(callback);
            }
            this.state = pending;
            for (const callback of callbacks) callback();
        }
    });
    let document = createCodeDocument({lang: authored ? 'basic' : 'pseudocode',
        code: authored ? legacy : pseudocode, target: 'arduino-uno',
        generationOptions: editor.codeGenerationOptions()});
    if (!authored) document = addCodeProjection(document, {lang: 'basic', code: legacy,
        sourceRevision: document.revision, options: editor.genOpts('basic')});
    document = selectCodeDocumentLanguage(document, 'basic');
    Object.assign(editor.state, editor.codeDocumentState(document));
    return {editor, legacy, project, storage, updates, get libraryCalls() { return libraryCalls; }};
}

for (const authored of [false, true]) {
    test(`portable preference preserves the current ${authored ? 'authored' : 'projected'} BASIC until explicit From blocks`, async () => {
        const f = fixture({authored});
        const before = f.editor.state.codeDocument, buffers = f.editor.state.buffers;
        const projections = before.projections;
        choosePortable(f.editor, true);
        await turn();
        assert.equal(f.libraryCalls, 0, 'a preference must not load or run a generator');
        assert.equal(f.editor.state.buffers, buffers);
        assert.equal(f.editor.activeCode(), f.legacy);
        assert.equal(f.editor.state.codeDocument.code, before.code);
        assert.equal(f.editor.state.codeDocument.lang, before.lang);
        assert.equal(f.editor.state.codeDocument.revision, before.revision);
        assert.equal(f.editor.state.codeDocument.projections, projections);
        assert.equal(f.editor.state.codeDocument.generationOptions.basicMode, 'crispbasic');
        assert.equal(f.editor.state.basicConnectCircuit, false);
        assert.equal(f.editor.state.basicConnectCad, false);
        assert.equal(f.editor.state.output, 'retained output');
        assert.equal(f.editor.state.libraryTarget, 'arduino-uno');
        assert.equal(f.editor.props.vm.toJSON(), f.project);
        assert.equal(f.editor.writeAutosave(), true);
        const saved = JSON.parse(f.storage.get('portable-preference'));
        assert.equal(saved.code, before.code);
        assert.equal(saved.generationOptions.basicMode, 'crispbasic');

        await f.editor.fromBlocks();
        assert.equal(f.libraryCalls, 1, 'only explicit From blocks acquires the generator');
        assert.match(f.editor.activeCode(), /PROCpinMode\(13,"output"\)/);
        assert.match(f.editor.activeCode(), /PROCdigitalWrite\(13,1\)/);
        assert.match(f.editor.activeCode(), /PROCdigitalToggle\(13\)/);
        assert.match(f.editor.activeCode(), /FNdigitalRead\(13\)/);
        assert.equal(f.editor.props.vm.toJSON(), f.project);

        const portable = f.editor.activeCode(), calls = f.libraryCalls;
        choosePortable(f.editor, false);
        assert.equal(f.editor.activeCode(), portable, 'disabling the option cannot erase an existing portable listing');
        assert.equal(f.libraryCalls, calls);
        assert.equal(f.editor.state.codeDocument.generationOptions.basicMode, undefined);
        await f.editor.fromBlocks();
        assert.match(f.editor.activeCode(), /REM toggle lamp/);
        assert.doesNotMatch(f.editor.activeCode(), /PROCdigitalToggle/);
        assert.equal(f.editor.props.vm.toJSON(), f.project);
    });
}

test('restored browser profile uses CrispBASIC even with an old Z80 engine preference', () => {
    const f = fixture({engine: 'z80'});
    assert.equal(f.editor.state.basicEngine, 'crispbasic', 'restoring the browser profile selects its engine');
    choosePortable(f.editor, true);
    assert.equal(f.editor.state.basicEngine, 'crispbasic');
    assert.equal(f.editor.state.codeDocument.generationOptions.basicMode, 'crispbasic');
    assert.equal(f.editor.basicGenerationOptions().mode, 'crispbasic');
    assert.equal(f.editor.writeAutosave(), true);
    assert.equal(JSON.parse(f.storage.get('portable-preference')).generationOptions.basicMode, 'crispbasic');
});

for (const operation of ['option', 'From blocks']) {
    test(`portable preference revokes a delayed ${operation} derivation without publishing its source`, async () => {
        const f = fixture(), gate = deferred(), lib = f.editor.lib;
        f.editor.lib = async () => { await gate.promise; return lib(); };
        const pending = operation === 'option' ? f.editor.setGenOpt({basicLineNumbers: true}) : f.editor.fromBlocks();
        assert.equal(f.editor.state.busy, true);
        const before = f.editor.state.buffers;
        choosePortable(f.editor, true);
        assert.equal(f.editor.state.busy, false);
        gate.resolve();
        await pending; await turn();
        assert.equal(f.editor.state.buffers, before);
        assert.equal(f.editor.activeCode(), f.legacy);
        assert.equal(f.editor.state.basicPortableLibrary, true);
        assert.equal(f.editor.state.codeDocument.generationOptions.basicMode, 'crispbasic');
    });
}

test('queued old derivation and preference updates cannot overwrite a later authored edit', async () => {
    const f = fixture(), gate = deferred();
    f.editor.deriveBuffer = () => gate.promise;
    f.editor.setGenOpt({basicLineNumbers: true});
    f.editor.deferUpdates = true;
    gate.resolve({code: '100 PRINT "obsolete generated view"'});
    await turn();
    assert.equal(f.updates.length, 1, 'old terminal update is queued before the checkbox event');
    choosePortable(f.editor, true);
    f.editor.setActiveCode('REM latest authored edit\nPRINT "retained"\n');
    f.editor.flushUpdates();
    assert.equal(f.editor.activeCode(), 'REM latest authored edit\nPRINT "retained"\n');
    assert.equal(f.editor.state.codeDocument.lang, 'basic');
    assert.equal(f.editor.state.codeDocument.code, f.editor.activeCode());
    assert.equal(f.editor.state.codeDocument.generationOptions.basicMode, 'crispbasic');
    assert.equal(f.editor.state.basicPortableLibrary, true);
    assert.equal(f.editor.state.busy, false);
    assert.equal(f.editor.props.vm.toJSON(), f.project);
});

test('other generation options still regenerate a projected BASIC view', async () => {
    const f = fixture();
    f.editor.setGenOpt({basicLineNumbers: true});
    await turn();
    assert.equal(f.libraryCalls, 1);
    assert.match(f.editor.activeCode(), /^\d+ REM/m);
    assert.notEqual(f.editor.activeCode(), f.legacy);
    assert.equal(f.editor.state.codeDocument.code, pseudocode);
});

test('the former checkbox handler demonstrably violates the retained-listing contract', async () => {
    const f = fixture();
    choosePortable(f.editor, true, 'event => this.setGenOpt({basicPortableLibrary: event.target.checked})');
    await turn();
    assert.equal(f.libraryCalls, 1);
    assert.notEqual(f.editor.activeCode(), f.legacy, 'the original bug must be observable through the actual methods');
    assert.match(f.editor.activeCode(), /PROCdigitalToggle\(13\)/);
});
