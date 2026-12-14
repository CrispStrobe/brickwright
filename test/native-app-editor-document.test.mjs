// SPDX-License-Identifier: BSD-3-Clause
// The producer is the actual Code editor. The native package suite consumes
// the same saved fixture without needing the editor's test dependencies.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import test from 'node:test';
import JSZip from 'jszip';
import {ControllerPanel} from 'bw-board/controller.js';
import {nativeArcadeEditor, saveNativeArcadeEditorProject, nativeArcadeProjectContext,
    NATIVE_ARCADE_PROJECT_DATE, NATIVE_ARCADE_PROJECT_SVG} from './helpers/native-app-editor-document.mjs';
import {addCodeProjection, selectCodeDocumentLanguage}
    from '../overlay/scratch-gui/src/lib/code-source-document.js';
import {createApplicationSnapshot, validateApplicationSnapshot}
    from '../overlay/scratch-gui/src/lib/bw-app/source.js';
import {createApplicationDescriptor, validateApplicationDescriptor}
    from '../overlay/scratch-gui/src/lib/bw-app/contract.js';
import {validateLinuxArcadeRequest} from '../scripts/native-app-linux.mjs';
import {authoredArchiveSource} from '../scripts/native-app-archive.mjs';

const code = readFileSync(new URL('../scripts/probes/arcade-linux-aot/game.ts', import.meta.url), 'utf8');
const fixture = JSON.parse(readFileSync(new URL('./fixtures/native-app/arcade-editor-document.json', import.meta.url), 'utf8'));
const projectFixture = readFileSync(new URL('./fixtures/native-app/arcade-editor-project.sb3', import.meta.url));
const clone = value => JSON.parse(JSON.stringify(value));
const sha256 = value => createHash('sha256').update(value).digest('hex');
const profile = {app: {id: 'org.brickwright.editor-document', name: 'Authored Arcade', version: '0.1.0'},
    sourceProfile: {id: 'arcade', version: 1}, execution: 'native-aot',
    target: {os: 'linux', arch: 'x86_64', format: 'elf', packageFormat: 'directory'},
    entryPoints: ['start'], requiredOperations: ['arcade.probe-v1'], optionalOperations: [],
    requiredLibraries: ['SDL2'], settings: {}};
const request = async (document, files = {}) => {
    const {snapshot} = await createApplicationSnapshot({kind: 'authored', document, files});
    return {snapshot, descriptor: await createApplicationDescriptor({snapshot, ...profile})};
};
const archiveRequest = async bytes => {
    const {snapshot} = await createApplicationSnapshot(await authoredArchiveSource(bytes));
    return {snapshot, descriptor: await createApplicationDescriptor({snapshot, ...profile})};
};
const archiveContents = async bytes => {
    const zip = await JSZip.loadAsync(bytes, {checkCRC32: true});
    const projectBytes = await zip.file('project.json').async('nodebuffer');
    const stateBytes = await zip.file('brickwright/state.json').async('nodebuffer');
    return {zip, projectBytes, stateBytes, project: JSON.parse(projectBytes), bundle: JSON.parse(stateBytes)};
};
const reopened = ({editor, storage}) => {
    assert.equal(editor.writeAutosave(), true, editor._codeSaveError);
    const fresh = nativeArcadeEditor({storage});
    const document = fresh.editor.readAutosave();
    assert.ok(document, fresh.editor._codeRestoreError);
    fresh.editor.setState(fresh.editor.codeDocumentState(document));
    return fresh;
};

