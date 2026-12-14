// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import test from 'node:test';
import {
    APPLICATION_SOURCE_LIMITS, APPLICATION_SOURCE_ORIGIN_SCHEMA, APPLICATION_SOURCE_ORIGIN_LIMITS,
    ApplicationSourceError, applicationSha256, canonicalApplicationJson,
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
// Metadata fixtures exercise the origin contract; CLI tests independently bind
// these fields to the actual archived project, sidecar and selected document.
const originFor = sourceSha256 => ({schema: APPLICATION_SOURCE_ORIGIN_SCHEMA,
    archive: {bytes: 400, sha256: 'a'.repeat(64)},
    project: {path: 'project.json', bytes: 250, sha256: 'b'.repeat(64)},
    document: {path: 'brickwright/state.json', section: 'state.code', bytes: 600,
        sha256: 'c'.repeat(64), sourceSha256}});
const reseal = async snapshot => {
    const {snapshotSha256, ...body} = snapshot;
    return {...body, snapshotSha256: await applicationSha256(canonicalApplicationJson(body))};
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

test('optional archive origins leave existing authored and Blocks identities unchanged', async () => {
    // Recorded before origin support: adding the adapter must not change any
    // field or digest of already saved source snapshots.
    const expected = {
        blocks: ['aeb6e93fd09f6ed5d2ea2e5a5b777a4053721122268fbeb26e22dd4c542de798',
            'a0cf54ed18bddb60b56d6a56a33d12e3dcc529eba73cfebac9d7be20a0f75404'],
        authored: ['6e025a971f6990eb2c64e2aab92425a17d03c4d3b02df5e53c1fac6143784b3c',
            'c6dd26a154e362c73e5dc0679c62d7cb23f13747b69b5e1a6448295addb76aa0']
    };
    for (const input of [{kind: 'blocks', project: project()}, {kind: 'authored', document: document()}]) {
        const {snapshot} = await createApplicationSnapshot(input);
        assert.deepEqual([snapshot.sourceSha256, snapshot.snapshotSha256], expected[input.kind], input.kind);
        assert.deepEqual(Object.keys(snapshot), ['schema', 'kind', 'source', 'sourceSha256', 'entries', 'snapshotSha256']);
        assert.deepEqual(await validateApplicationSnapshot(clone(snapshot)), []);
        assert.deepEqual((await createApplicationSnapshot({...input, origin: undefined})).snapshot, snapshot);
    }
});

test('authored archive origin binds container context without turning it into source or runtime assets', async () => {
    const input = document();
    const plain = (await createApplicationSnapshot({kind: 'authored', document: input})).snapshot;
    const origin = originFor(plain.sourceSha256);
    const {snapshot, files} = await createApplicationSnapshot({kind: 'authored', document: input, origin});
    assert.deepEqual(snapshot.source, plain.source);
    assert.equal(snapshot.sourceSha256, plain.sourceSha256);
    assert.notEqual(snapshot.snapshotSha256, plain.snapshotSha256);
    assert.deepEqual(snapshot.origin, origin);
    assert.deepEqual(snapshot.entries, []);
    assert.deepEqual(Object.keys(files), []);
    assert.ok(Object.isFrozen(snapshot.origin.document));
    assert.deepEqual(await validateApplicationSnapshot(clone(snapshot)), []);
    assert.throws(() => { snapshot.origin.archive.bytes++; }, TypeError);

    for (const name of ['archive', 'project', 'document']) {
        for (const key of ['bytes', 'sha256']) {
            const changed = clone(origin);
            changed[name][key] = key === 'bytes' ? changed[name].bytes + 1 : 'd'.repeat(64);
            const next = (await createApplicationSnapshot({kind: 'authored', document: input, origin: changed})).snapshot;
            assert.equal(next.sourceSha256, plain.sourceSha256);
            assert.notEqual(next.snapshotSha256, snapshot.snapshotSha256, `${name}.${key}`);
        }
    }
    const projection = {lang: 'c', code: '/* generated */', sourceRevision: input.revision,
        sourceSha256: plain.sourceSha256, snapshotSha256: plain.snapshotSha256};
    await refusal({kind: 'authored', document: input, origin, projection}, ['stale-projection']);

    const withAsset = await createApplicationSnapshot({kind: 'authored', document: input, origin,
        files: {'external.png': Uint8Array.of(1, 2, 3)}});
    assert.deepEqual(withAsset.snapshot.entries.map(entry => entry.path), ['external.png'],
        'An origin cannot hide executable assets from the provider admission boundary.');
    assert.deepEqual(await validateApplicationSnapshot(withAsset.snapshot, {files: {}}), [
        {code: 'missing-asset', message: 'Snapshot asset external.png was not supplied.', path: 'external.png'}
    ]);
});

test('archive origin and source are captured together before asynchronous hashing', async () => {
    const input = document();
    const plain = (await createApplicationSnapshot({kind: 'authored', document: input})).snapshot;
    const origin = originFor(plain.sourceSha256);
    const expected = (await createApplicationSnapshot({kind: 'authored', document: input, origin})).snapshot;
    const pending = createApplicationSnapshot({kind: 'authored', document: input, origin});
    origin.archive.sha256 = 'f'.repeat(64);
    origin.document.section = 'state.unrelated';
    origin.late = true;
    input.code += '  WAIT 1\r\n';
    input.revision++;
    assert.deepEqual((await pending).snapshot, expected);

    const saved = clone(expected);
    const validating = validateApplicationSnapshot(saved);
    saved.origin.document.sourceSha256 = '0'.repeat(64);
    assert.deepEqual(await validating, [], 'validation must inspect the captured record, not later caller changes');
});

test('archive origin uses one exact bounded schema and fixed authored document selector', async () => {
    const input = document();
    const plain = (await createApplicationSnapshot({kind: 'authored', document: input})).snapshot;
    const origin = originFor(plain.sourceSha256);
    const valid = (await createApplicationSnapshot({kind: 'authored', document: input, origin})).snapshot;
    const cases = [
        [() => null, 'origin'],
        [value => ({...value, schema: 'future-origin'}), 'origin.schema'],
        [value => ({...value, ignored: true}), 'origin.ignored'],
        [value => { delete value.archive; return value; }, 'origin.archive'],
        [value => { value.archive = []; return value; }, 'origin.archive'],
        [value => { value.project.path = 'other-project.json'; return value; }, 'origin.project.path'],
        [value => { value.document.path = 'brickwright/other.json'; return value; }, 'origin.document.path'],
        [value => { value.document.section = 'state.code.projections.javascript'; return value; }, 'origin.document.section'],
        [value => { value.document.sourceSha256 = 'A'.repeat(64); return value; }, 'origin.document.sourceSha256'],
        [value => { value.document.sourceSha256 = [plain.sourceSha256]; return value; }, 'origin.document.sourceSha256']
    ];
    for (const name of ['archive', 'project', 'document']) {
        const limit = APPLICATION_SOURCE_ORIGIN_LIMITS[`${name}Bytes`];
        for (const bytes of [0, -1, 1.5, '200', limit + 1]) {
            cases.push([value => { value[name].bytes = bytes; return value; }, `origin.${name}.bytes`]);
        }
        cases.push([value => { value[name].sha256 = 'A'.repeat(64); return value; }, `origin.${name}.sha256`]);
        cases.push([value => { value[name].sha256 = ['a'.repeat(64)]; return value; }, `origin.${name}.sha256`]);
        cases.push([value => { delete value[name].sha256; return value; }, `origin.${name}.sha256`]);
        cases.push([value => { value[name].ignored = true; return value; }, `origin.${name}.ignored`]);
    }
    for (const [change, path] of cases) {
        const changed = change(clone(origin));
        await assert.rejects(createApplicationSnapshot({kind: 'authored', document: input, origin: changed}), error => {
            assert.ok(error.diagnostics?.some(issue => issue.code === 'invalid-source-origin' && issue.path === path),
                `${path}: ${JSON.stringify(error.diagnostics)}`);
            return true;
        });
        // A correctly recomputed outer digest cannot make unsupported metadata
        // valid for a consumer that reads a previously saved snapshot.
        const altered = await reseal({...clone(valid), origin: changed});
        const issues = await validateApplicationSnapshot(altered);
        assert.ok(issues.some(issue => issue.code === 'invalid-source-origin' && issue.path === path),
            `${path}: ${JSON.stringify(issues)}`);
    }

    const boundary = clone(origin);
    for (const name of ['archive', 'project', 'document']) boundary[name].bytes = APPLICATION_SOURCE_ORIGIN_LIMITS[`${name}Bytes`];
    assert.deepEqual(await validateApplicationSnapshot((await createApplicationSnapshot({kind: 'authored',
        document: input, origin: boundary})).snapshot), []);
    await refusal({kind: 'blocks', project: project(), origin}, ['source-origin-kind']);
    const blocks = (await createApplicationSnapshot({kind: 'blocks', project: project()})).snapshot;
    assert.ok((await validateApplicationSnapshot(await reseal({...blocks, origin})))
        .some(issue => issue.code === 'source-origin-kind' && issue.path === 'origin'));
});

test('origin source binding and full snapshot identity independently reject tampering', async () => {
    const input = document();
    const plain = (await createApplicationSnapshot({kind: 'authored', document: input})).snapshot;
    const origin = originFor(plain.sourceSha256);
    const {snapshot} = await createApplicationSnapshot({kind: 'authored', document: input, origin});
    const containerChange = clone(snapshot);
    containerChange.origin.archive.sha256 = 'd'.repeat(64);
    assert.deepEqual(codes(await validateApplicationSnapshot(containerChange)), ['snapshot-digest-mismatch']);

    const wrongSource = clone(origin);
    wrongSource.document.sourceSha256 = '0'.repeat(64);
    await refusal({kind: 'authored', document: input, origin: wrongSource}, ['source-origin-mismatch']);
    const altered = await reseal({...clone(snapshot), origin: wrongSource});
    assert.deepEqual(await validateApplicationSnapshot(altered), [{code: 'source-origin-mismatch',
        message: 'Archive origin refers to different authored source bytes.', path: 'origin.document.sourceSha256'}]);

    const changedCode = clone(snapshot);
    changedCode.source.code += '  WAIT 1\r\n';
    changedCode.sourceSha256 = await applicationSha256(canonicalApplicationJson(changedCode.source));
    assert.deepEqual(codes(await validateApplicationSnapshot(await reseal(changedCode))), ['source-origin-mismatch']);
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
