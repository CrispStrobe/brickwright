// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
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
    pointer: '42', sequence: '0 1 1 2 3 5 8 13 21 34'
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

test('the twelve bilingual gallery entries stay with the mixed source profile', () => {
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
        const {source} = examples.find(item => item.id === 'basic-bbc6502-' + id);
        if (['multiply', 'parameters'].includes(id)) assert.equal(source, supplier(id));
        const session = await createAssemblySession(source);
        t.after(() => session.stop());
        const end = await session.resume();
        assert.equal(end.reason, 'end');
        assert.ok(end.instructions && end.listing.length);
        assert.equal(normalized(end.text), output);
        if (id === 'patch') assert.ok(end.listing.some(row => row.changed && row.dest === 0x2000));
    });
}

const importer = readFileSync(new URL(
    '../overlay/scratch-gui/src/components/tw-pseudocode/pseudocode-importer.jsx', import.meta.url), 'utf8');
const methods = [
    'activeCode () {', 'setActiveCode (text, onChange) {', 'setGenOpt (patch, {quiet = false} = {}) {',
    'async runBasic () {', 'commandBasic6502 (command) {', 'stopBasic6502 () {',
    "async resumeBasic6502 (command, {addresses = [], watches = [], input = ''} = {}) {",
    'stopCodeRun () {', 'disposeCodeRun () {'
].map(signature => codeEditorMethod(importer, signature)).join('\n')
    .replace('import(/* webpackIgnore: true */ url.href)', 'loadWorkerModule(url)');

function fixture (loadWorkerModule = async url => {
    assert.equal(url.pathname, '/preview/static/crispbasic/src/assembler/session.mjs');
    return {createAssemblySession};
}) {
    const Editor = codeDocumentEditorClass(importer, methods, {
        loadWorkerModule, document: {baseURI: 'http://localhost/preview/'}, remoteMachineImagesAllowed: () => false
    });
    const editor = new Editor();
    editor.invalidateArcadeReport = () => {};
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
        editor.setActiveCode(wdcExamples.find(item => item.id === 'basic-bbcw65c02-' + id).source);
        await editor.runBasic();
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
