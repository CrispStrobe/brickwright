// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {readPseudocodeImporterSource} from '../scripts/lib/pseudocode-importer-source.mjs';
import JSZip from 'jszip';
import test from 'node:test';
import {createLiveDisplay, visitWorkshop, workshopTarget} from '../overlay/scratch-gui/src/lib/basic-electron-live.js';
import {expandedWorkshops} from '../packages/crisp-basic/examples/assembler/electron-expanded.mjs';
import {withAssembly, starterWorkshops, classicSource} from '../packages/crisp-basic/examples/assembler/electron-starter.mjs';
import {prepareStarter, validStarterState, validStarterFile, starterFile} from '../overlay/scratch-gui/src/lib/basic-electron-starter-state.js';
import {forgetCrispBasicCheckpoint} from '../overlay/scratch-gui/src/lib/crispbasic-wasm-build.js';
import {createCompiledElectronSession} from '../packages/crisp-basic/src/assembler/compiled-session.mjs';
import {createAssemblySession} from '../packages/crisp-basic/src/assembler/session.mjs';
import {basicProfileFor, basicProfileCompatible, codeLanguageRoutes}
    from '../overlay/scratch-gui/src/lib/bw-matrix/code-languages.js';
import {codeIdeRouteSummary} from '../overlay/scratch-gui/src/lib/code-ide-routes.js';
import {readCodeDocument, serializeCodeDocument} from '../overlay/scratch-gui/src/lib/code-source-document.js';
import {examplesForCode, matchesCodeExampleScope} from '../overlay/scratch-gui/src/lib/code-example-library.js';
import {codeDocumentEditorClass, codeEditorMethod} from './helpers/code-document-editor.mjs';

const profile = basicProfileFor(null, 'bbc6502');
const scope = {language: 'basic', machine: 'stage', basicProfile: profile.id};
const examples = examplesForCode.filter(item => item.profile === profile.id);
const fixtures = {
    multiply: '42 70 0 54 90 0', parameters: 'Sum: 42 42', patch: '7 42', stack: '48', carry: '300',
    lookup: '0 1 4 9 16 25', reverse: 'LOOP', bits: '5', registers: '12 34 56', maximum: '195',
    pointer: '42', sequence: '0 1 1 2 3 5 8 13 21 34',
    real: '10.5 21 42', mos: 'Hello First byte 72 Mode 7', line: 'Name? Ada Hello, Ada Length 3'
};
const normalized = text => text.trim().replace(/\s+/g, ' ');
const supplier = id => readFileSync(new URL(`../packages/crisp-basic/examples/assembler/nmos6502/${id}.bas`,
    import.meta.url), 'utf8').replace(/\r\n/g, '\n');

test('BBC BASIC + NMOS 6502 is an explicit, offline in-app choice only', () => {
    const offline = {remoteImages: false, remoteToolchains: false};
    assert.equal(basicProfileFor(null).id, 'crispbasic');
    assert.equal(basicProfileFor('eater6502').id, 'ms');
    assert.equal(basicProfileFor('z80').id, 'bbc');
    assert.equal(profile.starter, supplier('multiply'));
    assert.equal(basicProfileCompatible(profile, null), true);
    const entry = codeIdeRouteSummary('basic', null, offline).routes.find(row => row.id === profile.id);
    assert.equal(entry.execution.id, 'bbc6502');
    assert.equal(entry.available, true);
    for (const id of ['eater6502', 'z80', 'pico', 'i8086', 'stc89c52rc']) {
        assert.equal(basicProfileCompatible(profile, id), false);
        assert.equal(codeLanguageRoutes('basic', id, offline).some(item => item.id === profile.id), false);
    }
});

test('the fifteen bilingual gallery entries stay with the mixed source profile', () => {
    assert.deepEqual(examples.map(item => item.id), Object.keys(fixtures).map(id => 'basic-bbc6502-' + id));
    for (const item of examples) {
        assert.equal(matchesCodeExampleScope(item, scope), true, item.id);
        assert.equal(matchesCodeExampleScope(item, {...scope, basicProfile: 'crispbasic'}), false);
        assert.equal(matchesCodeExampleScope(item, {...scope, machine: 'eater6502'}), false);
        for (const locale of ['en', 'de']) assert.ok(item.title[locale] && item.description[locale]);
    }
});

for (const [id, output] of Object.entries(fixtures)) {
    test(`real BASIC and 6502 worker executes ${id}`, async t => {
        const {source, assemblyInput} = examples.find(item => item.id === 'basic-bbc6502-' + id);
        if (['multiply', 'parameters', 'mos', 'line', 'real'].includes(id)) assert.equal(source, supplier(id));
        const session = await createAssemblySession(source, {input: assemblyInput || ''});
        t.after(() => session.stop());
        const end = await session.resume();
        assert.equal(end.reason, 'end');
        assert.ok(end.instructions && end.listing.length);
        if (id === 'mos') {
            assert.equal(end.screen.calls, 13);
            assert.equal(end.screen.cells[2 * 40 + 5], 72);
            assert.equal(normalized(end.text.replaceAll('\x1f\x05\x02', '')), output);
        } else assert.equal(normalized(end.text), output);
        if (id === 'patch') assert.ok(end.listing.some(row => row.changed && row.dest === 0x2000));
    });
}

const importer = readPseudocodeImporterSource();
const methods = [
    'activeCode () {', 'setActiveCode (text, onChange) {', 'setGenOpt (patch, {quiet = false} = {}) {',
    'async starterProgress (action, visits, file) {',
    'async runBasic () {', 'commandBasic6502 (command) {', 'stopBasic6502 () {',
    "async resumeBasic6502 (command, {addresses = [], watches = [], input = '', keys, player, patch, starterVisits, backend, element} = {}) {",
    'stopCodeRun () {', 'disposeCodeRun ({retainBbcScreen = false, consoleAdmission} = {}) {', 'closeBbcZ80Screen () {',
    'closeCrispBasicScreen () {', 'writeAutosave () {'
].map(signature => codeEditorMethod(importer, signature)).join('\n')
    .replace('import(/* webpackIgnore: true */ url.href)', 'loadWorkerModule(url)');

function fixture (loadWorkerModule = async url => {
    assert.equal(url.pathname, '/preview/static/crispbasic/src/assembler/session.mjs');
    // The full workshop replay shares the runner with other emulator suites.
    return {createAssemblySession: (source, options) => createAssemblySession(source, {...options, timeoutMs: 120000})};
}, buildCrispBasicWasm, downloadBlob) {
    const Editor = codeDocumentEditorClass(importer, methods, {
        prepareStarter, validStarterState, starterFile, validStarterFile, buildCrispBasicWasm, forgetCrispBasicCheckpoint,
        loadWorkerModule, BW_AUTOSAVE_KEY: 'bw-code-autosave',
        document: {baseURI: 'http://localhost/preview/'}, remoteMachineImagesAllowed: () => false, downloadBlob
    });
    const editor = new Editor();
    editor.invalidateArcadeReport = () => {};
    editor.loadCodeExampleLibrary = () => editor.setState({codeExampleLibrary: {examplesForCode}});
    editor.state = {lang: 'basic', basicProfile: 'crispbasic', buffers: {basic: 'PRINT 11', pseudocode: ''}};
    editor.props = {vm: {runtime: {}}, isVisible: true};
    editor.setState = (update, done) => {
        editor.state = {...editor.state, ...(typeof update === 'function' ? update(editor.state) : update)};
        done?.();
    };
    return editor;
}

