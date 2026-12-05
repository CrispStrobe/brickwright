// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {createServer} from 'node:http';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium, firefox} from 'playwright';
import hostLock from './ack-host.lock.json' with {type: 'json'};

const [imagesDir, ackDir, nativeReport, extraCases] = process.argv.slice(2);
if (!imagesDir || !ackDir) throw new Error('Usage: node verify-browser.mjs P5_IMAGES_DIR ACK_WASM_DIR [NATIVE_REPORT.json] [SUPPLIER_CASES.json]');
const here = path.dirname(fileURLToPath(import.meta.url));
const browserName = process.env.P5_BROWSER || 'chromium';
const engine = {chromium, firefox}[browserName];
if (!['chromium', 'firefox'].includes(browserName)) throw new Error('P5_BROWSER must be chromium or firefox');

// The candidate runs under a distinct receipt on this qualification origin.
// The emitted production worker continues to trust its original receipt.
let candidateWorker;
if (process.env.P5_PAGED_DEFINEDNESS === '1') {
    const shipped = 'c7ec4a84778720fa2ce0b60d6a3ca2be39d3fabb578b0db9dfb301d9a203c910';
    const paged = '318c16dae34194688fb49d61f8dbe5bbf20f3b5168657bb7cff955caa5e46654';
    const worker = await readFile(path.join(here, 'worker.mjs'), 'utf8');
    assert.equal(worker.split(shipped).length, 2, 'expected exactly one shipped P5 receipt pin');
    candidateWorker = worker.replace(shipped, paged);
}
const ackFiles = ['em.mjs', 'em-worker.mjs', 'em-runtime.mjs', 'cpm-runtime.mjs', 'cpm.mjs',
    'manifest.json', 'stage-em-int.mjs', 'stage-em-int.wasm'];
const files = new Map(['worker.mjs', 'ack-host.lock.json'].map(name => ['/' + name, path.join(here, name)]));
for (const name of ['build.json', 'pcom.em', 'pint.em']) files.set('/p5/' + name, path.join(imagesDir, name));
for (const name of ackFiles) files.set('/ack/' + name, path.join(ackDir, name));

