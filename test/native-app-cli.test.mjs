// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {chmod, lstat, mkdtemp, mkdir, readFile, writeFile, rm, symlink} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {tmpdir} from 'node:os';
import path from 'node:path';
import JSZip from 'jszip';
import {APPLICATION_SOURCE_LIMITS, APPLICATION_SOURCE_ORIGIN_LIMITS, createApplicationSnapshot}
    from '../overlay/scratch-gui/src/lib/bw-app/source.js';
import {createApplicationDescriptor, createBuildReceipt} from '../overlay/scratch-gui/src/lib/bw-app/contract.js';

const root = path.resolve(import.meta.dirname, '..');
const invoke = (...args) => {
    const result = spawnSync(process.execPath, ['bin/bwlite.mjs', 'app', ...args], {cwd: root, encoding: 'utf8'});
    assert.ifError(result.error);
    return {...result, json: result.stdout.trim().startsWith('{') ? JSON.parse(result.stdout) : null};
};
const project = () => ({targets: [{isStage: true, name: 'Stage', blocks: {}, variables: {},
    lists: {}, broadcasts: {}, costumes: [], sounds: [], currentCostume: 0}], monitors: [], extensions: [], meta: {}});
const document = () => ({version: 1, lang: 'pseudocode', code: 'WHEN FLAG CLICKED\r\n  SAY "hello"\r\n',
    revision: 3, selectedLang: 'pseudocode', target: null, runtime: null, generationOptions: {}, execution: null, projections: {}});
const scratch = async t => {
    const directory = await mkdtemp(path.join(tmpdir(), 'bw-app-cli-'));
    t.after(() => rm(directory, {recursive: true, force: true}));
    return directory;
};
const jsonFile = async (directory, name, data) => {
    const filename = path.join(directory, name);
    await writeFile(filename, JSON.stringify(data));
    return filename;
};

test('public app command exposes contract tools and requires explicit build inputs', () => {
    const help = invoke('--help');
    assert.equal(help.status, 0, help.stderr);
    assert.match(help.stdout, /snapshot.*PROJECT/);
    assert.match(help.stdout, /build.*SOURCE.*--provider arcade-linux-x86_64-experimental/);
    assert.match(help.stdout, /does not execute|does not.*execute|It does not execute/);
    const build = invoke('build', 'demo.sb3');
    assert.equal(build.status, 2);
    assert.equal(build.json.ok, false);
    assert.equal(build.json.diagnostics[0].code, 'app-usage');
});

test('saved SB3 archives and project JSON use the same canonical source/asset contract', async t => {
    const directory = await scratch(t);
    const inputProject = project();
    inputProject.targets[0].costumes = [{name: 'Pixel', assetId: 'pixel', md5ext: 'pixel.svg', dataFormat: 'svg'}];
    const assets = path.join(directory, 'assets');
    await mkdir(assets);
    await writeFile(path.join(assets, 'pixel.svg'), '<svg/>');
    await writeFile(path.join(assets, 'unused.bin'), Buffer.from([0, 130, 255]));
    const input = await jsonFile(directory, 'project.json', inputProject);
    const archive = new JSZip().file('unused.bin', Buffer.from([0, 130, 255]))
        .file('project.json', JSON.stringify(inputProject, null, 2)).file('pixel.svg', '<svg/>');
    const sb3 = path.join(directory, 'saved.sb3');
    await writeFile(sb3, await archive.generateAsync({type: 'nodebuffer'}));
    const first = invoke('snapshot', input, '--kind', 'blocks', '--assets', assets);
    const reopened = invoke('snapshot', sb3, '--kind', 'blocks');
    assert.equal(first.status, 0, first.stdout + first.stderr);
    assert.equal(reopened.status, 0, reopened.stdout + reopened.stderr);
    assert.deepEqual(first.json, reopened.json);
    assert.deepEqual(first.json.entries.map(entry => entry.path), ['pixel.svg', 'unused.bin']);
    await writeFile(path.join(assets, 'unused.bin'), Buffer.from([0, 130, 254]));
    const edited = invoke('snapshot', input, '--kind', 'blocks', '--assets', assets);
    assert.equal(edited.status, 0, edited.stdout);
    assert.equal(edited.json.sourceSha256, first.json.sourceSha256);
    assert.notEqual(edited.json.snapshotSha256, first.json.snapshotSha256);
});