test('offline restore retains the active CRLF listing and an intentionally empty draft', async () => {
    const editor = fixture();
    await editor.applyBasicProfile(profile);
    assert.equal(editor.activeCode(), profile.starter);
    const edited = profile.starter.replace('base%=7', 'base%=30').replace(/\n/g, '\r\n');
    editor.setActiveCode(edited);
    await editor.applyBasicProfile(basicProfileFor(null));
    assert.equal(editor.activeCode(), 'PRINT 11');
    await editor.applyBasicProfile(profile);
    assert.equal(editor.activeCode(), edited);
    const saved = readCodeDocument(JSON.parse(serializeCodeDocument(editor.codeDocumentSnapshot())));
    assert.equal(saved.code, edited);
    assert.equal(saved.target, null);
    const reopened = fixture();
    const restored = reopened.codeDocumentState(saved);
    reopened.setState({...restored, ...reopened.restoreStandaloneBasic(restored, saved)});
    assert.equal(reopened.activeCode(), edited);
    await reopened.runBasic();
    assert.equal(normalized(reopened.state.output), '180 44 0 192 64 0');
    reopened.setActiveCode('');
    await reopened.applyBasicProfile(basicProfileFor(null));
    await reopened.applyBasicProfile(profile);
    assert.equal(reopened.activeCode(), '');
});

test('the saved profile follows explicit selection when the two buffers are identical', async () => {
    const editor = fixture();
    editor.state.buffers.basic = profile.starter;
    for (const selection of [profile, basicProfileFor(null), profile]) {
        await editor.applyBasicProfile(selection);
        const document = editor.codeDocumentSnapshot();
        assert.equal(document.code, profile.starter);
        assert.equal(document.generationOptions.basicProfile, selection.id);
    }
});

test('one importer session steps into USR, watches a write and returns to the caller', async t => {
    const editor = fixture();
    await editor.applyBasicProfile(profile);
    t.after(() => editor.stopBasic6502());
    editor.setState({assemblyBreakpoints: [22]});
    await editor.runBasic();
    const session = editor._assemblyRun.session;
    assert.equal(editor.state.ideHighlightedLine, 22);
    editor.setState({assemblyBreakpoints: []});
    await editor.commandBasic6502('step');
    assert.equal(editor.state.ideHighlightedLine, 8);
    await editor.resumeBasic6502('continue', {watches: [0x201f]});
    assert.equal(editor.state.assemblySnapshot.memory[0x201f], 42);
    assert.equal(editor.state.assemblySnapshot.cycles, 63);
    await editor.commandBasic6502('basic');
    assert.equal(editor.state.ideHighlightedLine, 23);
    assert.equal(editor._assemblyRun.session, session);
    await editor.commandBasic6502('continue');
    assert.equal(editor._assemblyRun, null);
    assert.equal(normalized(editor.state.output), fixtures.multiply);
});

test('unknown instructions surface in Problems and lose their location on edit', async () => {
    const editor = fixture();
    await editor.applyBasicProfile(profile);
    editor.setActiveCode(profile.starter.replace('LDA #0', 'XYZ #0'));
    await editor.runBasic();
    const [error] = editor.visibleCodeProblems();
    assert.equal(error.line, 8);
    assert.ok(Number.isInteger(error.from));
    assert.equal(editor._assemblyRun, null);
    editor.setActiveCode(profile.starter);
    assert.deepEqual(editor.visibleCodeProblems(), []);
});

for (const stage of ['import', 'create', 'resume']) {
    test(`Stop while waiting for ${stage} cannot publish a stale result or leave a worker running`, async () => {
        const gate = Promise.withResolvers();
        const started = Promise.withResolvers();
        const wait = async here => {
            if (stage === here) { started.resolve(); await gate.promise; }
        };
        let created = 0, stopped = 0;
        const editor = fixture(async () => {
            await wait('import');
            return {async createAssemblySession () {
                created++;
                await wait('create');
                return {
                    stop () { stopped++; },
                    async resume () { await wait('resume'); return {reason: 'end', text: 'stale'}; }
                };
            }};
        });
        await editor.applyBasicProfile(profile);
        const pending = editor.runBasic();
        await started.promise;
        editor.stopCodeRun();
        editor.setState({output: 'next program'});
        gate.resolve();
        await pending;
        assert.equal(editor.state.output, 'next program');
        assert.equal(editor._assemblyRun, null);
        assert.equal(editor.state.running, false);
        assert.equal(created, stage === 'import' ? 0 : 1);
        assert.equal(stopped, created);
    });
}

const wdc = basicProfileFor(null, 'bbcw65c02');
const wdcExamples = examplesForCode.filter(item => item.profile === wdc.id);
const wdcResults = {flag: '42 42', dispatch: '10 20 30', masks: '63 48', swap: '34 12', ...fixtures};

test('W65C02 has its own offline route and scoped, bilingual gallery with the pinned bit-branch starter', () => {
    const offline = {remoteImages: false, remoteToolchains: false};
    const route = codeIdeRouteSummary('basic', null, offline).routes.find(row => row.id === wdc.id);
    assert.equal(route.available, true);
    assert.equal(route.execution.id, 'bbcw65c02');
    assert.equal(route.output.format, 'BBC BASIC + W65C02');
    for (const locale of ['en', 'de']) assert.match(route.execution[locale], /W65C02/);
    for (const id of ['eater6502', 'kim1', 'pico', 'z80', 'i8086']) {
        assert.equal(basicProfileCompatible(wdc, id), false);
        assert.equal(codeLanguageRoutes('basic', id, offline).some(item => item.id === wdc.id), false);
    }
    assert.equal(wdc.starter, readFileSync(new URL('../packages/crisp-basic/examples/assembler/w65c02/flag.bas',
        import.meta.url), 'utf8').replace(/\r\n/g, '\n'));
    assert.deepEqual(wdcExamples.map(item => item.id), Object.keys(wdcResults).map(id => 'basic-bbcw65c02-' + id));
    assert.equal(wdcExamples[0].source, wdc.starter);
    for (const item of wdcExamples) {
        assert.equal(matchesCodeExampleScope(item, {...scope, basicProfile: wdc.id}), true);
        assert.equal(matchesCodeExampleScope(item, scope), false);
        for (const locale of ['en', 'de']) assert.ok(item.title[locale] && item.description[locale]);
    }
});

