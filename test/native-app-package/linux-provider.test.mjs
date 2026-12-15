// SPDX-License-Identifier: BSD-3-Clause
// Runs the public NA-10 build path and the returned ELF. The dedicated native
// job supplies Linux x86-64, SDL2 headers, binutils and locked TypeScript.
import assert from 'node:assert/strict';
import {execFileSync, spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {after, before, test} from 'node:test';
import {mkdirSync, statSync} from 'node:fs';
import {chmod, cp, lstat, mkdir, mkdtemp, readFile, readdir, rename, rm, symlink, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {setTimeout as delay} from 'node:timers/promises';
import {createApplicationSnapshot} from '../../overlay/scratch-gui/src/lib/bw-app/source.js';
import {createApplicationDescriptor, validateBuildReceipt}
    from '../../overlay/scratch-gui/src/lib/bw-app/contract.js';
import {buildLinuxArcadeApplication, validateLinuxArcadeRequest} from '../../scripts/native-app-linux.mjs';
import {verifyArcadePackageDirectory} from '../../scripts/probes/arcade-linux-aot/package.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const provider = 'arcade-linux-x86_64-experimental';
const JSZip = createRequire(import.meta.url)('jszip');
const sha256 = value => createHash('sha256').update(value).digest('hex');
const clone = value => JSON.parse(JSON.stringify(value));
const json = filename => readFile(filename, 'utf8').then(JSON.parse);
const jsonFile = async (directory, name, value) => {
    const filename = join(directory, name);
    await writeFile(filename, JSON.stringify(value, null, 2) + '\n');
    return filename;
};
const document = code => ({version: 1, lang: 'javascript', selectedLang: 'javascript', code,
    revision: 7, runtime: 'javascript', target: 'arcade', generationOptions: {}, execution: null, projections: {}});
const config = () => ({app: {id: 'org.brickwright.provider-test', name: 'Authored Arcade – Grüße', version: '0.1.0'},
    sourceProfile: {id: 'arcade', version: 1}, execution: 'native-aot',
    target: {os: 'linux', arch: 'x86_64', format: 'elf', packageFormat: 'directory'},
    entryPoints: ['start'], requiredOperations: ['arcade.probe-v1'], optionalOperations: [],
    requiredLibraries: ['SDL2'], settings: {}});
const request = async (code, {documentFields = {}, descriptorFields = {}, files = {}} = {}) => {
    const {snapshot} = await createApplicationSnapshot({kind: 'authored',
        document: {...document(code), ...documentFields}, files});
    return {snapshot, descriptor: await createApplicationDescriptor({snapshot, ...config(), ...descriptorFields})};
};
const invoke = (...args) => {
    const result = spawnSync(process.execPath, ['bin/bwlite.mjs', 'app', ...args], {
        cwd: root, encoding: 'utf8', timeout: 60000, maxBuffer: 8 * 1024 * 1024
    });
    assert.ifError(result.error);
    let record;
    try { record = JSON.parse(result.stdout); } catch (error) {
        assert.fail(`Expected one JSON result: ${result.stdout}\n${result.stderr}\n${error.message}`);
    }
    return {...result, json: record};
};
const verifyCli = directory => invoke('verify', join(directory, 'receipt.json'),
    '--descriptor', join(directory, 'descriptor.json'), '--snapshot', join(directory, 'source.json'), '--root', directory);
const receiptFiles = async (receipt, directory) => {
    const entries = [...receipt.outputs, ...receipt.sourceMaps,
        ...receipt.dependencies.filter(item => item.path), ...Object.values(receipt.evidence)];
    const result = Object.create(null);
    for (const name of new Set(entries.map(entry => entry.path))) result[name] = await readFile(join(directory, name));
    return result;
};
const refused = async promise => assert.rejects(promise, error => {
    assert.ok(Array.isArray(error.diagnostics) && error.diagnostics.length, error.stack);
    assert.ok(error.diagnostics.every(item => typeof item.code === 'string' && typeof item.message === 'string'));
    return true;
});

let work, source, original, delivered, receipt, execution, archiveInput;

before(async () => {
    assert.equal(process.platform, 'linux', 'Native provider qualification requires Linux.');
    assert.equal(process.arch, 'x64', 'Only native x86-64 is qualified by this suite.');
    work = await mkdtemp(join(tmpdir(), 'brickwright-native-provider-'));
    source = '// Authored λ and ⚑ remain exact.\r\n' +
        (await readFile(join(root, 'scripts/probes/arcade-linux-aot/game.ts'), 'utf8')).replaceAll('\n', '\r\n');
    const saved = await json(join(root, 'test/fixtures/native-app/arcade-editor-document.json'));
    const authoring = join(work, 'authoring tree');
    await mkdir(authoring);
    const zip = await JSZip.loadAsync(await readFile(join(root, 'test/fixtures/native-app/arcade-editor-project.sb3')));
    const bundle = JSON.parse(await zip.file('brickwright/state.json').async('text'));
    bundle.state.code = {...saved, code: source, revision: 7};
    zip.file('brickwright/state.json', JSON.stringify(bundle));
    archiveInput = await zip.generateAsync({type: 'nodebuffer', compression: 'DEFLATE'});
    const archivePath = join(authoring, 'saved project.sb3');
    await writeFile(archivePath, archiveInput);
    const sourcePath = join(authoring, 'source.json');
    const snapped = invoke('snapshot', archivePath, '--kind', 'authored', '--out', sourcePath);
    assert.equal(snapped.status, 0, snapped.stdout + snapped.stderr);
    const snapshot = await json(sourcePath);
    assert.deepEqual(snapshot.origin.archive, {bytes: archiveInput.length, sha256: sha256(archiveInput)});
    original = {snapshot, descriptor: await createApplicationDescriptor({snapshot, ...config()})};
    const descriptorPath = await jsonFile(authoring, 'descriptor.json', original.descriptor);
    const output = join(work, 'build result');
    const result = invoke('build', sourcePath, '--descriptor', descriptorPath, '--provider', provider, '--out', output);
    assert.equal(result.status, 0, result.stdout + result.stderr);
    assert.equal(result.json.ok, true);
    assert.equal(resolve(result.json.output), output);
    delivered = join(work, 'relocated app with spaces');
    await rename(output, delivered);
    await rm(authoring, {recursive: true});
    receipt = await json(join(delivered, 'receipt.json'));
});

after(async () => {
    try {
        const destination = process.env.BW_NATIVE_PACKAGE_ARTIFACTS;
        if (destination && execution) {
            const verified = verifyCli(delivered);
            assert.equal(verified.status, 0, verified.stdout + verified.stderr);
            const output = join(resolve(destination), 'provider');
            await mkdir(resolve(destination), {recursive: true});
            await writeFile(join(resolve(destination), 'provider-input.sb3'), archiveInput);
            await cp(delivered, output, {recursive: true});
            await jsonFile(output, 'execution.json', execution);
            // Hosted artifact storage normalizes raw file modes. This outer
            // transport archive retains the executable and all shared records;
            // the receipt-bound application.tar.gz inside it remains unchanged.
            const archive = join(resolve(destination), 'provider-result.tar.gz');
            const env = Object.fromEntries(Object.entries(process.env).filter(([name]) =>
                !['TAR_OPTIONS', 'GZIP', 'POSIXLY_CORRECT'].includes(name) && !/^(?:LD_|DYLD_)/.test(name)));
            // gate-shapes-allow: declared GNU tar transports bytes; extracted members, executable mode and receipt are verified below, and tool failure throws.
            const tar = args => execFileSync('tar', args, {
                env, encoding: 'utf8', timeout: 30000, maxBuffer: 8 * 1024 * 1024
            });
            tar(['--sort=name', '--mtime=@0', '--owner=0', '--group=0', '--numeric-owner',
                '--format=ustar', '-czf', archive, '-C', resolve(destination), 'provider']);
            const members = tar(['-tzf', archive]).trim().split('\n');
            assert.ok(members.every(name => name.startsWith('provider/') && !name.includes('../')));
            assert.equal(new Set(members).size, members.length);
            assert.ok(members.includes('provider/arcade-app/arcade-probe'));
            assert.ok(members.includes('provider/execution.json'));
            const extracted = await mkdtemp(join(work, 'retained-artifact-'));
            tar(['-xzf', archive, '-C', extracted, '--no-same-owner']);
            const restored = join(extracted, 'provider');
            assert.equal((await lstat(join(restored, 'arcade-app/arcade-probe'))).mode & 0o777, 0o755);
            const transportVerified = verifyCli(restored);
            assert.equal(transportVerified.status, 0, transportVerified.stdout + transportVerified.stderr);
            assert.deepEqual(await json(join(restored, 'execution.json')), execution);
            await writeFile(join(resolve(destination), 'provider-result.sha256'),
                `${sha256(await readFile(archive))}  provider-result.tar.gz\n`);
        }
    } finally { if (work) await rm(work, {recursive: true, force: true}); }
});

function expectedFrame (x, y) {
    const frame = Buffer.alloc(160 * 120 * 3, 255);
    const colors = {'2': [255, 33, 33], '5': [255, 246, 9]};
    ['.22.', '2552', '2552', '.22.'].forEach((row, dy) => [...row].forEach((ink, dx) => {
        if (ink !== '.') frame.set(colors[ink], ((y - 2 + dy) * 160 + x - 2 + dx) * 3);
    }));
    return frame;
}

async function replay (directory, name, positions, pitch, samples) {
    const observed = join(work, name);
    await mkdir(observed);
    const result = execFileSync(join(directory, 'arcade-app/arcade-probe'), ['--probe', observed, 'right', 'a', 'left'], {
        cwd: observed, encoding: 'utf8', timeout: 10000,
        env: {PATH: '', SDL_VIDEODRIVER: 'dummy', SDL_AUDIODRIVER: 'dummy', LANG: 'C'}
    });
    const frames = result.trim().split('\n').map(line => JSON.parse(line));
    assert.deepEqual(frames.map(frame => [frame.x, frame.y, frame.tones]), positions);
    assert.equal(frames[2].pitch, pitch);
    assert.equal(frames[2].samples, samples);
    assert.equal(frames[2].queuedBytes, samples * 2);
    assert.equal(frames[2].peak, 4096);
    assert.ok(frames[2].crossings >= Math.floor(pitch * samples / 48000));
    assert.ok(frames[2].crossings <= Math.ceil(pitch * samples / 48000));
    const observations = [];
    for (const [index, [x, y]] of positions.entries()) {
        const pixels = await readFile(join(observed, `frame-${index}.rgb`));
        assert.deepEqual(pixels, expectedFrame(x, y),
            `Independent full-frame pixels after native input ${index}`);
        observations.push({...frames[index], rgbSha256: sha256(pixels)});
    }
    return observations;
}

test('public app build returns a relocated graphical ELF with source-bound shared contracts', async () => {
    assert.deepEqual(await json(join(delivered, 'source.json')), original.snapshot);
    assert.deepEqual(await json(join(delivered, 'descriptor.json')), original.descriptor);
    assert.equal(await readFile(join(delivered, 'arcade-app/source/game.ts'), 'utf8'), source);
    assert.equal((await lstat(join(delivered, 'arcade-app/arcade-probe'))).mode & 0o777, 0o755);
    const manifest = await verifyArcadePackageDirectory(join(delivered, 'arcade-app'));
    assert.equal(manifest.qualification.execution, 'not-run');
    assert.deepEqual(receipt.stages, {built: true, linked: true, executed: false, packaged: true, signed: false});
    assert.equal(receipt.execution, 'native-aot');
    assert.equal(receipt.source.revision, 7);
    assert.equal(receipt.source.snapshotSha256, original.snapshot.snapshotSha256);
    assert.ok(receipt.outputs.some(entry => entry.role === 'program' && entry.path === 'arcade-app/arcade-probe'));
    assert.ok(receipt.outputs.some(entry => entry.role === 'package' && entry.path === 'application.tar.gz'));
    assert.ok(receipt.dependencies.some(entry => entry.id === 'SDL2' && entry.system && entry.linkMode === 'dynamic'));
    assert.ok(receipt.sourceMaps.length > 0);
    assert.deepEqual(await validateBuildReceipt(receipt, {...original, files: await receiptFiles(receipt, delivered)}), []);
    const verified = verifyCli(delivered);
    assert.equal(verified.status, 0, verified.stdout + verified.stderr);
    assert.deepEqual(verified.json.diagnostics, []);
    const frames = await replay(delivered, 'original native observations',
        [[30, 60, 0], [38, 60, 0], [38, 52, 1], [30, 52, 1]], 440, 3840);
    execution = {schema: 'brickwright-app-linux-provider-execution-v1',
        provider: receipt.provider, descriptorSha256: original.descriptor.descriptorSha256,
        snapshotSha256: original.snapshot.snapshotSha256, sourceRevision: original.snapshot.source.revision,
        inputProject: {path: 'provider-input.sb3', ...original.snapshot.origin.archive},
        receiptSha256: receipt.receiptSha256, receiptFileSha256: sha256(await readFile(join(delivered, 'receipt.json'))),
        archive: {path: 'application.tar.gz', sha256: sha256(await readFile(join(delivered, 'application.tar.gz')))},
        program: {path: 'arcade-app/arcade-probe', sha256: sha256(await readFile(join(delivered, 'arcade-app/arcade-probe')))},
        platform: process.platform, architecture: process.arch, sourceAndBuildTreeUnavailable: true,
        pathContainsSpaces: delivered.includes(' '), developmentToolsOnPath: false,
        videoDriver: 'dummy', audioDriver: 'dummy', graphics: 'passed', input: 'passed',
        audioQueue: 'passed', cleanExit: 'passed', physicalDisplayAndAudio: 'not-tested', frames};
});

test('a pinned build changes native behavior for a new revision while later caller edits cannot replace the captured request', async () => {
    const changed = source.replace('cursor.x += 8', 'cursor.x += 13').replace('cursor.x += -8', 'cursor.x += -13')
        .replace('440, 80', '660, 45');
    const build = {provider: receipt.provider, locks: receipt.locks, hostAbi: receipt.hostAbi};
    const expected = await request(changed, {documentFields: {revision: 8}, descriptorFields: {build}});
    const mutable = clone(expected);
    const output = join(work, 'second result');
    const pending = buildLinuxArcadeApplication({...mutable, output});
    mutable.snapshot.source.code = 'pause(100)';
    mutable.snapshot.source.revision = 100;
    mutable.descriptor.target.arch = 'aarch64';
    const result = await pending;
    assert.equal(result.ok, true);
    assert.equal(resolve(result.output), output);
    const changedReceipt = await json(join(output, 'receipt.json'));
    assert.deepEqual(await json(join(output, 'source.json')), expected.snapshot);
    assert.deepEqual(await json(join(output, 'descriptor.json')), expected.descriptor);
    assert.equal(await readFile(join(output, 'arcade-app/source/game.ts'), 'utf8'), changed);
    assert.equal(changedReceipt.source.revision, 8);
    assert.deepEqual(changedReceipt.provider, build.provider);
    assert.deepEqual(changedReceipt.locks, build.locks);
    assert.equal(changedReceipt.hostAbi, build.hostAbi);
    assert.notEqual(changedReceipt.source.snapshotSha256, receipt.source.snapshotSha256);
    assert.notEqual(sha256(await readFile(join(output, 'application.tar.gz'))),
        sha256(await readFile(join(delivered, 'application.tar.gz'))));
    assert.equal(verifyCli(output).status, 0);
    await replay(output, 'changed native observations', [[30, 60, 0], [43, 60, 0], [43, 52, 1], [30, 52, 1]], 660, 2160);
});

test('a saved editor document builds through the public CLI without removing its generation preferences', async () => {
    // The source-only editor regression derives this exact saved record from
    // the real importer constructor and methods, then saves and reopens it.
    // Keep this native job independent of the full browser dependency tree.
    const saved = await json(join(root, 'test/fixtures/native-app/arcade-editor-document.json'));
    const edited = {...saved, revision: saved.revision + 1,
        code: saved.code.replace('cursor.x += 8', 'cursor.x += 13').replace('cursor.x += -8', 'cursor.x += -13')
            .replace('440, 80', '660, 45'), projections: {}};
    const preferences = {...saved, generationOptions: {...saved.generationOptions, basicLineNumbers: true}};
    const records = [];
    for (const [index, document] of [saved, preferences, edited].entries()) {
        const authoring = join(work, `saved editor input ${index}`);
        await mkdir(authoring);
        const documentPath = await jsonFile(authoring, 'document.json', document);
        const sourcePath = join(authoring, 'source.json');
        const profilePath = await jsonFile(authoring, 'profile.json', config());
        const descriptorPath = join(authoring, 'descriptor.json');
        const snapped = invoke('snapshot', documentPath, '--kind', 'authored', '--out', sourcePath);
        assert.equal(snapped.status, 0, snapped.stdout + snapped.stderr);
        const described = invoke('describe', sourcePath, '--config', profilePath, '--out', descriptorPath);
        assert.equal(described.status, 0, described.stdout + described.stderr);
        const expectedSource = await json(sourcePath);
        const expectedDescriptor = await json(descriptorPath);
        const output = join(work, `saved editor build ${index}`);
        const built = invoke('build', sourcePath, '--descriptor', descriptorPath, '--provider', provider, '--out', output);
        assert.equal(built.status, 0, built.stdout + built.stderr);
        const relocated = join(work, `saved editor relocated ${index}`);
        await rename(output, relocated);
        await rm(authoring, {recursive: true});

        const retained = await json(join(relocated, 'source.json'));
        assert.deepEqual(retained, expectedSource);
        assert.deepEqual(retained.source.generationOptions, document.generationOptions);
        assert.equal(retained.source.code, document.code);
        assert.equal(retained.source.revision, document.revision);
        assert.deepEqual(await json(join(relocated, 'descriptor.json')), expectedDescriptor);
        assert.equal(await readFile(join(relocated, 'arcade-app/source/game.ts'), 'utf8'), document.code);
        const actualReceipt = await json(join(relocated, 'receipt.json'));
        const map = await json(join(relocated, 'source-map.json'));
        assert.equal(actualReceipt.source.snapshotSha256, retained.snapshotSha256);
        assert.equal(actualReceipt.source.revision, document.revision);
        assert.equal(actualReceipt.descriptorSha256, expectedDescriptor.descriptorSha256);
        assert.equal(map.snapshotSha256, retained.snapshotSha256);
        assert.equal(map.sourceRevision, document.revision);
        const verified = verifyCli(relocated);
        assert.equal(verified.status, 0, verified.stdout + verified.stderr);
        const changed = index === 2;
        const frames = await replay(relocated, `saved editor observations ${index}`, changed ?
            [[30, 60, 0], [43, 60, 0], [43, 52, 1], [30, 52, 1]] :
            [[30, 60, 0], [38, 60, 0], [38, 52, 1], [30, 52, 1]], changed ? 660 : 440, changed ? 2160 : 3840);
        records.push({source: retained, receipt: actualReceipt, frames,
            programSha256: sha256(await readFile(join(relocated, 'arcade-app/arcade-probe')))});
    }
    assert.notEqual(records[0].source.snapshotSha256, records[1].source.snapshotSha256);
    assert.notEqual(records[0].receipt.receiptSha256, records[1].receipt.receiptSha256);
    assert.equal(records[0].programSha256, records[1].programSha256,
        'A BASIC view preference stays in the source identity without changing authored Arcade execution.');
    assert.deepEqual(records[0].frames, records[1].frames);
    assert.notEqual(records[0].source.snapshotSha256, records[2].source.snapshotSha256);
    assert.notEqual(records[0].programSha256, records[2].programSha256);
});

test('saved SB3 context changes retain program behavior while authored edits change the delivered ELF', async () => {
    const fixture = await readFile(join(root, 'test/fixtures/native-app/arcade-editor-project.sb3'));
    const observations = [];
    for (let index = 0; index < 3; index++) {
        const zip = await JSZip.loadAsync(fixture);
        const bundle = JSON.parse(await zip.file('brickwright/state.json').async('text'));
        if (index === 1) {
            const graph = JSON.parse(await zip.file('project.json').async('text'));
            const name = graph.targets[0].costumes[0].md5ext;
            zip.file(name, (await zip.file(name).async('text')) + '\n<!-- unrelated saved Stage context -->');
        }
        if (index === 2) {
            bundle.state.code.code = bundle.state.code.code.replace('cursor.x += 8', 'cursor.x += 13')
                .replace('cursor.x += -8', 'cursor.x += -13').replace('440, 80', '660, 45');
            bundle.state.code.revision++;
            zip.file('brickwright/state.json', JSON.stringify(bundle));
        }
        const input = index === 0 ? fixture : await zip.generateAsync({type: 'nodebuffer', compression: 'DEFLATE'});
        const authoring = join(work, `SB3 authoring ${index}`);
        await mkdir(authoring);
        const inputPath = join(authoring, 'project.sb3'), sourcePath = join(authoring, 'source.json');
        const descriptorPath = join(authoring, 'descriptor.json');
        await writeFile(inputPath, input);
        const profilePath = await jsonFile(authoring, 'profile.json', config());
        const snapped = invoke('snapshot', inputPath, '--kind', 'authored', '--out', sourcePath);
        assert.equal(snapped.status, 0, snapped.stdout + snapped.stderr);
        const described = invoke('describe', sourcePath, '--config', profilePath, '--out', descriptorPath);
        assert.equal(described.status, 0, described.stdout + described.stderr);
        const snapshot = await json(sourcePath);
        assert.deepEqual(snapshot.origin.archive, {bytes: input.length, sha256: sha256(input)});
        assert.equal(snapshot.source.code, bundle.state.code.code);
        assert.deepEqual(snapshot.entries, []);
        const output = join(work, `SB3 build ${index}`);
        const built = invoke('build', sourcePath, '--descriptor', descriptorPath, '--provider', provider, '--out', output);
        assert.equal(built.status, 0, built.stdout + built.stderr);
        const relocated = join(work, `SB3 relocated ${index}`);
        await rename(output, relocated);
        await rm(authoring, {recursive: true});
        const verified = verifyCli(relocated);
        assert.equal(verified.status, 0, verified.stdout + verified.stderr);
        assert.deepEqual(await json(join(relocated, 'source.json')), snapshot);
        const actualReceipt = await json(join(relocated, 'receipt.json'));
        assert.equal(actualReceipt.source.snapshotSha256, snapshot.snapshotSha256);
        const changed = index === 2;
        const frames = await replay(relocated, `SB3 native observations ${index}`, changed ?
            [[30, 60, 0], [43, 60, 0], [43, 52, 1], [30, 52, 1]] :
            [[30, 60, 0], [38, 60, 0], [38, 52, 1], [30, 52, 1]], changed ? 660 : 440, changed ? 2160 : 3840);
        observations.push({snapshot, receipt: actualReceipt, frames,
            program: sha256(await readFile(join(relocated, 'arcade-app/arcade-probe')))});
    }
    assert.equal(observations[0].snapshot.sourceSha256, observations[1].snapshot.sourceSha256);
    assert.notEqual(observations[0].snapshot.snapshotSha256, observations[1].snapshot.snapshotSha256);
    assert.notEqual(observations[0].receipt.receiptSha256, observations[1].receipt.receiptSha256);
    assert.equal(observations[0].program, observations[1].program);
    assert.deepEqual(observations[0].frames, observations[1].frames);
    assert.notEqual(observations[0].snapshot.sourceSha256, observations[2].snapshot.sourceSha256);
    assert.notEqual(observations[0].program, observations[2].program);
});

test('an actual SDK lock mismatch refuses the compiled result and removes unpublished output', async () => {
    const build = clone({provider: receipt.provider, locks: receipt.locks, hostAbi: receipt.hostAbi});
    build.locks.sdk.sha256 = build.locks.sdk.sha256 === '0'.repeat(64) ? '1'.repeat(64) : '0'.repeat(64);
    const pinned = await request(source, {descriptorFields: {build}});
    const output = join(work, 'wrong SDK lock result');
    const before = (await readdir(work)).sort();
    let compiled = false;
    await assert.rejects(buildLinuxArcadeApplication({...pinned, output, onProgress: event => {
        if (event.phase === 'verifying') compiled = true;
    }}), error => {
        assert.ok(error.diagnostics?.some(item => item.code === 'build-identity-mismatch'), error.stack);
        return true;
    });
    assert.equal(compiled, true, 'The fixture must compare a real completed build against its requested SDK lock.');
    await assert.rejects(lstat(output), {code: 'ENOENT'});
    assert.deepEqual((await readdir(work)).sort(), before);
});

test('statement source maps retain authored CRLF lines and exact source and generated identities', async () => {
    const map = await json(join(delivered, 'source-map.json'));
    const generated = await readFile(join(delivered, 'arcade-app/generated/game.c'));
    assert.equal(map.schema, 'brickwright-app-statement-map-v1');
    assert.equal(map.scope, 'statement-anchors');
    assert.equal(map.sourcePath, 'arcade-app/source/game.ts');
    assert.equal(map.generatedPath, 'arcade-app/generated/game.c');
    assert.equal(map.sourceSha256, original.snapshot.sourceSha256);
    assert.equal(map.snapshotSha256, original.snapshot.snapshotSha256);
    assert.equal(map.sourceRevision, 7);
    assert.equal(map.sourceUtf8Sha256, sha256(Buffer.from(source, 'utf8')));
    assert.equal(map.generatedSha256, sha256(generated));
    const sourceLines = source.split(/\r?\n/);
    const generatedLines = generated.toString('utf8').split('\n');
    const moveLine = sourceLines.findIndex(line => line.includes('cursor.x += 8')) + 1;
    const mapping = map.mappings.find(item => item.sourceLine === moveLine &&
        generatedLines[item.generatedLine - 1]?.includes('game_move(0, 8, 0)'));
    assert.ok(mapping, 'The independently located movement statement must point to its generated C operation.');
    assert.ok(map.mappings.every(item => Number.isSafeInteger(item.sourceLine) && item.sourceLine > 0 &&
        item.sourceLine <= sourceLines.length && Number.isSafeInteger(item.generatedLine) && item.generatedLine > 0 &&
        item.generatedLine <= generatedLines.length));
});

test('the provider refuses other source ownership, execution routes, assets and unimplemented request settings', async () => {
    assert.deepEqual(await validateLinuxArcadeRequest(original.snapshot, original.descriptor), []);
    const rejected = [
        {documentFields: {target: null}},
        {documentFields: {runtime: 'console'}},
        {documentFields: {lang: 'pseudocode', selectedLang: 'pseudocode', code: 'WHEN FLAG CLICKED\n  SAY 42\n', runtime: null}},
        {documentFields: {execution: 'owned-console-v1'}},
        {documentFields: {generationOptions: {optimize: 'size'}}},
        {documentFields: {code: source + '\ud800'}},
        {files: {'unused.png': Uint8Array.of(1, 2, 3)}},
        {descriptorFields: {requiredOperations: ['arcade.probe-v1', 'arcade.unimplemented-operation']}},
        {descriptorFields: {requiredLibraries: ['SDL3']}},
        {descriptorFields: {entryPoints: ['ignored-custom-entry']}},
        {descriptorFields: {settings: {ignoredWidth: 320}}},
        {descriptorFields: {target: {...config().target, arch: 'aarch64'}}},
        {descriptorFields: {target: {...config().target, environment: 'device'}}},
        {descriptorFields: {target: {...config().target, packageFormat: 'zip'}}},
        {descriptorFields: {sourceProfile: {id: 'scratch-stage', version: 1}}}
    ];
    for (const variant of rejected) {
        const candidate = await request(source, variant);
        const diagnostics = await validateLinuxArcadeRequest(candidate.snapshot, candidate.descriptor);
        assert.ok(diagnostics.length, `Unexpectedly admitted ${JSON.stringify(variant)}`);
    }
    const {snapshot} = await createApplicationSnapshot({kind: 'blocks', project: {
        targets: [{isStage: true, name: 'Stage', blocks: {}, costumes: [], sounds: [], variables: {}, lists: {}, broadcasts: {}}],
        extensions: [], monitors: [], meta: {}
    }});
    const descriptor = await createApplicationDescriptor({snapshot, ...config()});
    assert.ok((await validateLinuxArcadeRequest(snapshot, descriptor)).length);
    const revised = await request(source, {documentFields: {revision: 8}});
    const stale = await validateLinuxArcadeRequest(revised.snapshot, original.descriptor);
    assert.ok(stale.some(item => /source|snapshot|revision/.test(item.code)), JSON.stringify(stale));
});

test('CLI refuses an implicit or unknown provider and keeps source and destination bytes', async () => {
    const sourcePath = await jsonFile(work, 'cli-source.json', original.snapshot);
    const descriptorPath = await jsonFile(work, 'cli-descriptor.json', original.descriptor);
    const sourceBytes = await readFile(sourcePath);
    const existing = join(work, 'kept-result');
    await mkdir(existing);
    await writeFile(join(existing, 'mine.txt'), 'original owner data');
    for (const flags of [[], ['--provider', 'another-provider'], ['--provider', provider]]) {
        const result = invoke('build', sourcePath, '--descriptor', descriptorPath, '--out', existing, ...flags);
        assert.equal(result.status, 2, result.stdout);
        assert.equal(result.json.ok, false);
        assert.ok(result.json.diagnostics.length);
        assert.equal(await readFile(join(existing, 'mine.txt'), 'utf8'), 'original owner data');
        assert.deepEqual(await readFile(sourcePath), sourceBytes);
    }
});

test('unsupported authored code is located and a refused build leaves no output or staging directory', async () => {
    const unsupported = await request(source.replace('cursor.x += 8', 'control.pauseUntil(() => true)'));
    const output = join(work, 'unsupported result');
    const before = (await readdir(work)).sort();
    await assert.rejects(buildLinuxArcadeApplication({...unsupported, output}), error => {
        const diagnostics = error.diagnostics;
        assert.ok(Array.isArray(diagnostics) && diagnostics.length, error.stack);
        assert.match(diagnostics.map(item => item.message).join('\n'), /outside|callback can move/i);
        assert.ok(diagnostics.some(item => (item.line === 13 && item.column === 5) || /:13:5\b/.test(item.message)),
            'The refusal must retain the authored line and column.');
        return true;
    });
    await assert.rejects(lstat(output), {code: 'ENOENT'});
    assert.deepEqual((await readdir(work)).sort(), before);
});

test('a publisher arriving after compilation keeps its empty directory and the losing build removes its stage', async () => {
    const output = join(work, 'competing result');
    const before = (await readdir(work)).sort();
    let competed;
    await refused(buildLinuxArcadeApplication({...original, output, onProgress: event => {
        if (event.phase !== 'publishing') return;
        mkdirSync(output, {mode: 0o700});
        competed = statSync(output);
    }}));
    assert.ok(competed, 'The fixture must contend at publication, after compilation completes.');
    assert.deepEqual(await readdir(output), []);
    const preserved = await lstat(output);
    assert.equal(preserved.ino, competed.ino, 'An atomic rename must not replace the competing empty directory.');
    assert.equal(preserved.dev, competed.dev);
    assert.equal(preserved.mode & 0o777, 0o700);
    assert.deepEqual((await readdir(work)).filter(name => name !== 'competing result').sort(), before);
});

test('changed executable, archive, map and source identities cannot pass the public receipt verifier', async () => {
    for (const name of ['arcade-app/arcade-probe', 'application.tar.gz', receipt.sourceMaps[0].path]) {
        const filename = join(delivered, name);
        const originalBytes = await readFile(filename);
        try {
            const altered = Buffer.from(originalBytes);
            altered[altered.length - 1] ^= 1;
            await writeFile(filename, altered);
            const result = verifyCli(delivered);
            assert.equal(result.status, 2, `Changed ${name} was accepted: ${result.stdout}`);
            assert.ok(result.json.diagnostics.some(item => /digest|artifact/.test(item.code)));
        } finally { await writeFile(filename, originalBytes); }
    }
    const sourcePath = join(delivered, 'source.json');
    const sourceBytes = await readFile(sourcePath);
    try {
        const revised = await request(source, {documentFields: {revision: 8}});
        await jsonFile(delivered, 'source.json', revised.snapshot);
        const result = verifyCli(delivered);
        assert.equal(result.status, 2);
        assert.ok(result.json.diagnostics.some(item => /source|snapshot/.test(item.code)));
    } finally { await writeFile(sourcePath, sourceBytes); }
    const restored = verifyCli(delivered);
    assert.equal(restored.status, 0, restored.stdout + restored.stderr);
});

test('public verification detects lost executable permission without changing the compiled program or receipt', async () => {
    const program = join(delivered, 'arcade-app/arcade-probe');
    const before = {
        program: sha256(await readFile(program)),
        receipt: sha256(await readFile(join(delivered, 'receipt.json'))),
        archive: sha256(await readFile(join(delivered, 'application.tar.gz')))
    };
    try {
        for (const mode of [0o644, 0o645]) {
            await chmod(program, mode);
            const result = verifyCli(delivered);
            assert.equal(result.status, 2, result.stdout + result.stderr);
            assert.deepEqual(result.json.diagnostics.map(item => [item.code, item.path]), [
                ['app-artifact-mode', 'arcade-app/arcade-probe']
            ]);
            assert.deepEqual(result.json.executablePermissions, [{path: 'arcade-app/arcade-probe',
                requirement: 'owner-execute', status: 'checked', mode: mode.toString(8).padStart(4, '0'), passed: false}]);
            assert.equal(sha256(await readFile(program)), before.program);
        }
    } finally { await chmod(program, 0o755); }
    const repaired = verifyCli(delivered);
    assert.equal(repaired.status, 0, repaired.stdout + repaired.stderr);
    assert.deepEqual(repaired.json.executablePermissions, [{path: 'arcade-app/arcade-probe',
        requirement: 'owner-execute', status: 'checked', mode: '0755', passed: true}]);
    assert.equal(sha256(await readFile(program)), before.program);
    assert.equal(sha256(await readFile(join(delivered, 'receipt.json'))), before.receipt);
    assert.equal(sha256(await readFile(join(delivered, 'application.tar.gz'))), before.archive);
    await replay(delivered, 'repaired executable permission observations',
        [[30, 60, 0], [38, 60, 0], [38, 52, 1], [30, 52, 1]], 440, 3840);
});

function refuseDesktop (directory, output, code) {
    const result = invoke('desktop', directory, '--out', output);
    assert.equal(result.status, 2, result.stdout + result.stderr);
    assert.equal(result.json.ok, false);
    assert.ok(result.json.diagnostics.some(item => item.code === code), result.stdout);
}

test('desktop CLI launches the exact relocated ELF via GIO with quoted metacharacters and no extra arguments', async () => {
    const relocated = join(work, 'Arcade "quoted" $cash `tick` back\\slash');
    const output = join(work, 'desktop launchers');
    await mkdir(output);
    await cp(delivered, relocated, {recursive: true});
    const program = join(relocated, 'arcade-app/arcade-probe');
    const launcher = join(output, `${original.descriptor.app.id}.desktop`);
    const originalFiles = await receiptFiles(receipt, relocated);
    const receiptBytes = await readFile(join(relocated, 'receipt.json'));
    const result = invoke('desktop', relocated, '--out', output);
    assert.equal(result.status, 0, result.stdout + result.stderr);
    const contents = await readFile(launcher, 'utf8');
    assert.deepEqual(result.json, {ok: true, output: launcher, program,
        receiptSha256: receipt.receiptSha256, sha256: sha256(contents)});
    assert.deepEqual(await readdir(output), [`${original.descriptor.app.id}.desktop`]);
    assert.match(contents, /^\[Desktop Entry\]\n/);
    for (const line of ['Type=Application', `Name=${original.descriptor.app.name}`, 'Terminal=false', 'Categories=Game;']) {
        assert.ok(contents.split('\n').includes(line), contents);
    }
    // Exec must directly name this file as one quoted argument. Validation
    // and GIO's actual argv below catch incorrect key-value/argument escaping.
    assert.match(contents, /^Exec="\/(?:[^"\\\n]|\\\\["$`]|\\\\\\\\)*"$/m);
    // gate-shapes-allow: desktop-file-utils is an explicit native-workflow dependency; validation must succeed before the independent GIO execution below.
    execFileSync('desktop-file-validate', [launcher], {timeout: 5000});
    // gate-shapes-allow: the workflow installs Python/GLib; the owned probe verifies the child's /proc executable and exact argv against the relocated ELF.
    const launch = execFileSync('python3', [join(root, 'test/native-app-package/desktop-launch.py'), launcher, program], {
        cwd: output, encoding: 'utf8', timeout: 12000,
        env: {PATH: process.env.PATH, SDL_VIDEODRIVER: 'dummy', SDL_AUDIODRIVER: 'dummy', LANG: 'C.UTF-8'}
    });
    assert.deepEqual(JSON.parse(launch), {name: original.descriptor.app.name, program, argc: 1});
    assert.deepEqual(await receiptFiles(receipt, relocated), originalFiles, 'Launcher creation must not change application bytes.');
    assert.deepEqual(await readFile(join(relocated, 'receipt.json')), receiptBytes);
    assert.equal(verifyCli(relocated).status, 0);
    await writeFile(launcher, 'existing launcher content');
    refuseDesktop(relocated, output, 'app-output-exists');
    assert.equal(await readFile(launcher, 'utf8'), 'existing launcher content');
    assert.deepEqual(await readdir(output), [`${original.descriptor.app.id}.desktop`]);
});

test('desktop CLI refuses contained output, symlink aliases and unsupported executable paths without publishing', async () => {
    const output = join(work, 'refused launchers');
    const inside = join(delivered, 'arcade-app');
    const alias = join(work, 'inside via alias');
    await mkdir(output);
    await symlink(inside, alias);
    const before = await readdir(inside);
    for (const directory of [delivered, inside, alias, join(work, 'missing directory'), join(delivered, 'receipt.json')]) {
        refuseDesktop(delivered, directory, 'app-desktop-output');
    }
    assert.deepEqual(await readdir(inside), before);
    await assert.rejects(lstat(join(delivered, `${original.descriptor.app.id}.desktop`)), {code: 'ENOENT'});
    let moved = join(work, 'path fixture');
    await cp(delivered, moved, {recursive: true});
    for (const name of ['equals=sign', 'percent%f', 'line\nbreak', 'non-ASCII λ']) {
        const candidate = join(work, name);
        await rename(moved, candidate);
        moved = candidate;
        refuseDesktop(moved, output, 'app-desktop-path');
    }
    assert.deepEqual(await readdir(output), []);
});

test('desktop CLI refuses receipt or program damage and restored bytes without owner execute permission', async () => {
    const directory = join(work, 'damaged application');
    const output = join(work, 'damaged app launchers');
    await cp(delivered, directory, {recursive: true});
    await mkdir(output);
    const program = join(directory, 'arcade-app/arcade-probe');
    const bytes = await readFile(program);
    const stale = clone(receipt);
    stale.receiptSha256 = stale.receiptSha256 === '0'.repeat(64) ? '1'.repeat(64) : '0'.repeat(64);
    await jsonFile(directory, 'receipt.json', stale);
    refuseDesktop(directory, output, 'receipt-digest');
    await jsonFile(directory, 'receipt.json', receipt);
    const damaged = Buffer.from(bytes);
    damaged[damaged.length - 1] ^= 1;
    await writeFile(program, damaged);
    refuseDesktop(directory, output, 'artifact-digest');
    await writeFile(program, bytes);
    await chmod(program, 0o644);
    refuseDesktop(directory, output, 'app-artifact-mode');
    assert.deepEqual(await readdir(output), []);
    await chmod(program, 0o755);
    const repaired = invoke('desktop', directory, '--out', output);
    assert.equal(repaired.status, 0, repaired.stdout);
    assert.equal(repaired.json.receiptSha256, receipt.receiptSha256);
});

test('desktop CLI rejects invalid launcher identities even when the compiled application and its receipt verify', async () => {
    const output = join(work, 'invalid identity launchers');
    await mkdir(output);
    for (const [index, fields] of [{id: 'undotted'}, {name: 'Game\x7fLabel'}, {name: ' Game name '}].entries()) {
        const app = {...config().app, ...fields};
        const candidate = await request(source, {descriptorFields: {app}});
        const directory = join(work, `identity-app-${index}`);
        await buildLinuxArcadeApplication({...candidate, output: directory});
        const verified = verifyCli(directory);
        assert.equal(verified.status, 0, verified.stdout);
        refuseDesktop(directory, output, 'app-desktop-identity');
        assert.deepEqual(await readdir(output), []);
    }
});

test('a pre-aborted build refuses without changing the filesystem', async () => {
    const abort = new AbortController();
    abort.abort();
    const output = join(work, 'aborted result');
    const before = (await readdir(work)).sort();
    await refused(buildLinuxArcadeApplication({...original, output, signal: abort.signal}));
    await assert.rejects(lstat(output), {code: 'ENOENT'});
    assert.deepEqual((await readdir(work)).sort(), before);
});

test('cancellation stops a live compiler and removes its unpublished application', {timeout: 15000}, async () => {
    const slowCompiler = join(work, 'waiting-compiler.cjs');
    const pidFile = join(work, 'compiler.pid');
    await writeFile(slowCompiler, `#!${process.execPath}\n` +
        `require('node:fs').writeFileSync(${JSON.stringify(pidFile)}, String(process.pid));\nsetInterval(() => {}, 1000);\n`);
    await chmod(slowCompiler, 0o755);
    const previous = process.env.BW_ARCADE_PROBE_CC;
    const output = join(work, 'cancelled in progress');
    const abort = new AbortController();
    let pid;
    let outcome;
    const before = (await readdir(work)).sort();
    try {
        process.env.BW_ARCADE_PROBE_CC = slowCompiler;
        const pending = buildLinuxArcadeApplication({...original, output, signal: abort.signal})
            .then(value => ({value}), error => ({error}));
        const deadline = Date.now() + 5000;
        while (!pid && Date.now() < deadline) {
            try { pid = Number(await readFile(pidFile, 'utf8')); } catch (error) {
                if (error.code !== 'ENOENT') throw error;
                await delay(20);
            }
        }
        assert.ok(Number.isInteger(pid) && pid > 0, 'The compiler did not reach its live subprocess.');
        abort.abort();
        outcome = await Promise.race([pending, delay(5000, {timeout: true}, {ref: false})]);
        assert.ok(outcome.error, `Cancellation must reject promptly: ${JSON.stringify(outcome)}`);
        assert.ok(outcome.error.diagnostics?.some(item => /cancel|abort/i.test(item.code + item.message)), outcome.error.stack);
        await assert.rejects(lstat(output), {code: 'ENOENT'});
        assert.deepEqual((await readdir(work)).filter(name => name !== 'compiler.pid').sort(), before);
        let alive = true;
        for (let attempt = 0; alive && attempt < 50; attempt++) {
            try {
                process.kill(pid, 0);
                // A terminated grandchild may briefly await its new parent's
                // reap after the build process group is killed. It cannot run.
                const state = (await readFile(`/proc/${pid}/stat`, 'utf8')).split(') ').at(-1).split(' ')[0];
                alive = state !== 'Z';
                if (alive) await delay(20);
            } catch (error) {
                if (!['ESRCH', 'ENOENT'].includes(error.code)) throw error;
                alive = false;
            }
        }
        assert.equal(alive, false, 'The compiler subprocess survived cancellation.');
    } finally {
        abort.abort();
        if (previous === undefined) delete process.env.BW_ARCADE_PROBE_CC;
        else process.env.BW_ARCADE_PROBE_CC = previous;
        if (pid) { try { process.kill(pid, 'SIGKILL'); } catch (error) { if (error.code !== 'ESRCH') throw error; } }
    }
});