test('the real editor defaults and save/reopen path produce the native delivery fixture', async () => {
    const input = nativeArcadeEditor();
    const keys = ['driverMode', 'asyncMode', 'eventsMode', 'basicProfile', 'basicLineNumbers', 'jsExecution'];
    assert.deepEqual(Object.fromEntries(keys.map(key => [key, input.editor.state[key]])), {
        driverMode: 'shim', asyncMode: false, eventsMode: false, basicProfile: 'crispbasic',
        basicLineNumbers: false, jsExecution: 'classic'
    }, 'use the actual constructor defaults, including its false BASIC line-number preference');
    input.editor.setState(input.editor.authoredCodeState('javascript', code, 'arcade'));
    const before = input.editor.codeDocumentSnapshot();
    assert.deepEqual(before, fixture, 'the complete committed native input comes from the actual editor');
    const fresh = reopened(input);
    assert.deepEqual(JSON.parse(input.storage.get('bw-code-autosave')), fixture);
    assert.deepEqual(fresh.editor.codeDocumentSnapshot(), fixture);
    assert.equal(fresh.editor.activeCode(), code);

    const original = await request(before);
    const restored = await request(fresh.editor.codeDocumentSnapshot());
    assert.deepEqual(restored, original);
    assert.deepEqual(restored.snapshot.source.generationOptions, fixture.generationOptions);
    assert.deepEqual(await validateApplicationSnapshot(restored.snapshot), []);
    assert.deepEqual(await validateLinuxArcadeRequest(restored.snapshot, restored.descriptor), []);
});

test('an actual authored edit survives persistence and invalidates the previous build descriptor', async () => {
    const input = nativeArcadeEditor({code});
    const original = await request(input.editor.codeDocumentSnapshot());
    const editedCode = code.replace('cursor.setPosition(30, 60)', 'cursor.setPosition(42, 60)');
    assert.notEqual(editedCode, code, 'the fixture must still contain the edited source statement');
    input.editor.setActiveCode(editedCode);
    const fresh = reopened(input);
    const document = fresh.editor.codeDocumentSnapshot();
    assert.equal(document.code, editedCode);
    assert.equal(document.revision, fixture.revision + 1);
    assert.deepEqual(document.generationOptions, fixture.generationOptions);
    const edited = await request(document);
    assert.notEqual(edited.snapshot.sourceSha256, original.snapshot.sourceSha256);
    assert.notEqual(edited.snapshot.snapshotSha256, original.snapshot.snapshotSha256);
    assert.deepEqual(await validateLinuxArcadeRequest(edited.snapshot, edited.descriptor), []);
    assert.ok((await validateApplicationDescriptor(original.descriptor, {snapshot: edited.snapshot}))
        .some(item => item.code === 'source-mismatch'));
    assert.equal(original.snapshot.source.code, code, 'the captured request remains immutable after an editor edit');
});

test('a BASIC numbering preference retains authored Arcade text while changing its bound request identity', async () => {
    const input = nativeArcadeEditor({code});
    const original = await request(input.editor.codeDocumentSnapshot());
    input.editor.deriveBuffer = () => assert.fail('an authored Arcade document must not be regenerated');
    input.editor.setGenOpt({basicLineNumbers: true});
    const fresh = reopened(input);
    const document = fresh.editor.codeDocumentSnapshot();
    assert.equal(document.code, code);
    assert.equal(document.revision, fixture.revision);
    assert.deepEqual(document.generationOptions, {...fixture.generationOptions, basicLineNumbers: true});
    const changed = await request(document);
    assert.notEqual(changed.snapshot.sourceSha256, original.snapshot.sourceSha256);
    assert.notEqual(changed.snapshot.snapshotSha256, original.snapshot.snapshotSha256);
    assert.deepEqual(await validateLinuxArcadeRequest(changed.snapshot, changed.descriptor), []);
    assert.ok((await validateLinuxArcadeRequest(changed.snapshot, original.descriptor))
        .some(item => item.code === 'source-mismatch'), 'equal program bytes and revision do not erase selected options');
});

test('nondefault editor runtime and generation choices remain positioned refusals', async () => {
    for (const [patch, key] of [
        [{driverMode: 'simulator'}, 'driver'],
        [{driverMode: 'remote'}, 'driver'],
        [{driverMode: 'ondevice'}, 'driver'],
        [{asyncMode: true}, 'async'],
        [{eventsMode: true}, 'events'],
        [{basicProfile: 'bbc'}, 'basicProfile'],
        [{jsExecution: 'owned-console-v1'}, 'execution']
    ]) {
        const input = nativeArcadeEditor({code});
        input.editor.setGenOpt(patch);
        const fresh = reopened(input);
        const document = fresh.editor.codeDocumentSnapshot();
        const prior = clone(document);
        const candidate = await request(document);
        const issues = await validateLinuxArcadeRequest(candidate.snapshot, candidate.descriptor);
        assert.ok(issues.some(item => item.code === 'app-provider-options' &&
            item.path === `source.generationOptions.${key}`), JSON.stringify({patch, issues}));
        assert.deepEqual(document, prior, 'refusal must not erase the selected editor configuration');
    }
});

