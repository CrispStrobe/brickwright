// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {ackExternalEmSourceLanguage} from '../overlay/scratch-gui/src/lib/bw-lang/ack.js';
import {codeDocumentEditorClass, codeEditorMethod} from './helpers/code-document-editor.mjs';

const importer = readFileSync(new URL('../overlay/scratch-gui/src/components/tw-pseudocode/pseudocode-importer.jsx',
    import.meta.url), 'utf8');
const CODE_FILES = new Function(`${importer.match(/const CODE_FILES = \{[\s\S]*?\n\};/)[0]}return CODE_FILES;`)();
const methods = ['langForFile (name) {', 'openCodeFile (e) {', 'async openAckEmSource (file) {',
    'openArtefactFile (file) {', 'saveFileName () {', 'async saveCodeFile () {']
    .map(signature => codeEditorMethod(importer, signature)).join('\n');

function editor ({machine = null, lang = 'pseudocode', failure, patch = {}} = {}) {
    let stage = {};
    const readers = [], cleanup = [], downloads = [];
    class Reader {
        constructor () {
            if (failure === 'construct') throw new Error('Can’t construct reader');
            readers.push(this);
        }
        readAsText (file) {
            if (failure === 'read') throw new Error('Can’t start read');
            this.file = file;
        }
        readAsArrayBuffer (file) { this.file = file; }
    }
    const Editor = codeDocumentEditorClass(importer, methods, {
        CODE_FILES, FileReader: Reader, ackExternalEmSourceLanguage, isImportableArtefact: name => name.endsWith('.hex'),
        downloadBlob: (name, blob) => downloads.push({name, blob})
    });
    const pane = Object.assign(new Editor(), {
        props: {vm: {runtime: {getTargetForStage: () => stage}}},
        state: {lang, libraryTarget: machine, buffers: {[lang]: 'old source'}, ...patch},
        L: {openBad: name => `Unsupported ${name}`, openUnreadable: name => `Could not read ${name}`,
            openDone: (name, language) => `Opened ${name} into ${language}`, stError: message => `Error: ${message}`,
            openNotText: name => `${name} is not text`, mcReading: name => `Reading ${name}`,
            mcFailed: (name, message) => `Failed ${name}: ${message}`},
        setState (update, done) {
            Object.assign(this.state, typeof update === 'function' ? update(this.state) : update);
            done?.();
        },
        leaveCp1 () { cleanup.push('CP1'); },
        leaveCardiac () { cleanup.push('CARDIAC'); },
        replaceCatalogExample () { cleanup.push('example'); },
        publishGameControls () { cleanup.push('controls'); },
        disposeCodeRun () { cleanup.push('session'); },
        activeCode () { return this.state.buffers[this.state.lang]; }
    });
    const open = (file, code) => {
        if (typeof file === 'string') file = {name: file};
        const input = {files: file ? [file] : [], value: file?.name || ''};
        const pending = pane.openCodeFile({target: input});
        assert.equal(input.value, '');
        if (code !== undefined) {
            readers.at(-1).result = code;
            readers.at(-1).onload();
        }
        return pending;
    };
    return {pane, readers, cleanup, downloads, open, replaceStage: () => { stage = {}; }};
}

for (const machine of ['microbit', 'calliopemini', 'pico']) {
    test(`opening .PY from Pseudocode keeps ${machine} and opens its MicroPython editor`, () => {
        const {pane, open} = editor({machine});
        open('demo.PY', 'print(42)');
        assert.equal(pane.state.lang, 'micropython');
        assert.equal(pane.state.codeDocument.target, machine);
        assert.equal(pane.state.codeDocument.runtime, machine === 'pico' ? 'pico-micropython' : 'microbit-micropython');
        assert.equal(pane.state.buffers.micropython, 'print(42)');
        assert.equal(pane.state.importedPython, true);
    });
}

test('authored MicroPython is editable while the generated MicroPython projection stays read-only', () => {
    const declaration = importer.match(/^const EDITABLE_ONE_WAY = [\s\S]*?;$/m)[0];
    const canEdit = new Function('isDosSourceLanguage', 'isAckSourceLanguage',
        `${declaration}return EDITABLE_ONE_WAY;`)(() => false, () => false);
    assert.equal(canEdit('micropython', 'source', 'micropython'), true);
    assert.equal(canEdit('micropython', 'source', 'pseudocode'), false);
});

