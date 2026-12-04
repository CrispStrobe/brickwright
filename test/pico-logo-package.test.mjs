// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import fs from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import vm from 'node:vm';
import test from 'node:test';
import {parse} from 'acorn';
import {PICO_LOGO_DESTINATION, readPicoLogoLock, stagePicoLogoPackage,
    verifyPicoLogoPackage} from '../scripts/package-pico-logo.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const lock = await readPicoLogoLock();
const archive = path.join(root, lock.archive.path);
const digest = bytes => createHash('sha256').update(bytes).digest('hex');

async function fixture (t, install = true) {
    const directory = await fs.mkdtemp(path.join(tmpdir(), 'pico-logo-admission-'));
    t.after(() => fs.rm(directory, {recursive: true, force: true}));
    const destination = path.join(directory, 'package with spaces λ');
    if (install) await stagePicoLogoPackage({archive, destination});
    return {directory, destination};
}

test('the admitted supplier archive relocates with all original bytes, notices and clean identities', async t => {
    const {destination} = await fixture(t);
    const manifest = await verifyPicoLogoPackage(destination);
    assert.deepEqual(manifest.source, lock.source);
    assert.deepEqual(manifest.runtimeBuild.source, lock.buildSource);
    assert.equal(manifest.source.dirty, false);
    assert.equal(Object.keys(manifest.files).length, 20);
    assert.equal(Object.keys(manifest.files).filter(name => name.startsWith('licenses/')).length, 8);
    for (const [name, record] of Object.entries(lock.files)) {
        const bytes = await fs.readFile(path.join(destination, name));
        assert.equal(bytes.length, record.bytes, name);
        assert.equal(digest(bytes), record.sha256, name);
    }
});

test('the committed static package matches the external supplier lock', async () => {
    const manifest = await verifyPicoLogoPackage(PICO_LOGO_DESTINATION);
    assert.equal(manifest.source.revision, lock.source.revision);
});

test('an empty directory and an intact installed package both admit the exact supplier archive', async t => {
    const {destination} = await fixture(t, false);
    await fs.mkdir(destination);
    await stagePicoLogoPackage({archive, destination});
    await verifyPicoLogoPackage(destination);
    await stagePicoLogoPackage({archive, destination});
    await verifyPicoLogoPackage(destination);
});

test('an unrelated nonempty destination is refused without deleting its contents', async t => {
    const {directory, destination} = await fixture(t, false);
    await fs.mkdir(destination);
    const sentinel = path.join(destination, 'KEEP.txt');
    await fs.writeFile(sentinel, 'Unrelated work must survive.\n');
    await assert.rejects(stagePicoLogoPackage({archive, destination}), /refuses to replace a nonempty directory/);
    assert.deepEqual(await fs.readdir(destination), ['KEEP.txt']);
    assert.equal(await fs.readFile(sentinel, 'utf8'), 'Unrelated work must survive.\n');
    assert.deepEqual(await fs.readdir(directory), [path.basename(destination)], 'refusal occurs before staging');
});

test('a divergent installed package is refused without discarding local modifications', async t => {
    const {directory, destination} = await fixture(t);
    const changedFile = path.join(destination, 'worker.mjs');
    const modified = Buffer.concat([await fs.readFile(changedFile), Buffer.from('\n// local work\n')]);
    await fs.writeFile(changedFile, modified);
    const manifest = await fs.readFile(path.join(destination, 'manifest.json'));
    await assert.rejects(stagePicoLogoPackage({archive, destination}), /refuses to replace a nonempty directory/);
    assert.deepEqual(await fs.readFile(changedFile), modified);
    assert.deepEqual(await fs.readFile(path.join(destination, 'manifest.json')), manifest);
    assert.deepEqual(await fs.readdir(directory), [path.basename(destination)], 'refusal leaves no staging or backup');
});

