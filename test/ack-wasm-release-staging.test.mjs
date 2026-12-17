// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {appendFile, copyFile, mkdir, mkdtemp, readFile, readdir, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import JSZip from 'jszip';
import {extractAckRelease} from '../scripts/package-ack-wasm.mjs';

const revision = 'a'.repeat(40);
const digest = bytes => createHash('sha256').update(bytes).digest('hex');

async function releaseFixture (t, {zipEntry = 'worker.mjs', receiptRevision = revision,
    alteredPayload = false, externalEm, pascalDebug = false} = {}) {
    const directory = await mkdtemp(join(tmpdir(), 'ack-release-fixture-'));
    t.after(() => rm(directory, {recursive: true, force: true}));
    const release = join(directory, 'release');
    await mkdir(release);
    const script = new URL('../scripts/package-ack-wasm.mjs', import.meta.url);
    const app = join(directory, 'overlay/scratch-gui');
    const bundle = join(app, 'static/ack-wasm-cpm');
    const profile = join(app, 'src/lib/bw-lang/ack-packaged-profiles.js');
    const source = {revision, dirty: false, repository: 'https://github.com/CrispStrobe/ack'};
    const payload = 'test worker';
    const manifest = {source, files: [{path: 'worker.mjs', bytes: payload.length, sha256: digest(payload)}],
        capabilities: {targets: ['cpm', 'em22', 'msdos86'], languages: ['c'], externalEm, targetDetails: {
            em22: {languages: ['c']},
            msdos86: {languages: ['c'], label: 'DOS 8086', extension: '.com', maxArtifactBytes: 65280},
            cpm: {languages: ['c'], label: 'CP/M (Intel 8080)', extension: '.com', maxArtifactBytes: 65536}
        }}};
    if (pascalDebug) {
        manifest.stages = {'/ack/lib/ack/em_decode': {}};
        manifest.capabilities.languages.push('pascal');
        manifest.capabilities.targets.push('em44');
        manifest.capabilities.targetDetails.em44 = {languages: ['pascal']};
        manifest.files.push({path: 'pascal-debug-map.mjs', bytes: payload.length, sha256: digest(payload)});
    }
    const manifestText = JSON.stringify(manifest);
    await writeFile(join(release, 'manifest.json'), manifestText);
    // Built in-process: the fixture should not depend on an interpreter from PATH.
    const zip = new JSZip();
    zip.file('manifest.json', manifestText);
    zip.file(zipEntry, alteredPayload ? 'bad worker!' : payload, {createFolders: false});
    if (pascalDebug) zip.file('pascal-debug-map.mjs', payload);
    await writeFile(join(release, 'ack-wasm.zip'), await zip.generateAsync({type: 'nodebuffer'}));
    const archive = await readFile(join(release, 'ack-wasm.zip'));
    const receipt = JSON.stringify({source: {...source, revision: receiptRevision},
        manifestSha256: digest(manifestText), archive: {size: archive.length, bytes: archive.length, sha256: digest(archive)}});
    await writeFile(join(release, 'build-receipt.json'), receipt);
    await writeFile(join(release, 'SHA256SUMS'), `${digest(archive)}  ack-wasm.zip\n` +
        `${digest(manifestText)}  manifest.json\n${digest(receipt)}  build-receipt.json\n`);
    await mkdir(bundle, {recursive: true});
    await mkdir(join(app, 'src/lib/bw-lang'), {recursive: true});
    await mkdir(join(directory, 'scripts'));
    await copyFile(script, join(directory, 'scripts/package-ack-wasm.mjs'));
    await writeFile(join(bundle, 'previous.txt'), 'previous');
    const stage = () => spawnSync(process.execPath, [join(directory, 'scripts/package-ack-wasm.mjs'),
        '--stage-release', release, revision], {encoding: 'utf8'});
    return {directory, release, bundle, profile, manifest, payload, stage};
}

test('an intact ACK release installs its package and updates the generated profiles together', async t => {
    const {bundle, profile, payload, stage} = await releaseFixture(t);
    const result = stage();
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual((await readdir(bundle)).sort(), ['manifest.json', 'worker.mjs']);
    assert.equal(await readFile(join(bundle, 'worker.mjs'), 'utf8'), payload);
    const profiles = await readFile(profile, 'utf8');
    assert.ok(profiles.includes(`export const ackWasmRevision = "${revision}";`));
    assert.match(profiles, /ackWasmHasPascalDebug = false/);
    assert.match(profiles, /"cpm":\["c"\]/);
    assert.ok(profiles.includes('"cpm":{"label":"CP/M (Intel 8080)","extension":".com","maxBytes":65536}'));
    assert.match(profiles, /ackWasmExternalEm22Targets = Object.freeze\(\[\]\)/);
});

test('release staging enables Pascal inspection for an EM44 package with the decoder and replay helper', async t => {
    const {profile, stage} = await releaseFixture(t, {pascalDebug: true});
    const result = stage();
    assert.equal(result.status, 0, result.stderr);
    assert.match(await readFile(profile, 'utf8'), /ackWasmHasPascalDebug = true/);
});

