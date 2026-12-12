// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {once} from 'node:events';
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import test from 'node:test';

// A tiny module with the three mixed debugger imports and an empty _start.
// All lengths fit a single LEB128 byte. Use the real browser validator.
const str = text => [text.length, ...Buffer.from(text)];
const section = (id, ...body) => [id, body.length, ...body];
const imports = ['probe', 'read_command', 'write'].flatMap((name, i) =>
    [...str('crispbasic_debug'), ...str(name), 0, i]);
const bytes = Buffer.from([0, 97, 115, 109, 1, 0, 0, 0,
    ...section(1, 4, 96, 1, 127, 1, 127, 96, 2, 127, 127, 1, 127, 96, 2, 127, 127, 0, 96, 0, 0),
    ...section(2, 3, ...imports), ...section(3, 1, 3),
    ...section(7, 1, ...str('_start'), 0, 3), ...section(10, 1, 2, 0, 11)]);
const hash = data => createHash('sha256').update(data).digest('hex');

test('Electron compiled checkpoints survive a new page and reject mismatched cache entries', {
    skip: process.env.BW_ELECTRON_BROWSER !== '1', timeout: 60000
}, async t => {
    const {chromium} = await import('playwright');
    const modules = new Map(await Promise.all(['distribution-policy', 'crispbasic-checkpoint-cache',
        'crispbasic-wasm-build'].map(async name => ['/' + name + '.js',
        await readFile(new URL('../overlay/scratch-gui/src/lib/' + name + '.js', import.meta.url))])));
    let calls = 0, revision = true;
    const server = createServer(async (req, res) => {
        res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
        res.setHeader('Cross-Origin-Embedder-Policy', 'require-corp');
        if (req.method === 'POST') {
            calls++;
            let body = '';
            for await (const chunk of req) body += chunk;
            const {source, target, assembler} = JSON.parse(body);
            if (revision) res.setHeader('X-CrispBASIC-Revision', 'a'.repeat(40));
            res.writeHead(200, {'Content-Type': 'application/wasm', 'X-Wasm-Debug': 'mixed-1',
                'X-Wasm-Assembler': assembler, 'X-Wasm-Target': target,
                'X-Source-SHA256': hash(source), 'X-Artifact-SHA256': hash(bytes)});
            res.end(bytes);
        } else if (modules.has(req.url)) {
            res.writeHead(200, {'Content-Type': 'text/javascript'}).end(modules.get(req.url));
        } else {
            res.writeHead(200, {'Content-Type': 'text/html'}).end('<script>window.process={env:{}}</script>');
        }
    });
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    t.after(() => server.close());
    const origin = 'http://127.0.0.1:' + server.address().port;
    const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
    t.after(() => browser.close());
    const context = await browser.newContext();
    const open = async () => {
        const page = await context.newPage();
        await page.goto(origin);
        await page.evaluate(async () => {
            window.adapter = await import('/crispbasic-wasm-build.js');
            window.cache = await import('/crispbasic-checkpoint-cache.js');
        });
        return page;
    };
    let page = await open();
    const build = async (changes = {}, expected = 1) => {
        const before = calls;
        const result = await page.evaluate(async ({source = 'PRINT 42', target = 'wasm32-wasi',
            path = '/compile', history = 'history A', save = false}) => {
            const artifact = await adapter.buildCrispBasicWasm(source, target, {
                endpointURL: location.origin + path, assembler: 'nmos6502', debug: true, checkpoint: history
            });
            return {bytes: [...artifact.bytes], saved: save && await artifact.saveForCheckpoint?.(history)};
        }, changes);
        assert.equal(calls - before, expected, JSON.stringify(changes));
        assert.deepEqual(result.bytes, [...bytes]);
        return result.saved;
    };
    assert.equal(await build({save: true}), true);
    await page.close();
    page = await open();
    await context.setOffline(true);
    await build({}, 0);
    await assert.rejects(build({history: 'history B'}), /No matching local build/);
    assert.equal(calls, 1);
    await context.setOffline(false);
    for (const drift of [{history: 'history B'}, {target: 'wasm32-brickwright'}, {path: '/elsewhere'},
        {source: 'PRINT 43'}]) await build(drift);

    // Simulate corruption that still passes WebAssembly.validate by adding
    // an empty custom section. The saved digest must catch the change.
    const seed = await page.evaluate(async () => {
        const request = req => new Promise((resolve, reject) => {
            req.onsuccess = () => resolve(req.result);
            req.onerror = () => reject(req.error);
        });
        const db = await request(indexedDB.open('bw-crispbasic-checkpoints'));
        const [record] = await request(db.transaction('artifacts').objectStore('artifacts').getAll());
        db.close();
        record.bytes = Uint8Array.of(...record.bytes, 0, 1, 0);
        if (!await cache.putCheckpointArtifact(record.key, record)) throw new Error('Cannot seed damaged record');
        return {key: record.key, compiler: record.compiler};
    });
    await build();
    // Even a correctly hashed module must pass mixed debugger ABI checks.
    const empty = [...bytes.subarray(0, 8)];
    const sha256 = hash(Buffer.from(empty));
    const binding = hash(JSON.stringify([seed.key, hash('PRINT 42'), seed.compiler, sha256]));
    assert.equal(await page.evaluate(({key, compiler, binding, sha256, empty}) =>
        cache.putCheckpointArtifact(key, {bytes: Uint8Array.from(empty), compiler, binding, sha256}),
    {...seed, binding, sha256, empty}), true);
    assert.equal(await build({save: true}), true);
    await build({}, 0);
    await page.evaluate(() => adapter.forgetCrispBasicCheckpoint('wasm32-wasi', 'history A', location.origin + '/compile'));
    await build();
    revision = false;
    assert.ok(!await build({save: true}));
    await build();
    revision = true;

    assert.deepEqual(await page.evaluate(async () => {
        const key = n => String(n).padStart(64, '0');
        const entry = {bytes: Uint8Array.of(0, 97, 115, 109, 1, 0, 0, 0),
            sha256: key(2), binding: key(3), compiler: 'b'.repeat(40)};
        for (const n of [0, 1, 2, 3, 4, 5, 6, 7, 0, 8]) await cache.putCheckpointArtifact(key(n), entry);
        const items = await Promise.all(Array.from({length: 9}, (_, n) => cache.getCheckpointArtifact(key(n))));
        return items.flatMap((item, n) => item ? [n] : []);
    }), [0, 2, 3, 4, 5, 6, 7, 8]);
    await page.evaluate(() => {
        Object.defineProperty(window, 'indexedDB', {
            get () { throw new DOMException('Disabled', 'SecurityError'); }
        });
    });
    assert.ok(!await build({save: true}));
    await build();
});
