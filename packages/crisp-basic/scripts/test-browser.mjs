#!/usr/bin/env node
// Exercise the real headless WASM core in browser module workers.
import assert from 'node:assert/strict';
import {access, readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {dirname, extname, isAbsolute, relative, resolve, sep} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {setTimeout as delay} from 'node:timers/promises';
import test, {after, before} from 'node:test';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const fixture = `<!doctype html><meta charset="utf-8"><title>CrispBASIC browser tests</title>
<script type="module">
import * as crispbasic from '/browser.mjs';
window.crispbasic = crispbasic;
</script>`;
const mime = new Map([
    ['.mjs', 'text/javascript'], ['.js', 'text/javascript'],
    ['.wasm', 'application/wasm'], ['.html', 'text/html'], ['.json', 'application/json']
]);
let browser;
let server;
let origin;

before(async () => {
    await access(resolve(root, '.build/wasm/crispbasic.mjs')).catch(() => {
        throw new Error('Browser tests require the real WASM build. Run npm run build:wasm first.');
    });
    await access(resolve(root, '.build/wasm/crispbasic.wasm'));
    const override = process.env.CRISP_BASIC_PLAYWRIGHT;
    const moduleName = override && isAbsolute(override) ? pathToFileURL(override).href : override || 'playwright';
    let chromium;
    try { ({chromium} = await import(moduleName)); }
    catch (error) {
        throw new Error('Install the package development dependencies and Playwright Chromium, or set ' +
            'CRISP_BASIC_PLAYWRIGHT to an installed Playwright module path.', {cause: error});
    }

    server = createServer(async (request, response) => {
        try {
            if (!['GET', 'HEAD'].includes(request.method)) {
                response.writeHead(405).end();
                return;
            }
            const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
            let bytes;
            let type;
            if (pathname === '/') {
                bytes = fixture;
                type = 'text/html';
            } else {
                const filename = resolve(root, `.${pathname}`);
                const path = relative(root, filename);
                if (path === '..' || path.startsWith(`..${sep}`) || isAbsolute(path)) {
                    response.writeHead(403).end();
                    return;
                }
                bytes = await readFile(filename);
                type = mime.get(extname(filename)) || 'application/octet-stream';
            }
            response.writeHead(200, {'Content-Type': type, 'Cache-Control': 'no-store'});
            response.end(request.method === 'HEAD' ? undefined : bytes);
        } catch (error) {
            response.writeHead(error.code === 'ENOENT' ? 404 : 400).end();
        }
    });
    await new Promise((resolveListen, reject) => {
        server.once('error', reject);
        server.listen(0, '127.0.0.1', resolveListen);
    });
    origin = `http://127.0.0.1:${server.address().port}`;
    browser = await chromium.launch({
        headless: true,
        ...(process.env.CRISP_BASIC_CHROMIUM ? {executablePath: process.env.CRISP_BASIC_CHROMIUM} : {}),
        args: ['--no-sandbox', '--disable-dev-shm-usage']
    });
}, {timeout: 30000});

after(async () => {
    try { await browser?.close(); }
    finally {
        if (server?.listening) {
            server.closeAllConnections();
            await new Promise((resolveClose, reject) => server.close(error => error ? reject(error) : resolveClose()));
        }
    }
});

async function pageFor(t, options = {}) {
    const page = await browser.newPage(options);
    const errors = [];
    const activeWorkers = new Set();
    page.on('pageerror', error => errors.push(error.message));
    page.on('worker', worker => {
        activeWorkers.add(worker);
        worker.once('close', () => activeWorkers.delete(worker));
    });
    t.after(async () => {
        try {
            const deadline = Date.now() + 3000;
            while ((activeWorkers.size || page.workers().length) && Date.now() < deadline) await delay(10);
            assert.equal(activeWorkers.size, 0, 'the session left browser workers running');
            assert.equal(page.workers().length, 0, 'the browser still owns a worker after disposal');
            assert.deepEqual(errors, [], 'unexpected page errors');
        } finally { await page.close(); }
    });
    await page.goto(origin);
    await page.waitForFunction(() => typeof window.crispbasic?.createWasmSession === 'function');
    return page;
}

test('browser entry runs genuine BASIC without cross-origin isolation', {timeout: 15000}, async t => {
    const page = await pageFor(t);
    const actual = await page.evaluate(async () => {
        const session = crispbasic.createWasmSession();
        try {
            const result = await session.run('sum% = 0\nFOR i% = 1 TO 10\nsum% += i%\nNEXT\nPRINT STR$(sum%)\nEND\n');
            return {status: result.status, text: result.text, backend: result.backend,
                state: session.state, error: result.error, isolated: crossOriginIsolated};
        } finally { await session.dispose(); }
    });
    assert.equal(actual.status, 'completed', JSON.stringify(actual.error));
    assert.equal(actual.text, '55\r\n');
    assert.equal(actual.backend, 'bbcsdl-wasm');
    assert.equal(actual.state, 'idle');
    assert.equal(actual.isolated, false);
});

test('browser VDU events preserve bytes and agree with the completed result', {timeout: 15000}, async t => {
    const page = await pageFor(t);
    const actual = await page.evaluate(async () => {
        const bytes = [];
        let results = 0;
        const session = crispbasic.createWasmSession({onEvent(event) {
            if (event.type === 'output') bytes.push(...event.bytes);
            if (event.type === 'result') results++;
        }});
        try {
            const result = await session.run('VDU 22,8,25,69,0,1,128,255\nEND\n');
            return {status: result.status, error: result.error, output: [...result.output],
                text: [...result.text].map(char => char.charCodeAt(0)), bytes, results};
        } finally { await session.dispose(); }
    });
    assert.equal(actual.status, 'completed', JSON.stringify(actual.error));
    assert.deepEqual(actual.output, [22, 8, 25, 69, 0, 1, 128, 255]);
    assert.deepEqual(actual.bytes, actual.output);
    assert.deepEqual(actual.text, actual.output);
    assert.equal(actual.results, 1);
});

test('browser runtime errors map numbered and unnumbered source to editor lines', {timeout: 15000}, async t => {
    const page = await pageFor(t);
    const results = await page.evaluate(async () => {
        const session = crispbasic.createWasmSession();
        try {
            return await Promise.all([
                ['REM first\n\nERROR 100, "browser failure"\n', 'plain.bas'],
                ['100 REM first\n\n450 ERROR 100, "browser failure"\n', 'numbered.bas']
            ].map(async ([source, filename], index) => {
                // Independent sessions also exercise separate module memories.
                const target = index ? crispbasic.createWasmSession() : session;
                try {
                    const result = await target.run(source, {filename});
                    return {status: result.status, text: result.text, error: result.error};
                } finally { if (index) await target.dispose(); }
            }));
        } finally { await session.dispose(); }
    });
    for (const [index, result] of results.entries()) {
        assert.equal(result.status, 'error');
        assert.equal(result.error.kind, 'basic');
        assert.equal(result.error.code, 100);
        assert.equal(result.error.line, 3);
        assert.equal(result.error.basicLine, index ? 450 : 3);
        assert.equal(result.error.filename, index ? 'numbered.bas' : 'plain.bas');
        assert.match(result.error.message, /browser failure/);
        assert.equal(result.text, '');
    }
});

test('browser source validation rejects invalid source with its original position', {timeout: 15000}, async t => {
    const page = await pageFor(t);
    const actual = await page.evaluate(async () => {
        const session = crispbasic.createWasmSession();
        try {
            try { await session.run('10 PRINT "first"\nPRINT "mixed"\n', {filename: 'mixed.bas'}); }
            catch (error) {
                return {name: error.name, code: error.code, line: error.line, filename: error.filename, state: session.state};
            }
            throw new Error('Invalid source unexpectedly ran');
        } finally { await session.dispose(); }
    });
    assert.deepEqual(actual, {name: 'SourceError', code: 'mixed-line-numbering', line: 2,
        filename: 'mixed.bas', state: 'idle'});
});

test('asynchronous browser INPUT preserves nested PROC and recursive FN frames', {timeout: 15000}, async t => {
    const page = await pageFor(t);
    const actual = await page.evaluate(async () => {
        let inputRequests = 0;
        let answered = false;
        let timer;
        const session = crispbasic.createWasmSession({onEvent(event) {
            if (event.type === 'input' && event.method === 'line') {
                inputRequests++;
                if (!answered) {
                    answered = true;
                    timer = setTimeout(() => { session.writeInput('8\n'); session.endInput(); }, 30);
                }
            }
        }});
        try {
            const result = await session.run(`PROCouter(40)
END
DEF PROCouter(base%)
LOCAL answer%
answer% = FNread(base%, 2)
PRINT STR$(answer%)
ENDPROC
DEF FNread(base%, depth%)
LOCAL reply$
IF depth% = 0 THEN
    INPUT "" reply$
    = base% + VAL(reply$)
ENDIF
= FNread(base% + 1, depth% - 1)
`, {interactive: true});
            return {status: result.status, error: result.error, text: result.text, inputRequests};
        } finally { clearTimeout(timer); await session.dispose(); }
    });
    assert.equal(actual.status, 'completed', JSON.stringify(actual.error));
    assert.equal(actual.text.trim(), '50');
    assert.ok(actual.inputRequests >= 1);
});

test('browser fixed input and explicit EOF have distinct outcomes', {timeout: 15000}, async t => {
    const page = await pageFor(t);
    const actual = await page.evaluate(async () => {
        const session = crispbasic.createWasmSession();
        try {
            const program = 'INPUT "" name$\nPRINT "hello " + name$\nEND\n';
            const fixed = await session.run(program, {input: 'Ada\n'});
            const eof = await session.run(program);
            return {fixed: {status: fixed.status, text: fixed.text, error: fixed.error},
                eof: {status: eof.status, error: eof.error}};
        } finally { await session.dispose(); }
    });
    assert.equal(actual.fixed.status, 'completed', JSON.stringify(actual.fixed.error));
    assert.match(actual.fixed.text, /hello Ada\r\n$/);
    assert.equal(actual.eof.status, 'error');
    assert.match(actual.eof.error.message, /input|end.of.file|EOF/i);
});

test('browser output budget stops a printing loop at the exact byte limit', {timeout: 15000}, async t => {
    const page = await pageFor(t);
    const actual = await page.evaluate(async () => {
        let streamed = 0;
        const session = crispbasic.createWasmSession({maxOutputBytes: 137, onEvent(event) {
            if (event.type === 'output') streamed += event.bytes.length;
        }});
        try {
            const result = await session.run('REPEAT\nPRINT "abcdefghij"\nUNTIL FALSE\n');
            return {status: result.status, length: result.output.length, streamed, state: session.state};
        } finally { await session.dispose(); }
    });
    assert.deepEqual(actual, {status: 'output-limit', length: 137, streamed: 137, state: 'idle'});
});

test('browser deadline terminates a running tight loop while the page stays responsive', {timeout: 15000}, async t => {
    const page = await pageFor(t);
    const actual = await page.evaluate(async () => {
        let ticks = 0;
        const ticker = setInterval(() => ticks++, 10);
        const session = crispbasic.createWasmSession();
        try {
            const warmup = await session.run('END\n');
            if (warmup.status !== 'completed') throw new Error(JSON.stringify(warmup));
            const start = performance.now();
            const result = await session.run('PRINT "ready"\nREPEAT\nUNTIL FALSE\n', {timeoutMs: 1500});
            return {status: result.status, text: result.text, elapsed: performance.now() - start,
                ticks, state: session.state};
        } finally { clearInterval(ticker); await session.dispose(); }
    });
    assert.equal(actual.status, 'timeout');
    assert.match(actual.text, /^ready\r\n/);
    assert.ok(actual.elapsed < 7000, `deadline took ${actual.elapsed}ms`);
    assert.ok(actual.ticks > 0, 'the interpreter blocked the browser page');
    assert.equal(actual.state, 'idle');
});

test('browser AbortSignal cancels an executing tight loop and the session remains reusable', {timeout: 15000}, async t => {
    const page = await pageFor(t);
    const actual = await page.evaluate(async () => {
        const controller = new AbortController();
        let observedOutput = false;
        let timer;
        const session = crispbasic.createWasmSession({onEvent(event) {
            if (event.type === 'output' && !observedOutput) {
                observedOutput = true;
                timer = setTimeout(() => controller.abort(), 30);
            }
        }});
        try {
            const cancelled = await session.run('PRINT "ready"\nREPEAT\nUNTIL FALSE\n', {signal: controller.signal});
            const next = await session.run('PRINT "reused"\nEND\n');
            return {status: cancelled.status, observedOutput, next: {status: next.status, text: next.text}};
        } finally { clearTimeout(timer); await session.dispose(); }
    });
    assert.equal(actual.status, 'cancelled');
    assert.equal(actual.observedOutput, true);
    assert.deepEqual(actual.next, {status: 'completed', text: 'reused\r\n'});
});

test('browser reset cancels suspended input and awaits its worker before another run', {timeout: 15000}, async t => {
    const page = await pageFor(t);
    const actual = await page.evaluate(async () => {
        let ready;
        const requested = new Promise(resolveInput => { ready = resolveInput; });
        const session = crispbasic.createWasmSession({onEvent(event) {
            if (event.type === 'input') ready();
        }});
        try {
            const pending = session.run('INPUT "" name$\nEND\n', {interactive: true});
            await requested;
            await session.reset();
            const stopped = await pending;
            const state = session.state;
            const next = await session.run('PRINT "reset"\nEND\n');
            return {stopped: stopped.status, state, next: {status: next.status, text: next.text}};
        } finally { await session.dispose(); }
    });
    assert.deepEqual(actual, {stopped: 'cancelled', state: 'idle', next: {status: 'completed', text: 'reset\r\n'}});
});

test('repeated browser runs start with fresh interpreter memory', {timeout: 15000}, async t => {
    const page = await pageFor(t);
    const actual = await page.evaluate(async () => {
        const session = crispbasic.createWasmSession();
        try {
            const first = await session.run('secret% = 99\nEND\n');
            const second = await session.run('PRINT secret%\nEND\n');
            const third = await session.run('PRINT "fresh"\nEND\n');
            return {first: first.status, second: {status: second.status, error: second.error},
                third: {status: third.status, text: third.text}};
        } finally { await session.dispose(); }
    });
    assert.equal(actual.first, 'completed');
    assert.equal(actual.second.status, 'error');
    assert.match(actual.second.error.message, /variable/i);
    assert.deepEqual(actual.third, {status: 'completed', text: 'fresh\r\n'});
});

test('concurrent browser sessions keep input and interpreter memory separate', {timeout: 15000}, async t => {
    const page = await pageFor(t);
    const actual = await page.evaluate(async () => {
        const sessions = [];
        const timers = [];
        try {
            const pending = ['Ada', 'Lin'].map((name, index) => {
                let answered = false;
                const session = crispbasic.createWasmSession({onEvent(event) {
                    if (event.type === 'input' && !answered) {
                        answered = true;
                        timers.push(setTimeout(() => { session.writeInput(`${name}\n`); session.endInput(); }, 20 + index * 10));
                    }
                }});
                sessions.push(session);
                return session.run(`value% = ${index + 1}\nINPUT "" name$\nPRINT name$ + ":" + STR$(value%)\nEND\n`, {interactive: true});
            });
            return (await Promise.all(pending)).map(result => ({status: result.status, text: result.text.trim(), error: result.error}));
        } finally {
            for (const timer of timers) clearTimeout(timer);
            await Promise.all(sessions.map(session => session.dispose()));
        }
    });
    assert.deepEqual(actual.map(result => [result.status, result.text]), [['completed', 'Ada:1'], ['completed', 'Lin:2']]);
});

test('concurrent browser disposal calls both settle the active run and close the session', {timeout: 15000}, async t => {
    const page = await pageFor(t);
    const actual = await page.evaluate(async () => {
        let ready;
        const requested = new Promise(resolveInput => { ready = resolveInput; });
        const session = crispbasic.createWasmSession({onEvent(event) {
            if (event.type === 'input') ready();
        }});
        try {
            let settled = false;
            const pending = session.run('INPUT "" name$\nEND\n', {interactive: true}).then(result => {
                settled = true;
                return result;
            });
            await requested;
            const observations = await Promise.all([session.dispose(), session.dispose()].map(async disposal => {
                await disposal;
                return {settled, state: session.state};
            }));
            let rejection;
            try { await session.run('END\n'); }
            catch (error) { rejection = error.message; }
            return {observations, status: (await pending).status, rejection};
        } finally { await session.dispose(); }
    });
    assert.deepEqual(actual.observations, [{settled: true, state: 'disposed'}, {settled: true, state: 'disposed'}]);
    assert.equal(actual.status, 'cancelled');
    assert.match(actual.rejection, /disposed/i);
});

test('browser simulation replies preserve recursive frames, local error traps and fixed pin traces', {timeout: 15000}, async t => {
    const page = await pageFor(t);
    const actual = await page.evaluate(async () => {
        const {createSimulationHost} = await import('/src/simulation-host.mjs');
        let host, pending = 0, peak = 0;
        const session = crispbasic.createWasmSession({simulation: {createHost() {
            host = createSimulationHost();
            const invoke = method => async (...args) => {
                pending++;
                peak = Math.max(peak, pending);
                try {
                    await new Promise(resolveReply => setTimeout(resolveReply, 3));
                    return host[method](...args);
                } finally { pending--; }
            };
            return {
                pinMode: invoke('pinMode'), digitalWrite: invoke('digitalWrite'),
                digitalRead: invoke('digitalRead'), delay: invoke('delay'), millis: invoke('millis'),
                dispose: () => host.dispose()
            };
        }}});
        try {
            const result = await session.run(`PROCpinMode(0, "output")
PRINT STR$(FNcycle(3))
PROCerror
PRINT "returned"
END
DEF FNcycle(depth%)
LOCAL earlier%, value%
earlier% = FNmillis
IF depth% = 0 THEN =FNdigitalRead(0)
PROCdigitalWrite(0, depth% MOD 2)
PROCdelay(5)
value% = FNcycle(depth% - 1)
=value% + FNmillis - earlier%
DEF PROCerror
LOCAL saved%
saved% = 91
ON ERROR LOCAL PRINT "handled:" + STR$(ERR) + ":" + STR$(saved%) : ENDPROC
PRINT STR$(FNdigitalRead(1))
ENDPROC
`);
            return {status: result.status, error: result.error, text: result.text,
                trace: host.trace, hostState: host.state, peak, pending, isolated: crossOriginIsolated};
        } finally { await session.dispose(); }
    });
    assert.equal(actual.status, 'completed', JSON.stringify(actual.error));
    assert.equal(actual.text, '31\r\nhandled:206:91\r\nreturned\r\n');
    assert.equal(actual.hostState, 'disposed');
    assert.equal(actual.peak, 1);
    assert.equal(actual.pending, 0);
    assert.equal(actual.isolated, false);
    assert.deepEqual(actual.trace, [
        {sequence: 1, atMs: 0, type: 'pin-mode', pin: 0, mode: 'output'},
        {sequence: 2, atMs: 0, type: 'digital-write', pin: 0, value: 1},
        {sequence: 3, atMs: 5, type: 'delay', fromMs: 0, milliseconds: 5},
        {sequence: 4, atMs: 5, type: 'digital-write', pin: 0, value: 0},
        {sequence: 5, atMs: 10, type: 'delay', fromMs: 5, milliseconds: 5},
        {sequence: 6, atMs: 10, type: 'digital-write', pin: 0, value: 1},
        {sequence: 7, atMs: 15, type: 'delay', fromMs: 10, milliseconds: 5},
        {sequence: 8, atMs: 15, type: 'digital-read', pin: 0, value: 1}
    ]);
});

test('browser reset aborts a pending simulation adapter and ignores its reply during the next run', {timeout: 15000}, async t => {
    const page = await pageFor(t);
    const actual = await page.evaluate(async () => {
        const {createSimulationHost} = await import('/src/simulation-host.mjs');
        let requested, reply;
        const entered = new Promise(resolveRequest => { requested = resolveRequest; });
        const late = new Promise(resolveReply => { reply = resolveReply; });
        const runs = [];
        const results = [];
        const session = crispbasic.createWasmSession({simulation: {createHost({signal}) {
            const host = createSimulationHost();
            const run = {host, signal, disposals: 0};
            runs.push(run);
            return {
                pinMode: (...args) => host.pinMode(...args),
                digitalWrite: (...args) => host.digitalWrite(...args),
                digitalRead: (...args) => host.digitalRead(...args),
                delay: (...args) => host.delay(...args),
                millis() {
                    if (runs.length === 1) { requested(); return late; }
                    return host.millis();
                },
                dispose() { run.disposals++; host.dispose(); }
            };
        }}, onEvent(event) {
            if (event.type === 'result') results.push(event.result.status);
        }});
        try {
            const pending = session.run('PRINT STR$(FNmillis)\nPRINT "late"\nEND\n');
            await Promise.race([entered, pending.then(result => {
                throw new Error('BASIC finished before requesting simulation: ' + JSON.stringify(result));
            })]);
            await session.reset();
            const stopped = await pending;
            const cleanupBeforeNext = runs[0].signal.aborted && runs[0].disposals === 1 && runs[0].host.state === 'disposed';
            const next = session.run('PRINT STR$(FNmillis)\nEND\n');
            reply(99);
            const completed = await next;
            return {stopped: {status: stopped.status, text: stopped.text}, cleanupBeforeNext,
                next: {status: completed.status, text: completed.text, error: completed.error}, results,
                states: runs.map(run => ({aborted: run.signal.aborted, disposals: run.disposals, state: run.host.state}))};
        } finally { await session.dispose(); }
    });
    assert.deepEqual(actual.stopped, {status: 'cancelled', text: ''});
    assert.equal(actual.cleanupBeforeNext, true);
    assert.equal(actual.next.status, 'completed', JSON.stringify(actual.next.error));
    assert.equal(actual.next.text, '0\r\n');
    assert.deepEqual(actual.results, ['cancelled', 'completed']);
    assert.deepEqual(actual.states, [
        {aborted: true, disposals: 1, state: 'disposed'},
        {aborted: true, disposals: 1, state: 'disposed'}
    ]);
});

test('browser simulation request limits remain outside BASIC ON ERROR and release the host', {timeout: 15000}, async t => {
    const page = await pageFor(t);
    const actual = await page.evaluate(async () => {
        const {createSimulationHost} = await import('/src/simulation-host.mjs');
        let host, calls = 0;
        const session = crispbasic.createWasmSession({simulation: {maxRequests: 2, createHost() {
            host = createSimulationHost();
            return {
                pinMode: (...args) => host.pinMode(...args),
                digitalWrite: (...args) => host.digitalWrite(...args),
                digitalRead: (...args) => host.digitalRead(...args),
                delay: (...args) => host.delay(...args),
                millis() { calls++; return host.millis(); },
                dispose: () => host.dispose()
            };
        }}});
        try {
            const result = await session.run('ON ERROR PRINT "caught":END\nREPEAT\nvalue% = FNmillis\nUNTIL FALSE\n');
            return {status: result.status, error: result.error, text: result.text, calls,
                trace: host.trace, state: host.state};
        } finally { await session.dispose(); }
    });
    assert.equal(actual.status, 'simulation-limit', JSON.stringify(actual.error));
    assert.equal(actual.error.kind, 'simulation');
    assert.equal(actual.error.code, 'request-limit');
    assert.equal(actual.text, '');
    assert.equal(actual.calls, 2);
    assert.deepEqual(actual.trace, []);
    assert.equal(actual.state, 'disposed');
});

test('browser deadlines cover stalled simulation replies while the page remains responsive', {timeout: 15000}, async t => {
    const page = await pageFor(t);
    const actual = await page.evaluate(async () => {
        const {createSimulationHost} = await import('/src/simulation-host.mjs');
        let signal, disposed = 0, requested = false, ticks = 0;
        const ticker = setInterval(() => ticks++, 10);
        const session = crispbasic.createWasmSession({timeoutMs: 1500, simulation: {createHost(context) {
            signal = context.signal;
            const host = createSimulationHost();
            return {
                pinMode: (...args) => host.pinMode(...args),
                digitalWrite: (...args) => host.digitalWrite(...args),
                digitalRead: (...args) => host.digitalRead(...args),
                delay: (...args) => host.delay(...args),
                millis() { requested = true; return new Promise(() => {}); },
                dispose() { disposed++; host.dispose(); }
            };
        }}});
        try {
            const start = performance.now();
            const result = await session.run('ON ERROR PRINT "caught":END\nPRINT STR$(FNmillis)\nEND\n');
            return {status: result.status, error: result.error, text: result.text,
                requested, aborted: signal.aborted, disposed, ticks, elapsed: performance.now() - start};
        } finally { clearInterval(ticker); await session.dispose(); }
    });
    assert.equal(actual.status, 'timeout', JSON.stringify(actual.error));
    assert.equal(actual.text, '');
    assert.equal(actual.requested, true);
    assert.equal(actual.aborted, true);
    assert.equal(actual.disposed, 1);
    assert.ok(actual.ticks > 0);
    assert.ok(actual.elapsed < 7000);
});

test('browser simulation diagnostics retain the authored EVAL location across delayed replies', {timeout: 15000}, async t => {
    const page = await pageFor(t);
    const actual = await page.evaluate(async () => {
        const {createSimulationHost} = await import('/src/simulation-host.mjs');
        let host, calls = 0;
        const session = crispbasic.createWasmSession({simulation: {createHost() {
            host = createSimulationHost();
            const delayed = method => async (...args) => {
                calls++;
                await new Promise(resolve => setTimeout(resolve, 3));
                return host[method](...args);
            };
            return {
                pinMode: (...args) => host.pinMode(...args),
                digitalWrite: (...args) => host.digitalWrite(...args),
                digitalRead: delayed('digitalRead'), delay: (...args) => host.delay(...args),
                millis: delayed('millis'), dispose: () => host.dispose()
            };
        }}});
        try {
            const result = await session.run(
                '100 expression$ = "FNmillis+FNdigitalRead(0)"\n450 PRINT EVAL(expression$)\n',
                {filename: 'eval.bas'});
            return {status: result.status, error: result.error, text: result.text,
                calls, state: host.state};
        } finally { await session.dispose(); }
    });
    assert.equal(actual.status, 'error', JSON.stringify(actual.error));
    assert.equal(actual.error.code, 206);
    assert.equal(actual.error.simulationCode, 'floating-input');
    assert.equal(actual.error.basicLine, 450);
    assert.equal(actual.error.line, 2);
    assert.equal(actual.error.filename, 'eval.bas');
    assert.equal(actual.text, '');
    assert.equal(actual.calls, 2);
    assert.equal(actual.state, 'disposed');
});

test('browser SOUND and ENVELOPE render real Web Audio through the session player', {timeout: 30000}, async t => {
    const page = await pageFor(t);
    const actual = await page.evaluate(async () => {
        // An offline context renders deterministically without a speaker.
        const context = new OfflineAudioContext(1, 48000 * 2, 48000);
        const player = crispbasic.createWebAudioSoundPlayer({audioContext: context, latencyMs: 0});
        const records = [];
        const session = crispbasic.createWasmSession({sound: player,
            onEvent(event) { if (event.type === 'sound') records.push(event.sound.action); }});
        try {
            const result = await session.run('ENVELOPE 1,1,0,0,0,0,0,0,126,0,0,-126,126,126\n' +
                'SOUND 1,1,89,4\nSOUND 2,-15,101,4\nSOUND 0,-10,6,4\nEND\n');
            const buffer = await context.startRendering();
            const samples = buffer.getChannelData(0);
            const energy = window => {
                let sum = 0;
                for (let index = window[0]; index < window[1]; index++) sum += samples[index] ** 2;
                return Math.sqrt(sum / (window[1] - window[0]));
            };
            // Notes last 4/20 s; the last envelope release ends shortly after.
            return {status: result.status, error: result.error, records, playing: energy([2400, 9600]),
                silent: energy([24000, 96000]), defaultsToWebAudio: typeof AudioContext === 'function'};
        } finally { await session.dispose(); }
    });
    assert.equal(actual.status, 'completed', JSON.stringify(actual.error));
    assert.deepEqual(actual.records, ['note', 'note', 'note']);
    assert.ok(actual.playing > 0.01, `rendered RMS ${actual.playing}`);
    assert.equal(actual.silent, 0);
    assert.equal(actual.defaultsToWebAudio, true);
});

test('Electron Starter plays in both languages with real canvas, input and Web Audio', {timeout: 120000}, async t => {
    const {playStarter} = await import('../tests/helpers/electron-starter-browser.mjs');
    await playStarter(await pageFor(t), origin + '/examples/electron-starter/web/index.html');
});

test('each tone channel separately reaches Web Audio at concert A, then falls silent', async t => {
    const page = await pageFor(t);
    const readings = await page.evaluate(async () => {
        const results = [];
        for (const channel of [1, 2, 3]) {
            const context = new OfflineAudioContext(1, 24000, 48000);
            const player = crispbasic.createWebAudioSoundPlayer({audioContext: context, latencyMs: 0});
            const session = crispbasic.createWasmSession({sound: player});
            try {
                const run = await session.run('SOUND ' + channel + ',-15,89,4\nEND\n');
                const data = (await context.startRendering()).getChannelData(0);
                // 100 ms in the middle of the 200 ms tone should contain 44 periods.
                let rises = 0;
                for (let i = 2400; i < 7200; i++) if (data[i] < 0 && data[i+1] >= 0) rises++;
                results.push({channel, status: run.status, rises, silent: !data.slice(14400).some(Boolean)});
            } finally { await session.dispose(); }
        }
        return results;
    });
    for (const result of readings) {
        assert.equal(result.status, 'completed');
        assert.ok(Math.abs(result.rises - 44) <= 1, JSON.stringify(result));
        assert.ok(result.silent, JSON.stringify(result));
    }
});

if (process.env.CRISP_BASIC_BRICKWRIGHT) {
    test('Brickwright runner and VduTerminal consume 18 activities in English and German', {timeout: 60000}, async t => {
        const {checkConsumer} = await import('../validation/electron-starter-depth-20261210/brickwright.mjs');
        await checkConsumer(await pageFor(t), origin);
    });
}

test('the standalone Electron Starter file plays without a server or network', {timeout: 120000}, async t => {
    const {playStarter} = await import('../tests/helpers/electron-starter-browser.mjs');
    const {packageStarterWeb} = await import('./package-electron-starter-web.mjs');
    const page = await pageFor(t);
    const requests = [];
    page.on('request', request => { if (/^https?:/.test(request.url())) requests.push(request.url()); });
    await page.context().setOffline(true);
    await playStarter(page, pathToFileURL(await packageStarterWeb()).href);
    assert.deepEqual(requests, []);
    assert.match(await page.textContent('#credits pre'), /Richard T. Russell/);
});

test('Electron Starter tours preserve projects across languages offline', {timeout:60000}, async t => {
    const {workshops} = await import('../tests/helpers/electron-starter-browser.mjs');
    const {packageStarterWeb} = await import('./package-electron-starter-web.mjs');
    const page = await pageFor(t);
    await page.context().setOffline(true);
    await workshops(page, pathToFileURL(await packageStarterWeb()).href);
});

test('offline SKETCH accepts palette taps, a drag and a bucket on a narrow touch display', {timeout:30000}, async t => {
    const {packageStarterWeb} = await import('./package-electron-starter-web.mjs');
    const page = await pageFor(t, {hasTouch:true, isMobile:true, viewport:{width:390,height:844}});
    await page.context().setOffline(true);
    await page.goto(pathToFileURL(await packageStarterWeb()).href + '?activity=sketch&lang=de');
    await page.locator('#play').tap();
    const canvas = page.locator('canvas.drawing');
    await canvas.waitFor();
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390);
    const point = async (x,y) => {
        const box = await canvas.boundingBox();
        return [box.x + box.width*x/1280, box.y + box.height*(1-y/1024)];
    };
    const tap = async (x,y) => page.touchscreen.tap(...await point(x,y));
    await tap(650,112);
    await page.locator('#pad button').filter({hasText:'Rechteck'}).tap();
    const touch = await page.context().newCDPSession(page);
    for (const [type,x,y] of [['touchStart',300,600],['touchMove',500,520],['touchMove',850,350],['touchEnd',850,350]]) {
        const [left,top] = await point(x,y);
        await touch.send('Input.dispatchTouchEvent', {type, touchPoints:type==='touchEnd'?[]:[{x:left,y:top,id:7}]});
    }
    await touch.detach();
    await tap(390,112);
    await page.locator('#pad button').filter({hasText:'Eimer'}).tap();
    await tap(550,430);
    const [file] = await Promise.all([page.waitForEvent('download'), page.locator('#saveWork').tap()]);
    const data = JSON.parse(await readFile(await file.path(),'utf8'));
    assert.deepEqual(data.items.map(row => row.slice(4,6)), [[4,2],[2,7]]);
    await page.locator('#stop').tap();
    await page.waitForSelector('#start:enabled');
});

