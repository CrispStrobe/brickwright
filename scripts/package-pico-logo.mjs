#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
// Admit the reviewed supplier archive unchanged. This tool never fetches code.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
export const PICO_LOGO_DESTINATION = path.join(root, 'overlay/scratch-gui/static/pico-logo');
export const PICO_LOGO_LOCK = path.join(root, 'pico-logo-browser.lock.json');
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const relativeName = name => typeof name === 'string' &&
    name.split('/').every(part => /^[A-Za-z0-9_][A-Za-z0-9_.-]*$/.test(part));

export async function readPicoLogoLock () {
    const lock = JSON.parse(await fs.readFile(PICO_LOGO_LOCK, 'utf8'));
    assert.equal(lock.schemaVersion, 1, 'Unsupported Pico Logo lock');
    assert.equal(lock.format, 'brickwright-pico-logo-browser');
    assert.equal(lock.source.repository, 'https://github.com/CrispStrobe/pico-logo');
    for (const source of [lock.source, lock.buildSource]) {
        assert.match(source.revision, /^[a-f0-9]{40}$/);
        assert.match(source.tree, /^[a-f0-9]{40}$/);
        assert.equal(source.dirty, false, 'Pico Logo requires a clean supplier source');
    }
    assert.ok(relativeName(lock.archive.path), 'Invalid local Pico Logo archive path');
    assert.match(lock.archive.sha256, /^[a-f0-9]{64}$/);
    assert.ok(Number.isSafeInteger(lock.archive.bytes) && lock.archive.bytes > 0 &&
        lock.archive.bytes <= 2 * 1024 * 1024, 'Invalid Pico Logo archive size');
    assert.equal(Object.keys(lock.files).length, 21, 'The reviewed Pico Logo package has 21 files');
    for (const [name, record] of Object.entries(lock.files)) {
        assert.ok(relativeName(name), `Unsafe Pico Logo member: ${name}`);
        assert.ok(Number.isSafeInteger(record.bytes) && record.bytes > 0 &&
            record.bytes <= 8 * 1024 * 1024, `Invalid Pico Logo member size: ${name}`);
        assert.match(record.sha256, /^[a-f0-9]{64}$/);
        assert.equal(record.mode, '0644', `Unexpected Pico Logo mode: ${name}`);
    }
    for (const required of ['manifest.json', 'runtime/build.json', 'runtime/pico-logo.mjs',
        'runtime/pico-logo.wasm', 'licenses/pico-logo-MIT.txt']) {
        assert.ok(lock.files[required], `Missing Pico Logo lock member: ${required}`);
    }
    return lock;
}

async function regularBytes (filename, record, label) {
    const info = await fs.lstat(filename);
    assert.ok(info.isFile(), `Pico Logo requires a regular file: ${label}`);
    assert.equal(info.size, record.bytes, `Pico Logo size mismatch: ${label}`);
    if (record.mode) assert.equal(info.mode & 0o777, 0o644, `Pico Logo mode mismatch: ${label}`);
    const bytes = await fs.readFile(filename);
    assert.equal(bytes.length, record.bytes, `Pico Logo size changed: ${label}`);
    assert.equal(digest(bytes), record.sha256, `Pico Logo SHA-256 mismatch: ${label}`);
    return bytes;
}

async function verifyTree (directory, lock) {
    const directories = new Set();
    for (const name of Object.keys(lock.files)) {
        const parts = name.split('/');
        for (let i = 1; i < parts.length; i++) directories.add(parts.slice(0, i).join('/'));
    }
    const payload = new Map(), foundDirectories = new Set();
    async function visit (prefix = '') {
        const current = path.join(directory, prefix);
        assert.ok((await fs.lstat(current)).isDirectory(), `Pico Logo requires a regular directory: ${prefix || '.'}`);
        for (const entry of await fs.readdir(current, {withFileTypes: true})) {
            const name = prefix + entry.name;
            assert.ok(relativeName(name), `Unsafe Pico Logo member: ${name}`);
            if (entry.isDirectory()) {
                assert.ok(directories.has(name), `Unexpected Pico Logo directory: ${name}`);
                foundDirectories.add(name);
                await visit(name + '/');
            } else {
                assert.ok(entry.isFile(), `Pico Logo requires a regular file: ${name}`);
                assert.ok(Object.hasOwn(lock.files, name), `Unexpected Pico Logo member: ${name}`);
                payload.set(name, await regularBytes(path.join(directory, name), lock.files[name], name));
            }
        }
    }
    await visit();
    assert.deepEqual([...payload.keys()].sort(), Object.keys(lock.files).sort(), 'Pico Logo file inventory differs from the lock');
    assert.deepEqual([...foundDirectories].sort(), [...directories].sort(), 'Pico Logo directory inventory differs from the lock');
    const manifest = JSON.parse(payload.get('manifest.json'));
    const build = JSON.parse(payload.get('runtime/build.json'));
    assert.equal(manifest.product, 'pico-logo-browser');
    assert.equal(manifest.authenticity, 'external-sha256-required');
    assert.deepEqual(manifest.source, lock.source, 'Pico Logo packaging source differs from the lock');
    assert.deepEqual(build.source, lock.buildSource, 'Pico Logo build source differs from the lock');
    assert.equal(manifest.runtimeBuild.sha256, lock.files['runtime/build.json'].sha256);
    assert.deepEqual(manifest.runtimeBuild.source, lock.buildSource);
    assert.deepEqual(Object.keys(manifest.files).sort(), Object.keys(lock.files).filter(name => name !== 'manifest.json').sort());
    for (const [name, record] of Object.entries(manifest.files)) {
        assert.deepEqual(record, {mode: '0644', sha256: lock.files[name].sha256,
            size: lock.files[name].bytes}, `Pico Logo manifest differs from the lock: ${name}`);
    }
    return manifest;
}