test('authored records retain exact text and revision without applying Blocks', async t => {
    const directory = await scratch(t);
    const record = document();
    const input = await jsonFile(directory, 'code.json', record);
    const first = invoke('snapshot', input, '--kind', 'authored');
    assert.equal(first.status, 0, first.stdout + first.stderr);
    assert.equal(first.json.source.code, record.code);
    assert.equal(first.json.source.revision, 3);
    record.code += '  WAIT 1\r\n';
    record.revision++;
    await writeFile(input, JSON.stringify(record));
    const edited = invoke('snapshot', input, '--kind', 'authored');
    assert.equal(edited.status, 0, edited.stdout);
    assert.notEqual(first.json.sourceSha256, edited.json.sourceSha256);
    assert.notEqual(first.json.snapshotSha256, edited.json.snapshotSha256);
    assert.deepEqual(JSON.parse(await readFile(input, 'utf8')), record);
});

test('refusals preserve existing output, source files and source assets', async t => {
    const directory = await scratch(t);
    const input = await jsonFile(directory, 'project.json', project());
    const assets = path.join(directory, 'assets');
    await mkdir(assets);
    const asset = path.join(assets, 'drawing.svg');
    await writeFile(asset, '<svg/>');
    const output = path.join(directory, 'receipt.json');
    await writeFile(output, 'keep previous output');
    const ambiguous = invoke('snapshot', input, '--out', output);
    assert.equal(ambiguous.status, 2);
    assert.equal(await readFile(output, 'utf8'), 'keep previous output');
    const self = invoke('snapshot', input, '--kind', 'blocks', '--out', input);
    assert.equal(self.status, 2);
    assert.equal(self.json.diagnostics[0].code, 'app-output-is-input');
    assert.deepEqual(JSON.parse(await readFile(input, 'utf8')), project());
    const assetOutput = invoke('snapshot', input, '--kind', 'blocks', '--assets', assets, '--out', asset);
    assert.equal(assetOutput.status, 2);
    assert.equal(assetOutput.json.diagnostics[0].code, 'app-output-is-asset');
    assert.equal(await readFile(asset, 'utf8'), '<svg/>');
    const duplicate = invoke('snapshot', input, '--kind', 'blocks', '--kind', 'authored');
    assert.equal(duplicate.status, 2);
    assert.equal(duplicate.json.diagnostics[0].code, 'app-usage');
});

test('archive path normalization is refused before a snapshot is returned', async t => {
    const directory = await scratch(t);
    const archive = new JSZip().file('project.json', JSON.stringify(project())).file('../escaped.txt', 'wrong location');
    const sb3 = path.join(directory, 'unsafe.sb3');
    await writeFile(sb3, await archive.generateAsync({type: 'nodebuffer'}));
    const result = invoke('snapshot', sb3, '--kind', 'blocks');
    assert.equal(result.status, 2);
    assert.equal(result.json.diagnostics[0].code, 'app-asset-path');
});