test('offline KEYBOARD revisits a missed key across a 23-hour day and a language change', {timeout:30000}, async t => {
    const {packageStarterWeb} = await import('./package-electron-starter-web.mjs');
    const page = await pageFor(t, {timezoneId:'Europe/Berlin'});
    await page.context().setOffline(true);
    page.setDefaultTimeout(6000);
    // 23:30 CET on Saturday, then 23:30 CEST on Sunday. Leave worker timers running.
    const saturday = Date.UTC(2026,2,28) / 86400000;
    await page.clock.setFixedTime(new Date('2026-03-28T22:30:00Z'));
    await page.goto(pathToFileURL(await packageStarterWeb()).href + '?activity=keyboard');
    const session = async (...keys) => {
        await page.click('#start');
        for (const key of keys) await page.keyboard.press(key);
        await page.waitForSelector('#start:enabled');
        assert.match(await page.textContent('#status'), /^(Finished|Fertig)$/);
        return page.evaluate(() => JSON.parse(localStorage.getItem('crisp-starter-v1-1-keyboard')));
    };
    const first = await session('1','x','a','Tab','q');
    assert.equal(first[335], (saturday + 1) * 10 + 1, 'a is due tomorrow');
    assert.deepEqual(first.slice(435,438), [saturday,1,1]);
    await page.clock.setFixedTime(new Date('2026-03-29T21:30:00Z'));
    await page.reload();
    await page.click('#language');
    const next = await session('7','a','Tab','9','h','ArrowLeft','ArrowRight','f','q');
    assert.equal(next[335], (saturday + 4) * 10 + 2, 'successful recall gives a three-day interval');
    assert.deepEqual(next.slice(435,438), [saturday+1,1,0]);
    assert.deepEqual(next.slice(440,445), first.slice(435,440));
    assert.deepEqual(next.slice(408,410), [2,1], 'the left little finger covers the requested a');
});

