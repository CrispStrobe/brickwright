#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
// Rebuild with pinned emcc, or verify the shipped ABI, sources, generated C
// and payload hashes without requiring a C toolchain. --check --rebuild also
// relinks every edition and compares the uncompressed WebAssembly byte for byte.
import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdir, mkdtemp, readFile, readdir, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseArgs, promisify} from 'node:util';
import {gunzipSync, gzipSync} from 'node:zlib';
import lock from '../crispbasic-compiler.lock.json' with {type: 'json'};
import {compileSource} from '../packages/crisp-basic/src/compiler/index.mjs';
import {buildCompiledC} from '../packages/crisp-basic/src/compiler-targets.mjs';
import {verifyCompiledWasm} from '../packages/crisp-basic/src/compiler-extended-targets.mjs';
import {resolveToolCommand} from '../packages/crisp-basic/src/toolchain-command.mjs';
import toolchain from '../packages/crisp-basic/wasm/toolchain.lock.json' with {type: 'json'};
import {editions, journeys} from './probe-electron-compilers.mjs';
import {wasmIntroSource, wasmHandoffSource} from './lib/electron-wasm-intro.mjs';
import {wasmRecordSource} from './lib/electron-wasm-records.mjs';
import {controllerSource} from './lib/electron-wasm-source.mjs';

const gui = resolve(import.meta.dirname, '../overlay/scratch-gui');
const directory = join(gui, 'static/electron-wasm');
const manifestPath = join(gui, 'src/lib/bw-basic/electron-wasm.json');
const target = 'wasm32-brickwright';
const {version, commit} = toolchain.emscripten;
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');

// The controller's live keyboard handles a Return key previously sent
// separately over WASI stdin in CLOCK and BIORHYTHMS.
export const controllerJourneys = Object.fromEntries(Object.entries(journeys)
    .map(([id, [keys, ...expected]]) => [id, [
        (id === 'biorhythms' || id === 'clock' ? '\r' : '') + keys, ...expected
    ]]));

async function emcc() {
    const cc = process.env.EMCC || 'emcc';
    const {executable, args} = resolveToolCommand(cc, ['--version']);
    const {stdout} = await promisify(execFile)(executable, args, {timeout: 15000});
    if (!stdout.split('\n')[0].includes(version + ' (' + commit + ')')) {
        throw new Error('Set EMCC to the pinned Emscripten ' + version + ' (' + commit + ').');
    }
    return cc;
}

async function link(c, cc, work) {
    const sourcePath = join(work, 'activity.c');
    const output = join(work, 'activity.wasm');
    await writeFile(sourcePath, c);
    await buildCompiledC({sourcePath, target, output, cc});
    return readFile(output);
}

function receipt({id, language, filename}, source, c, module, wasm, gzip) {
    const {imports} = verifyCompiledWasm(wasm, target);
    // The controller supplies the graphics keyboard. No preloaded stdin,
    // circuit pins or external filesystem. File calls use a private snapshot.
    assert.ok(imports.some(i => i.module === 'crispbasic_graphics') &&
        imports.every(i => i.module === 'crispbasic_graphics' || i.module === 'crispbasic_file' ||
            (i.module === 'wasi_snapshot_preview1' && i.name !== 'fd_read')), 'Unexpected imports in ' + module);
    return {id, language, source: filename, sourceBytes: Buffer.byteLength(source), sourceSha256: sha256(source),
        cSha256: sha256(c), module, bytes: wasm.length, sha256: sha256(wasm),
        gzipBytes: gzip.length, gzipSha256: sha256(gzip)};
}

export async function packageElectronWasm({check = false, rebuild = !check, assets = directory, manifest = manifestPath} = {}) {
    if (!check && !rebuild) throw new Error('A new catalogue needs a fresh build');
    await Promise.all(Object.entries(lock.files).map(async ([name, expected]) => {
        const data = await readFile(resolve(import.meta.dirname, '../packages/crisp-basic', name));
        assert.equal(sha256(data), expected.sha256, 'Compiler differs from the reviewed lock: ' + name);
    }));
    const listings = await editions();
    const files = new Map();
    const catalogue = {version: 2, target, commit: lock.commit, emscripten: version, emscriptenCommit: commit, editions: []};
    const cc = rebuild ? await emcc() : null;
    const work = rebuild ? await mkdtemp(join(tmpdir(), 'electron-wasm-')) : null;
    try {
        for (const listing of listings) {
            const {filename} = listing;
            assert.match(filename, /^[a-z]+-(en|de)\.bas$/);
            const source = listing.id === 'intro' ? wasmIntroSource(listing) : controllerSource(listing);
            // The editable, exportable listing works without a data workspace.
            // Only these reproducible catalogue builds get the host adapters.
            const lesson = wasmRecordSource({...listing, source});
            const compiled = wasmHandoffSource({...listing, source: lesson});
            const {c} = compileSource(compiled, {filename, target, allowFileIO: true});
            const module = filename.replace(/\.bas$/, '.wasm.bin');
            const binary = rebuild ? await link(c, cc, work) : null;
            let gzip, wasm;
            if (check) {
                const [actual, packed] = await Promise.all([readFile(join(assets, filename)), readFile(join(assets, module))]);
                assert.ok(actual.equals(Buffer.from(source)), 'Stale Electron BASIC source: ' + filename);
                gzip = packed;
                wasm = gunzipSync(gzip, {maxOutputLength: 1024 * 1024});
                if (binary) assert.ok(binary.equals(wasm), 'Rebuilt WASM differs: ' + module);
            } else {
                wasm = binary;
                gzip = gzipSync(wasm, {level: 9});
                gzip[9] = 255; // No host OS in the gzip header. Node emits zero mtime.
            }
            catalogue.editions.push(receipt(listing, source, c, module, wasm, gzip));
            files.set(filename, source);
            files.set(module, gzip);
        }
    } finally {
        if (work) await rm(work, {recursive: true, force: true});
    }
    if (check) {
        const [entries, record] = await Promise.all([readdir(assets), readFile(manifest, 'utf8')]);
        assert.deepEqual(entries.sort(), [...files.keys()].sort(), 'Unexpected Electron WASM assets');
        assert.deepEqual(JSON.parse(record), catalogue, 'Stale Electron WASM catalogue or payload');
    } else {
        // Finish all 38 compilations before touching the previous working set.
        await mkdir(assets, {recursive: true});
        await Promise.all([...files].map(([name, data]) => writeFile(join(assets, name), data)));
        await writeFile(manifest, JSON.stringify(catalogue, null, 2) + '\n');
    }
    return catalogue;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    const {values} = parseArgs({options: {check: {type: 'boolean'}, rebuild: {type: 'boolean'}}});
    const result = await packageElectronWasm(values);
    console.log('Electron WASM ' + (values.check ? 'verified' : 'packaged') + ': ' + result.editions.length + ' editions.');
}
