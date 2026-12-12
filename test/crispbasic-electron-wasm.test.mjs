// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {gunzipSync} from 'node:zlib';
import catalogue from '../overlay/scratch-gui/src/lib/bw-basic/electron-wasm.json' with {type: 'json'};
import {loadElectronWasm} from '../overlay/scratch-gui/src/lib/bw-basic/electron-wasm.js';
import {buildCrispBasicWasm} from '../overlay/scratch-gui/src/lib/crispbasic-wasm-build.js';
import {runCompiledWasmInWorker} from '../packages/crisp-basic/src/compiled-wasm-session.mjs';

const base = 'https://brickwright.example/course/';
const folder = new URL('../overlay/scratch-gui/static/electron-wasm/', import.meta.url);
const read = name => readFile(new URL(name, folder));
const piano = catalogue.editions.find(e => e.source === 'piano-de.bas');
const island = catalogue.editions.find(e => e.source === 'island-de.bas');
const pianoAsset = url => {
    const name = [piano.source, piano.module].find(file => url.href === base + 'static/electron-wasm/' + file);
    assert.ok(name, url.href);
    return name;
};

test('fetch only the selected editable source and verified binary relative to the app', async () => {
    const requests = [];
    const {source, application} = await loadElectronWasm(piano, {base, fetcher: async (url, {redirect}) => {
        requests.push(url.href);
        assert.equal(redirect, 'error');
        return new Response(await read(pianoAsset(url)));
    }});
    assert.deepEqual(requests, [piano.source, piano.module].map(name => base + 'static/electron-wasm/' + name));
    assert.equal(source, (await read(piano.source)).toString());
    assert.deepEqual(Buffer.from(application), gunzipSync(await read(piano.module)));
});

test('reject altered, missing and oversized assets and a stale binary digest', async () => {
    const load = (patch, options = {}) => loadElectronWasm({...piano, ...patch}, {base, fetcher: async url => {
        const name = pianoAsset(url);
        if (name === options.missing) return new Response('not found', {status: 404});
        const bytes = await read(name);
        if (name === options.flip) bytes[0] ^= 1;
        return new Response(bytes);
    }});
    for (const name of [piano.source, piano.module]) {
        await assert.rejects(load({}, {flip: name}), /failed verification/);
        await assert.rejects(load({}, {missing: name}), /Could not load/);
    }
    await assert.rejects(load({gzipBytes: piano.gzipBytes - 1}), /Oversized/);
    await assert.rejects(load({bytes: piano.bytes + 1}), /length/);
    await assert.rejects(load({sha256: '0'.repeat(64)}), /failed verification/);
});

test('the build client accepts the graphics request ABI and refuses a renamed import', async () => {
    const [listing, binary] = await Promise.all([read(island.source), read(island.module)]);
    const bytes = gunzipSync(binary);
    const digest = data => createHash('sha256').update(data).digest('hex');
    const build = target => buildCrispBasicWasm(listing.toString(), target, {
        endpointURL: 'http://127.0.0.1:18750/compile',
        fetcher: async () => new Response(bytes, {headers: {
            'Content-Type': 'application/wasm', 'X-Wasm-Target': target,
            'X-Source-SHA256': digest(listing), 'X-Artifact-SHA256': digest(bytes)
        }})
    });
    for (const target of ['wasm32-wasi', 'wasm32-brickwright']) {
        assert.equal((await build(target)).sha256, island.sha256);
    }
    const position = bytes.indexOf(Buffer.from('crispbasic_graphics\x07request'));
    assert.ok(position > 0);
    bytes[position + 'crispbasic_graphics'.length + 1] = 120;
    assert.ok(WebAssembly.validate(bytes));
    await assert.rejects(build('wasm32-wasi'), /unsupported module: crispbasic_graphics/);
});

test('CLOCK and BIORHYTHMS read editable lines through GET, including retry and backspace', async () => {
    for (const [id, keys, error] of [
        ['clock', '99\rQ\r', 'Use a whole number'],
        ['biorhythms', '39022000\rQ\r', 'Invalid date']
    ]) {
        const entry = catalogue.editions.find(e => e.id === id && e.language === 'en');
        const bytes = gunzipSync(await read(entry.module));
        const input = 'x\b' + keys;
        let n = 0;
        const result = await runCompiledWasmInWorker(bytes, {
            timeoutMs: 10000, workspace: {},
            onGraphics(op) {
                if (op !== 4) return [];
                assert.ok(n < input.length);
                return [input.charCodeAt(n++)];
            }
        });
        assert.equal(result.exitCode, 0);
        assert.equal(n, input.length);
        const text = Buffer.from(result.stdout).toString('latin1');
        assert.ok(text.includes('x\b \b'));
        assert.ok(text.includes(error));
    }
});

test('generic build and import routes do not acquire a learner workspace', async () => {
    const [listing, binary] = await Promise.all([read(piano.source), read(piano.module)]);
    const bytes = gunzipSync(binary);
    const digest = data => createHash('sha256').update(data).digest('hex');
    const target = 'wasm32-brickwright';
    await assert.rejects(buildCrispBasicWasm(listing.toString(), target, {
        endpointURL: 'http://127.0.0.1:18750/compile',
        fetcher: async () => new Response(bytes, {headers: {
            'Content-Type': 'application/wasm', 'X-Wasm-Target': target,
            'X-Source-SHA256': digest(listing), 'X-Artifact-SHA256': digest(bytes)
        }})
    }), /unsupported module: crispbasic_file/);
    await assert.rejects(runCompiledWasmInWorker(bytes, {onGraphics: () => []}), /explicit workspace/);
});