test('offline lessons resume after reload, keep learners apart and discard personal text', {timeout:45000}, async t => {
    const {packageStarterWeb} = await import('./package-electron-starter-web.mjs');
    const page = await pageFor(t);
    await page.context().setOffline(true);
    page.setDefaultTimeout(5000);
    await page.goto(pathToFileURL(await packageStarterWeb()).href + '?activity=keyboard');
    const key = async (...names) => { for (const name of names) await page.keyboard.press(name); };
    const begin = async id => {
        await page.selectOption('#activity',id);
        await page.click('#start');
        assert.equal(await page.isDisabled('#slot'),true);
    };
    const finish = async () => {
        await page.waitForFunction(() => !document.querySelector('#start').disabled);
        assert.match(await page.textContent('#status'), /^(Finished|Fertig)$/);
        assert.equal(await page.textContent('#warning'), '');
    };
    const saved = id => page.evaluate(name => JSON.parse(localStorage.getItem('crisp-starter-v1-1-' + name)), id);
    await begin('keyboard');
    const tap = k => page.locator('#keyboardPad').getByText(k,{exact:true}).click();
    for (const k of ['1','x','a','Tab','2','a','Shift','A','Tab','q']) await tap(k);
    await finish();
    assert.deepEqual((await saved('keyboard')).slice(1,3),[3,1]);
    await page.reload();
    await page.click('#language');
    await page.waitForFunction(() => document.querySelector('#numbers').textContent.includes('Treffer 3'));
    await page.selectOption('#slot','2');
    assert.match(await page.textContent('#numbers'),/ersten Versuch/);
    await page.selectOption('#slot','1');
    await begin('keyboard');
    await key('1','a','Tab','q');
    await finish();
    assert.deepEqual((await saved('keyboard')).slice(1,3),[4,1]);
    await begin('keyboard');
    await key('l','l','q');
    await finish();
    const beforeEdit = await saved('keyboard');
    assert.equal(beforeEdit[7],2);
    await page.locator('#editor summary').click();
    await page.fill('#listing', (await page.inputValue('#listing')) + '\nREM edited\n');
    await page.click('#test');
    const topRow = page.locator('#keyboardPad div').nth(1);
    assert.equal(await topRow.textContent(), 'qwertyuiop');
    await tap('Tasten · UK');
    await tap('Tasten · US');
    assert.equal(await topRow.textContent(), 'qwertzuiop');
    await key('q');
    await finish();
    assert.deepEqual(await saved('keyboard'),beforeEdit);
    await page.locator('#editor summary').click();
    await begin('greeter');
    await key(...'Ada','Enter','l','2','t',...'Welcome','Enter','g','p','t','Space','q');
    await finish();
    const first = await saved('greeter');
    assert.equal(first[3],1);
    assert.equal(first[5],1);
    await begin('greeter');
    await key(...'Ada','Enter','q');
    await finish();
    assert.deepEqual((await saved('greeter')).slice(0,2),[2,0], 'the name was not remembered across runs');
    await begin('rivergame');
    await key(...'l5c0fcg0clq');
    await finish();
    const river = await saved('rivergame');
    assert.deepEqual(river.slice(0,3),[1,1,7]);
    assert.equal(river[7],16);
    assert.doesNotMatch(await page.evaluate(() => JSON.stringify(localStorage)), /Ada|Welcome/);
    await page.locator('#editor summary').click();
    await page.fill('#listing','VDU 1,211,1,76\nEND\n');
    await page.click('#test');
    await finish();
    assert.deepEqual(await saved('rivergame'),river);
    page.once('dialog', dialog => dialog.accept());
    await page.click('#erase');
    assert.equal(await saved('rivergame'),null);
    assert.equal((await saved('greeter'))[0],2);
});

