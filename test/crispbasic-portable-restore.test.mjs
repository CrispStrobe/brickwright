// SPDX-License-Identifier: BSD-3-Clause
// Actual file-open, document restoration and conversion methods with the real
// profile registry, BASIC reader and pinned generator. Browser file delivery,
// React scheduling and VM storage are controlled boundaries in this fixture.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {codeDocumentEditorClass, codeEditorMethod} from './helpers/code-document-editor.mjs';
import {createCodeDocument, readCodeDocument, serializeCodeDocument}
    from '../overlay/scratch-gui/src/lib/code-source-document.js';
import {basicProfilesFor} from '../overlay/scratch-gui/src/lib/bw-matrix/code-languages.js';
import {ACK_SOURCE_LANGUAGES} from '../overlay/scratch-gui/src/lib/bw-lang/ack.js';
import {isImportableArtefact} from '../overlay/scratch-gui/src/lib/bw-makecode/accept.js';
import {conversionFailure} from '../overlay/scratch-gui/src/lib/bw-conversion-error.js';
import basicToPseudocode from '../overlay/scratch-gui/src/lib/sb3-creator-basic.js';
import SB3Creator from '../overlay/scratch-gui/src/lib/sb3-creator.js';

const source = readFileSync(new URL(
    '../overlay/scratch-gui/src/components/tw-pseudocode/pseudocode-importer.jsx', import.meta.url), 'utf8');
const signatures = ['langForFile (name) {', 'openCodeFile (e) {', 'activeCode () {',
    'setActiveCode (text, onChange) {', 'convertedSource ({pseudocode, warnings = []}) {',
    'async deriveBuffer (src, from, to) {', 'async switchTab (to) {', 'writeAutosave () {'];
const codeFiles = source.match(/const CODE_FILES = (\{[\s\S]*?\n\});/)?.[1];
assert.ok(codeFiles, 'use the importer\'s actual file-extension table');
const CODE_FILES = new Function('ACK_SOURCE_LANGUAGES', `return (${codeFiles});`)(ACK_SOURCE_LANGUAGES);
const turn = () => new Promise(resolve => setImmediate(resolve));
const basic = `REM @bw device arduino-uno
REM @bw pin lamp D13 output
PROCpinMode(13,"output")
PROCdigitalWrite(13,1)
PROCdelay(2)
PROCdigitalToggle(13)
PRINT FNmillis
GCOL 0,2
MOVE 640,512
DRAW 680,552
END
`;
const read = basicToPseudocode(basic, {mode: 'crispbasic'});
assert.equal(read.ok, true);
const marked = read.pseudocode;

function fixture({editorSource = source} = {}) {
    const readers = [], storage = new Map();
    let libraryCalls = 0;
    class FileReader {
        readAsText(file) { readers.push({reader: this, file}); }
    }
    const methods = signatures.map(signature => codeEditorMethod(editorSource, signature)).join('\n');
    const Editor = codeDocumentEditorClass(editorSource, methods, {CODE_FILES, FileReader,
        isImportableArtefact, DOS_LANG: {}, conversionFailure, BW_AUTOSAVE_KEY: 'portable-restore',
        localStorage: {setItem: (key, value) => storage.set(key, value)}});
    const editor = new Editor();
    const project = JSON.stringify({targets: [{isStage: true, name: 'Retained project', blocks: {}}]});
    Object.assign(editor, {
        _unmounted: false,
        state: {lang: 'basic', basicProfile: 'crispbasic', basicEngine: 'z80',
            basicLineNumbers: false, basicPortableLibrary: false, basicWarnings: [],
            basicGenerationFailed: false, basicFilename: 'old.bas', libraryTarget: null,
            basicConnectCircuit: true, basicConnectCad: false, authoredSources: {},
            buffers: {basic: 'PRINT "older listing"\n'}, uploads: [], asmMode: 'source',
            output: 'previous output', busy: false, status: ''},
        props: {vm: {runtime: {}, toJSON: () => project}},
        L: {openDone: (name, lang) => `Opened ${name} as ${lang}`,
            stConverting: to => `Converting to ${to}`, stCantShow: (to, error) => `${to}: ${error}`,
            stError: error => `Error: ${error}`},
        publishGameControls() {}, invalidateArcadeReport() {},
        setState(update, callback) {
            const patch = typeof update === 'function' ? update(this.state) : update;
            if (patch) this.state = {...this.state, ...patch};
            callback?.();
        },
        async lib() { libraryCalls++; return {default: SB3Creator}; }
    });
    return {editor, project, storage, get libraryCalls() { return libraryCalls; },
        open(code, name = 'roundtrip.bw') {
            const input = {files: [{name, code}], value: name};
            editor.openCodeFile({target: input});
            assert.equal(input.value, '', 'the same public file can be opened again');
            const {reader, file} = readers.shift();
            reader.result = file.code;
            reader.onload();
        }};
}