for (const [id, expected] of Object.entries(wdcResults)) {
    test(`the importer runs the W65C02 gallery lesson ${id} in a real assembly worker`, async t => {
        const editor = fixture();
        t.after(() => editor.stopBasic6502());
        await editor.applyBasicProfile(wdc);
        const example = wdcExamples.find(item => item.id === 'basic-bbcw65c02-' + id);
        editor.setActiveCode(example.source);
        if (example.assemblyInput) await editor.resumeBasic6502('continue', {input: example.assemblyInput});
        else await editor.runBasic();
        assert.equal(editor.state.assemblySnapshot?.reason, 'end');
        assert.ok(editor.state.assemblySnapshot.instructions);
        assert.equal(normalized(editor.state.output), expected);
    });
}

test('W65C02 watches, a changed branch and independent NMOS and WDC drafts survive profile changes', async t => {
    const editor = fixture();
    t.after(() => editor.stopBasic6502());
    await editor.applyBasicProfile(profile);
    editor.setActiveCode(wdc.starter);
    await editor.runBasic();
    assert.equal(editor.visibleCodeProblems()[0].line, 6, 'NMOS rejects STZ');
    await editor.applyBasicProfile(wdc);
    assert.equal(editor.visibleCodeProblems().length, 0);
    assert.equal(editor.activeCode(), wdc.starter);
    await editor.resumeBasic6502('continue', {watches: [0x203f]});
    const stop = editor.state.assemblySnapshot;
    assert.equal(stop.reason, 'write');
    assert.equal(editor.state.ideHighlightedLine, 13);
    assert.equal(stop.instructions, 6);
    assert.equal(stop.cycles, 22);
    assert.equal(stop.lastStep.after.a, 42);
    assert.equal(stop.memory[0x203f], 42);
    assert.deepEqual([...stop.listing.find(row => row.line === 8).bytes], [0xbf, 0x70, 4]);
    await editor.commandBasic6502('continue');
    assert.equal(normalized(editor.state.output), '42 42');
    const edited = wdc.starter.replace('SMB3', 'RMB3').replace(/\n/g, '\r\n');
    editor.setActiveCode(edited);
    await editor.applyBasicProfile(profile);
    assert.equal(editor.activeCode(), wdc.starter);
    editor.setActiveCode('');
    await editor.applyBasicProfile(wdc);
    assert.equal(editor.activeCode(), edited);
    const saved = readCodeDocument(JSON.parse(serializeCodeDocument(editor.codeDocumentSnapshot())));
    assert.equal(saved.code, edited);
    assert.equal(saved.generationOptions.basicProfile, 'bbcw65c02');
    assert.equal(saved.target, null);
    const reopened = fixture();
    const restored = reopened.codeDocumentState(saved);
    reopened.setState({...restored, ...reopened.restoreStandaloneBasic(restored, saved)});
    assert.equal(reopened.activeCode(), edited);
    await reopened.runBasic();
    assert.equal(normalized(reopened.state.output), '0 0');
    editor.setActiveCode('');
    for (const selected of [profile, wdc]) {
        await editor.applyBasicProfile(selected);
        assert.equal(editor.activeCode(), '');
        assert.equal(editor.codeDocumentSnapshot().generationOptions.basicProfile, selected.id);
    }
});

const z80 = basicProfileFor(null, 'bbcz80asm');
const z80Examples = examplesForCode.filter(item => item.profile === z80.id);
const z80Results = {
    multiply: ['42', 18, 190], table: ['6 12 18 24 30 36 42 48', 36, 290],
    indexed: ['34', 5, 86], stack: ['52 18', 5, 61], real: ['10.5 21', 6, 80],
    carry: ['300', 7, 64], lookup: ['25', 6, 61], 'copy-bytes': ['7 11 13 17', 8, 119],
    'population-count': ['5', 35, 302], maximum: ['201', 28, 235],
    'absolute-difference': ['42', 6, 52], 'hex-digits': ['10 11', 12, 81]
};

test('portable Z80 is independent of the Z80 machine and its CP/M routes', () => {
    const offline = {remoteImages: false, remoteToolchains: false};
    const route = codeIdeRouteSummary('basic', null, offline).routes.find(row => row.id === z80.id);
    assert.equal(route.available, true);
    assert.equal(route.execution.id, 'bbcz80asm');
    assert.equal(route.output.format, 'BBC BASIC + Z80 (portable)');
    assert.equal(basicProfileFor('z80').id, 'bbc');
    for (const device of ['eater6502', 'z80', 'zx48', 'cpc6128']) {
        assert.equal(basicProfileCompatible(z80, device), false);
        assert.equal(codeLanguageRoutes('basic', device, offline).some(item => item.id === z80.id), false);
    }
    assert.deepEqual(z80Examples.map(item => item.id), Object.keys(z80Results).map(id => 'basic-bbcz80asm-' + id));
    assert.equal(z80Examples[0].source, z80.starter);
    for (const item of z80Examples) {
        assert.equal(matchesCodeExampleScope(item, {...scope, basicProfile: z80.id}), true);
        for (const basicProfile of ['bbc6502', 'bbcw65c02', 'bbc', 'crispbasic']) {
            assert.equal(matchesCodeExampleScope(item, {...scope, basicProfile}), false);
        }
        for (const locale of ['en', 'de']) assert.ok(item.title[locale] && item.description[locale]);
    }
});

for (const [id, [output, instructions, cycles]] of Object.entries(z80Results)) {
    test('a real Z80 worker runs the gallery lesson ' + id, async t => {
        const {source} = z80Examples.find(item => item.id === 'basic-bbcz80asm-' + id);
        if (['multiply', 'table', 'real'].includes(id)) {
            assert.equal(source, readFileSync(new URL('../packages/crisp-basic/examples/assembler/z80/' + id + '.bas',
                import.meta.url), 'utf8').replace(/\r\n/g, '\n'));
        }
        const editor = fixture();
        t.after(() => editor.stopBasic6502());
        await editor.applyBasicProfile(z80);
        editor.setActiveCode(source);
        await editor.runBasic();
        const snapshot = editor.state.assemblySnapshot;
        assert.equal(snapshot.reason, 'end');
        assert.equal(snapshot.instructions, instructions);
        assert.equal(snapshot.cycles, cycles);
        assert.equal(normalized(editor.state.output), output);
    });
}