test('GOMOKU taps select, E previews and Space commits the winning gap', {timeout:30000}, async t => {
    const page = await pageFor(t);
    page.setDefaultTimeout(5000);
    await page.goto(origin + '/examples/electron-starter/web/index.html?activity=gomoku');
    await page.click('#start');
    const board = page.locator('canvas.board');
    const box = await board.boundingBox();
    const tap = (col,row) => page.mouse.click(box.x + box.width * (316 + col*36)/1280,
        box.y + box.height * (194 + row*36)/1024);
    await tap(1,1); // If the packet leaks into the menu, this starts a normal match.
    await page.keyboard.press('t');
    await tap(10,9);
    await page.keyboard.press('e');
    const won = () => {
        const ctx = document.querySelector('canvas').getContext('2d');
        const rgb = (x,y) => ctx.getImageData(x,y,1,1).data.slice(0,3).join(',');
        return rgb(338,258) === rgb(320,258) && rgb(338,258) !== rgb(0,0);
    };
    await page.waitForFunction(() => {
        const ctx = document.querySelector('canvas').getContext('2d');
        return ctx.getImageData(320,258,1,1).data[0] > 150;
    });
    assert.equal(await page.evaluate(won),false);
    await page.keyboard.press('Space');
    await page.waitForFunction(won);
    await page.keyboard.press('q');
    await page.waitForFunction(() => !document.querySelector('#start').disabled);
    assert.equal(await page.textContent('#status'),'Finished');
});