test('unknown, mistyped and compiler-specific options are reported together without dropping metadata', async () => {
    const document = reopened(nativeArcadeEditor({code})).editor.codeDocumentSnapshot();
    document.generationOptions = {...document.generationOptions, async: 'false', events: 0,
        basicLineNumbers: 'false', basicMode: 'crispbasic', exampleId: 'external-example', optimize: 'size'};
    const prior = clone(document);
    const candidate = await request(document);
    const issues = await validateLinuxArcadeRequest(candidate.snapshot, candidate.descriptor);
    assert.deepEqual(issues.map(({code: diagnosticCode, path}) => ({code: diagnosticCode, path})).sort((a, b) =>
        a.path.localeCompare(b.path)), ['async', 'events', 'basicLineNumbers', 'basicMode', 'exampleId', 'optimize']
        .map(key => ({code: 'app-provider-options', path: `source.generationOptions.${key}`}))
        .sort((a, b) => a.path.localeCompare(b.path)));
    assert.deepEqual(document, prior);
    assert.deepEqual(candidate.snapshot.source.generationOptions, prior.generationOptions);
});

test('accepting editor preferences does not promote generated views or admit external assets', async () => {
    const input = nativeArcadeEditor({code});
    const original = input.editor.codeDocumentSnapshot();
    const projected = addCodeProjection(original, {lang: 'pseudocode', code: 'DEVICE ARCADE\n',
        sourceRevision: original.revision, options: {}, diagnostics: null});
    input.editor.setState(input.editor.codeDocumentState(projected));
    const fresh = reopened(input);
    await assert.rejects(request(fresh.editor.codeDocumentSnapshot()), error =>
        error.diagnostics?.some(item => item.code === 'source-selection-required'));
    const authored = selectCodeDocumentLanguage(fresh.editor.codeDocumentSnapshot(), 'javascript');
    assert.deepEqual((await request(authored)).snapshot, (await request(original)).snapshot);
    const candidate = await request(authored, {'external.png': Uint8Array.of(1, 2, 3)});
    assert.ok((await validateLinuxArcadeRequest(candidate.snapshot, candidate.descriptor))
        .some(item => item.code === 'app-provider-asset' && item.path === 'external.png'));
});

test('real Code and GUI collectors produce the deterministic saved-project native fixture', async () => {
    const input = nativeArcadeEditor({code});
    assert.equal(input.storage.has('bw-code-autosave'), false);
    assert.equal(input.storage.has('bw-ctl-widgets'), false);
    const original = await request(input.editor.codeDocumentSnapshot());
    const saved = await saveNativeArcadeEditorProject(input);
    const repeated = await saveNativeArcadeEditorProject(input);
    assert.deepEqual(saved.bytes, repeated.bytes, 'repeated actual saves have stable member timestamps and bytes');
    assert.deepEqual(saved.bytes, projectFixture, 'the native consumer fixture comes from the actual save collectors');
    assert.deepEqual(saved.events, ['bw-project-bundle-collect']);
    assert.deepEqual(JSON.parse(input.storage.get('bw-code-autosave')), fixture);
    const emptyController = {version: 1, mode: 'edit', widgets: []};
    assert.deepEqual(JSON.parse(input.storage.get('bw-ctl-widgets')), emptyController);
    assert.deepEqual(saved.runtime.stc.controller, emptyController,
        'the actual GUI collect callback also executes its runtime onChanged consumer');

    const {zip, project, projectBytes, bundle, stateBytes} = await archiveContents(saved.bytes);
    assert.deepEqual(bundle, {format: 'brickwright-state', version: 2, savedAt: NATIVE_ARCADE_PROJECT_DATE,
        state: {code: fixture, controller: emptyController}});
    const costume = project.targets[0].costumes[0];
    const svg = await zip.file(costume.md5ext).async('nodebuffer');
    assert.equal(svg.toString('utf8'), NATIVE_ARCADE_PROJECT_SVG);
    assert.equal(costume.assetId, createHash('md5').update(svg).digest('hex'));
    assert.equal(costume.md5ext, `${costume.assetId}.svg`);

    const candidate = await archiveRequest(saved.bytes);
    assert.deepEqual(candidate.snapshot.source, original.snapshot.source);
    assert.equal(candidate.snapshot.sourceSha256, original.snapshot.sourceSha256);
    assert.deepEqual(candidate.snapshot.entries, [], 'ordinary Scratch media is bound context, not native input');
    assert.deepEqual(candidate.snapshot.origin, {
        schema: 'brickwright-authored-sb3-origin-v1',
        archive: {bytes: saved.bytes.length, sha256: sha256(saved.bytes)},
        project: {path: 'project.json', bytes: projectBytes.length, sha256: sha256(projectBytes)},
        document: {path: 'brickwright/state.json', section: 'state.code', bytes: stateBytes.length,
            sha256: sha256(stateBytes), sourceSha256: original.snapshot.sourceSha256}
    });
    assert.deepEqual(await validateApplicationSnapshot(candidate.snapshot), []);
    assert.deepEqual(await validateLinuxArcadeRequest(candidate.snapshot, candidate.descriptor), []);
});