const bundlePath = 'brickwright/state.json';
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const authoredBundle = async () => {
    const authored = JSON.parse(await readFile(path.join(root, 'test/fixtures/native-app/arcade-editor-document.json'), 'utf8'));
    const graph = project();
    // The saved Blocks listing is deliberately unrelated to the selected
    // authored Arcade text. Reading the archive must not substitute this graph.
    graph.targets[0].blocks.other = {opcode: 'looks_say', next: null, parent: null,
        inputs: {MESSAGE: [1, [10, 'The Blocks listing is separate.']]}, fields: {},
        shadow: false, topLevel: true, x: 10, y: 20};
    graph.targets[0].costumes = [{name: 'Saved artwork', assetId: 'pixel', md5ext: 'pixel.svg', dataFormat: 'svg'}];
    return {graph, bundle: {format: 'brickwright-state', version: 2, savedAt: '2026-12-14T00:00:00.000Z',
        state: {code: authored}}, assets: {'pixel.svg': '<svg xmlns="http://www.w3.org/2000/svg"><title>Saved artwork</title></svg>'}};
};
const packAuthoredBundle = async (fixture, options = {}, editZip = () => {}) => {
    const projectBytes = Buffer.from(JSON.stringify(fixture.graph, null, 2) + '\n');
    const stateBytes = Buffer.from(JSON.stringify(fixture.bundle, null, 2) + '\n');
    const zip = new JSZip().file('project.json', projectBytes).file(bundlePath, stateBytes);
    for (const [name, bytes] of Object.entries(fixture.assets)) zip.file(name, bytes);
    editZip(zip);
    const bytes = await zip.generateAsync({type: 'nodebuffer', compression: 'DEFLATE', ...options});
    return {bytes, projectBytes, stateBytes};
};
const archiveSnapshot = async (directory, bytes) => {
    const input = path.join(directory, 'saved.sb3');
    await writeFile(input, bytes);
    const result = invoke('snapshot', input, '--kind', 'authored');
    assert.equal(result.status, 0, result.stdout + result.stderr);
    assert.deepEqual(await readFile(input), bytes, 'Reading the selected source must preserve the archive.');
    return result.json;
};
const refusedArchive = async (directory, bytes, {code, location, message}) => {
    const input = path.join(directory, 'refused.sb3'), output = path.join(directory, 'keep-source.json');
    const previous = 'previous snapshot must survive a refusal\n';
    await writeFile(input, bytes);
    await writeFile(output, previous);
    const result = invoke('snapshot', input, '--kind', 'authored', '--out', output);
    assert.equal(result.status, 2, result.stdout + result.stderr);
    assert.equal(result.json.ok, false);
    const issue = result.json.diagnostics.find(item => item.code === code &&
        (location === undefined || item.path === location));
    assert.ok(issue, JSON.stringify(result.json.diagnostics));
    if (message) assert.match(issue.message, message);
    assert.equal(await readFile(output, 'utf8'), previous);
    assert.deepEqual(await readFile(input), bytes);
};

test('authored SB3 selects the JSON source unchanged and binds exact archive and member bytes', async t => {
    const directory = await scratch(t), fixture = await authoredBundle();
    const authored = fixture.bundle.state.code;
    const input = await jsonFile(directory, 'authored.json', authored);
    const plain = invoke('snapshot', input, '--kind', 'authored');
    assert.equal(plain.status, 0, plain.stdout + plain.stderr);
    const archive = await packAuthoredBundle(fixture);
    const snapshot = await archiveSnapshot(directory, archive.bytes);
    assert.deepEqual(snapshot.source, plain.json.source);
    assert.equal(snapshot.sourceSha256, plain.json.sourceSha256);
    assert.notEqual(snapshot.snapshotSha256, plain.json.snapshotSha256);
    assert.deepEqual(snapshot.entries, [], 'Saved graph/media are context, not native runtime assets.');
    assert.deepEqual(snapshot.origin, {schema: 'brickwright-authored-sb3-origin-v1',
        archive: {bytes: archive.bytes.byteLength, sha256: sha256(archive.bytes)},
        project: {path: 'project.json', bytes: archive.projectBytes.byteLength, sha256: sha256(archive.projectBytes)},
        document: {path: bundlePath, section: 'state.code', bytes: archive.stateBytes.byteLength,
            sha256: sha256(archive.stateBytes), sourceSha256: plain.json.sourceSha256}});
    assert.deepEqual(JSON.parse(await readFile(input, 'utf8')), authored);

    fixture.graph.targets[0].name = 'A different saved Stage';
    fixture.graph.targets[0].blocks.other.inputs.MESSAGE = [1, [10, 'Changed Blocks text.']];
    fixture.assets['pixel.svg'] = '<svg><title>Different saved artwork</title></svg>';
    const changed = await archiveSnapshot(directory, (await packAuthoredBundle(fixture)).bytes);
    assert.deepEqual(changed.source, snapshot.source);
    assert.equal(changed.sourceSha256, snapshot.sourceSha256);
    assert.notEqual(changed.snapshotSha256, snapshot.snapshotSha256);
    assert.notEqual(changed.origin.project.sha256, snapshot.origin.project.sha256);
    assert.equal(changed.origin.document.sha256, snapshot.origin.document.sha256);
});

test('an archive media-only edit changes container identity without changing authored source', async t => {
    const directory = await scratch(t), fixture = await authoredBundle();
    const first = await archiveSnapshot(directory, (await packAuthoredBundle(fixture)).bytes);
    fixture.assets['pixel.svg'] = '<svg><title>Only this media file changed</title></svg>';
    const edited = await archiveSnapshot(directory, (await packAuthoredBundle(fixture)).bytes);
    assert.deepEqual(edited.source, first.source);
    assert.equal(edited.sourceSha256, first.sourceSha256);
    assert.deepEqual(edited.origin.project, first.origin.project);
    assert.deepEqual(edited.origin.document, first.origin.document);
    assert.notEqual(edited.origin.archive.sha256, first.origin.archive.sha256);
    assert.notEqual(edited.snapshotSha256, first.snapshotSha256);
    assert.deepEqual(edited.entries, []);
});

