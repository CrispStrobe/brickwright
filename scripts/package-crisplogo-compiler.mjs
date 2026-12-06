#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
// Admit CrispLogo's reviewed logoc browser archive unchanged. This tool never
// fetches or rebuilds code: the archive is authenticated by the lock's SHA-256.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
export const CRISPLOGO_COMPILER_DESTINATION = path.join(root, 'overlay/scratch-gui/static/crisplogo-compiler');
export const CRISPLOGO_COMPILER_LOCK = path.join(root, 'crisplogo-compiler.lock.json');
const REQUIRED = ['manifest.json', 'compiler/build.json', 'compiler/compile-logo.mjs', 'compiler/compiler-worker.mjs',
    'compiler/logoc.mjs', 'compiler/logoc.wasm', 'licenses/pico-logo-MIT.txt', 'README.md'];
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const relativeName = name => typeof name === 'string' &&
    name.split('/').every(part => /^[A-Za-z0-9_][A-Za-z0-9_.-]*$/.test(part));

export async function readCrispLogoCompilerLock (file = CRISPLOGO_COMPILER_LOCK) {
    const lock = JSON.parse(await fs.readFile(file, 'utf8'));
    assert.equal(lock.schemaVersion, 1, 'Unsupported logoc lock');
    assert.equal(lock.format, 'brickwright-crisplogo-compiler');
    assert.equal(lock.source.repository, 'https://github.com/CrispStrobe/CrispLogo');
    assert.match(lock.source.revision, /^[a-f0-9]{40}$/);
    assert.match(lock.source.tree, /^[a-f0-9]{40}$/);
    assert.equal(lock.source.dirty, false, 'logoc requires a clean supplier source');
    assert.ok(relativeName(lock.archive.path), 'Invalid local logoc archive path');
    assert.match(lock.archive.sha256, /^[a-f0-9]{64}$/);
    assert.ok(Number.isSafeInteger(lock.archive.bytes) && lock.archive.bytes > 0 &&
        lock.archive.bytes <= 4 * 1024 * 1024, 'Invalid logoc archive size');
    assert.deepEqual(Object.keys(lock.files).filter(name => REQUIRED.includes(name)).sort(), [...REQUIRED].sort(),
        'The logoc lock is missing a required member');
    for (const [name, record] of Object.entries(lock.files)) {
        assert.ok(relativeName(name), `Unsafe logoc member: ${name}`);
        assert.ok(Number.isSafeInteger(record.bytes) && record.bytes > 0 &&
            record.bytes <= 8 * 1024 * 1024, `Invalid logoc member size: ${name}`);
        assert.match(record.sha256, /^[a-f0-9]{64}$/);
        assert.equal(record.mode, '0644', `Unexpected logoc mode: ${name}`);
    }
    return lock;
}

async function regularBytes (filename, record, label) {
    const info = await fs.lstat(filename);
    assert.ok(info.isFile(), `logoc requires a regular file: ${label}`);
    assert.equal(info.size, record.bytes, `logoc size mismatch: ${label}`);
    const bytes = await fs.readFile(filename);
    assert.equal(digest(bytes), record.sha256, `logoc SHA-256 mismatch: ${label}`);
    return bytes;
}

async function verifyTree (directory, lock) {
    const directories = new Set(Object.keys(lock.files).flatMap(name => {
        const parts = name.split('/');
        return parts.slice(1).map((_, i) => parts.slice(0, i + 1).join('/'));
    }));
    const payload = new Map();
    async function visit (prefix = '') {
        for (const entry of await fs.readdir(path.join(directory, prefix), {withFileTypes: true})) {
            const name = prefix + entry.name;
            if (entry.isDirectory() && directories.has(name)) await visit(name + '/');
            else {
                assert.ok(entry.isFile() && Object.hasOwn(lock.files, name), `Unexpected logoc member: ${name}`);
                payload.set(name, await regularBytes(path.join(directory, name), lock.files[name], name));
            }
        }
    }
    await visit();
    assert.deepEqual([...payload.keys()].sort(), Object.keys(lock.files).sort(), 'logoc file inventory differs from the lock');
    const manifest = JSON.parse(payload.get('manifest.json'));
    const build = JSON.parse(payload.get('compiler/build.json'));
    assert.equal(manifest.product, 'logoc-browser');
    assert.equal(manifest.authenticity, 'external-sha256-required');
    assert.deepEqual(manifest.source, lock.source, 'logoc packaging source differs from the lock');
    assert.deepEqual(build.source, lock.source, 'logoc build source differs from the lock');
    assert.ok(build.profiles.includes('c89'), 'logoc package lacks the compact C89 profile');
    assert.equal(manifest.compilerBuild.sha256, lock.files['compiler/build.json'].sha256);
    assert.deepEqual(Object.keys(manifest.files).sort(), Object.keys(lock.files).filter(name => name !== 'manifest.json').sort());
    for (const [name, record] of Object.entries(manifest.files)) {
        assert.deepEqual(record, {mode: '0644', sha256: lock.files[name].sha256, size: lock.files[name].bytes},
            `logoc manifest differs from the lock: ${name}`);
    }
    return manifest;
}