test('altered and truncated archives are refused before changing an installed package', async t => {
    const {directory, destination} = await fixture(t);
    const original = await fs.readFile(archive);
    const changed = Buffer.from(original);
    changed[Math.floor(changed.length / 2)] ^= 1;
    for (const bytes of [changed, original.subarray(0, original.length - 1), Buffer.concat([original, Buffer.from('extra')])]) {
        const bad = path.join(directory, 'altered.tar.gz');
        await fs.writeFile(bad, bytes);
        await assert.rejects(stagePicoLogoPackage({archive: bad, destination}), /Pico Logo (SHA-256|size) mismatch: supplier archive/);
        await verifyPicoLogoPackage(destination);
    }
    assert.deepEqual((await fs.readdir(directory)).sort(), ['altered.tar.gz', path.basename(destination)].sort(),
        'refusal leaves no staged payload or backup');
});

test('archive symlinks are refused before installation', async t => {
    const {directory, destination} = await fixture(t, false);
    const link = path.join(directory, 'archive-link.tar.gz');
    await fs.symlink(archive, link);
    await assert.rejects(stagePicoLogoPackage({archive: link, destination}), /regular file: supplier archive/);
    await assert.rejects(fs.lstat(destination), {code: 'ENOENT'});
});

test('missing notices, extra files and extra directories cannot enter the package', async t => {
    for (const mutation of ['missing', 'extra-file', 'extra-directory']) {
        const {destination} = await fixture(t);
        if (mutation === 'missing') await fs.unlink(path.join(destination, 'licenses/musl-MIT.txt'));
        else if (mutation === 'extra-file') await fs.writeFile(path.join(destination, 'unreviewed.mjs'), 'export const extra = true;');
        else await fs.mkdir(path.join(destination, 'unreviewed'));
        await assert.rejects(verifyPicoLogoPackage(destination), /inventory differs|Unexpected Pico Logo/);
    }
});

test('unsafe member spellings and noncanonical file modes are refused', async t => {
    const {destination} = await fixture(t);
    await fs.writeFile(path.join(destination, '..unreviewed'), 'hidden input');
    await assert.rejects(verifyPicoLogoPackage(destination), /Unsafe Pico Logo member/);
    await fs.unlink(path.join(destination, '..unreviewed'));
    await fs.chmod(path.join(destination, 'worker.mjs'), 0o600);
    await assert.rejects(verifyPicoLogoPackage(destination), /mode mismatch: worker.mjs/);
});

test('member, directory and destination symlinks cannot escape package verification', async t => {
    const {directory, destination} = await fixture(t);
    const outside = path.join(directory, 'outside');
    await fs.mkdir(outside);
    const original = await fs.readFile(path.join(destination, 'worker.mjs'));
    await fs.writeFile(path.join(outside, 'worker.mjs'), original);
    await fs.unlink(path.join(destination, 'worker.mjs'));
    await fs.symlink(path.join(outside, 'worker.mjs'), path.join(destination, 'worker.mjs'));
    await assert.rejects(verifyPicoLogoPackage(destination), /regular file: worker.mjs/);
    await fs.unlink(path.join(destination, 'worker.mjs'));
    await fs.writeFile(path.join(destination, 'worker.mjs'), original);
    await fs.rename(path.join(destination, 'runtime'), path.join(outside, 'runtime'));
    await fs.symlink(path.join(outside, 'runtime'), path.join(destination, 'runtime'), 'dir');
    await assert.rejects(verifyPicoLogoPackage(destination), /regular file: runtime/);
    const alias = path.join(directory, 'package-link');
    await fs.symlink(destination, alias, 'dir');
    await assert.rejects(verifyPicoLogoPackage(alias), /regular directory/);
    await assert.rejects(stagePicoLogoPackage({archive, destination: alias}), /destination must be a regular directory/);
    assert.deepEqual(await fs.readFile(path.join(outside, 'worker.mjs')), original);
});