test('release staging verifies the optional Pascal receipts without installing them', async t => {
    const {release, bundle, stage} = await releaseFixture(t);
    const receipts = ['pascal-em44.json', 'pascal-provider.json'];
    const content = '{}\n';
    for (const name of receipts) {
        await writeFile(join(release, name), content);
        await appendFile(join(release, 'SHA256SUMS'), `${digest(content)}  ${name}\n`);
    }
    const result = stage();
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual((await readdir(bundle)).sort(), ['manifest.json', 'worker.mjs']);

    await writeFile(join(release, receipts[1]), '{"changed":true}\n');
    const invalid = stage();
    assert.notEqual(invalid.status, 0);
    assert.match(invalid.stderr, /pascal-provider\.json/);
    assert.deepEqual((await readdir(bundle)).sort(), ['manifest.json', 'worker.mjs']);
});

test('release staging publishes the EM22 Code route from its per-model target declaration', async t => {
    const {profile, stage} = await releaseFixture(t, {
        externalEm: {models: {em22: {word: 2, pointer: 2, targets: ['em22', 'cpm', 'msdos86']}},
            runtimes: ['c'], targets: ['em22', 'cpm', 'msdos86']}
    });
    const result = stage();
    assert.equal(result.status, 0, result.stderr);
    const profiles = await readFile(profile, 'utf8');
    assert.match(profiles, /ackWasmExternalEm22Targets = Object.freeze\(\["em22","cpm","msdos86"\]\)/);
    assert.match(profiles, /ackWasmExternalEm44Targets = Object.freeze\(\[\]\)/);
});

test('release staging restores the previous package if profile publication fails', async t => {
    const {bundle, profile, stage} = await releaseFixture(t);
    await mkdir(profile);
    assert.notEqual(stage().status, 0);
    assert.deepEqual(await readdir(bundle), ['previous.txt']);
});

test('further checksummed release assets are allowed; a missing or repeated package file is not', async t => {
    const {directory, release} = await releaseFixture(t);
    const sums = await readFile(join(release, 'SHA256SUMS'), 'utf8');
    await writeFile(join(release, 'SHA256SUMS'), `${sums}${'0'.repeat(64)}  qualification-summary.json\n`);
    await extractAckRelease(release, revision, join(directory, 'extracted'));
    await writeFile(join(release, 'SHA256SUMS'), `${sums}${'0'.repeat(64)}  ../qualification-summary.json\n`);
    await assert.rejects(extractAckRelease(release, revision, join(directory, 'unsafe')), /Invalid ACK release asset name/);
    await writeFile(join(release, 'SHA256SUMS'), sums.split('\n').filter(line => !line.endsWith('build-receipt.json')).join('\n'));
    await assert.rejects(extractAckRelease(release, revision, join(directory, 'again')), /omit build-receipt\.json/);
    await writeFile(join(release, 'SHA256SUMS'), `${sums}${sums}`);
    await assert.rejects(extractAckRelease(release, revision, join(directory, 'twice')), /Duplicate/);
});

test('the release receipt must identify the same source as the package manifest', async t => {
    const {directory, release} = await releaseFixture(t, {receiptRevision: 'b'.repeat(40)});
    await assert.rejects(extractAckRelease(release, revision, join(directory, 'extracted')), /revision/);
});

test('an otherwise checksummed ZIP cannot extract an unexpected entry', async t => {
    const {directory, release} = await releaseFixture(t, {zipEntry: '../worker.mjs'});
    await assert.rejects(extractAckRelease(release, revision, join(directory, 'extracted')), /Unexpected ACK Wasm ZIP entries/);
    assert.equal((await readdir(directory)).includes('worker.mjs'), false);
});

test('the extracted payload must still match the per-file hash in the manifest', async t => {
    const {bundle, stage} = await releaseFixture(t, {alteredPayload: true});
    assert.notEqual(stage().status, 0);
    assert.deepEqual(await readdir(bundle), ['previous.txt']);
});

test('release staging can restore a missing package directory', async t => {
    const {bundle, profile, payload, stage} = await releaseFixture(t);
    await rm(bundle, {recursive: true});
    const result = stage();
    assert.equal(result.status, 0, result.stderr);
    assert.equal(await readFile(join(bundle, 'worker.mjs'), 'utf8'), payload);
    assert.match(await readFile(profile, 'utf8'), /"cpm":\["c"\]/);
});

test('profile publication failure leaves a previously absent package uninstalled', async t => {
    const {bundle, profile, stage} = await releaseFixture(t);
    await rm(bundle, {recursive: true});
    await mkdir(profile);
    const result = stage();
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /rename.*profiles.js.*ack-packaged-profiles.js/);
    await assert.rejects(readdir(bundle), {code: 'ENOENT'});
});
