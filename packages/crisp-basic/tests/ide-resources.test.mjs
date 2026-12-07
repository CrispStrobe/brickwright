// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync, spawnSync} from 'node:child_process';
import {chmod, lstat, mkdir, mkdtemp, readFile, readdir, rename, rm, symlink, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import test from 'node:test';
import {stageIDEResources, validateIDEResourceLock} from '../src/ide-resources.mjs';
import {nativePeFixture} from './fixtures/native-pe.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const digest = value => createHash('sha256').update(value).digest('hex');
async function fixture(t) {
    const directory = await mkdtemp(join(tmpdir(), 'crisp-ide-resource-test-'));
    t.after(() => rm(directory, {recursive: true, force: true}));
    const upstream = join(directory, 'upstream'), runtimePack = join(directory, 'runtime');
    await mkdir(upstream); await mkdir(join(runtimePack, 'notices'), {recursive: true});
    const resources = [
        {sourcePath: 'SDLIDE.bbc', path: 'examples/tools/SDLIDE.bbc', bytes: Buffer.from([8, 10, 0, 0xf1, 34, 120, 34, 13, 0, 255, 255])},
        {sourcePath: 'font.ttf', path: 'lib/font.ttf', bytes: Buffer.from('fixture font bytes; no font execution claim')}
    ];
    for (const file of resources) await writeFile(join(upstream, file.sourcePath), file.bytes);
    const git = args => execFileSync('git', ['-C', upstream, ...args], {encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe']});
    git(['init', '-q']); git(['add', '.']);
    git(['-c', 'user.name=IDE resource fixture', '-c', 'user.email=fixture@example.invalid', 'commit', '-qm', 'independent fixture inputs']);
    const commit = git(['rev-parse', 'HEAD']).trim(), binary = nativePeFixture();
    const files = [
        {path: 'bbcsdl.exe', bytes: binary, executable: true},
        {path: 'notices/BBCSDL-LICENSE.txt', bytes: Buffer.from('fixture runtime notice'), executable: false},
        {path: 'notices/dependencies.json', bytes: Buffer.from('{"linkage":"static"}\n'), executable: false}
    ];
    for (const file of files) {
        await writeFile(join(runtimePack, file.path), file.bytes);
        await chmod(join(runtimePack, file.path), file.executable ? 0o755 : 0o644);
    }
    await writeFile(join(runtimePack, 'launcher.exe'), binary); await chmod(join(runtimePack, 'launcher.exe'), 0o755);
    const receipt = {schemaVersion: 1, format: 'crispbasic-sdl-runtime', profile: 'bbcsdl-full-native',
        target: 'windows-x64', upstreamCommit: commit, linkage: 'static',
        launcher: {path: 'launcher.exe', sha256: digest(binary)},
        files: files.map(file => ({...file, bytes: file.bytes.length, sha256: digest(file.bytes)}))};
    const receiptBytes = JSON.stringify(receipt, null, 2) + '\n';
    await writeFile(join(runtimePack, 'runtime.json'), receiptBytes);
    const noticeText = 'Independent fixture font notice.\n';
    const lock = {schemaVersion: 1, format: 'crispbasic-sdlide-resources', profile: 'sdlide-development',
        bbcSDL: {repository: 'https://github.com/rtrussell/BBCSDL.git', commit},
        entryPoint: 'examples/tools/SDLIDE.bbc', scope: 'Independent fixture, not an actual IDE',
        files: resources.map(file => ({...file, bytes: file.bytes.length, sha256: digest(file.bytes)})),
        embeddedNotices: [{path: 'notices/ide/font-LICENSE.txt', sourcePath: 'font.ttf', sourceNameId: 13,
            encoding: 'utf-8', text: noticeText, bytes: Buffer.byteLength(noticeText), sha256: digest(noticeText)}],
        excludedFeatures: [{feature: 'all-real-ide-behavior', reason: 'Resource integrity fixture only'}]};
    const resourceLock = join(directory, 'resources.lock.json');
    const saveLock = () => writeFile(resourceLock, JSON.stringify(lock, null, 2) + '\n');
    await saveLock();
    return {directory, upstream, runtimePack, resourceLock, output: join(directory, 'relocated stage'),
        lock, receipt, receiptBytes, resources, binary, saveLock};
}
async function missing(path) { await assert.rejects(lstat(path), {code: 'ENOENT'}); }

test('checked-in IDE inventory pins both audited editors and carries real font notices', async () => {
    const lock = validateIDEResourceLock(JSON.parse(await readFile(join(root, 'ide/resources.lock.json'), 'utf8')));
    const audit = JSON.parse(await readFile(join(root, 'ide/upstream.lock.json'), 'utf8'));
    assert.equal(lock.bbcSDL.commit, audit.bbcSDL.commit);
    assert.equal(lock.entryPoint, audit.bbcSDL.files.find(file => file.name === 'SDLIDE').path);
    for (const audited of audit.bbcSDL.files) {
        const editor = lock.files.find(file => file.path === audited.path);
        assert.equal(editor?.sha256, audited.sha256, audited.name);
        assert.equal(editor?.bytes, audited.bytes, audited.name);
    }
    assert.equal(lock.files.length, 28); assert.equal(lock.embeddedNotices.length, 2);
    for (const source of ['lib/FreeSans.ttf', 'bbcsdl.bbc', 'examples/tools/compiler.bbc'])
        assert.ok(!lock.files.some(file => file.sourcePath === source), source + ' is not part of this bounded stage');
    const fontNotices = lock.embeddedNotices.map(notice => notice.text).join('\n');
    assert.match(fontNotices, /Bitstream Vera Fonts Copyright/); assert.match(fontNotices, /Arev Fonts Copyright/);
    assert.match(fontNotices, /DejaVu changes are in public domain/);
    assert.ok(lock.excludedFeatures.some(item => item.feature === 'complete-ide-distribution'));
});

test('IDE staging preserves runtime and locked Git bytes, records provenance, and supports relocation', async t => {
    const f = await fixture(t);
    // A changed working tree is not a provider of the locked source bytes.
    await writeFile(join(f.upstream, 'SDLIDE.bbc'), 'uncommitted source must not be used');
    const result = await stageIDEResources(f);
    assert.equal(result.entryPoint, join(f.output, f.lock.entryPoint));
    assert.equal(result.resourceFiles, 3);
    const receiptBytes = await readFile(join(f.output, 'runtime.json'));
    const receipt = JSON.parse(receiptBytes);
    assert.equal(digest(receiptBytes), result.receiptSha256);
    assert.equal(receipt.ideResources.manifest.sha256, digest(await readFile(f.resourceLock)));
    assert.equal(receipt.ideResources.baseRuntimeReceipt.sha256, digest(f.receiptBytes));
    assert.equal(await readFile(join(f.runtimePack, 'runtime.json'), 'utf8'), f.receiptBytes);
    assert.deepEqual(await readFile(join(f.output, 'launcher.exe')), f.binary);
    for (const file of f.receipt.files) {
        assert.deepEqual(await readFile(join(f.output, file.path)), await readFile(join(f.runtimePack, file.path)));
        assert.equal((await lstat(join(f.output, file.path))).mode & 0o777, (await lstat(join(f.runtimePack, file.path))).mode & 0o777);
    }
    for (const file of f.resources) assert.deepEqual(await readFile(join(f.output, file.path)), file.bytes);
    assert.equal(await readFile(join(f.output, 'notices/ide/font-LICENSE.txt'), 'utf8'), f.lock.embeddedNotices[0].text);
    assert.equal(await readFile(join(f.output, 'notices/ide/base-runtime.json'), 'utf8'), f.receiptBytes);
    const relocated = join(f.directory, 'another location');
    await rename(f.output, relocated); await rm(f.upstream, {recursive: true}); await rm(f.runtimePack, {recursive: true});
    for (const file of receipt.files) {
        const bytes = await readFile(join(relocated, file.path));
        assert.equal(bytes.length, file.bytes); assert.equal(digest(bytes), file.sha256);
    }
    // This checks the relocated resource inventory, not fake binary execution.
    assert.match(receipt.ideResources.qualification, /GUI workflows.*separate gates/);
});

test('IDE staging refuses an existing output and leaves all earlier files intact', async t => {
    const f = await fixture(t); await mkdir(f.output); await writeFile(join(f.output, 'keep'), 'previous install');
    await assert.rejects(stageIDEResources(f), /output already exists/);
    assert.equal(await readFile(join(f.output, 'keep'), 'utf8'), 'previous install');
    assert.equal(await readFile(join(f.runtimePack, 'runtime.json'), 'utf8'), f.receiptBytes);
});

test('IDE staging refuses output/input overlap before changing either provider', async t => {
    const f = await fixture(t);
    for (const input of [f.runtimePack, f.upstream]) {
        const output = join(input, 'new-stage');
        await assert.rejects(stageIDEResources({...f, output}), /must not overlap/); await missing(output);
    }
});

test('IDE staging rejects corrupt runtime or launcher bytes before publication', async t => {
    for (const path of ['bbcsdl.exe', 'launcher.exe']) await t.test(path, async t => {
        const f = await fixture(t); await writeFile(join(f.runtimePack, path), 'corrupt');
        await assert.rejects(stageIDEResources(f), /SHA-256/); await missing(f.output);
        assert.equal(await readFile(join(f.runtimePack, 'runtime.json'), 'utf8'), f.receiptBytes);
    });
});

test('IDE staging rejects a missing locked source or digest mismatch and leaves no output', async t => {
    for (const kind of ['missing', 'digest']) await t.test(kind, async t => {
        const f = await fixture(t);
        if (kind === 'missing') f.lock.files[0].sourcePath = 'absent.bbc';
        else f.lock.files[0].sha256 = '0'.repeat(64);
        await f.saveLock();
        await assert.rejects(stageIDEResources(f), kind === 'missing' ? /absent\.bbc/ : /SHA-256\/size mismatch/);
        await missing(f.output);
        assert.equal(await readFile(join(f.runtimePack, 'runtime.json'), 'utf8'), f.receiptBytes);
    });
});

test('IDE staging rejects mismatched upstream and incomplete runtime receipts', async t => {
    for (const kind of ['commit', 'target', 'required']) await t.test(kind, async t => {
        const f = await fixture(t);
        if (kind === 'commit') f.receipt.upstreamCommit = '0'.repeat(40);
        else if (kind === 'target') delete f.receipt.target;
        else f.receipt.files = f.receipt.files.filter(file => file.path !== 'notices/dependencies.json');
        await writeFile(join(f.runtimePack, 'runtime.json'), JSON.stringify(f.receipt));
        await assert.rejects(stageIDEResources(f), kind !== 'required' ? /mismatched/ : /Incomplete SDL runtime/);
        await missing(f.output);
    });
});

test('IDE staging refuses runtime symlink directories instead of copying external files', async t => {
    const f = await fixture(t), external = join(f.directory, 'external notices');
    await rename(join(f.runtimePack, 'notices'), external);
    await symlink(external, join(f.runtimePack, 'notices'), process.platform === 'win32' ? 'junction' : 'dir');
    await assert.rejects(stageIDEResources(f), /without symlinks/); await missing(f.output);
});

test('IDE staging rejects path aliases, traversal and tampered embedded notices', async t => {
    for (const kind of ['traversal', 'case-collision', 'file-directory', 'notice']) await t.test(kind, async t => {
        const f = await fixture(t);
        if (kind === 'traversal') f.lock.files[0].path = '../outside';
        if (kind === 'case-collision') f.lock.files.push({...f.lock.files[1], path: 'BBCSDL.EXE'});
        if (kind === 'file-directory') f.lock.files.push({...f.lock.files[1], path: 'bbcsdl.exe/child'});
        if (kind === 'notice') f.lock.embeddedNotices[0].text += 'changed';
        await f.saveLock(); await assert.rejects(stageIDEResources(f)); await missing(f.output);
    });
});

test('IDE staging reserves generated receipt names for target filesystems before publication', async t => {
    // The fixture targets Windows even on a case-sensitive build host. Both
    // files and directories that alias runtime.json would corrupt the staged
    // receipt when this directory is moved to the target filesystem.
    for (const path of ['runtime.json', 'RUNTIME.JSON', 'Runtime.Json',
        'runtime.json/child.bin', 'RUNTIME.JSON/child.bin']) await t.test(path, async t => {
        const f = await fixture(t);
        f.lock.files.push({...f.lock.files[1], path});
        await f.saveLock();
        await assert.rejects(stageIDEResources(f), /runtime receipt/);
        await missing(f.output);
        assert.equal(await readFile(join(f.runtimePack, 'runtime.json'), 'utf8'), f.receiptBytes);
        assert.ok(!(await readdir(f.directory)).some(name => name.includes('-stage-') || name.endsWith('.stage-lock')));
    });
});

test('concurrent IDE stages publish only one verified directory and remove their temporary files', async t => {
    const f = await fixture(t);
    const outcomes = await Promise.allSettled([stageIDEResources(f), stageIDEResources(f)]);
    assert.equal(outcomes.filter(result => result.status === 'fulfilled').length, 1);
    assert.equal(outcomes.filter(result => result.status === 'rejected').length, 1);
    assert.deepEqual(await readFile(join(f.output, f.lock.entryPoint)), f.resources[0].bytes);
    assert.ok(!(await readdir(f.directory)).some(name => name.includes('-stage-') || name.endsWith('.stage-lock')));
});

test('IDE stage CLI requires explicit destinations and rejects duplicate or unknown options', () => {
    const script = join(root, 'scripts/stage-ide.mjs');
    const help = spawnSync(process.execPath, [script, '--help'], {encoding: 'utf8'});
    assert.equal(help.status, 0); assert.match(help.stdout, /--upstream.*--runtime-pack.*--output/);
    for (const args of [[], ['--output'], ['--overwrite', 'yes'], ['--output', 'one', '--output', 'two']]) {
        const result = spawnSync(process.execPath, [script, ...args], {encoding: 'utf8'});
        assert.equal(result.status, 1); assert.match(result.stderr, /stage-ide:/);
    }
});