test('authored SB3 accepts referenced Unicode media and the ordinary empty Controller', async t => {
    const directory = await scratch(t), fixture = await authoredBundle();
    fixture.graph.targets[0].costumes[0] = {name: 'Grüße', assetId: 'bild-ä', dataFormat: 'svg', md5ext: 'bild-ä.svg'};
    fixture.assets = {'bild-ä.svg': '<svg><title>Grüße aus dem gespeicherten Projekt</title></svg>'};
    for (const mode of ['edit', 'play']) {
        fixture.bundle.state.controller = {version: 1, mode, widgets: []};
        const archive = await packAuthoredBundle(fixture);
        const snapshot = await archiveSnapshot(directory, archive.bytes);
        assert.equal(snapshot.source.code, fixture.bundle.state.code.code);
        assert.deepEqual(snapshot.entries, []);
        assert.equal(snapshot.origin.project.bytes, archive.projectBytes.byteLength);
        assert.equal(snapshot.origin.document.sha256, sha256(archive.stateBytes));
    }
});

test('authored SB3 admits ordinary STORE, DEFLATE and streamed ZIP members', async t => {
    const directory = await scratch(t), fixture = await authoredBundle();
    let sourceSha256;
    for (const compression of ['STORE', 'DEFLATE']) for (const streamFiles of [false, true]) {
        await t.test(compression + (streamFiles ? ' streamed' : ' buffered'), async () => {
            const archive = await packAuthoredBundle(fixture, {compression, streamFiles});
            const snapshot = await archiveSnapshot(directory, archive.bytes);
            sourceSha256 ??= snapshot.sourceSha256;
            assert.equal(snapshot.sourceSha256, sourceSha256);
            assert.equal(snapshot.origin.archive.sha256, sha256(archive.bytes));
        });
    }
});

test('authored SB3 refuses unsupported or missing source state without replacing prior output', async t => {
    const directory = await scratch(t);
    const cases = [
        {name: 'legacy bundle', code: 'app-project-bundle', change: f => { f.bundle = {version: 1,
            state: {'bw-code-autosave': JSON.stringify(f.bundle.state.code)}}; }},
        {name: 'future bundle', code: 'app-project-bundle', change: f => { f.bundle.version = 3; }},
        {name: 'missing bundle', code: 'app-authored-document-missing', location: bundlePath,
            editZip: zip => zip.remove(bundlePath)},
        {name: 'missing Code section', code: 'app-authored-document-missing', location: bundlePath + ':state.code',
            change: f => { delete f.bundle.state.code; }},
        {name: 'malformed bundle JSON', code: 'app-json-invalid', location: bundlePath,
            editZip: zip => zip.file(bundlePath, '{"format":')},
        {name: 'malformed Code document', code: 'invalid-code-document', location: 'document',
            change: f => { f.bundle.state.code.code = 42; }},
        {name: 'unversioned Code document', code: 'invalid-code-document', location: 'document',
            change: f => { delete f.bundle.state.code.version; }},
        {name: 'selected generated BASIC view', code: 'source-selection-required', location: 'document.selectedLang',
            change: f => {
                const code = f.bundle.state.code;
                code.selectedLang = 'basic';
                code.projections.basic = {code: '10 PRINT "generated"', sourceRevision: code.revision,
                    options: {}, diagnostics: [], execution: null};
            }},
        {name: 'another authored target', code: 'app-archive-profile', location: bundlePath + ':state.code',
            change: f => { f.bundle.state.code.target = 'stc'; }},
        {name: 'another project surface', code: 'app-project-section', location: bundlePath + ':state.circuit',
            change: f => { f.bundle.state.circuit = {parts: [], wires: []}; }},
        {name: 'nonempty Controller', code: 'app-project-section', location: bundlePath + ':state.controller',
            change: f => { f.bundle.state.controller = {version: 1, mode: 'play', widgets: [{name: 'button'}]}; }},
        {name: 'unreviewed Controller preferences', code: 'app-project-section', location: bundlePath + ':state.controller',
            change: f => { f.bundle.state.controller = {version: 1, mode: 'edit', widgets: [], hideBindings: true}; }},
        {name: 'unclaimed archive resource', code: 'app-project-resource', location: 'notes.txt',
            editZip: zip => zip.file('notes.txt', 'Saved extra project content.')},
        {name: 'missing project graph', code: 'app-project-missing', editZip: zip => zip.remove('project.json')},
        {name: 'malformed project graph JSON', code: 'app-json-invalid', location: 'project.json',
            editZip: zip => zip.file('project.json', '{"targets":')},
        {name: 'missing referenced costume', code: 'missing-asset', location: 'pixel.svg',
            editZip: zip => zip.remove('pixel.svg')},
        {name: 'member requiring path normalization', code: 'app-asset-path', location: './notes.txt',
            editZip: zip => zip.file('./notes.txt', 'Noncanonical member name.', {createFolders: false})}
    ];
    for (const scenario of cases) await t.test(scenario.name, async () => {
        const fixture = await authoredBundle();
        scenario.change?.(fixture);
        const archive = await packAuthoredBundle(fixture, {}, scenario.editZip);
        await refusedArchive(directory, archive.bytes, scenario);
    });
});