for (const name of ['solver.cpp', 'solver.CC']) {
    test(`opening ${name} selects the C++ console, saves .cpp and leaves subsequent .c files in C`, async () => {
        const {pane, open, downloads} = editor({machine: 'arduino-uno'});
        const source = 'int main() { return []{ return 42; }(); }';
        open(name, source);
        assert.equal(pane.codeDevice(), null);
        assert.equal(pane.codeLanguageServiceContext().profile, 'wasm32-wasi-cxx');
        assert.equal(pane.codeProblemContext().filename, 'editor.cpp');
        await pane.saveCodeFile();
        assert.equal(downloads[0].name, 'program.cpp');
        assert.equal(downloads[0].blob.type, 'text/x-c++src');
        assert.equal(await downloads[0].blob.text(), source);
        open('next.c', 'int main(void) {}');
        assert.equal(pane.codeLanguageServiceContext().profile, 'wasm32-wasi-console');
        assert.equal(pane.codeProblemContext().filename, 'editor.c');
        assert.equal(pane.saveFileName(), 'program.c');
    });
}

test('an opened AVR C file keeps the selected supported board and retires the old example', () => {
    const {pane, open, cleanup} = editor({machine: 'arduino-uno', patch: {
        libraryProgram: {language: 'asm'}, authoredSources: {basic: 'old'}, uploads: [{svg: 'old'}],
        conversionReport: {}, codeExampleTitle: 'old example', asmListing: 'old disassembly',
        activeStcFirmware: {id: 'old firmware'}, cardiacActive: true, output: 'old output'
    }});
    open('blink.c', 'int main(void) {}');
    assert.equal(pane.state.codeDocument.target, 'arduino-uno');
    assert.equal(pane.state.libraryProgram, null);
    assert.deepEqual(pane.state.authoredSources, {c: 'int main(void) {}'});
    assert.deepEqual(pane.state.uploads, []);
    assert.deepEqual(cleanup, ['session', 'CP1', 'CARDIAC', 'example', 'controls']);
    for (const key of ['codeExampleTitle', 'conversionReport', 'activeStcFirmware', 'output']) {
        assert.equal(pane.state[key], null, key);
    }
    assert.equal(pane.state.cardiacActive, false);
    assert.equal(pane.state.asmListing, '');
});

test('replacement clears the previous BASIC VDU buffer and active simulator owners', () => {
    const {pane, open, cleanup} = editor({lang: 'basic', patch: {basicIsBbc: true, basicRawOutput: '\u0011old'}});
    pane._activeMakeCodeProgram = {};
    pane._activeMicrobitFlash = {};
    pane._picoSimRequest = {};
    pane.clearCodeMakeCodeProgram = () => cleanup.push('MakeCode');
    pane.clearCodeMicrobitFlash = () => cleanup.push('micro:bit');
    pane.stopPicoSim = () => cleanup.push('Pico');
    open('replacement.bas', 'PRINT "new"');
    assert.equal(pane.state.basicRawOutput, '');
    assert.equal(pane.state.basicIsBbc, false);
    assert.deepEqual(cleanup.filter(item => ['MakeCode', 'micro:bit', 'Pico'].includes(item)), ['Pico', 'MakeCode', 'micro:bit']);
});

test('host-only Python opened on an AVR leaves the AVR route', () => {
    const {pane, open} = editor({machine: 'arduino-uno'});
    open('script.py', 'print(42)');
    assert.equal(pane.state.lang, 'python');
    assert.equal(pane.codeDevice(), null);
    assert.equal(pane.state.codeDocument.runtime, 'skulpt');
});

test('a BOM before DEVICE leaves the explicit source machine authoritative', () => {
    const {pane, open} = editor({machine: 'arduino-uno'});
    open('other.bw', '\uFEFFDEVICE STC89C52RC\n');
    assert.equal(pane.codeDevice(), 'stc89c52rc');
    assert.equal(pane.state.codeDocument.code, 'DEVICE STC89C52RC\n');
    open('stage.bw', 'WHEN flag clicked:\n  say "Hello"');
    assert.equal(pane.codeDevice(), null);
});