test('Z80 steps from numbered BASIC into the guest, returns via EXX and resumes from an edited save', async t => {
    const editor = fixture();
    t.after(() => editor.stopBasic6502());
    await editor.applyBasicProfile(z80);
    editor.setState({assemblyBreakpoints: [12]});
    await editor.runBasic();
    assert.equal(editor.state.ideHighlightedLine, 12);
    editor.setState({assemblyBreakpoints: []});
    await editor.commandBasic6502('step');
    assert.equal(editor.state.ideHighlightedLine, 7);
    const first = editor.state.assemblySnapshot.lastStep.after;
    assert.equal(first.bc, 0x0600);
    assert.equal(first.sp, 0xfffc);
    await editor.resumeBasic6502('continue', {addresses: [0x200b]});
    const stop = editor.state.assemblySnapshot;
    assert.equal(stop.instructions, 16);
    assert.equal(stop.cycles, 170);
    assert.equal(stop.lastStep.after.pc, 0x200c);
    assert.equal(stop.lastStep.after.hl_, 42);
    assert.equal(stop.lastStep.after.de_, 7);
    await editor.commandBasic6502('basic');
    assert.equal(editor.state.ideHighlightedLine, 13);
    await editor.commandBasic6502('continue');
    assert.equal(normalized(editor.state.output), '42');

    const edited = z80.starter.replace('n%=6', 'n%=9').replace(/\n/g, '\r\n');
    editor.setActiveCode(edited);
    await editor.applyBasicProfile(wdc);
    assert.equal(editor.activeCode(), wdc.starter);
    await editor.applyBasicProfile(z80);
    assert.equal(editor.activeCode(), edited);
    const saved = readCodeDocument(JSON.parse(serializeCodeDocument(editor.codeDocumentSnapshot())));
    assert.equal(saved.generationOptions.basicProfile, z80.id);
    assert.equal(saved.target, null);
    const reopened = fixture();
    t.after(() => reopened.stopBasic6502());
    const restored = reopened.codeDocumentState(saved);
    reopened.setState({...restored, ...reopened.restoreStandaloneBasic(restored, saved)});
    assert.equal(reopened.activeCode(), edited);
    await reopened.runBasic();
    assert.equal(normalized(reopened.state.output), '63');
    reopened.setActiveCode('');
    await reopened.applyBasicProfile(profile);
    await reopened.applyBasicProfile(z80);
    assert.equal(reopened.activeCode(), '');
});

test('Z80 indexed lesson reports the bit range, watches the same byte twice and shows the effect on Z', async t => {
    const editor = fixture();
    t.after(() => editor.stopBasic6502());
    await editor.applyBasicProfile(z80);
    const {source} = z80Examples.find(item => item.id === 'basic-bbcz80asm-indexed');
    editor.setActiveCode(source.replace('SET 5', 'SET 8'));
    await editor.runBasic();
    assert.equal(editor.visibleCodeProblems()[0].line, 6);
    for (const [op, value, zero, opcode] of [['SET', 34, 0, 0xee], ['RES', 2, 0x40, 0xae]]) {
        editor.setActiveCode(source.replace('SET 5', op + ' 5'));
        assert.deepEqual(editor.visibleCodeProblems(), []);
        const watch = () => editor.resumeBasic6502('continue', {watches: [0x203f]});
        await watch();
        assert.equal(editor.state.assemblySnapshot.memory[0x203f], 2);
        await watch();
        const hit = editor.state.assemblySnapshot;
        assert.equal(hit.reason, 'write');
        assert.equal(hit.memory[0x203f], value);
        assert.equal(hit.cycles, 56);
        assert.deepEqual([...hit.listing.find(row => row.line === 6).bytes], [0xdd, 0xcb, 1, opcode]);
        await editor.commandBasic6502('step');
        assert.equal(editor.state.ideHighlightedLine, 7);
        assert.equal(editor.state.assemblySnapshot.lastStep.after.f & 0x40, zero);
        await editor.commandBasic6502('continue');
        assert.equal(normalized(editor.state.output), String(value));
    }
});

test('the importer displays MOS cells without VDU command bytes and keeps the raw snapshot', async t => {
    const editor = fixture();
    t.after(() => editor.stopBasic6502());
    await editor.applyBasicProfile(profile);
    editor.setActiveCode(supplier('mos').replace('Hello', 'World'));
    await editor.resumeBasic6502('continue', {addresses: [0xfff4]});
    const snapshot = editor.state.assemblySnapshot;
    assert.equal(snapshot.lastStep.service, 'OSBYTE');
    assert.equal(snapshot.lastStep.after.x, 87);
    assert.equal(snapshot.lastStep.after.y, 7);
    assert.equal(editor.state.output, '\n\n     World');
    assert.equal(snapshot.text, '\x1f\x05\x02World\x1f\x05\x02');
    await editor.commandBasic6502('continue');
    assert.equal(normalized(editor.state.output), 'World First byte 87 Mode 7');
    editor.setActiveCode(supplier('line'));
    await editor.resumeBasic6502('continue', {watches: [0x710], input: 'Grace\n'});
    const line = editor.state.assemblySnapshot;
    assert.equal(line.reason, 'write');
    assert.equal(line.lastStep.service, 'OSWORD');
    assert.equal(line.lastStep.after.y, 5);
    assert.deepEqual([...line.memory.slice(0x710, 0x716)], [71, 114, 97, 99, 101, 13]);
    await editor.commandBasic6502('continue');
    assert.equal(normalized(editor.state.output), 'Name? Grace Hello, Grace Length 5');
});

const electron = basicProfileFor(null, 'electron6502');
const electronExamples = examplesForCode.filter(item => item.profile === electron.id);
const electronResults = {pixels: 'Cursor 5 2 Byte 255', colour: '', keys: 'BASIC 0 0 MOS 0 0',
    tone: 'Hz 440.140845', irq: 'IRQ 1', strings: ''};

test('Electron has a separate in-app route, six hardware examples and both editions of the Starter collection', () => {
    const offline = {remoteImages: false, remoteToolchains: false};
    const entry = codeIdeRouteSummary('basic', null, offline).routes.find(row => row.id === electron.id);
    assert.ok(entry.available);
    assert.equal(entry.output.format, 'Acorn Electron · BBC BASIC + 6502');
    assert.deepEqual(electron.inlineCpu, {assembler: 'nmos6502', label: 'Acorn Electron', machine: 'electron'});
    for (const device of ['eater6502', 'z80', 'pico']) assert.ok(!basicProfileCompatible(electron, device));
    assert.deepEqual(electronExamples.map(row => row.id), [
        ...Object.keys(electronResults).map(id => 'basic-electron6502-' + id),
        ...starterWorkshops.map(({id, lang}) => `basic-electron6502-starter-${id}-${lang}`),
        ...expandedWorkshops.map(({id, lang}) => `basic-electron6502-starter-${id}-${lang}-expanded`)
    ]);
    assert.equal(electron.starter, electronExamples[0].source);
    for (const item of electronExamples) {
        assert.equal(matchesCodeExampleScope(item, {...scope, basicProfile: electron.id}), true);
        for (const basicProfile of ['bbc6502', 'bbcw65c02', 'bbcz80asm', 'bbc', 'crispbasic']) {
            assert.equal(matchesCodeExampleScope(item, {...scope, basicProfile}), false);
        }
        for (const locale of ['en', 'de']) assert.ok(item.title[locale] && item.description[locale]);
    }
});