test('saved Scratch media and Blocks changes remain independent context of the selected authored application', async () => {
    const input = nativeArcadeEditor({code});
    const original = await archiveRequest((await saveNativeArcadeEditorProject(input)).bytes);
    const media = nativeArcadeProjectContext({svg: NATIVE_ARCADE_PROJECT_SVG.replace('#ffffff', '#112233')});
    const blocks = nativeArcadeProjectContext();
    blocks.project.targets[0].variables.context = ['context', 0];
    blocks.project.targets[0].blocks = {
        flag: {opcode: 'event_whenflagclicked', next: 'assign', parent: null, inputs: {}, fields: {},
            shadow: false, topLevel: true, x: 10, y: 10},
        assign: {opcode: 'data_setvariableto', next: null, parent: 'flag',
            inputs: {VALUE: [1, [10, 'independent Blocks program']]}, fields: {VARIABLE: ['context', 'context']},
            shadow: false, topLevel: false}
    };
    for (const [label, context] of [['media', media], ['Blocks', blocks]]) {
        const candidate = await archiveRequest((await saveNativeArcadeEditorProject(input, {context})).bytes);
        assert.deepEqual(candidate.snapshot.source, original.snapshot.source, label);
        assert.equal(candidate.snapshot.sourceSha256, original.snapshot.sourceSha256, label);
        assert.notEqual(candidate.snapshot.snapshotSha256, original.snapshot.snapshotSha256, label);
        assert.notEqual(candidate.snapshot.origin.archive.sha256, original.snapshot.origin.archive.sha256, label);
        assert.notEqual(candidate.snapshot.origin.project.sha256, original.snapshot.origin.project.sha256, label);
        assert.equal(candidate.snapshot.origin.document.sha256, original.snapshot.origin.document.sha256, label);
        assert.deepEqual(candidate.snapshot.entries, [], label);
        assert.deepEqual(await validateLinuxArcadeRequest(candidate.snapshot, candidate.descriptor), [], label);
        assert.ok((await validateApplicationDescriptor(original.descriptor, {snapshot: candidate.snapshot}))
            .some(item => item.code === 'source-mismatch'), `${label} changes remain bound by the requested archive`);
    }
});

