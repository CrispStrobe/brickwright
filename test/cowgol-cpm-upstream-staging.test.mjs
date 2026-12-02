// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {fileURLToPath} from 'node:url';
import JSZip from 'jszip';

const stage = fileURLToPath(new URL('../scripts/stage-cowgol-cpm-upstream.py', import.meta.url));
const revision = 'a'.repeat(40);
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const tools = ['cowasm-8080', 'cowasm-z80', 'cowfe-16bit', 'cowbe-8080', 'cowbe-z80', 'cowlink-ncpm', 'cowlink-ncpmz'];
const notices = ['COPYING', 'COPYING.brickwright', 'COPYING.emscripten', 'COPYING.musl',
    'COPYING.compiler-rt', 'COPYING.libcxx', 'COPYING.libcxxabi'];

async function supplierZip (prefix, changedFile) {
    const zip = new JSZip();
    const files = [...notices, ...tools.flatMap(tool => [tool + '.mjs', tool + '.wasm'])]
        .map(name => [name, Buffer.from(name)]);
    files.push(['runtime.json', Buffer.from(JSON.stringify({files: {
        '/cowgol/rt/cpmz/cowgol.coo': {encoding: 'base64', content: 'AQI='}
    }}))]);
    for (const [name, bytes] of files) {
        zip.file(prefix + name, changedFile === name ? Buffer.alloc(bytes.length) : bytes, {createFolders: false});
    }
    zip.file(prefix + 'manifest.json', JSON.stringify({
        sourceRepository: 'https://github.com/CrispStrobe/cowgol',
        sourceCommit: revision,
        sourceDirty: false,
        sourceChangedDuringBuild: false,
        target: 'cowgol-cpm-wasm-tools',
        targets: ['cpmz80', 'cpm8080'],
        compilerVersion: 'emcc 3.1.64 qualification',
        files: files.map(([path, bytes]) => ({path, size: bytes.length, sha256: sha256(bytes)}))
    }), {createFolders: false});
    return zip.generateAsync({type: 'nodebuffer'});
}

for (const [layout, prefix] of [['Actions', ''], ['supplier', 'cowgol-cpm-wasm-tools/']]) {
    test(`staging verifies and reads the ${layout} Cowgol compiler archive`, async t => {
        const directory = await mkdtemp(join(tmpdir(), 'cowgol-cpm-stage-'));
        t.after(() => rm(directory, {recursive: true, force: true}));
        const input = join(directory, 'package.zip');
        const output = join(directory, 'staged');
        const archive = await supplierZip(prefix);
        await writeFile(input, archive);
        execFileSync('python3', [stage, input, revision, sha256(archive), output], {stdio: 'pipe'});

        const manifest = JSON.parse(await readFile(join(output, 'manifest.json'), 'utf8'));
        assert.equal(manifest.cowgolCommit, revision);
        assert.equal(manifest.upstreamArchiveSha256, sha256(archive));
        assert.deepEqual(Object.keys(manifest.tools), tools);
        assert.equal(await readFile(join(output, 'cowasm-z80.wasm'), 'utf8'), 'cowasm-z80.wasm');
        assert.deepEqual(await readFile(join(output, 'rt/cpmz/cowgol.coo')), Buffer.from([1, 2]));
    });
}

test('staging refuses a modified Actions payload even when the archive checksum matches', async t => {
    const directory = await mkdtemp(join(tmpdir(), 'cowgol-cpm-stage-'));
    t.after(() => rm(directory, {recursive: true, force: true}));
    const input = join(directory, 'package.zip');
    const output = join(directory, 'staged');
    const archive = await supplierZip('', 'cowasm-z80.wasm');
    await writeFile(input, archive);

    assert.throws(() => execFileSync('python3', [stage, input, revision, sha256(archive), output], {stdio: 'pipe'}),
        error => error.status === 1 && /supplier file differs: cowasm-z80\.wasm/.test(error.stderr));
    await assert.rejects(readFile(join(output, 'manifest.json')), {code: 'ENOENT'});
});