test('authored SB3 refuses external asset overrides and output aliases of its input', async t => {
    const directory = await scratch(t), fixture = await authoredBundle();
    const {bytes} = await packAuthoredBundle(fixture);
    const input = path.join(directory, 'saved.sb3'), output = path.join(directory, 'source.json');
    const assets = path.join(directory, 'assets'), alias = path.join(directory, 'archive-alias.json');
    await mkdir(assets);
    await writeFile(input, bytes);
    await writeFile(output, 'keep the previous source');
    const external = invoke('snapshot', input, '--kind', 'authored', '--assets', assets, '--out', output);
    assert.equal(external.status, 2, external.stdout + external.stderr);
    assert.equal(external.json.diagnostics[0].code, 'app-usage');
    assert.equal(await readFile(output, 'utf8'), 'keep the previous source');
    await symlink(input, alias);
    for (const destination of [input, alias]) {
        const refused = invoke('snapshot', input, '--kind', 'authored', '--out', destination);
        assert.equal(refused.status, 2, refused.stdout + refused.stderr);
        assert.equal(refused.json.diagnostics[0].code, 'app-output-is-input');
        assert.deepEqual(await readFile(input), bytes);
    }
    assert.equal((await lstat(alias)).isSymbolicLink(), true);
});

// Inspect only this test's tiny, comment-free JSZip fixture to locate headers
// for bounded corruption checks. This is not a reusable archive parser.
const fixtureZipHeaders = bytes => {
    const end = bytes.length - 22;
    assert.equal(bytes.readUInt32LE(end), 0x06054b50);
    let at = bytes.readUInt32LE(end + 16);
    const entries = [];
    for (let index = 0; index < bytes.readUInt16LE(end + 10); index++) {
        assert.equal(bytes.readUInt32LE(at), 0x02014b50);
        const length = bytes.readUInt16LE(at + 28), local = bytes.readUInt32LE(at + 42);
        assert.equal(bytes.readUInt32LE(local), 0x04034b50);
        entries.push({name: bytes.subarray(at + 46, at + 46 + length).toString('utf8'), central: at, local,
            data: local + 30 + bytes.readUInt16LE(local + 26) + bytes.readUInt16LE(local + 28)});
        at += 46 + length + bytes.readUInt16LE(at + 30) + bytes.readUInt16LE(at + 32);
    }
    assert.equal(at, end);
    return entries;
};