export async function verifyPicoLogoPackage (directory = PICO_LOGO_DESTINATION) {
    return verifyTree(path.resolve(directory), await readPicoLogoLock());
}

// The externally authenticated bytes are bounded and checked before any file
// is written. Do not run archive.extractall or execute anything from the input.
const extractArchive = String.raw`
import gzip, hashlib, io, json, os, pathlib, sys, tarfile
destination = pathlib.Path(sys.argv[1])
expected = json.loads(sys.argv[2])
data_bytes = sum(512 + ((record['bytes'] + 511) // 512) * 512 for record in expected.values())
# Two zero terminator blocks, then USTAR's 10-KiB record padding.
maximum = ((data_bytes + 1024 + 10239) // 10240) * 10240
with gzip.GzipFile(fileobj=io.BytesIO(sys.stdin.buffer.read())) as compressed:
    raw = compressed.read(maximum + 1)
if len(raw) > maximum:
    raise ValueError('Expanded Pico Logo archive exceeds its bound')
payload = {}
with tarfile.open(fileobj=io.BytesIO(raw), mode='r:', ignore_zeros=True) as archive:
    for entry in archive:
        name = entry.name
        if (name not in expected or name in payload or entry.type != tarfile.REGTYPE
            or entry.size != expected[name]['bytes'] or entry.mode != 0o644
            or entry.uid != 0 or entry.gid != 0 or entry.mtime != 0
            or entry.uname or entry.gname or entry.pax_headers):
            raise ValueError('Unexpected or noncanonical Pico Logo member: ' + name)
        data = archive.extractfile(entry).read(entry.size + 1)
        if len(data) != entry.size or hashlib.sha256(data).hexdigest() != expected[name]['sha256']:
            raise ValueError('Pico Logo archive member mismatch: ' + name)
        payload[name] = data
if set(payload) != set(expected):
    raise ValueError('Pico Logo archive inventory differs from the lock')
for name, data in payload.items():
    target = destination.joinpath(*name.split('/'))
    target.parent.mkdir(parents=True, exist_ok=True)
    with target.open('xb') as output:
        output.write(data)
    os.chmod(target, 0o644)
`;

export async function stagePicoLogoPackage ({archive, destination = PICO_LOGO_DESTINATION} = {}) {
    const lock = await readPicoLogoLock();
    const archivePath = path.resolve(archive || path.join(root, lock.archive.path));
    // Authenticate the archive before creating a staging directory or touching
    // an installed package. The manifest inside it is not the trust authority.
    const bytes = await regularBytes(archivePath, lock.archive, 'supplier archive');
    const target = path.resolve(destination);
    try {
        assert.ok((await fs.lstat(target)).isDirectory(), 'Pico Logo destination must be a regular directory');
        if ((await fs.readdir(target)).length) {
            try { await verifyTree(target, lock); }
            catch (error) {
                throw new Error(`Pico Logo refuses to replace a nonempty directory that differs from the locked package: ${target}`, {cause: error});
            }
        }
    } catch (error) { if (error.code !== 'ENOENT') throw error; }
    await fs.mkdir(path.dirname(target), {recursive: true});
    const staging = await fs.mkdtemp(path.join(path.dirname(target), '.pico-logo-stage-'));
    const backup = staging + '-previous';
    let backedUp = false;
    try {
        execFileSync('python3', ['-c', extractArchive, staging, JSON.stringify(lock.files)],
            {input: bytes, timeout: 15000, maxBuffer: 1024 * 1024});
        const manifest = await verifyTree(staging, lock);
        try { await fs.rename(target, backup); backedUp = true; }
        catch (error) { if (error.code !== 'ENOENT') throw error; }
        try { await fs.rename(staging, target); }
        catch (error) {
            if (backedUp) {
                try { await fs.rename(backup, target); backedUp = false; }
                catch (restoreError) {
                    throw new AggregateError([error, restoreError], `Pico Logo publication failed; previous package retained at ${backup}`);
                }
            }
            throw error;
        }
        if (backedUp) { await fs.rm(backup, {recursive: true}); backedUp = false; }
        return manifest;
    } finally {
        await fs.rm(staging, {recursive: true, force: true});
        // A failed rollback leaves its backup for recovery, never deletes it.
        if (backedUp) console.error(`Previous Pico Logo package retained at ${backup}`);
    }
}

async function main (args) {
    const options = {};
    let check = false;
    for (let i = 0; i < args.length; i++) {
        const name = args[i];
        if (name === '--check' && !check) check = true;
        else if (['--archive', '--destination'].includes(name) && args[i + 1] && !options[name.slice(2)]) {
            options[name.slice(2)] = args[++i];
        } else throw new Error('Usage: package-pico-logo.mjs [--archive LOCAL_TGZ | --check] [--destination DIRECTORY]');
    }
    assert.ok(!(check && options.archive), '--check does not install an archive');
    const manifest = options.archive ? await stagePicoLogoPackage(options) : await verifyPicoLogoPackage(options.destination);
    console.log(`Pico Logo ${options.archive ? 'staged' : 'verified'}: ${Object.keys(manifest.files).length + 1} unchanged files from ${manifest.source.revision}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    main(process.argv.slice(2)).catch(error => { console.error(error.message); process.exitCode = 1; });
}