test('offline lessons exchange rules and repair a saved impossible puzzle across languages', {timeout:40000}, async t => {
    const {packageStarterWeb} = await import('./package-electron-starter-web.mjs');
    const page = await pageFor(t);
    await page.context().setOffline(true);
    page.setDefaultTimeout(4500);
    await page.goto(pathToFileURL(await packageStarterWeb()).href+'?activity=greeter');
    const press = async keys => {
        for (const k of keys) await page.keyboard.press(k==='\r' ? 'Enter' : k===' ' ? 'Space' : k);
    };
    const save = async () => {
        const [file] = await Promise.all([page.waitForEvent('download'),page.click('#saveWork')]);
        return JSON.parse(await readFile(await file.path(),'utf8'));
    };
    const open = async data => {
        await page.setInputFiles('#projectFile',{name:data.activity+'.json',mimeType:'application/json',
            buffer:Buffer.from(JSON.stringify(data))});
    };
    const done = async () => {
        await press('q');
        await page.waitForSelector('#start:enabled');
        assert.match(await page.textContent('#status'),/^(Finished|Fertig)$/);
    };
    await page.click('#start');
    await page.click('#saveWork');
    await page.waitForSelector('#saveWork:enabled');
    assert.match(await page.textContent('#status'),/visitor first/);
    await press('Ada\rs3tPrivate\rl2tReady\r d1400');
    await page.click('#type');
    await page.fill('#entry','Grüße, "Stop":END');
    await page.click('#send button');
    const rules=await save();
    assert.equal(rules.voice,3);
    assert.deepEqual(rules.items[0],[4,0,0,'Grüße, "Stop":END']);
    assert.deepEqual(rules.moods[2],[4,'Ready']);
    assert.doesNotMatch(JSON.stringify(rules),/Ada|Private/);
    await done();
    await page.click('#language');
    await open({...rules,voice:'1:END'});
    await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('.json'));
    assert.equal(await page.isEnabled('#start'),true);
    await open(rules);
    await page.waitForSelector('#saveWork');
    await press('Ina\rd');
    assert.deepEqual(await save(),rules);
    await press(' nMax\r');
    const fresh=await save();
    assert.equal(fresh.items[0][3],'');
    assert.equal(fresh.voice,1);
    await done();
    assert.doesNotMatch(await page.evaluate(()=>JSON.stringify(localStorage)),/Ada|Private|Ready|Stop|Ina|Max/);
    await page.selectOption('#activity','rivergame');
    await page.click('#start');
    await press('dk00157');
    await page.click('#saveWork');
    await page.waitForSelector('#saveWork:enabled');
    assert.match(await page.textContent('#status'),/Code/);
    await press('\r');
    const draft=await save();
    assert.deepEqual(draft.items,[[0,15,7]]);
    await done();
    await page.click('#language');
    await open(draft);
    await page.waitForSelector('#saveWork');
    await press('2\r');
    assert.deepEqual((await save()).items,[[0,15,5]]);
    await press('f0cfg0f');
    await done();
    assert.match(await page.textContent('#numbers'),/1 solved/);
});