test('authored SB3 rejects bounded archive corruption before publishing a source snapshot', async t => {
    const directory = await scratch(t), fixture = await authoredBundle();
    fixture.graph.targets[0].costumes.push({name: 'Spare artwork', assetId: 'spare', md5ext: 'spare.svg', dataFormat: 'svg'});
    fixture.assets['spare.svg'] = '<svg><title>Spare artwork</title></svg>';
    const {bytes} = await packAuthoredBundle(fixture, {compression: 'STORE'});
    assert.ok(bytes.byteLength < 16 * 1024, 'All malformed fixtures remain small.');
    await archiveSnapshot(directory, bytes);
    const headers = fixtureZipHeaders(bytes), pixel = headers.find(entry => entry.name === 'pixel.svg');
    const spare = headers.find(entry => entry.name === 'spare.svg'), graph = headers.find(entry => entry.name === 'project.json');
    assert.ok(pixel && spare && graph);
    const cases = [
        {name: 'CRC after a one-byte media change', code: 'app-archive-invalid', location: 'pixel.svg', message: /CRC/,
            change: copy => { copy[pixel.data] ^= 1; }},
        {name: 'different local and central member names', code: 'app-archive-invalid', location: 'pixel.svg', message: /identities differ/,
            change: copy => { copy[pixel.local + 30] = 'q'.charCodeAt(0); }},
        {name: 'duplicate member names before JSZip collapses them', code: 'app-archive-invalid', location: 'pixel.svg', message: /unique/,
            change: copy => {
                Buffer.from('pixel.svg').copy(copy, spare.local + 30);
                Buffer.from('pixel.svg').copy(copy, spare.central + 46);
            }},
        {name: 'truncated end record', code: 'app-archive-invalid', message: /end record/,
            change: copy => copy.subarray(0, copy.length - 1)},
        {name: 'declared project JSON exceeds its byte budget', code: 'app-file-limit', location: 'project.json',
            change: copy => {
                const size = APPLICATION_SOURCE_ORIGIN_LIMITS.projectBytes + 1;
                copy.writeUInt32LE(size, graph.local + 22);
                copy.writeUInt32LE(size, graph.central + 24);
            }},
        {name: 'declared media exceeds the aggregate byte budget', code: 'app-archive-size', location: 'pixel.svg',
            change: copy => {
                const size = APPLICATION_SOURCE_LIMITS.assetBytes + 1;
                copy.writeUInt32LE(size, pixel.local + 22);
                copy.writeUInt32LE(size, pixel.central + 24);
            }},
        {name: 'actual media exceeds its smaller declared size', code: 'app-archive-size', location: 'pixel.svg', message: /declared byte budget/,
            change: copy => {
                const size = Buffer.byteLength(fixture.assets['pixel.svg']) - 1;
                copy.writeUInt32LE(size, pixel.local + 22);
                copy.writeUInt32LE(size, pixel.central + 24);
            }}
    ];
    for (const scenario of cases) await t.test(scenario.name, async () => {
        const copy = Buffer.from(bytes), changed = scenario.change(copy) || copy;
        await refusedArchive(directory, changed, scenario);
    });
});

// This module returns 42 from main. The bytes are an independent Wasm fixture,
// not the output of the parser under test and not a platform qualification.
const wasm = Uint8Array.from([
    0, 97, 115, 109, 1, 0, 0, 0,
    1, 5, 1, 96, 0, 1, 127,
    3, 2, 1, 0,
    7, 8, 1, 4, 109, 97, 105, 110, 0, 0,
    10, 6, 1, 4, 0, 65, 42, 11
]);

// Small independent ELF structure for permission/role checks. Execution of
// actual compiled user code is covered separately by the native provider suite.
const nativeElf = shared => {
    const bytes = new Uint8Array(121);
    bytes.set([0x7f, 0x45, 0x4c, 0x46, 2, 1, 1]);
    const view = new DataView(bytes.buffer);
    view.setUint16(16, shared ? 3 : 2, true);
    view.setUint16(18, 62, true);
    view.setUint32(20, 1, true);
    view.setBigUint64(24, shared ? 0n : 0x400078n, true);
    view.setBigUint64(32, 64n, true);
    view.setUint16(52, 64, true);
    view.setUint16(54, 56, true);
    view.setUint16(56, 1, true);
    view.setUint32(64, 1, true);
    view.setUint32(68, 5, true);
    view.setBigUint64(80, 0x400000n, true);
    view.setBigUint64(96, BigInt(bytes.length), true);
    view.setBigUint64(104, BigInt(bytes.length), true);
    bytes[120] = 0xc3;
    return bytes;
};