for (const [id, output] of Object.entries(electronResults)) {
    test('Electron worker runs the exact supplier lesson ' + id, async t => {
        const {source} = electronExamples.find(item => item.id === 'basic-electron6502-' + id);
        const reference = new URL('../packages/crisp-basic/examples/assembler/electron/' + id + '.bas', import.meta.url);
        assert.equal(source, readFileSync(reference, 'utf8').replace(/\r\n/g, '\n'));
        const editor = fixture();
        t.after(() => editor.stopBasic6502());
        await editor.applyBasicProfile(electron);
        editor.setActiveCode(source);
        await editor.runBasic();
        const snapshot = editor.state.assemblySnapshot;
        assert.equal(snapshot.reason, 'end');
        assert.equal(normalized(editor.state.output || ''), output);
        const frame = snapshot.electron;
        assert.ok(frame && snapshot.instructions > 0);
        if (id === 'colour') {
            assert.equal(frame.width, 160);
            assert.equal(frame.height, 256);
            const bands = [1, 3, 2, 6, 4, 5, 7, 0];
            assert.equal(frame.pixels.length, 160 * 256);
            assert.ok(frame.pixels.every((rgb, idx) => rgb === bands[Math.floor(idx / (160 * 32))]));
        } else if (id === 'strings') {
            assert.equal(snapshot.memory[0x5940], 0x88);
            assert.deepEqual([...new Set(frame.pixels)].sort(), [0, 5, 6, 7]);
            assert.equal(frame.pixels[128 * frame.width + 160], 7);
        } else if (id === 'tone') {
            assert.equal(frame.sound.enabled, true);
            assert.equal(frame.sound.divisor, 70);
            assert.equal(frame.sound.hz, 31250 / 71);
            assert.equal(snapshot.memory[0xfe07], 2);
        } else if (id === 'irq') {
            assert.equal(snapshot.memory[0x72], 1);
            assert.equal(frame.irq, false);
        }
    });
}

test('Electron video changes at the CPU write, then an edited byte survives the project round trip', async t => {
    const editor = fixture();
    t.after(() => editor.stopBasic6502());
    await editor.applyBasicProfile(electron);
    await editor.resumeBasic6502('continue', {addresses: [0x2009]});
    const before = editor.state.assemblySnapshot;
    assert.equal(before.reason, 'address');
    assert.equal(before.event.step.source.line, 11);
    assert.equal(before.memory[0x3000], 0);
    assert.equal(before.electron.pixels.some(Boolean), false);
    await editor.resumeBasic6502('step', {watches: [0x3000]});
    const after = editor.state.assemblySnapshot;
    assert.equal(after.reason, 'write');
    assert.equal(after.event.step.source.line, 12);
    assert.equal(after.memory[0x3000], 255);
    assert.deepEqual([...after.electron.pixels.slice(0, 9)], [7, 7, 7, 7, 7, 7, 7, 7, 0]);
    assert.deepEqual([after.screen.x, after.screen.y, after.memory[0x70], after.memory[0x71]], [5, 2, 5, 2]);
    assert.equal(before.electron.pixels.some(Boolean), false);
    editor.stopBasic6502();
    const edited = electron.starter.replace('#&FF', '#&AA');
    editor.setActiveCode(edited);
    await editor.applyBasicProfile(profile);
    assert.equal(editor.activeCode(), profile.starter);
    await editor.applyBasicProfile(electron);
    assert.equal(editor.activeCode(), edited);
    const saved = readCodeDocument(JSON.parse(serializeCodeDocument(editor.codeDocumentSnapshot())));
    assert.equal(saved.generationOptions.basicProfile, 'electron6502');
    const reopened = fixture();
    t.after(() => reopened.stopBasic6502());
    const restored = reopened.codeDocumentState(saved);
    reopened.setState({...restored, ...reopened.restoreStandaloneBasic(restored, saved)});
    assert.equal(reopened.activeCode(), edited);
    await reopened.runBasic();
    assert.equal(normalized(reopened.state.output), 'Cursor 5 2 Byte 170');
    assert.deepEqual([...reopened.state.assemblySnapshot.electron.pixels.slice(0, 8)], [7, 0, 7, 0, 7, 0, 7, 0]);
});

test('the importer updates held keys at a watchpoint without restarting the processor', async t => {
    const editor = fixture();
    t.after(() => editor.stopBasic6502());
    await editor.applyBasicProfile(electron);
    editor.setActiveCode(electronExamples.find(item => item.id === 'basic-electron6502-keys').source);
    await editor.resumeBasic6502('continue', {keys: [-1, -66], watches: [0x70]});
    assert.equal(editor.state.assemblySnapshot.reason, 'write');
    assert.deepEqual(editor.state.assemblySnapshot.electron.keys, [-1, -66]);
    assert.equal(editor.state.assemblySnapshot.memory[0x70], 255);
    await editor.resumeBasic6502('continue', {keys: [-1]});
    assert.equal(normalized(editor.state.output), 'BASIC -1 -1 MOS 255 0');
    assert.deepEqual(editor.state.assemblySnapshot.electron.keys, [-1]);
});

const starter = (id, lang) => electronExamples.find(row => row.id === `basic-electron6502-starter-${id}-${lang}`);

for (const lang of ['en', 'de']) {
    test('the ' + lang + ' Starter picker sources and finite input match the pinned workshops', async () => {
        const rows = starterWorkshops.filter(row => row.lang === lang);
        assert.equal(rows.length, 19);
        for (const {id, input} of rows) {
            const example = starter(id, lang);
            assert.equal(example.source, withAssembly(id, classicSource(id), lang).trimEnd() + '\n');
            assert.equal(example.assemblyInput, input);
            const editor = fixture();
            try {
                await editor.applyBasicProfile(electron);
                editor.setActiveCode(example.source);
                await editor.resumeBasic6502('continue', {input: example.assemblyInput});
                const stop = editor.state.assemblySnapshot;
                assert.equal(stop?.reason, 'end', id + ' ' + editor.state.status);
                assert.ok(stop.instructions > 0 && stop.electron.pixels.length > 0, id);
                assert.equal(workshopTarget(electronExamples, example.source, stop), null);
                if (id === 'intro') {
                    assert.equal(stop.variables['starter$'], 'piano');
                    assert.equal(workshopTarget(electronExamples, example.source, {...stop, live: true}), starter('piano', lang));
                }
            } finally {
                editor.stopBasic6502();
            }
        }
    });
}

const stroke = (key, code = 'Key' + key.toUpperCase()) => ({key, code, preventDefault () {}, stopPropagation () {}});
const tap = (player, key) => {
    player.key(stroke(key), true);
    player.key(stroke(key), false);
};

