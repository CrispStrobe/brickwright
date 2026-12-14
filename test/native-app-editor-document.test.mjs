// SPDX-License-Identifier: BSD-3-Clause
// The producer is the actual Code editor. The native package suite consumes
// the same saved fixture without needing the editor's test dependencies.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {nativeArcadeEditor} from './helpers/native-app-editor-document.mjs';
import {addCodeProjection, selectCodeDocumentLanguage}
    from '../overlay/scratch-gui/src/lib/code-source-document.js';
import {createApplicationSnapshot, validateApplicationSnapshot}
    from '../overlay/scratch-gui/src/lib/bw-app/source.js';
import {createApplicationDescriptor, validateApplicationDescriptor}
    from '../overlay/scratch-gui/src/lib/bw-app/contract.js';
import {validateLinuxArcadeRequest} from '../scripts/native-app-linux.mjs';

const code = readFileSync(new URL('../scripts/probes/arcade-linux-aot/game.ts', import.meta.url), 'utf8');
const fixture = JSON.parse(readFileSync(new URL('./fixtures/native-app/arcade-editor-document.json', import.meta.url), 'utf8'));
const clone = value => JSON.parse(JSON.stringify(value));
const profile = {app: {id: 'org.brickwright.editor-document', name: 'Authored Arcade', version: '0.1.0'},
    sourceProfile: {id: 'arcade', version: 1}, execution: 'native-aot',
    target: {os: 'linux', arch: 'x86_64', format: 'elf', packageFormat: 'directory'},
    entryPoints: ['start'], requiredOperations: ['arcade.probe-v1'], optionalOperations: [],
    requiredLibraries: ['SDL2'], settings: {}};
const request = async (document, files = {}) => {
    const {snapshot} = await createApplicationSnapshot({kind: 'authored', document, files});
    return {snapshot, descriptor: await createApplicationDescriptor({snapshot, ...profile})};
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