test('standalone BASIC retains its profile and downloads the loaded file name and bytes', async () => {
    const profile = {id: 'fixture-basic', standalone: true};
    const program = {language: 'basic', machine: 'pico', basicProfile: profile};
    const {pane, open, downloads} = editor({lang: 'basic', machine: 'pico', patch: {
        libraryProgram: program, basicProfile: profile.id, picoBasicMachine: {profile}
    }});
    const code = '10 PRINT "Test"\n20 END\n';
    pane.activeCode = () => pane.state.buffers[pane.standaloneBasicProfile().id];
    open('example.BAS', code);
    assert.equal(pane.state.libraryProgram, program);
    assert.equal(pane.state.picoBasicMachine.profile, profile);
    assert.equal(pane.state.buffers[profile.id], code);
    assert.equal(pane.state.codeDocument.code, code);
    await pane.saveCodeFile();
    assert.equal(downloads[0].name, 'example.BAS');
    assert.equal(await downloads[0].blob.text(), code);
});

test('an opened DOS worksheet retains the explicitly attached guest, retaining only its new source', () => {
    const program = {language: 'sql', machine: 'i80386'};
    const {pane, open} = editor({lang: 'sql', machine: 'i80386', patch: {libraryProgram: program, sqlProfile: 'sqlite-dos'}});
    pane.selectedSqlProfile = () => pane.state.sqlProfile;
    open('query.sql', 'SELECT 42;');
    assert.equal(pane.state.libraryProgram, program);
    assert.equal(pane.state.sqlProfile, 'sqlite-dos');
    assert.deepEqual(pane.state.authoredSources, {sql: 'SELECT 42;'});
    assert.equal(pane.state.codeDocument.target, 'i80386');
});

test('a disguised binary never changes the source, layout or run owner', () => {
    const {pane, open, cleanup} = editor();
    open('binary.c', 'int\u0000main');
    assert.equal(pane.state.buffers.pseudocode, 'old source');
    assert.equal(pane.state.status, 'Error: binary.c is not text');
    assert.equal(pane._makeCodeRequest, null);
    assert.deepEqual(cleanup, []);
});

for (const failure of ['construct', 'read', 'abort']) {
    test(`FileReader ${failure} failure ends the request and preserves the previous document`, () => {
        const {pane, open, readers, cleanup} = editor({failure});
        open('sample.c');
        if (failure === 'abort') {
            readers[0].onabort();
            readers[0].result = 'too late';
            readers[0].onload();
        }
        assert.equal(pane._makeCodeRequest, null);
        assert.equal(pane.state.buffers.pseudocode, 'old source');
        assert.match(pane.state.status, /^Error: /);
        assert.deepEqual(cleanup, []);
    });
}

test('an unsupported file or cancelled picker cannot cancel a valid pending import', () => {
    const {pane, open, readers} = editor();
    open('pending.c');
    const pending = pane._makeCodeRequest;
    open('unrecognized.ext');
    open(null);
    assert.equal(pane._makeCodeRequest, pending);
    readers[0].result = 'int main(void) {}';
    readers[0].onload();
    assert.equal(pane.state.buffers.c, 'int main(void) {}');
});

test('starting a gallery selection prevents a late file from taking over before the gallery responds', () => {
    const {pane, open, readers} = editor();
    open('pending.c');
    const gallery = pane.beginCodeExampleSelection();
    readers[0].result = 'late';
    readers[0].onload();
    assert.equal(pane.ownsCodeExampleSelection(gallery), true);
    assert.equal(pane.state.buffers.pseudocode, 'old source');
});

test('starting a file aborts the older gallery request and ignores its eventual patch', async () => {
    const {pane, open} = editor();
    const gallery = pane.beginCodeExampleSelection();
    open('replacement.c', 'int main(void) {}');
    assert.equal(gallery.controller.signal.aborted, true);
    assert.equal(await pane.applyCodeExamplePatch(gallery, {lang: 'basic'}), false);
    assert.equal(pane.state.lang, 'c');
});

for (const replacement of ['text', 'artefact', 'stage']) {
    test(`an EM read cannot publish after a newer ${replacement} handoff`, async () => {
        const {pane, open, replaceStage} = editor();
        const text = Promise.withResolvers();
        const pending = open({name: 'old.e', size: 20, text: () => text.promise});
        if (replacement === 'artefact') open('image.hex');
        else if (replacement === 'text') open('new.c', 'int main(void) {}');
        else replaceStage();
        text.resolve(' mes 2,2,2\n exp $main\n');
        await pending;
        assert.equal(pane.state.lang, replacement === 'text' ? 'c' : 'pseudocode');
    });
}