test('live PIANO steps into USR, rewinds, patches the suspended CPU, plays a higher note and reopens the edited draft',
    {timeout: 15000}, async t => {
        const editor = fixture(), source = starter('piano', 'de').source;
        const notes = [];
        let frames = 0;
        const player = createLiveDisplay(stop => {
            if (++frames > 30) return player.pause();
            if (stop.reason === 'input') tap(player, stop.instructions ? 'q' : 'a');
        }, {start: () => true, stop () {}, finish () {}, update: frame => {
            for (const note of frame.sound.notes || []) if (note.action === 'note') notes.push(note.pitch);
        }});
        t.after(() => editor.stopBasic6502());
        await editor.applyBasicProfile(electron);
        editor.setActiveCode(source);
        const current = () => editor.state.assemblySnapshot;
        player.start(undefined, []);
        await editor.resumeBasic6502('live', {input: 'Q', watches: [0x72], player});
        const session = editor._assemblyRun.session;
        assert.equal(current().reason, 'write');
        assert.equal(current().memory[0x72], 100);
        assert.equal(current().variables['note%'], 0);
        assert.equal(current().instructions, 1);
        await editor.commandBasic6502('step');
        assert.equal(current().lastStep.text, 'CLC');
        assert.equal(current().canBack, true);
        await editor.commandBasic6502('back');
        assert.equal(current().instructions, 1);
        await editor.commandBasic6502('step');
        await editor.resumeBasic6502('patch', {patch: source.replace('ADC #0', 'ADC #256')});
        assert.equal(current().reason, 'rejected');
        assert.equal(editor.activeCode(), source);
        const edit = source.replace('ADC #0', 'ADC #48');
        await editor.resumeBasic6502('patch', {patch: edit});
        assert.equal(current().reason, 'patch');
        assert.equal(current().canBack, false);
        assert.equal(editor.activeCode(), edit);
        assert.equal(editor.state.ideHighlightIdentity, editor.ideEditorIdentity());
        assert.equal(editor._assemblyRun.session, session);
        await editor.commandBasic6502('step');
        assert.equal(current().lastStep.after.a, 148);
        player.start(current().electron, []);
        await editor.resumeBasic6502('live', {player});
        assert.equal(current().reason, 'end');
        assert.equal(current().memory[0x73], 148);
        assert.ok(notes.includes(148));
        assert.equal(editor._assemblyRun, null);
        const document = readCodeDocument(JSON.parse(serializeCodeDocument(editor.codeDocumentSnapshot())));
        const reopened = fixture(), restored = reopened.codeDocumentState(document);
        reopened.setState({...restored, ...reopened.restoreStandaloneBasic(restored, document)});
        assert.equal(reopened.activeCode(), edit);
        assert.equal(reopened.state.basicProfile, 'electron6502');
        assert.equal(workshopTarget(electronExamples, edit, current()), null);
    });

test('live INTRO opens only an unmodified, known workshop in the same language', async t => {
    const editor = fixture(), intro = starter('intro', 'de'), piano = starter('piano', 'de');
    t.after(() => editor.stopBasic6502());
    await editor.applyBasicProfile(electron);
    editor.setActiveCode(intro.source);
    const player = createLiveDisplay(() => player.pause());
    player.start(undefined, []);
    tap(player, ' ');
    tap(player, '3');
    tap(player, 'Enter');
    await editor.resumeBasic6502('live', {player});
    const stop = editor.state.assemblySnapshot;
    assert.equal(stop.reason, 'end');
    assert.equal(workshopTarget(electronExamples, intro.source, stop), piano);
    assert.equal(workshopTarget(electronExamples, intro.source + '\n', stop), null);
    const invalid = {...stop, variables: {'starter$': '../other'}};
    assert.equal(workshopTarget(electronExamples, intro.source, invalid), null);
    assert.equal(workshopTarget(electronExamples, piano.source, stop), intro);
});

test('an explicit live pause leaves GET pending and Stop cancels an idle worker', async t => {
    const editor = fixture();
    t.after(() => editor.stopBasic6502());
    await editor.applyBasicProfile(electron);
    editor.setActiveCode('n%=17\na$=GET$\nEND');
    const player = createLiveDisplay(() => player.pause());
    player.start(undefined, []);
    await editor.resumeBasic6502('live', {player});
    assert.equal(editor.state.assemblySnapshot.reason, 'input');
    assert.equal(editor.state.assemblySnapshot.variables['n%'], 17);
    const session = editor._assemblyRun.session;
    player.start(editor.state.assemblySnapshot.electron, []);
    const pending = editor.resumeBasic6502('live', {player});
    editor.stopBasic6502();
    await pending;
    await assert.rejects(session.resume(), /stopped/);
    assert.equal(editor.state.assemblySnapshot, null);
    assert.equal(editor.state.running, false);
});

test('BYE receives one visit per activity across both languages, only in a live gallery session', async t => {
    const visit = (id, lang, mask) => visitWorkshop(electronExamples, starter(id, lang).source, mask);
    const piano = visit('piano', 'de', 0);
    assert.deepEqual(piano, {visited: 4});
    assert.deepEqual(visit('piano', 'en', piano.visited), piano);
    const solver = visit('solver', 'en', piano.visited);
    assert.deepEqual(solver, {visited: 65540});
    const bye = visit('bye', 'de', solver.visited);
    assert.deepEqual(bye, {visited: 65540, starterVisits: 65540});
    const editor = fixture();
    t.after(() => editor.stopBasic6502());
    await editor.applyBasicProfile(electron);
    editor.setActiveCode(starter('bye', 'de').source);
    const player = createLiveDisplay(() => player.pause());
    player.start(undefined, []);
    await editor.resumeBasic6502('live', {player, starterVisits: bye.starterVisits});
    const stop = editor.state.assemblySnapshot;
    assert.equal(stop.reason, 'input');
    assert.equal(stop.variables['visits%'], 2);
    assert.equal(stop.variables['S%'], bye.visited);
});

const compiledRuntime = async url => {
    assert.equal(url.pathname, '/preview/static/crispbasic/src/assembler/compiled-session.mjs');
    return {createCompiledElectronSession};
};

test('Stop during a compiled build aborts it and preserves a newer draft and status', async () => {
    const gate = Promise.withResolvers();
    const editor = fixture(compiledRuntime, (source, target, {assembler, signal}) => {
        gate.resolve({source, target, assembler, signal});
        return new Promise((resolve, reject) => signal.addEventListener('abort', () => reject(signal.reason)));
    });
    await editor.applyBasicProfile(electron);
    const backend = 'wasm32-wasi';
    editor.setActiveCode('PRINT 123');
    const pending = editor.resumeBasic6502('step', {backend});
    const build = await gate.promise;
    assert.equal(build.assembler, 'nmos6502');
    assert.equal(build.target, backend);
    assert.equal(build.source, 'PRINT 123');
    editor.stopBasic6502();
    editor.setActiveCode('PRINT 456');
    editor.setState({status: 'edited'});
    await pending;
    assert.equal(build.signal.aborted, true);
    assert.equal(editor.state.status, 'edited');
    assert.equal(editor.activeCode(), 'PRINT 456');
    assert.equal(editor.state.assemblySnapshot, null);
});

