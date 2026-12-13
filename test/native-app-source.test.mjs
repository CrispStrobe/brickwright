// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import test from 'node:test';
import {
    APPLICATION_SOURCE_LIMITS, ApplicationSourceError, applicationSha256, canonicalApplicationJson,
    createApplicationSnapshot, validateApplicationSnapshot
} from '../overlay/scratch-gui/src/lib/bw-app/source.js';

const project = () => ({targets: [{isStage: true, name: 'Stage', blocks: {}, costumes: [], sounds: [],
    variables: {}, lists: {}, broadcasts: {}}], extensions: [], monitors: [], meta: {semver: '3.0.0'}});
const document = () => ({version: 1, lang: 'pseudocode', code: 'WHEN FLAG CLICKED\r\n  SAY "Grüße"\r\n',
    revision: 3, selectedLang: 'pseudocode', runtime: null, target: null, generationOptions: {dialect: 'scratch'},
    execution: null, projections: {}});
const clone = value => JSON.parse(JSON.stringify(value));
const codes = issues => issues.map(item => item.code);
const refusal = async (input, expected) => {
    await assert.rejects(createApplicationSnapshot(input), error => {
        assert.ok(error instanceof ApplicationSourceError);
        for (const code of expected) assert.ok(codes(error.diagnostics).includes(code), JSON.stringify(error.diagnostics));
        return true;
    });
};

test('canonical identities survive save/reopen and independent object/file order', async () => {
    const graph = project();
    const files = {'unused.dat': Uint8Array.of(0, 130, 255), 'costume.svg': new TextEncoder().encode('<svg/>')};
    const a = await createApplicationSnapshot({kind: 'blocks', project: graph, files});
    const reordered = Object.fromEntries(Object.entries(clone(graph)).reverse());
    const b = await createApplicationSnapshot({kind: 'blocks', project: reordered,
        files: Object.fromEntries(Object.entries(files).reverse())});
    assert.deepEqual(a.snapshot, b.snapshot);
    assert.deepEqual(a.snapshot.entries.map(entry => entry.path), ['costume.svg', 'unused.dat']);
    assert.equal(a.snapshot.entries[1].sha256, createHash('sha256').update(files['unused.dat']).digest('hex'));
    assert.deepEqual(await validateApplicationSnapshot(clone(a.snapshot), {files}), []);
    assert.ok(Object.isFrozen(a.snapshot.source.targets[0].blocks));
    assert.throws(() => { a.snapshot.source.meta.semver = 'changed'; }, TypeError);
});

test('graph edits, exact authored text/revision and asset-only edits affect their proper identities', async () => {
    const graph = project();
    const a = await createApplicationSnapshot({kind: 'blocks', project: graph, files: {'data.bin': Uint8Array.of(1)}});
    const b = await createApplicationSnapshot({kind: 'blocks', project: graph, files: {'data.bin': Uint8Array.of(2)}});
    assert.equal(a.snapshot.sourceSha256, b.snapshot.sourceSha256);
    assert.notEqual(a.snapshot.snapshotSha256, b.snapshot.snapshotSha256);
    graph.targets[0].blocks.flag = {opcode: 'event_whenflagclicked', parent: null, next: null, topLevel: true};
    const c = await createApplicationSnapshot({kind: 'blocks', project: graph, files: a.files});
    assert.notEqual(a.snapshot.sourceSha256, c.snapshot.sourceSha256);
    assert.deepEqual(a.snapshot.entries, c.snapshot.entries);
    const authored = document();
    const original = await createApplicationSnapshot({kind: 'authored', document: authored});
    const lf = await createApplicationSnapshot({kind: 'authored', document: {...authored, code: authored.code.replaceAll('\r', '')}});
    const revision = await createApplicationSnapshot({kind: 'authored', document: {...authored, revision: 4}});
    assert.notEqual(original.snapshot.sourceSha256, lf.snapshot.sourceSha256);
    assert.notEqual(original.snapshot.sourceSha256, revision.snapshot.sourceSha256);
    assert.equal(original.snapshot.source.code, authored.code);
    assert.deepEqual(await validateApplicationSnapshot(clone(original.snapshot)), []);
});