// Optional qualification of the three JS modules from ACK #175 on the
// released interpreter. This substitution is local to the test origin.
const candidate = process.env.P5_STDOUT_CANDIDATE;
const live = hostLock.liveStdout || Boolean(candidate);
if (live) {
    const codeLib = process.env.P5_CODE_LIB || path.resolve(here, '../../../overlay/scratch-gui/src/lib');
    for (const name of ['bw-lang/pascal-p5.js', 'code-execution-session.js']) {
        files.set('/code/' + name, path.join(codeLib, name));
    }
}
if (candidate) {
    const hashes = {
        'em.mjs': 'd6a8d8395b49b4b4f6220ec4b1d6c18e115f0b2ec9f0f7189956e7a8ecf0337d',
        'em-runtime.mjs': '6eb86602b2515d9bdf46aeeac8b81ed382f0a08dbcf9f2414a0231bf80a40f8b',
        'em-worker.mjs': '0cbfca58431976496a540d445464559ceff0c9e2533c21cd0c443fd0089b77ce'
    };
    for (const [name, digest] of Object.entries(hashes)) {
        const file = path.join(candidate, name);
        assert.equal(createHash('sha256').update(await readFile(file)).digest('hex'), digest, name);
        files.set('/ack/' + name, file);
    }
}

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
            const types = {'.mjs': 'text/javascript', '.js': 'text/javascript', '.json': 'application/json'};
            const type = types[path.extname(file)] || 'application/octet-stream';
            const body = url.pathname === '/worker.mjs' && candidateWorker ? candidateWorker : await readFile(file);
            response.writeHead(200, {'Content-Type': type}).end(body);
        } else response.writeHead(404).end();
    } catch (error) {
        response.destroy(error);
    }
});
await new Promise((resolve, reject) => server.once('error', reject).listen(0, '127.0.0.1', resolve));
const origin = `http://127.0.0.1:${server.address().port}`;
let browser;
try {
    const executablePath = process.env[`PLAYWRIGHT_${browserName.toUpperCase()}_EXECUTABLE_PATH`];
    browser = await engine.launch({executablePath});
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
    // Closing the only asset origin below also prevents Firefox network fallback.
    if (browserName === 'chromium') await context.setOffline(true);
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
        let observed = '';
        const result = await window.runP5(source, {stdin, timeoutMs, onStdout: text => { observed += text; }, onProgress: ({phase, event}) => {
            if (event === 'start') phases.push(phase);
        }});
        if (result.pcode) result.pcode = Array.from(result.pcode);
        if (result.stdoutBytes) result.stdoutBytes = Array.from(result.stdoutBytes);
        return {result, phases, observed};
    }, {source, stdin, timeoutMs});
    const product = await fixture('product');
    const edited = product.replace('6 * 7', '6 * 8');
    const expectOutput = async (source, expected, stdin, timeoutMs) => {
        const {result, phases, observed} = await run(source, stdin, timeoutMs);
        assert.equal(result.status, 'ok', result.diagnostics);
        assert.deepEqual(phases, ['compile', 'execute']);
        assert.equal(result.stdout, expected);
        assert.equal(observed, expected);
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

    const terminal = "program bytes(output); begin writeln; writeln('program complete'); write(chr(0), chr(128), chr(255)) end.";
    await expectOutput(terminal, '\nprogram complete\n\x00\x80\xff');
    const faultWithOutput = await run(bounds.replace('readln(idx)',
        "writeln('    3 **** ^104'); writeln('104  User text'); writeln('*** Runtime error [33]: User text'); readln(idx)"), '3\n');
    assert.equal(faultWithOutput.result.status, 'runtime-error');
    assert.equal(faultWithOutput.observed, '    3 **** ^104\n104  User text\n*** Runtime error [33]: User text\n');
    assert.match(faultWithOutput.result.runtimeDiagnostic.trim(), /^\*\*\* Runtime error \[6\]: Value out of range$/);

    const stopped = await page.evaluate(async live => {
        const controller = new AbortController();
        let output = '';
        try {
            await window.runP5("program loop(output); begin writeln('ready'); while true do begin end end.", {
                // Starting pint can take over ten seconds before it reaches guest code.
                // Use the Stage host's normal phase deadline for the Stop-on-output check.
                onStdout: text => {
                    output += text;
                    if (live && output === 'ready') controller.abort();
                },
                signal: controller.signal,
                onProgress: ({phase, event}) => {
                    if (!live && phase === 'execute' && event === 'start') setTimeout(() => controller.abort(), 100);
                }
            });
        } catch (error) {
            return {name: error.name, code: error.code, output};
        }
        return null;
    }, live);
    assert.deepEqual(stopped, {name: 'AbortError', code: 'ABORTED', output: live ? 'ready' : ''});
    assert.deepEqual(await expectOutput(edited.trimEnd().replaceAll('\n', '\r'), '48\n'), decks.edited);
    assert.equal(workers, 23);
    console.log(`${browserName} ${browser.version()}: asset server closed. ${workers} fresh ACK EM workers.\n` +
        'Product 42, edited 48; undeclared name rejected before execution; nested VAR and stdin: 18 24;\n' +
        'range error detected, diagnostic-like output preserved; infinite loop stopped, CR-only unterminated edit rerun: 48.');
    console.log(JSON.stringify(decks, null, 2));
    if (live) {
        const observed = await page.evaluate(async () => {
            const {createP5CodeSession} = await import('/code/bw-lang/pascal-p5.js');
            const loadRunner = async () => window.runP5;
            const outputs = [];
            const loop = createP5CodeSession({
                code: "program loop(output); begin writeln('ready'); while true do begin end end.",
                loadRunner,
                onOutput: text => {
                    outputs.push(text);
                    if (text === 'ready') loop.stop();
                }
            });
            const stopped = await loop.promise;
            const rerun = await createP5CodeSession({
                code: 'program edit(output); begin writeln(6 * 8:1) end.',
                loadRunner,
                onOutput: text => outputs.push(text)
            }).promise;
            return {stop: stopped.status, first: stopped.output, next: rerun.status, result: rerun.output, outputs};
        });
        assert.equal(observed.stop, 'stopped');
        assert.equal(observed.first, 'ready');
        assert.equal(observed.next, 'completed');
        assert.equal(observed.result, '48\n');
        assert.equal(observed.outputs[0], 'ready');
        assert.equal(observed.outputs.at(-1), '48\n');
        console.log('Code session received ready while pint was running, stopped that session, and received 48 on restart.');
    }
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
    assert.equal(workers, 23 + (live ? 4 : 0) + 2 * cases.length);

} finally {
    if (server.listening) {
        server.close();
        server.closeAllConnections();
    }
    await browser?.close();
}