test('a self-consistent rehashed manifest cannot bless changed runtime code', async t => {
    const {destination} = await fixture(t);
    const file = path.join(destination, 'worker.mjs');
    const changed = Buffer.concat([await fs.readFile(file), Buffer.from('\n// local divergence\n')]);
    await fs.writeFile(file, changed);
    const manifestPath = path.join(destination, 'manifest.json');
    const manifest = JSON.parse(await fs.readFile(manifestPath));
    manifest.files['worker.mjs'] = {size: changed.length, sha256: digest(changed), mode: '0644'};
    await fs.writeFile(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
    await assert.rejects(verifyPicoLogoPackage(destination), /Pico Logo (size|SHA-256) mismatch/);
});

test('rewriting both source receipts still fails the independent package identity', async t => {
    const {destination} = await fixture(t);
    const buildPath = path.join(destination, 'runtime/build.json');
    const build = JSON.parse(await fs.readFile(buildPath));
    build.source.revision = 'a'.repeat(40);
    build.source.dirty = true;
    const buildBytes = Buffer.from(JSON.stringify(build, null, 2) + '\n');
    await fs.writeFile(buildPath, buildBytes);
    const manifestPath = path.join(destination, 'manifest.json');
    const manifest = JSON.parse(await fs.readFile(manifestPath));
    manifest.source = {...manifest.source, ...build.source};
    manifest.runtimeBuild.source = build.source;
    manifest.runtimeBuild.sha256 = digest(buildBytes);
    manifest.files['runtime/build.json'] = {mode: '0644', size: buildBytes.length, sha256: digest(buildBytes)};
    await fs.writeFile(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
    await assert.rejects(verifyPicoLogoPackage(destination), /Pico Logo (size|SHA-256) mismatch/);
});

test('a failed atomic publication restores the previous package and leaves an absent destination absent', async t => {
    for (const present of [true, false]) {
        const {directory, destination} = await fixture(t, present);
        const rename = fs.rename;
        const failure = Object.assign(new Error('simulated publish failure'), {code: 'EIO'});
        const mock = t.mock.method(fs, 'rename', async (from, to) => {
            if (to === destination && path.basename(from).startsWith('.pico-logo-stage-') && !from.endsWith('-previous')) throw failure;
            return rename(from, to);
        });
        try { await assert.rejects(stagePicoLogoPackage({archive, destination}), failure); }
        finally { mock.mock.restore(); }
        if (present) await verifyPicoLogoPackage(destination);
        else await assert.rejects(fs.lstat(destination), {code: 'ENOENT'});
        assert.equal((await fs.readdir(directory)).some(name => name.startsWith('.pico-logo-stage-')), false);
    }
});

test('a failed rollback retains the complete previous package for recovery', async t => {
    const {directory, destination} = await fixture(t);
    const rename = fs.rename;
    const mock = t.mock.method(fs, 'rename', async (from, to) => {
        if (to === destination) throw Object.assign(new Error('simulated destination failure'), {code: 'EIO'});
        return rename(from, to);
    });
    try { await assert.rejects(stagePicoLogoPackage({archive, destination}), /previous package retained at/); }
    finally { mock.mock.restore(); }
    const backups = (await fs.readdir(directory)).filter(name => name.endsWith('-previous'));
    assert.equal(backups.length, 1);
    await verifyPicoLogoPackage(path.join(directory, backups[0]));
});

test('the relocated unchanged WASM executes arithmetic, errors and recovery with increasing native IDs', async t => {
    const {destination} = await fixture(t);
    const factory = (await import(pathToFileURL(path.join(destination, 'runtime/pico-logo.mjs')).href)).default;
    const runs = [];
    let active;
    const module = await factory({
        wasmBinary: await fs.readFile(path.join(destination, 'runtime/pico-logo.wasm')),
        logoBegin (nativeRunId) {
            assert.equal(active, undefined);
            active = {nativeRunId, stdout: [], stderr: [], result: null};
        },
        logoWrite (nativeRunId, kind, bytes) {
            assert.equal(nativeRunId, active.nativeRunId);
            active[kind].push(Buffer.from(bytes));
            return true;
        },
        logoTurtle (nativeRunId) { assert.equal(nativeRunId, active.nativeRunId); return true; },
        logoEnd (result) { assert.equal(result.nativeRunId, active.nativeRunId); active.result = result; },
        print () { throw new Error('Unexpected untagged stdout'); },
        printErr () { throw new Error('Unexpected untagged stderr'); }
    });
    assert.equal(module.HEAPU8.length, 32 * 1024 * 1024);
    assert.equal(module._logo_wasm_create(65536, 100000, 2000, 4096), 1);
    t.after(() => assert.equal(module._logo_wasm_destroy(), 1));
    for (const source of ['make "answer 42\nprint :answer\n', 'notaprocedure\nprint 7\n',
        'print name? "answer\nprint sum 20 22\n']) {
        const bytes = Buffer.from(source), pointer = module._malloc(bytes.length + 1);
        assert.ok(pointer);
        try {
            module.HEAPU8.set(bytes, pointer);
            module.HEAPU8[pointer + bytes.length] = 0;
            const status = module._logo_wasm_eval(pointer, bytes.length, 0, 0);
            assert.equal(status, active.result.status);
            runs.push({...active, stdout: Buffer.concat(active.stdout).toString('utf8'),
                stderr: Buffer.concat(active.stderr).toString('utf8')});
            active = undefined;
        } finally { module._free(pointer); }
    }
    assert.deepEqual(runs.map(run => run.nativeRunId), ['0:1', '0:2', '0:3']);
    assert.deepEqual(runs.map(run => run.result.status), [0, 1, 0]);
    assert.deepEqual(runs.map(run => run.stdout), ['42\n', '', 'false\n42\n']);
    assert.notEqual(runs[1].stderr, '');
    assert.equal(runs[0].stderr + runs[2].stderr, '');
});

function* nodes (node) {
    if (!node || typeof node !== 'object') return;
    if (node.type) yield node;
    for (const child of Object.values(node)) yield* nodes(child);
}

test('the real shipping static-copy policy preserves only the exact Pico Logo directory', async () => {
    const config = await fs.readFile(path.join(root, 'overlay/scratch-gui/webpack.config.js'), 'utf8');
    assert.equal(await fs.readFile(path.join(root, 'packages/scratch-gui/webpack.config.js'), 'utf8'), config);
    const ast = parse(config, {ecmaVersion: 'latest', sourceType: 'script'});
    const binding = ast.body.filter(node => node.type === 'VariableDeclaration')
        .flatMap(node => node.declarations).find(node => node.id.name === 'preserveProofAssetInfo');
    assert.equal(binding?.init.type, 'ArrowFunctionExpression');
    const expression = config.slice(binding.init.start, binding.init.end);
    const info = vm.runInNewContext(`(${expression})`);
    for (const name of Object.keys(lock.files)) {
        assert.equal(info({filename: 'static/pico-logo/' + name}).minimized, true, name);
        assert.equal(info({filename: ('static/pico-logo/' + name).replaceAll('/', '\\')}).minimized, true, name);
    }
    for (const filename of ['gui.js', 'chunks/pico-logo.mjs', 'static/pico-logo.mjs',
        'static/pico-logo-other/worker.mjs', 'static/pico-logos/worker.mjs']) {
        assert.equal(info({filename}).minimized, undefined, filename);
    }
    const property = (node, name) => node?.properties?.find(item => !item.computed && item.key?.name === name)?.value;
    const patterns = [...nodes(ast)].filter(node => node.type === 'NewExpression' &&
        node.callee.type === 'Identifier' && node.callee.name === 'CopyWebpackPlugin')
        .flatMap(node => property(node.arguments[0], 'patterns')?.elements || [])
        .filter(node => property(node, 'from')?.value === 'static' && property(node, 'to')?.value === 'static');
    assert.equal(patterns.length, 1);
    assert.equal(property(patterns[0], 'info')?.name, 'preserveProofAssetInfo');
    const literal = "'static/pico-logo/'";
    assert.equal(expression.split(literal).length, 2);
    const omitted = vm.runInNewContext(`(${expression.replace(literal, "'static/pico-logo-omitted/'")})`);
    assert.equal(omitted({filename: 'static/pico-logo/worker.mjs'}).minimized, undefined,
        'the policy mutation must remove protection for the actual worker');
});