test('source and offset byte views are detached from edits before the first asynchronous digest', async () => {
    const graph = project();
    const underlying = Uint8Array.of(9, 1, 2, 8);
    const files = {'range.bin': underlying.subarray(1, 3)};
    const expected = await createApplicationSnapshot({kind: 'blocks', project: clone(graph), files});
    const pending = createApplicationSnapshot({kind: 'blocks', project: graph, files});
    graph.targets[0].name = 'changed while hashing';
    underlying.fill(7);
    files['late.bin'] = Uint8Array.of(6);
    const captured = await pending;
    assert.deepEqual(captured.snapshot, expected.snapshot);
    assert.deepEqual([...captured.files['range.bin']], [1, 2]);
    captured.files['range.bin'][0] = 4;
    assert.ok(codes(await validateApplicationSnapshot(captured.snapshot, {files: captured.files})).includes('asset-digest-mismatch'));
});

test('authored source preserves profile fields and never promotes selected generated or independent drafts', async () => {
    const input = document();
    input.projections.javascript = {code: 'throw Error("old projection")', sourceRevision: input.revision,
        options: {}, diagnostics: null, execution: null};
    const a = await createApplicationSnapshot({kind: 'authored', document: input});
    input.projections.javascript.code = 'an unrelated generated view';
    const b = await createApplicationSnapshot({kind: 'authored', document: input});
    assert.deepEqual(a.snapshot, b.snapshot);
    assert.equal(a.snapshot.source.runtime, null);
    assert.equal(a.snapshot.source.code, input.code);
    assert.equal(Object.hasOwn(a.snapshot.source, 'projections'), false);
    input.selectedLang = 'javascript';
    input.runtime = 'javascript';
    const before = clone(input);
    await refusal({kind: 'authored', document: input}, ['source-selection-required']);
    assert.deepEqual(input, before);
    input.projections.javascript.options.inAppDraft = true;
    await refusal({kind: 'authored', document: input}, ['source-selection-required']);
    await refusal({kind: 'authored', document: {lang: 'pseudocode', code: 'old unversioned record'}}, ['invalid-code-document']);
    await refusal({kind: 'authored', document: {...document(), unknownRuntimeOption: true}}, ['unknown-document-field']);
    await refusal({kind: 'authored', document: document(), project: project()}, ['ambiguous-project-context']);
    await refusal({kind: 'blocks', project: project(), document: document()}, ['ambiguous-source']);
});

test('a supplied derived projection must bind exact source bytes and authored revision', async () => {
    const input = document();
    const {snapshot} = await createApplicationSnapshot({kind: 'authored', document: input});
    const projection = {lang: 'c', code: '/* generated */', sourceRevision: input.revision,
        sourceSha256: snapshot.sourceSha256, snapshotSha256: snapshot.snapshotSha256};
    assert.deepEqual((await createApplicationSnapshot({kind: 'authored', document: input, projection})).snapshot, snapshot);
    await refusal({kind: 'authored', document: input, projection: {...projection, sourceRevision: 2}}, ['stale-projection']);
    await refusal({kind: 'authored', document: input, projection: {...projection, sourceSha256: '0'.repeat(64)}}, ['stale-projection']);
    await refusal({kind: 'authored', document: input, projection: {sourceRevision: input.revision}}, ['unbound-projection']);
    await refusal({kind: 'authored', document: input, projection: null}, ['unbound-projection']);
    await refusal({kind: 'authored', document: input, projection, files: {'new-asset.bin': Uint8Array.of(1)}}, ['stale-projection']);
    input.projections.javascript = {code: 'bad', sourceRevision: 2, options: {}, diagnostics: null, execution: null};
    await refusal({kind: 'authored', document: input}, ['invalid-code-document']);
});

test('missing assets, dangling references and execution cycles are reported together with locations', async () => {
    const input = project();
    const stage = input.targets[0];
    stage.costumes = [{name: 'lost costume', md5ext: 'lost.svg'}];
    stage.sounds = [{name: 'lost sound', assetId: 'lost', dataFormat: 'wav'}];
    stage.blocks.a = {opcode: 'event_whenflagclicked', parent: null, next: 'b'};
    stage.blocks.b = {opcode: 'control_if', parent: 'a', next: 'a', inputs: {CONDITION: [2, 'missing-input'], SUBSTACK: [2, 'missing-stack']}};
    stage.blocks.c = {opcode: 'looks_say', parent: null, next: 'missing-next'};
    let diagnostics;
    await assert.rejects(createApplicationSnapshot({kind: 'blocks', project: input}), error => {
        diagnostics = error.diagnostics;
        return true;
    });
    assert.equal(diagnostics.filter(item => item.code === 'missing-asset').length, 2);
    assert.equal(diagnostics.filter(item => item.code === 'missing-block-reference').length, 3);
    assert.ok(diagnostics.some(item => item.code === 'block-cycle' && item.block === 'b'));
    assert.ok(diagnostics.every(item => item.target === 'Stage'));
    assert.ok(diagnostics.some(item => item.path === 'lost.wav'));
});

