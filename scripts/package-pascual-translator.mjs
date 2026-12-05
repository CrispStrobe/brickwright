#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
// Admit the qualified offline Pascual editor unchanged and unpack the parts
// the Code tab needs. This tool never fetches or builds code: it reads the
// reviewed ZIP named by pascual-translator.lock.json, checks every byte against
// the lock, and writes the members of compiler.html that the editor itself
// feeds to its worker. The Code tab then posts the same inputs to the same
// worker, so its downloaded C project is the standalone editor's ZIP.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import JSZip from 'jszip';

const root = fileURLToPath(new URL('../', import.meta.url));
export const PASCUAL_TRANSLATOR_LOCK = path.join(root, 'pascual-translator.lock.json');
export const PASCUAL_TRANSLATOR_DESTINATION = path.join(root, 'overlay/scratch-gui/static/pascual-translator');
export const PASCUAL_TRANSLATOR_PINS = path.join(root, 'overlay/scratch-gui/src/lib/bw-lang/pascual-translator-pins.js');
export const PASCUAL_TRANSLATOR_MEMBERS = Object.freeze(
    ['compiler.js', 'compiler.wasm', 'jszip.min.js', 'worker.js', 'runtime.json', 'identity.json', 'NOTICES.txt']);
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const record = bytes => ({bytes: bytes.length, sha256: sha256(bytes)});

export async function readPascualTranslatorLock (file = PASCUAL_TRANSLATOR_LOCK) {
    const lock = JSON.parse(await fs.readFile(file, 'utf8'));
    assert.equal(lock.schemaVersion, 1, 'Unsupported Pascual translator lock');
    assert.equal(lock.format, 'brickwright-pascual-translator');
    assert.match(lock.supplier.revision, /^[0-9a-f]{40}$/);
    assert.match(lock.archive.path, /^docs\/receipts\/[A-Za-z0-9_./-]+\.zip$/);
    for (const item of [lock.archive, lock.compilerHtml, ...Object.values(lock.files)]) {
        assert.ok(Number.isSafeInteger(item.bytes) && item.bytes > 0 && item.bytes <= 4 * 1024 * 1024, 'Invalid locked size');
        assert.match(item.sha256, /^[0-9a-f]{64}$/);
    }
    assert.deepEqual(Object.keys(lock.files).sort(), [...PASCUAL_TRANSLATOR_MEMBERS].sort(),
        'The Pascual translator lock must name exactly the unpacked members');
    assert.equal(lock.files['compiler.wasm'].sha256, lock.identity.compilerWasmSha256,
        'The locked compiler Wasm differs from the identity the editor writes into each manifest');
    return lock;
}