const backends = process.env.BW_ELECTRON_MATRIX === '1' ? ['source', 'wasm32-wasi', 'wasm32-brickwright'] : ['source'];
for (const backend of backends) test(backend + ' · a paused, edited PIANO survives the project archive, explicit restore, rewind and a new key', async t => {
    const {attachBrickwrightState, extractBrickwrightState} = await import('../overlay/scratch-gui/src/lib/bw-project-bundle.js');
    const storage = new Map();
    const old = {localStorage: global.localStorage, window: global.window, CustomEvent: global.CustomEvent};
    t.after(() => Object.assign(global, old));
    global.window = {dispatchEvent () {}};
    global.CustomEvent = class { constructor (type, {detail} = {}) { this.type = type; this.detail = detail; } };
    global.localStorage = {
        get length () { return storage.size; }, key: i => [...storage.keys()][i] ?? null,
        getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value),
        removeItem: key => storage.delete(key)
    };
    const builds = [], savedBuilds = [];
    const open = () => backend === 'source' ? fixture() : fixture(compiledRuntime, async (source, target, options) => {
        const {signal, assembler, debug, checkpoint} = options;
        const {buildCrispBasicWasm} = await import('../services/crispbasic-wasm/server.mjs');
        builds.push({source, target, checkpoint});
        return {bytes: await buildCrispBasicWasm({source, target, assembler, debug}, signal), target,
            saveForCheckpoint: async history => {
                savedBuilds.push(history);
                return true;
            }};
    });
    const editor = open(), reopened = open();
    editor.loadCodeExampleLibrary();
    t.after(() => { editor.stopBasic6502(); reopened.stopBasic6502(); });
    const source = starter('piano', 'de').source;
    await editor.applyBasicProfile(electron);
    editor.setActiveCode(source);
    const player = {pause () {}, play: (worker, stops) => worker.resume('continue', {...stops, input: 'a'})};
    await editor.resumeBasic6502('live', {player, backend, watches: [0x72]});
    await editor.commandBasic6502('step');
    await editor.resumeBasic6502('patch', {patch: source.replace('ADC #0', 'ADC #48')});
    await editor.commandBasic6502('step');
    await editor.commandBasic6502('step');
    const paused = editor.state.assemblySnapshot;
    assert.equal(paused.lastStep.after.a, 148);
    const write = global.localStorage.setItem;
    global.localStorage.setItem = () => { throw new Error('storage full'); };
    await editor.resumeBasic6502('checkpoint');
    assert.equal(editor.state.savedElectron, null);
    assert.match(editor.state.status, /storage full/);
    assert.deepEqual(savedBuilds, [], 'a failed autosave must leave the local builds alone');
    global.localStorage.setItem = write;
    editor.setState({assemblyBreakpoints: [65535]});
    await editor.resumeBasic6502('checkpoint', {addresses: [0x2000], watches: [0x73], keys: [-1], starterVisits: 4});
    assert.ok(editor.state.savedElectron, editor.state.status);
    editor.stopBasic6502();
    const base = new JSZip();
    base.file('project.json', JSON.stringify({targets: [], meta: {semver: '3.0.0'}}));
    const file = await attachBrickwrightState(new Blob([await base.generateAsync({type: 'uint8array'})]));
    storage.clear();
    assert.equal((await extractBrickwrightState(await file.arrayBuffer())).outcome, 'loaded');
    const saved = readCodeDocument(JSON.parse(storage.get('bw-code-autosave')));
    const restored = reopened.codeDocumentState(saved);
    reopened.setState({...restored, ...reopened.restoreStandaloneBasic(restored, saved)});
    assert.equal(reopened._assemblyRun, undefined);
    assert.deepEqual(reopened.state.savedElectron.record.watches, [0x73]);
    assert.equal(reopened.state.savedElectron.record.visits, 4);
    assert.equal(reopened.state.codeExampleLibrary, undefined);
    assert.equal(reopened.state.savedElectron.record.backend ?? 'source', backend);
    assert.equal(reopened.state.savedElectron.record.starter.id, starter('piano', 'de').id);
    if (backend !== 'source') {
        await reopened.commandBasic6502('restore');
        assert.equal(reopened._assemblyRun, undefined, 'Restore needs an explicit matching compiler choice');
        assert.deepEqual(builds, [{source, target: backend, checkpoint: undefined}]);
        assert.deepEqual(savedBuilds, [saved.electronCheckpoint.history]);
        assert.equal(editor.state.savedElectron.local, true);
        assert.equal(reopened.state.savedElectron.local, undefined);
        assert.equal(saved.electronCheckpoint.local, undefined);
    } else assert.deepEqual(savedBuilds, []);
    await reopened.resumeBasic6502('restore', {backend});
    if (backend !== 'source') assert.deepEqual(builds, [
        {source, target: backend, checkpoint: undefined},
        {source, target: backend, checkpoint: saved.electronCheckpoint.history}
    ]);
    assert.ok(reopened.state.codeExampleLibrary.examplesForCode.includes(starter('piano', 'de')));
    assert.deepEqual(reopened.state.assemblySnapshot, {...paused, reason: 'restored'});
    assert.deepEqual(reopened.state.assemblyBreakpoints, [65535]);
    await reopened.commandBasic6502('back');
    assert.equal(reopened.state.assemblySnapshot.lastStep.text, 'ADC #$30');
    await reopened.resumeBasic6502('continue', {watches: [0x73]});
    assert.equal(reopened.state.assemblySnapshot.memory[0x73], 148);
    await reopened.resumeBasic6502('live', {player: {...player, play: worker => worker.resume('continue', {input: 'Q'})}});
    assert.equal(reopened.state.assemblySnapshot.reason, 'end');
    await reopened.commandBasic6502('forget');
    assert.equal(JSON.parse(storage.get('bw-code-autosave')).electronCheckpoint, undefined);
    assert.equal(reopened.activeCode(), saved.code);
    reopened.setState({...restored, ...reopened.restoreStandaloneBasic(restored, saved)});
    reopened.setActiveCode(saved.code + '\nREM change');
    assert.equal(reopened.state.savedElectron, null);
    assert.equal(reopened.writeAutosave(), true);
    assert.equal(JSON.parse(storage.get('bw-code-autosave')).electronCheckpoint, undefined);
});

