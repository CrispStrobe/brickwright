// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {createServer} from 'node:http';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';

const [imagesDir, ackDir, nativeReport, extraCases] = process.argv.slice(2);
if (!imagesDir || !ackDir) throw new Error('Usage: node verify-browser.mjs P5_IMAGES_DIR ACK_WASM_DIR [NATIVE_REPORT.json] [SUPPLIER_CASES.json]');
const here = path.dirname(fileURLToPath(import.meta.url));
const ackFiles = ['em.mjs', 'em-worker.mjs', 'em-runtime.mjs', 'cpm-runtime.mjs', 'cpm.mjs',
    'manifest.json', 'stage-em-int.mjs', 'stage-em-int.wasm'];
const files = new Map([['/worker.mjs', path.join(here, 'worker.mjs')]]);
for (const name of ['build.json', 'pcom.em', 'pint.em']) files.set('/p5/' + name, path.join(imagesDir, name));
for (const name of ackFiles) files.set('/ack/' + name, path.join(ackDir, name));

// The fixture cache contains only the worker adapter and its declared local dependencies.
// Closing the HTTP server prevents an accidental network fallback, including from a nested worker.
const sw = `
self.addEventListener('install', event => event.waitUntil((async () => {
    const cache = await caches.open('p5-evaluation');
    await cache.addAll(${JSON.stringify(['/', ...files.keys()])});
    await self.skipWaiting();
})()));
self.addEventListener('activate', event => event.waitUntil(self.clients.claim()));
self.addEventListener('fetch', event => event.respondWith((async () => {
    const cached = await caches.match(event.request);
    if (!cached) return new Response('Uncached URL', {status: 404});
    return cached;
})()));
`;
const app = '<!doctype html><meta charset="utf-8"><link rel="icon" href="data:,"><title>Pascal-P5 worker evaluation</title>';
const server = createServer(async (request, response) => {
    try {
        const url = new URL(request.url, 'http://localhost');
        const file = files.get(url.pathname);
        if (url.pathname === '/') response.writeHead(200, {'Content-Type': 'text/html'}).end(app);
        else if (url.pathname === '/sw.js') response.writeHead(200, {'Content-Type': 'text/javascript'}).end(sw);
        else if (file) {
            const type = file.endsWith('.mjs') ? 'text/javascript' : 'application/octet-stream';
            response.writeHead(200, {'Content-Type': type}).end(await readFile(file));
        } else response.writeHead(404).end();
    } catch (error) {
        response.destroy(error);
    }
});
await new Promise((resolve, reject) => server.once('error', reject).listen(0, '127.0.0.1', resolve));
const origin = `http://127.0.0.1:${server.address().port}`;
let browser;
try {
    browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
    const context = await browser.newContext();
    let workers = 0;
    const open = async () => {
        const page = await context.newPage();
        page.on('worker', worker => {
            assert.equal(worker.url(), origin + '/ack/em-worker.mjs');
            workers++;
        });
        return page;
    };
    let page = await open();
    await page.goto(origin);
    await page.evaluate(() => navigator.serviceWorker.register('/sw.js').then(() => true));
    await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller), null, {timeout: 30000});
    await context.setOffline(true);
    const closed = new Promise(resolve => server.close(resolve));
    server.closeAllConnections();
    await closed;
    const loadRunner = () => page.evaluate(async () => {
        const {createP5Runner} = await import('/worker.mjs');
        window.runP5 = await createP5Runner({ackURL: location.origin + '/ack/', imagesURL: location.origin + '/p5/'});
    });
    await loadRunner();

    // Simulate local package damage after the download. Initialization must refuse a
    // changed receipt, an incompatible host manifest and an image with EM22 word sizes.
    for (const member of ['/p5/build.json', '/ack/manifest.json', '/p5/pcom.em']) {
        const message = await page.evaluate(async member => {
            const cache = await caches.open('p5-evaluation');
            const saved = await cache.match(member);
            const damaged = new Uint8Array(await saved.clone().arrayBuffer());
            if (member.endsWith('.em')) {
                damaged[8] = 2;
                damaged[10] = 2;
            } else damaged[0] ^= 1;
            await cache.put(member, new Response(damaged));
            try {
                const {createP5Runner} = await import('/worker.mjs');
                await createP5Runner({ackURL: location.origin + '/ack/', imagesURL: location.origin + '/p5/'});
                return null;
            } catch (error) {
                return error.message;
            } finally {
                await cache.put(member, saved);
            }
        }, member);
        assert.equal(message, 'Package integrity check failed: ' + path.basename(member));
    }
    assert.equal(workers, 0);

    const fixture = name => readFile(path.join(here, 'fixtures', name + '.pas'), 'utf8');
    const run = (source, stdin = '', timeoutMs) => page.evaluate(async ({source, stdin, timeoutMs}) => {
        const phases = [];
        const result = await window.runP5(source, {stdin, timeoutMs, onProgress: ({phase, event}) => {
            if (event === 'start') phases.push(phase);
        }});
        if (result.pcode) result.pcode = Array.from(result.pcode);
        if (result.stdoutBytes) result.stdoutBytes = Array.from(result.stdoutBytes);
        return {result, phases};
    }, {source, stdin, timeoutMs});
    const product = await fixture('product');
    const edited = product.replace('6 * 7', '6 * 8');
    const expectOutput = async (source, expected, stdin, timeoutMs) => {
        const {result, phases} = await run(source, stdin, timeoutMs);
        assert.equal(result.status, 'ok', result.diagnostics);
        assert.deepEqual(phases, ['compile', 'execute']);
        assert.equal(result.stdout, expected);
        assert.deepEqual(result.stdoutBytes, Array.from(expected, char => char.charCodeAt(0)));
        return {pcodeBytes: result.pcode.length,
            pcodeSha256: createHash('sha256').update(Uint8Array.from(result.pcode)).digest('hex')};
    };
    const decks = {};
    decks.product = await expectOutput(product, '42\n');
    decks.edited = await expectOutput(edited, '48\n');
    assert.notEqual(decks.edited.pcodeSha256, decks.product.pcodeSha256);

    const invalid = await run(await fixture('undeclared'));
    assert.deepEqual(invalid.phases, ['compile']);
    assert.equal(invalid.result.status, 'compile-error');
    assert.equal(invalid.result.filename, 'main.pas');
    assert.equal(invalid.result.line, 3);
    assert.match(invalid.result.diagnostics, /\bmissing\b/);
    assert.match(invalid.result.diagnostics, /^\s*3 +\*{4} +\^104$/m);
    assert.match(invalid.result.diagnostics, /104  Identifier not declared/);
    assert.match(invalid.result.diagnostics, /Errors in program: 1/);
    decks.scoped = await expectOutput(await fixture('scoped'), '18 24\n', '3\n');
    if (nativeReport) {
        const native = JSON.parse(await readFile(nativeReport, 'utf8'));
        for (const [name, actual] of Object.entries(decks)) {
            assert.equal(actual.pcodeSha256, native[name].pcodeSha256, name);
            assert.equal(actual.pcodeBytes, native[name].pcodeBytes, name);
        }
    }

    const bounds = await fixture('bounds');
    const failure = await run(bounds, '3\n');
    assert.deepEqual(failure.phases, ['compile', 'execute']);
    assert.equal(failure.result.status, 'runtime-error');
    assert.equal(failure.result.filename, 'main.pas');
    assert.equal(failure.result.line, 6);
    assert.match(failure.result.diagnostics, /\*\*\* Runtime error \[6\]: Value out of range/);
    await expectOutput(bounds, '8\n', '2\n');
    await expectOutput("program words(output);\nbegin\n  writeln('*** Runtime error'); writeln('program complete')\nend.",
        '*** Runtime error\nprogram complete\n');

    const unicode = await run("program text(output);\nbegin writeln('Ω') end.");
    assert.deepEqual(unicode.phases, []);
    assert.equal(unicode.result.status, 'compile-error');
    assert.equal(unicode.result.filename, 'main.pas');
    assert.equal(unicode.result.line, 2);
    assert.match(unicode.result.diagnostics, /U\+03A9/);
    const badInput = await run(product, 'é');
    assert.deepEqual(badInput.phases, []);
    assert.equal(badInput.result.status, 'input-error');
    assert.match(badInput.result.diagnostics, /stdin:1.*U\+00E9/);
    await expectOutput('program bytes(output); begin write(chr(233)); write(chr(128)) end.', '\u00e9\u0080');

    const stopped = await page.evaluate(async () => {
        const controller = new AbortController();
        try {
            await window.runP5('program loop(output); begin while true do begin end end.', {
                signal: controller.signal,
                onProgress: ({phase, event}) => {
                    if (phase === 'execute' && event === 'start') setTimeout(() => controller.abort(), 100);
                }
            });
        } catch (error) {
            return {name: error.name, code: error.code};
        }
        return null;
    });
    assert.deepEqual(stopped, {name: 'AbortError', code: 'ABORTED'});
    assert.deepEqual(await expectOutput(edited.trimEnd().replaceAll('\n', '\r'), '48\n'), decks.edited);
    assert.equal(workers, 19);
    console.log(`Chromium ${browser.version()}: server closed, browser offline. ${workers} fresh ACK EM workers.\n` +
        'Product 42, edited 48; undeclared name rejected before execution; nested VAR and stdin: 18 24;\n' +
        'range error detected, diagnostic-like output preserved; infinite loop stopped, CR-only unterminated edit rerun: 48.');
    console.log(JSON.stringify(decks, null, 2));
    const cases = extraCases ? JSON.parse(await readFile(extraCases, 'utf8')) : [];
    if (cases.length) {
        // Reopening the page also verifies the cached host can start a new session offline.
        await page.close();
        page = await open();
        await page.goto(origin);
        await loadRunner();
    }
    for (const example of cases) {
        // The full supplier vector corpus evaluates 256 byte values through two Pascal routines.
        const actual = await expectOutput(example.source, example.stdout, example.stdin, 180_000);
        assert.equal(actual.pcodeSha256, example.pcodeSha256, example.name);
        assert.equal(actual.pcodeBytes, example.pcodeBytes, example.name);
        console.log(`${example.name}: ${example.stdout.trimEnd()}, ${actual.pcodeBytes} P-code bytes, SHA-256 ${actual.pcodeSha256}`);
    }
    assert.equal(workers, 19 + 2 * cases.length);

} finally {
    if (server.listening) {
        server.close();
        server.closeAllConnections();
    }
    await browser?.close();
}