test('opening ACK frontend source retains the exact source in its own document', () => {
    for (const [extension, language] of [['f', 'fortran'], ['ocm', 'occam'], ['a68', 'algol68'], ['8', 'algol68']]) {
        const f = fixture();
        f.open('source\n', `sample.${extension}`);
        assert.equal(f.editor.state.lang, language);
        assert.equal(f.editor.activeCode(), 'source\n');
        assert.equal(f.editor.state.codeDocument.lang, language);
    }
});

test('opening a portable .bw restores its browser runtime before BASIC conversion with the actual target defaults', async () => {
    const f = fixture();
    f.open(marked);
    assert.equal(f.editor.state.lang, 'pseudocode');
    assert.equal(f.editor.activeCode(), marked);
    assert.equal(f.editor.state.buffers.basic, '');
    assert.equal(f.editor.codeDevice(), 'arduino-uno');
    assert.equal(f.editor.selectedBasicProfile().id, 'crispbasic');
    assert.equal(f.editor.state.basicEngine, 'crispbasic', 'an unrelated older engine preference cannot replace the source contract');
    assert.equal(f.editor.state.basicPortableLibrary, true);
    assert.equal(f.libraryCalls, 0, 'opening restores metadata without generating or changing the VM');
    const document = f.editor.state.codeDocument;
    assert.equal(document.generationOptions.basicProfile, 'crispbasic');
    assert.equal(document.generationOptions.basicMode, 'crispbasic');
    f.editor.switchTab('basic');
    await turn();
    assert.equal(f.editor.state.lang, 'basic', f.editor.state.status);
    assert.equal(f.editor.usesCrispBasicInterpreter(), true);
    assert.match(f.editor.activeCode(), /PROCpinMode\(13,"output"\)/);
    assert.match(f.editor.activeCode(), /PROCdigitalToggle\(13\)/);
    assert.match(f.editor.activeCode(), /FNmillis/);
    assert.match(f.editor.activeCode(), /DRAW bw_x%\*4\+640,bw_y%\*4\+512/);
    assert.equal(f.editor.state.codeDocument.code, marked);
    assert.equal(f.editor.state.codeDocument.revision, document.revision);
    assert.equal(f.editor.codeDevice(), 'arduino-uno');
    assert.equal(f.editor.props.vm.toJSON(), f.project);
    assert.equal(f.editor.state.basicConnectCircuit, true);
    assert.equal(f.editor.writeAutosave(), true);
    const saved = readCodeDocument(JSON.parse(f.storage.get('portable-restore')));
    const reopen = fixture();
    Object.assign(reopen.editor.state, reopen.editor.codeDocumentState(saved));
    assert.equal(reopen.editor.activeCode(), f.editor.activeCode());
    assert.equal(reopen.editor.state.basicEngine, 'crispbasic');
    assert.equal(reopen.editor.state.basicPortableLibrary, true);
    assert.equal(reopen.editor.selectedBasicProfile().id, 'crispbasic');
    assert.equal(reopen.editor.state.codeDocument.code, marked);
});

for (const target of ['pico', 'eater6502', 'z80', null]) {
    test(`legacy portable source restores its explicit runtime on ${target || 'the generic host'}`, () => {
        const f = fixture();
        const code = `# @crispbasic-portable 1\n${target ? `DEVICE ${target}\n` : ''}WHEN flag clicked:\n  print 7\n`;
        const original = readCodeDocument({lang: 'pseudocode', code});
        const originalJson = serializeCodeDocument(original);
        Object.assign(f.editor.state, f.editor.codeDocumentState(original));
        assert.equal(f.editor.state.codeDocument.code, code);
        assert.equal(f.editor.usesCrispBasicInterpreter(), true);
        assert.equal(f.editor.state.basicPortableLibrary, true);
        assert.equal(f.editor.state.basicEngine, 'crispbasic');
        assert.equal(f.editor.codeDevice(), target);
        assert.equal(serializeCodeDocument(original), originalJson, 'the caller\'s document is not mutated');
    });
}