test('the actual save collector flushes current authored edits and preferences before extracting their SB3 source', async () => {
    const input = nativeArcadeEditor({code});
    const original = await archiveRequest((await saveNativeArcadeEditorProject(input)).bytes);
    const editedCode = code.replace('cursor.setPosition(30, 60)', 'cursor.setPosition(42, 60)');
    assert.notEqual(editedCode, code);
    input.editor.setActiveCode(editedCode);
    assert.equal(JSON.parse(input.storage.get('bw-code-autosave')).code, code,
        'browser autosave still has the preceding source until the real collect callback runs');
    const saved = await saveNativeArcadeEditorProject(input);
    const edited = await archiveRequest(saved.bytes);
    assert.equal(edited.snapshot.source.code, editedCode);
    assert.equal(edited.snapshot.source.revision, original.snapshot.source.revision + 1);
    assert.deepEqual(edited.snapshot.source.generationOptions, fixture.generationOptions);
    assert.equal(JSON.parse(input.storage.get('bw-code-autosave')).code, editedCode);
    assert.notEqual(edited.snapshot.sourceSha256, original.snapshot.sourceSha256);
    assert.notEqual(edited.snapshot.snapshotSha256, original.snapshot.snapshotSha256);
    assert.ok((await validateApplicationDescriptor(original.descriptor, {snapshot: edited.snapshot}))
        .some(item => item.code === 'source-mismatch'));
    assert.deepEqual(await validateLinuxArcadeRequest(edited.snapshot, edited.descriptor), []);

    input.editor.deriveBuffer = () => assert.fail('an authored listing must not be regenerated during a preference save');
    input.editor.setGenOpt({basicLineNumbers: true});
    const preferences = await archiveRequest((await saveNativeArcadeEditorProject(input)).bytes);
    assert.equal(preferences.snapshot.source.code, editedCode);
    assert.equal(preferences.snapshot.source.revision, edited.snapshot.source.revision);
    assert.deepEqual(preferences.snapshot.source.generationOptions, {...fixture.generationOptions, basicLineNumbers: true});
    assert.notEqual(preferences.snapshot.sourceSha256, edited.snapshot.sourceSha256);
    assert.ok((await validateApplicationDescriptor(edited.descriptor, {snapshot: preferences.snapshot}))
        .some(item => item.code === 'source-mismatch'));
    assert.deepEqual(await validateLinuxArcadeRequest(preferences.snapshot, preferences.descriptor), []);
});

test('real empty Controllers are accepted while saved widgets and unadmitted panel settings remain explicit refusals', async () => {
    const input = nativeArcadeEditor({code});
    for (const mode of ['edit', 'play']) {
        const controller = new ControllerPanel();
        controller.setMode(mode);
        const saved = await saveNativeArcadeEditorProject(input, {controller});
        assert.deepEqual((await archiveContents(saved.bytes)).bundle.state.controller, {version: 1, mode, widgets: []});
        const candidate = await archiveRequest(saved.bytes);
        assert.deepEqual(await validateLinuxArcadeRequest(candidate.snapshot, candidate.descriptor), []);
    }

    const widgets = new ControllerPanel();
    widgets.addWidget('action', 'button', {label: 'Action'}, {x: 10, y: 20});
    const hiddenBindings = new ControllerPanel();
    hiddenBindings.setHideBindings(true);
    for (const [label, controller] of [['a saved widget', widgets], ['hideBindings', hiddenBindings]]) {
        const saved = await saveNativeArcadeEditorProject(input, {controller});
        const retained = Buffer.from(saved.bytes);
        await assert.rejects(authoredArchiveSource(saved.bytes), error => error.diagnostics?.some(item =>
            item.code === 'app-project-section' && item.path === 'brickwright/state.json:state.controller'), label);
        assert.deepEqual(saved.bytes, retained, 'a refusal does not edit the saved project');
        assert.deepEqual((await archiveContents(saved.bytes)).bundle.state.controller, controller.toJSON());
        assert.equal(input.editor.activeCode(), code);
    }
});

test('an SB3 save keeps a selected generated view visible and the native adapter still refuses to promote it', async () => {
    const input = nativeArcadeEditor({code});
    const original = input.editor.codeDocumentSnapshot();
    const projected = addCodeProjection(original, {lang: 'pseudocode', code: 'DEVICE ARCADE\n',
        sourceRevision: original.revision, options: {}, diagnostics: null});
    input.editor.setState(input.editor.codeDocumentState(projected));
    const saved = await saveNativeArcadeEditorProject(input);
    const {bundle} = await archiveContents(saved.bytes);
    assert.equal(bundle.state.code.selectedLang, 'pseudocode');
    assert.equal(bundle.state.code.lang, 'javascript');
    assert.equal(bundle.state.code.code, code);
    await assert.rejects(authoredArchiveSource(saved.bytes), error => error.diagnostics?.some(item =>
        item.code === 'source-selection-required' && item.path === 'document.selectedLang'));
    assert.equal(input.editor.state.lang, 'pseudocode');
});