test('valid nested inputs and reciprocal parent links do not look like execution cycles', async () => {
    const input = project();
    input.targets[0].blocks = {
        flag: {opcode: 'event_whenflagclicked', parent: null, next: 'repeat'},
        repeat: {opcode: 'control_repeat', parent: 'flag', next: null, inputs: {TIMES: [1, [4, '3']], SUBSTACK: [2, 'say']}},
        say: {opcode: 'looks_say', parent: 'repeat', next: null, inputs: {MESSAGE: [3, 'add', [10, 'hello']]}},
        add: {opcode: 'operator_add', parent: 'say', next: null, inputs: {NUM1: [1, [4, '2']], NUM2: [1, [4, '4']]}}
    };
    const {snapshot} = await createApplicationSnapshot({kind: 'blocks', project: input});
    assert.deepEqual(await validateApplicationSnapshot(snapshot), []);
});

test('malformed literal inputs and absent Stage are not silently admitted as empty values', async () => {
    const input = project();
    input.targets[0].isStage = false;
    input.targets[0].blocks.say = {opcode: 'looks_say', parent: null, next: null, inputs: {MESSAGE: [1, [10]]}};
    await refusal({kind: 'blocks', project: input}, ['invalid-stage-count', 'invalid-block-input']);
});

test('a long valid stack is bounded by the data limit rather than the JavaScript call stack', async () => {
    const input = project();
    for (let index = 0; index < 6000; index++) {
        input.targets[0].blocks[`b${index}`] = {opcode: index ? 'looks_show' : 'event_whenflagclicked',
            parent: index ? `b${index - 1}` : null, next: index === 5999 ? null : `b${index + 1}`, topLevel: index === 0};
    }
    const {snapshot} = await createApplicationSnapshot({kind: 'blocks', project: input});
    assert.deepEqual(await validateApplicationSnapshot(snapshot), []);
});

test('source receipt rejects source tampering, asset mutations, extra files and changed metadata', async () => {
    const {snapshot, files} = await createApplicationSnapshot({kind: 'blocks', project: project(), files: {'test.bin': Uint8Array.of(1, 2)}});
    const changed = clone(snapshot);
    changed.source.targets[0].name = 'forged';
    assert.deepEqual(codes(await validateApplicationSnapshot(changed)), ['source-digest-mismatch', 'snapshot-digest-mismatch']);
    const wrongFile = await validateApplicationSnapshot(snapshot, {files: {'test.bin': Uint8Array.of(1, 3), 'extra.bin': Uint8Array.of(4)}});
    assert.deepEqual(codes(wrongFile), ['asset-digest-mismatch', 'unexpected-asset']);
    assert.deepEqual(codes(await validateApplicationSnapshot(snapshot, {files: {}})), ['missing-asset']);
    assert.deepEqual(await validateApplicationSnapshot(snapshot, {files}), []);
    const badMetadata = clone(snapshot);
    badMetadata.entries[0].bytes = 100;
    assert.ok(codes(await validateApplicationSnapshot(badMetadata)).includes('snapshot-digest-mismatch'));
});

test('unsafe file names, accessors, non-JSON values and excessive inputs fail before hashing', async () => {
    await refusal({kind: 'blocks', project: null}, ['invalid-project']);
    await refusal({kind: 'authored', document: null}, ['invalid-code-document']);
    await refusal({kind: 'blocks', project: project(), files: {'../escape': Uint8Array.of(1), 'C:drive': Uint8Array.of(2),
        'project.json': Uint8Array.of(3), 'wrong.bin': 'not bytes'}}, ['invalid-asset-path', 'invalid-asset-bytes']);
    const getter = {};
    Object.defineProperty(getter, 'hidden', {enumerable: true, get: () => { throw new Error('must never execute'); }});
    await refusal({kind: 'blocks', project: getter}, ['invalid-json']);
    await refusal({kind: 'blocks', project: {...project(), bad: NaN}}, ['invalid-json']);
    const tooManyFiles = Object.fromEntries(Array.from({length: APPLICATION_SOURCE_LIMITS.files + 1}, (_, i) => [`${i}.bin`, new Uint8Array()]));
    await refusal({kind: 'blocks', project: project(), files: tooManyFiles}, ['asset-count-limit']);
    const cycle = project();
    cycle.recursive = cycle;
    await refusal({kind: 'blocks', project: cycle}, ['invalid-json']);
    assert.equal(await applicationSha256('abc'), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
    assert.equal(canonicalApplicationJson({z: 0, a: ['ö', true]}), '{"a":["ö",true],"z":0}');
});