test('offline KEYBOARD schedule changes, dates, history and printable report survive reload', {timeout:25000},async t=>{
    const {packageStarterWeb}=await import('./package-electron-starter-web.mjs');
    const page=await pageFor(t,{timezoneId:'Europe/Berlin'});
    page.setDefaultTimeout(5000);
    await page.context().setOffline(true);
    await page.clock.setFixedTime(new Date('2026-11-30T11:00:00Z'));
    await page.goto(pathToFileURL(await packageStarterWeb()).href+'?activity=keyboard');
    const run=async keys=>{
        await page.click('#start');
        for(const key of keys) await page.keyboard.press(key);
        await page.waitForSelector('#start:enabled');
        assert.match(await page.textContent('#status'),/^(Finished|Fertig)$/);
    };
    await run(['9','s','ArrowRight','ArrowUp','ArrowRight','Enter','Tab','1','x','a','Tab','q']);
    const profile=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('crisp-starter-v1-1-keyboard')));
    assert.deepEqual((await profile()).slice(575),[2,3,7,14,30,60,3]);
    assert.equal((await profile())[335],(Date.UTC(2026,11,2)/86400000)*10+1);
    await page.clock.setFixedTime(new Date('2026-12-10T11:00:00Z'));
    await page.reload();
    await run(['7','a','Tab','q']);
    await page.click('#language');
    await page.click('#openReport');
    await page.selectOption('#window','7');
    assert.deepEqual(await page.locator('#metrics tr').nth(4).locator('td').allTextContents(),['100%','50%','+50 Pkt.']);
    assert.match(await page.textContent('#today'),/0 \/ 3/);
    assert.match(await page.textContent('#intervals'),/2 → 3 → 7/);
    await page.emulateMedia({media:'print'});
    assert.equal(await page.isVisible('canvas'),false);
    assert.equal(await page.isVisible('#printReport'),false);
    assert.equal(await page.isVisible('#metrics'),true);
    await page.emulateMedia({media:'screen'});
    await page.click('#closeReport');
    await page.selectOption('#slot','2');
    await page.click('#openReport');
    assert.match(await page.textContent('#reportTitle'),/Person 2/);
    assert.equal(await page.locator('#metrics td').first().textContent(),'—');
});