async function buildFixture (directory, {stageEvidence = false, nativeTarget} = {}) {
    const {snapshot} = await createApplicationSnapshot({kind: 'blocks', project: project()});
    const config = {app: {id: 'org.brickwright.contract-fixture', name: 'Contract fixture', version: '0.1.0'},
        sourceProfile: {id: 'scratch-stage', version: 1}, execution: nativeTarget ? 'native-aot' : 'wasm-aot',
        target: nativeTarget ? {os: nativeTarget, arch: 'x86_64', format: 'elf', packageFormat: 'directory'} :
            {os: 'web', arch: 'wasm32', format: 'wasm', packageFormat: 'directory'},
        entryPoints: ['green-flag'], requiredOperations: ['stage.frame'], optionalOperations: [], settings: {}};
    const descriptor = await createApplicationDescriptor({...config, snapshot});
    const map = new TextEncoder().encode(JSON.stringify({version: 1, sourceSha256: snapshot.sourceSha256, mappings: []}));
    const program = nativeTarget ? 'app.elf' : 'app.wasm';
    const files = {[program]: nativeTarget ? nativeElf(nativeTarget === 'android') : wasm, 'app.map.json': map};
    if (nativeTarget) files['binary-resource.elf'] = nativeElf(false);
    if (stageEvidence) {
        files['run.json'] = new TextEncoder().encode(JSON.stringify({fixture: 'return-42', observed: 42}));
        files['bootstrap.js'] = new TextEncoder().encode('// Browser host fixture; user logic is app.wasm.\n');
    }
    const receipt = await createBuildReceipt({descriptor, provider: {id: 'contract-fixture', version: '1'},
        locks: {
            compiler: {id: 'fixture-compiler', version: '1', sha256: 'a'.repeat(64)},
            runtime: {id: 'fixture-host', version: '1', commit: 'b'.repeat(40)},
            sdk: {id: 'fixture-sdk', version: '1', sha256: 'c'.repeat(64)}
        }, hostAbi: 'fixture-v1', operations: ['stage.frame'],
        outputs: [{path: program, role: 'program', execution: config.execution},
            ...(nativeTarget ? [{path: 'binary-resource.elf', role: 'resource'}] : []),
            ...(stageEvidence ? [{path: 'bootstrap.js', role: 'host', execution: 'javascript'}] : [])],
        dependencies: stageEvidence ? [
            {id: 'external-fixture', version: '1', license: 'MIT', linkMode: 'runtime', system: true, sha256: 'd'.repeat(64)},
            {id: 'generator-fixture', version: '1', license: 'MIT', linkMode: 'build-only', execution: 'python', sha256: 'e'.repeat(64)}
        ] : [], sourceMaps: [{path: 'app.map.json'}],
        stages: {built: true, linked: true, executed: stageEvidence, packaged: false, signed: false},
        evidence: stageEvidence ? {executed: {path: 'run.json'}} : {}
    }, {files});
    const app = path.join(directory, 'app');
    await mkdir(app);
    for (const [name, bytes] of Object.entries(files)) await writeFile(path.join(app, name), bytes);
    return {snapshot, config, descriptor, receipt, app, files,
        sourcePath: await jsonFile(directory, 'source.json', snapshot),
        configPath: await jsonFile(directory, 'profile.json', config),
        descriptorPath: await jsonFile(directory, 'descriptor.json', descriptor),
        receiptPath: await jsonFile(directory, 'receipt.json', receipt)};
}

test('CLI describes and verifies actual bytes, then rejects changed output and source identities', async t => {
    const directory = await scratch(t);
    assert.equal(new WebAssembly.Instance(new WebAssembly.Module(wasm)).exports.main(), 42);
    const fixture = await buildFixture(directory);
    const described = invoke('describe', fixture.sourcePath, '--config', fixture.configPath);
    assert.equal(described.status, 0, described.stdout + described.stderr);
    assert.deepEqual(described.json, fixture.descriptor);
    const args = ['verify', fixture.receiptPath, '--descriptor', fixture.descriptorPath,
        '--snapshot', fixture.sourcePath, '--root', fixture.app];
    const verified = invoke(...args);
    assert.equal(verified.status, 0, verified.stdout + verified.stderr);
    assert.deepEqual(verified.json.diagnostics, []);
    assert.deepEqual(verified.json.checkedFiles, ['app.map.json', 'app.wasm']);
    const inspection = invoke('inspect', path.join(fixture.app, 'app.wasm'));
    assert.equal(inspection.status, 0, inspection.stdout);
    assert.equal(inspection.json.format, 'wasm');
    await writeFile(path.join(fixture.app, 'app.wasm'), Buffer.from('not a compiled module'));
    const changed = invoke(...args);
    assert.equal(changed.status, 2);
    assert.ok(changed.json.diagnostics.some(item => /hash|digest|sha256|format|artifact/i.test(item.code + item.message)));
    await writeFile(path.join(fixture.app, 'app.wasm'), wasm);
    const edited = project();
    edited.targets[0].name = 'Another source';
    const {snapshot} = await createApplicationSnapshot({kind: 'blocks', project: edited});
    await writeFile(fixture.sourcePath, JSON.stringify(snapshot));
    const wrongSource = invoke(...args);
    assert.equal(wrongSource.status, 2);
    assert.ok(wrongSource.json.diagnostics.some(item => /source|snapshot/i.test(item.code + item.message)));
});