const unescape = text => text.replace(/&(lt|gt|quot|#x27|#39|amp);/g, (_, name) =>
    ({lt: '<', gt: '>', quot: '"', '#x27': "'", '#39': "'", amp: '&'})[name]);

// The portable editor stores each worker input as one <script> element.
export function unpackCompilerHtml (html) {
    const block = id => {
        const found = [...html.matchAll(new RegExp(`<script id="${id}" type="[^"]+">([\\s\\S]*?)</script>`, 'g'))];
        assert.equal(found.length, 1, `compiler.html must contain one ${id} block`);
        return found[0][1];
    };
    const notices = /<details><summary>Third-party notices<\/summary><pre>([\s\S]*?)<\/pre><\/details>/.exec(html);
    assert.ok(notices, 'compiler.html has no third-party notices');
    const runtime = block('runtime');
    const identity = block('identity');
    JSON.parse(runtime);
    JSON.parse(identity);
    return {
        'compiler.js': Buffer.from(block('module'), 'base64'),
        'compiler.wasm': Buffer.from(block('wasm'), 'base64'),
        'jszip.min.js': Buffer.from(block('zip'), 'base64'),
        'worker.js': Buffer.from(block('worker'), 'utf8'),
        'runtime.json': Buffer.from(runtime, 'utf8'),
        'identity.json': Buffer.from(identity, 'utf8'),
        'NOTICES.txt': Buffer.from(unescape(notices[1]), 'utf8')
    };
}

async function regular (file, expected, label) {
    const info = await fs.lstat(file);
    assert.ok(info.isFile(), `Pascual translator requires a regular file: ${label}`);
    const bytes = await fs.readFile(file);
    assert.deepEqual(record(bytes), expected, `Pascual translator member differs from the lock: ${label}`);
    return bytes;
}

export async function unpackArchive (bytes, lock) {
    assert.deepEqual(record(bytes), {bytes: lock.archive.bytes, sha256: lock.archive.sha256},
        'Pascual editor archive differs from the lock');
    const zip = await JSZip.loadAsync(bytes);
    const html = await zip.file('compiler.html')?.async('nodebuffer');
    assert.ok(html, 'Pascual editor archive has no compiler.html');
    assert.deepEqual(record(html), lock.compilerHtml, 'compiler.html differs from the lock');
    const members = unpackCompilerHtml(html.toString('utf8'));
    for (const [name, data] of Object.entries(members)) {
        assert.deepEqual(record(data), lock.files[name], `Unpacked ${name} differs from the lock`);
    }
    assert.deepEqual(JSON.parse(members['identity.json']), lock.identity, 'Editor identity differs from the lock');
    return members;
}

// The GUI cannot read the lock at run time, so its pins are generated from it.
export const renderPins = lock => `// SPDX-License-Identifier: BSD-3-Clause
// Generated by scripts/package-pascual-translator.mjs from pascual-translator.lock.json.
// The Code tab refuses a translator package whose bytes differ from these pins.
export const PASCUAL_TRANSLATOR_PINS = Object.freeze(${JSON.stringify({
        supplier: lock.supplier, compilerHtml: lock.compilerHtml, identity: lock.identity, files: lock.files
    }, null, 4)});
`;

export async function verifyPascualTranslatorPackage (directory = PASCUAL_TRANSLATOR_DESTINATION, lock) {
    lock ||= await readPascualTranslatorLock();
    const names = (await fs.readdir(directory)).sort();
    assert.deepEqual(names, [...PASCUAL_TRANSLATOR_MEMBERS].sort(), 'Pascual translator inventory differs from the lock');
    for (const name of names) await regular(path.join(directory, name), lock.files[name], name);
    assert.equal(await fs.readFile(PASCUAL_TRANSLATOR_PINS, 'utf8'), renderPins(lock),
        'pascual-translator-pins.js differs from the lock; rerun the packager');
    const archive = await fs.readFile(path.join(root, lock.archive.path));
    await unpackArchive(archive, lock);
    return lock;
}

export async function stagePascualTranslator ({destination = PASCUAL_TRANSLATOR_DESTINATION} = {}) {
    const lock = await readPascualTranslatorLock();
    const members = await unpackArchive(await fs.readFile(path.join(root, lock.archive.path)), lock);
    const staging = await fs.mkdtemp(path.join(path.dirname(destination), '.pascual-translator-stage-'));
    try {
        for (const [name, data] of Object.entries(members)) await fs.writeFile(path.join(staging, name), data, {mode: 0o644});
        await fs.rm(destination, {recursive: true, force: true});
        await fs.rename(staging, destination);
        await fs.chmod(destination, 0o755);
    } finally {
        await fs.rm(staging, {recursive: true, force: true});
    }
    await fs.writeFile(PASCUAL_TRANSLATOR_PINS, renderPins(lock));
    return verifyPascualTranslatorPackage(destination, lock);
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    const check = process.argv.includes('--check');
    (check ? verifyPascualTranslatorPackage() : stagePascualTranslator()).then(lock => {
        console.log(`Pascual translator ${check ? 'verified' : 'staged'}: ${PASCUAL_TRANSLATOR_MEMBERS.length} members ` +
            `from compiler.html ${lock.compilerHtml.sha256.slice(0, 12)} (Pascual ${lock.identity.pascualRevision.slice(0, 7)})`);
    }).catch(error => { console.error(error.message); process.exitCode = 1; });
}