test('all 19 Expanded activities share a saved project across languages without recording private input', async t => {
    const {attachBrickwrightState, extractBrickwrightState} = await import('../overlay/scratch-gui/src/lib/bw-project-bundle.js');
    const storage = new Map();
    const old = {localStorage: global.localStorage, window: global.window, CustomEvent: global.CustomEvent};
    t.after(() => Object.assign(global, old));
    global.window = {dispatchEvent () {}};
    global.CustomEvent = class { constructor (type, {detail} = {}) { this.type = type; this.detail = detail; } };
    global.localStorage = {
        get length () { return storage.size; }, key: i => [...storage.keys()][i] ?? null,
        getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value),
        removeItem: key => storage.delete(key)
    };
    const {run, lesson} = await import('./helpers/electron-starter.mjs');
    // Build a single collection by actually completing each workshop. A
    // returning INTRO skips the first-visit prompt, so select PIANO directly.
    let work, visits = 0;
    const inputs = {intro: '3\n', piano: 'A SQ', turtle: 'SQUARE\nGRID\nF 3\nQ\n', greeter: 'Aziraphale\nQ'};
    for (const {id, input} of expandedWorkshops.filter(row => row.lang === 'en')) {
        const name = id + '-en-expanded';
        const visit = visitWorkshop(electronExamples, lesson(name).source, visits);
        visits = visit.visited;
        work = run(name, inputs[id] ?? input, {state: work?.state, visits: visit.starterVisits});
        if (id === 'intro') assert.equal(work.next, lesson('piano-en-expanded'));
        else if (id === 'clock') assert.equal(work.state.clockCs, 3657500);
        else assert.ok(work.state[id], id);
    }
    assert.equal(visits, 131071);
    assert.doesNotMatch(JSON.stringify(work.state), /Aziraphale|28\/02\/2024|01\/03\/2024/);
    let input;
    const exporter = fixture(undefined, undefined, (name, blob, {isCurrent}) => {
        assert.equal(name, 'Electron-Starter.json');
        assert.equal(blob.type, 'application/json');
        assert.ok(isCurrent());
        input = blob;
    });
    await exporter.applyBasicProfile(electron);
    exporter._electronStarterState = work.state;
    await exporter.starterProgress('export', visits);
    assert.deepEqual(JSON.parse(await input.text()), starterFile(work.state, visits));
    const editor = fixture(), reopened = fixture();
    t.after(() => { editor.stopBasic6502(); reopened.stopBasic6502(); });
    await editor.applyBasicProfile(electron);
    editor.setActiveCode(lesson('piano-de-expanded').source);
    assert.equal(await editor.starterProgress('import', 0, input), visits);
    assert.deepEqual(editor._electronStarterState, work.state);
    await editor.starterProgress('save', visits);
    assert.equal(editor.state.savedStarter.visits, visits);
    // Exercise the draft replacement used by both the picker and Open and play.
    const saved = editor.state.savedStarter;
    const original = editor.codeDocumentSnapshot();
    const select = id => {
        const source = lesson(id).source;
        const next = editor.codeDocumentState({...original, code: source});
        const patch = editor.withRetainedDrafts(next, editor.state, 'basic', null);
        editor.setState({...patch, buffers: {...patch.buffers, electron6502: source}});
        assert.equal(editor.activeCode(), source);
        assert.equal(editor.state.savedStarter, saved);
        assert.equal(editor.state.savedElectron, null);
    };
    select('intro-en-expanded');
    select('piano-de-expanded');
    assert.equal(editor.writeAutosave(), true);
    const otherProject = editor.codeDocumentState(original);
    assert.equal(otherProject.savedStarter, null);
    assert.equal(editor.withRetainedDrafts({...otherProject, basicProfile: 'bbc6502'},
        editor.state, 'basic', null).savedStarter, null);
    const base = new JSZip();
    base.file('project.json', JSON.stringify({targets: [], meta: {semver: '3.0.0'}}));
    const file = await attachBrickwrightState(new Blob([await base.generateAsync({type: 'uint8array'})]));
    storage.clear();
    assert.equal((await extractBrickwrightState(await file.arrayBuffer())).outcome, 'loaded');
    const doc = readCodeDocument(JSON.parse(storage.get('bw-code-autosave')));
    assert.equal(doc.electronCheckpoint, undefined);
    assert.deepEqual(doc.electronStarter.state, work.state);
    const restored = reopened.codeDocumentState(doc);
    reopened.setState({...restored, ...reopened.restoreStandaloneBasic(restored, doc)});
    assert.equal(reopened._assemblyRun, undefined);
    assert.equal(reopened._electronStarterState, undefined);
    assert.equal(await reopened.starterProgress('load'), visits);
    const player = {pause () {}, async play (session) {
        let stop = await session.resume('continue', {input: 'DQ'});
        while (stop.reason === 'slice') stop = await session.resume();
        return stop;
    }};
    await reopened.resumeBasic6502('live', {player});
    assert.equal(reopened.state.assemblySnapshot?.reason, 'end', reopened.state.status);
    assert.equal(reopened._electronStarterState.piano['pianoTotal%'], 4);
    for (const key of Object.keys(work.state)) {
        if (!['piano', 'clockCs', 'selection'].includes(key))
            assert.deepEqual(reopened._electronStarterState[key], work.state[key], key);
    }
    assert.equal(reopened.state.savedStarter.state.piano['pianoTotal%'], 3);
    const keep = reopened._electronStarterState;
    await assert.rejects(reopened.starterProgress('import', 0, new Blob(['{}'])), /Invalid Starter/);
    await assert.rejects(reopened.starterProgress('import', 0, new Blob(['x'.repeat(262145)])), /file size/);
    assert.equal(reopened._electronStarterState, keep);
    const write = global.localStorage.setItem;
    global.localStorage.setItem = () => { throw new Error('storage full'); };
    await reopened.starterProgress('save', visits);
    assert.equal(reopened.state.savedStarter.state.piano['pianoTotal%'], 3);
    global.localStorage.setItem = write;
    const pending = Promise.withResolvers();
    const staleImport = reopened.starterProgress('import', 0, {size: input.size, text: () => pending.promise});
    assert.equal(await reopened.starterProgress('reset'), 0);
    pending.resolve(await input.text());
    assert.equal(await staleImport, undefined);
    assert.equal(reopened._electronStarterState, undefined);
    assert.equal(await reopened.starterProgress('load'), visits);
    assert.deepEqual(reopened._electronStarterState, work.state);
    await reopened.starterProgress('remove');
    assert.equal(JSON.parse(storage.get('bw-code-autosave')).electronStarter, undefined);
});

for (const lang of ['en', 'de']) {
    test('expanded ' + lang + ' scripts, launcher and visits remain separate from teaching editions', async () => {
        const find = (name, locale = lang) => electronExamples.find(row =>
            row.id === 'basic-electron6502-starter-' + name + '-' + locale + '-expanded');
        const intro = find('intro');
        const rows = expandedWorkshops.filter(row => row.lang === lang);
        assert.equal(rows.length, 19);
        let visited = 0;
        for (const {id, source, input} of rows) {
            const example = find(id);
            assert.equal(example.source, source.trimEnd() + '\n');
            assert.equal(example.assemblyInput, input);
            visited = visitWorkshop(electronExamples, example.source, visited).visited;
            const editor = fixture();
            try {
                await editor.applyBasicProfile(electron);
                editor.setActiveCode(example.source);
                await editor.resumeBasic6502('continue', {input});
                const stop = editor.state.assemblySnapshot;
                assert.equal(stop?.reason, 'end', id + ' ' + editor.state.status);
                assert.ok(stop.instructions > 0 && stop.electron.pixels.length > 0, id);
                const live = {...stop, live: true};
                assert.equal(workshopTarget(electronExamples, example.source, live), id === 'intro' ? find('piano') : intro);
                if (id === 'intro') {
                    const other = lang === 'en' ? 'de' : 'en';
                    live.variables['lang%'] = Number(other === 'de');
                    assert.equal(workshopTarget(electronExamples, example.source, live), find('piano', other));
                }
            } finally {
                editor.stopBasic6502();
            }
        }
        assert.equal(visited, 131071);
        assert.equal(visitWorkshop(electronExamples, intro.source, visited).starterVisits, visited);
        assert.equal(visitWorkshop(electronExamples, intro.source, 0).starterVisits, undefined);
    });
}