test('CLI checks owner execute on POSIX program outputs without imposing it on ELF resources', async t => {
    const directory = await scratch(t);
    const fixture = await buildFixture(directory, {nativeTarget: 'linux'});
    const program = path.join(fixture.app, 'app.elf');
    const original = await readFile(program);
    const args = ['verify', fixture.receiptPath, '--descriptor', fixture.descriptorPath,
        '--snapshot', fixture.sourcePath, '--root', fixture.app];
    if (process.platform === 'win32') {
        const verified = invoke(...args);
        assert.equal(verified.status, 0, verified.stdout + verified.stderr);
        assert.deepEqual(verified.json.executablePermissions, [
            {path: 'app.elf', requirement: 'owner-execute', status: 'unsupported-host'}
        ]);
        return;
    }
    for (const mode of [0o644, 0o645]) {
        await chmod(program, mode);
        const refused = invoke(...args);
        assert.equal(refused.status, 2, refused.stdout + refused.stderr);
        assert.deepEqual(refused.json.diagnostics.map(item => [item.code, item.path]), [['app-artifact-mode', 'app.elf']]);
        assert.deepEqual(refused.json.executablePermissions, [{path: 'app.elf', requirement: 'owner-execute',
            status: 'checked', mode: mode.toString(8).padStart(4, '0'), passed: false}]);
        assert.deepEqual(await readFile(program), original, 'Only filesystem permissions changed, not the receipt-bound bytes.');
    }
    await chmod(program, 0o755);
    const repaired = invoke(...args);
    assert.equal(repaired.status, 0, repaired.stdout + repaired.stderr);
    assert.deepEqual(repaired.json.executablePermissions, [
        {path: 'app.elf', requirement: 'owner-execute', status: 'checked', mode: '0755', passed: true}
    ]);
    assert.deepEqual(await readFile(program), original);
});

test('Android shared libraries retain byte verification without a POSIX executable permission requirement', async t => {
    const directory = await scratch(t);
    const fixture = await buildFixture(directory, {nativeTarget: 'android'});
    await chmod(path.join(fixture.app, 'app.elf'), 0o644);
    const verified = invoke('verify', fixture.receiptPath, '--descriptor', fixture.descriptorPath,
        '--snapshot', fixture.sourcePath, '--root', fixture.app);
    assert.equal(verified.status, 0, verified.stdout + verified.stderr);
    assert.deepEqual(verified.json.diagnostics, []);
    assert.deepEqual(verified.json.executablePermissions, []);
});

test('receipt verification rejects symlinks escaping the package directory', async t => {
    const directory = await scratch(t);
    const fixture = await buildFixture(directory);
    const outside = path.join(directory, 'outside.wasm');
    await writeFile(outside, wasm);
    await rm(path.join(fixture.app, 'app.wasm'));
    await symlink(outside, path.join(fixture.app, 'app.wasm'));
    const result = invoke('verify', fixture.receiptPath, '--descriptor', fixture.descriptorPath,
        '--snapshot', fixture.sourcePath, '--root', fixture.app);
    assert.equal(result.status, 2);
    assert.ok(result.json.diagnostics.some(item => item.code === 'app-artifact-path'));
});

test('CLI reads stage evidence and browser host bytes while retaining external dependency inventory', async t => {
    const directory = await scratch(t);
    const fixture = await buildFixture(directory, {stageEvidence: true});
    const args = ['verify', fixture.receiptPath, '--descriptor', fixture.descriptorPath,
        '--snapshot', fixture.sourcePath, '--root', fixture.app];
    const verified = invoke(...args);
    assert.equal(verified.status, 0, verified.stdout + verified.stderr);
    assert.deepEqual(verified.json.checkedFiles, ['app.map.json', 'app.wasm', 'bootstrap.js', 'run.json']);
    await writeFile(path.join(fixture.app, 'run.json'), '{"observed":0}');
    const tampered = invoke(...args);
    assert.equal(tampered.status, 2);
    assert.ok(tampered.json.diagnostics.some(item => item.path === 'run.json'));
});