export async function verifyCrispLogoCompilerPackage (directory = CRISPLOGO_COMPILER_DESTINATION, lockFile) {
    return verifyTree(path.resolve(directory), await readCrispLogoCompilerLock(lockFile));
}

// Bounded, member-by-member extraction of the authenticated bytes.
const extractArchive = String.raw`
import gzip, hashlib, io, json, os, pathlib, sys, tarfile
destination = pathlib.Path(sys.argv[1])
expected = json.loads(sys.argv[2])
data_bytes = sum(512 + ((record['bytes'] + 511) // 512) * 512 for record in expected.values())
maximum = ((data_bytes + 1024 + 10239) // 10240) * 10240
with gzip.GzipFile(fileobj=io.BytesIO(sys.stdin.buffer.read())) as compressed:
    raw = compressed.read(maximum + 1)
if len(raw) > maximum:
    raise ValueError('Expanded logoc archive exceeds its bound')
payload = {}
with tarfile.open(fileobj=io.BytesIO(raw), mode='r:', ignore_zeros=True) as archive:
    for entry in archive:
        name = entry.name
        if (name not in expected or name in payload or entry.type != tarfile.REGTYPE
            or entry.size != expected[name]['bytes'] or entry.mode != 0o644
            or entry.uid != 0 or entry.gid != 0 or entry.mtime != 0
            or entry.uname or entry.gname or entry.pax_headers):
            raise ValueError('Unexpected or noncanonical logoc member: ' + name)
        data = archive.extractfile(entry).read(entry.size + 1)
        if len(data) != entry.size or hashlib.sha256(data).hexdigest() != expected[name]['sha256']:
            raise ValueError('logoc archive member mismatch: ' + name)
        payload[name] = data
if set(payload) != set(expected):
    raise ValueError('logoc archive inventory differs from the lock')
for name, data in payload.items():
    target = destination.joinpath(*name.split('/'))
    target.parent.mkdir(parents=True, exist_ok=True)
    with target.open('xb') as output:
        output.write(data)
    os.chmod(target, 0o644)
`;

export async function stageCrispLogoCompilerPackage ({archive, destination = CRISPLOGO_COMPILER_DESTINATION, lockFile} = {}) {
    const lock = await readCrispLogoCompilerLock(lockFile);
    const bytes = await regularBytes(path.resolve(archive || path.join(root, lock.archive.path)), lock.archive, 'supplier archive');
    const target = path.resolve(destination);
    try {
        if ((await fs.readdir(target)).length) {
            try { await verifyTree(target, lock); }
            catch (error) {
                throw new Error(`logoc refuses to replace a nonempty directory that differs from the locked package: ${target}`, {cause: error});
            }
        }
    } catch (error) { if (error.code !== 'ENOENT') throw error; }
    await fs.mkdir(path.dirname(target), {recursive: true});
    const staging = await fs.mkdtemp(path.join(path.dirname(target), '.crisplogo-compiler-stage-'));
    try {
        execFileSync('python3', ['-c', extractArchive, staging, JSON.stringify(lock.files)],
            {input: bytes, timeout: 15000, maxBuffer: 1024 * 1024});
        const manifest = await verifyTree(staging, lock);
        await fs.rm(target, {recursive: true, force: true});
        await fs.rename(staging, target);
        return manifest;
    } finally {
        await fs.rm(staging, {recursive: true, force: true});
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
        } else throw new Error('Usage: package-crisplogo-compiler.mjs [--archive LOCAL_TGZ | --check] [--destination DIRECTORY]');
    }
    const manifest = check ? await verifyCrispLogoCompilerPackage(options.destination) :
        await stageCrispLogoCompilerPackage(options);
    console.log(`logoc ${check ? 'verified' : 'staged'}: ${Object.keys(manifest.files).length + 1} unchanged files from ${manifest.source.revision}`);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    main(process.argv.slice(2)).catch(error => { console.error(error.message); process.exitCode = 1; });
}