test('ordinary source defaults to CrispBASIC and honors saved explicit BASIC profiles', () => {
    const f = fixture();
    const ordinary = marked.replace(/^# @crispbasic-portable 1\n/m, '');
    f.open(ordinary);
    assert.equal(f.editor.state.basicProfile, 'crispbasic');
    assert.equal(f.editor.selectedBasicProfile().id, 'crispbasic');
    assert.equal(f.editor.state.basicPortableLibrary, false);
    assert.equal(f.editor.state.basicEngine, 'crispbasic');
    for (const target of ['arduino-uno', 'z80']) {
        for (const profile of basicProfilesFor(target)) {
            const document = createCodeDocument({lang: 'basic', code: basic, target,
                generationOptions: {basicProfile: profile.id}});
            const restored = f.editor.codeDocumentState(document);
            assert.equal(restored.basicProfile, profile.id);
            assert.equal(restored.basicEngine, profile.id === 'bbc' ? 'z80' : 'crispbasic');
            assert.deepEqual(restored.codeDocument, document);
            assert.equal(restored.codeDocument.code, basic);
        }
    }
});

test('a saved incompatible explicit profile remains explicit and refuses portable conversion before loading a generator', async () => {
    const f = fixture();
    const code = marked.replace('DEVICE ARDUINO-UNO', 'DEVICE PICO');
    const document = createCodeDocument({lang: 'pseudocode', code,
        generationOptions: {basicProfile: 'pico-bbcbasic'}});
    Object.assign(f.editor.state, f.editor.codeDocumentState(document));
    assert.equal(f.editor.selectedBasicProfile().id, 'pico-bbcbasic');
    f.editor.switchTab('basic'); await turn();
    assert.equal(f.editor.state.lang, 'pseudocode');
    assert.match(f.editor.state.status, /requires CrispBASIC mode/);
    assert.equal(f.editor.activeCode(), code);
    assert.equal(f.libraryCalls, 0);
});

test('restoring a portable marker does not admit other languages or alter the project', async () => {
    const f = fixture();
    f.open(marked);
    const before = f.editor.state.codeDocument;
    for (const language of ['python', 'javascript', 'c', 'micropython']) {
        const result = await f.editor.deriveBuffer(marked, 'pseudocode', language);
        assert.match(result.error, /requires CrispBASIC mode/);
        assert.equal(result.code, undefined);
    }
    assert.equal(f.libraryCalls, 0);
    assert.equal(f.editor.state.codeDocument, before);
    assert.equal(f.editor.props.vm.toJSON(), f.project);
});

test('future, duplicate and malformed markers remain editable and refuse before any parsing', async () => {
    for (const marker of ['# @crispbasic-portable 2', '# @crispbasic-portable',
        '# @crispbasic-portable 1\n# @crispbasic-portable 1']) {
        const f = fixture(), code = marked.replace('# @crispbasic-portable 1', marker);
        f.open(code);
        assert.equal(f.editor.activeCode(), code);
        f.editor.switchTab('basic'); await turn();
        assert.equal(f.editor.state.lang, 'pseudocode');
        assert.match(f.editor.state.status, /Unsupported or duplicate CrispBASIC/);
        assert.equal(f.libraryCalls, 0);
        assert.equal(f.editor.activeCode(), code);
        assert.equal(f.editor.props.vm.toJSON(), f.project);
    }
});

test('a delayed conversion after portable restoration cannot replace a newer authored edit', async () => {
    const f = fixture();
    f.open(marked);
    let release;
    const pending = new Promise(resolve => { release = resolve; });
    f.editor.lib = async () => { await pending; return {default: SB3Creator}; };
    f.editor.switchTab('basic');
    assert.equal(f.editor.state.busy, true);
    const edited = `${marked}\n# retained newer edit\n`;
    f.editor.setActiveCode(edited);
    release(); await turn();
    assert.equal(f.editor.state.lang, 'pseudocode');
    assert.equal(f.editor.activeCode(), edited);
    assert.equal(f.editor.state.codeDocument.code, edited);
    assert.equal(f.editor.state.buffers.basic, '');
    assert.equal(f.editor.state.busy, false);
    assert.equal(f.editor.state.basicProfile, 'crispbasic');
    assert.equal(f.editor.props.vm.toJSON(), f.project);
});

test('the former restoration demonstrably strands a marked file behind an incompatible default profile', async () => {
    const current = codeEditorMethod(source, 'codeDocumentState (document) {');
    const former = `codeDocumentState (document) {
        const options = document.generationOptions;
        return {...restoreCodeDocumentState(document, Object.keys(LANG_LABEL)),
            driverMode: options.driver || 'shim', asyncMode: Boolean(options.async), eventsMode: Boolean(options.events),
            basicProfile: options.basicProfile || 'bbc', basicLineNumbers: options.basicLineNumbers !== false,
            jsExecution: options.execution === OWNED_CONSOLE_EXECUTION || document.execution === OWNED_CONSOLE_EXECUTION ||
                document.projections.javascript?.execution === OWNED_CONSOLE_EXECUTION ? OWNED_CONSOLE_EXECUTION : 'classic'};
    }`;
    assert.notEqual(current, former);
    const f = fixture({editorSource: source.replace(current, former)});
    f.open(marked.replace('DEVICE ARDUINO-UNO', 'DEVICE PICO'));
    assert.equal(f.editor.selectedBasicProfile().id, 'pico-bbcbasic');
    f.editor.switchTab('basic'); await turn();
    assert.equal(f.editor.state.lang, 'pseudocode');
    assert.match(f.editor.state.status, /requires CrispBASIC mode/);
    assert.equal(f.libraryCalls, 0);
    assert.equal(f.editor.state.buffers.basic, '');
});
