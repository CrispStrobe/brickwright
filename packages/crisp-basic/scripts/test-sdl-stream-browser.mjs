#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
// Actual full SDL canvas, independent BASIC source, and compiled WASM producers.
import assert from 'node:assert/strict';
import test, {before, after} from 'node:test';
import {createHash} from 'node:crypto';
import {createServer} from 'node:http';
import {mkdir, readFile, readdir, writeFile} from 'node:fs/promises';
import {dirname, isAbsolute, join, relative, resolve} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {compileSource} from '../src/compiler/index.mjs';
import {buildCompiledC} from '../src/compiler-targets.mjs';
import {prepareSource} from '../src/source.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const pack = resolve(process.env.CRISP_BASIC_SDL_WEB_PACK || join(root, '.build/sdl-web'));
const artifacts = join(root, '.build/sdl-live-applications');
const engine = process.env.CRISPBASIC_BROWSER || 'chromium';
assert.ok(['chromium', 'firefox', 'webkit'].includes(engine));
const headless = process.env.CRISPBASIC_BROWSER_HEADLESS ?? '1';
assert.ok(['0', '1'].includes(headless), 'CRISPBASIC_BROWSER_HEADLESS must be 0 or 1');
const digest = value => createHash('sha256').update(value).digest('hex');
const source = await readFile(join(root, 'examples/compiler/live-graphics.bas'), 'utf8');
const loopingSource = source.replace(/END\s*$/, 'PRINT ""\nREPEAT\nUNTIL FALSE\n');
const sourcePaths = ['scripts/test-sdl-stream-browser.mjs', 'examples/compiler/live-graphics.bas',
    'src/sdl-stream.mjs', 'src/compiled-wasm.mjs', 'src/compiled-wasm-worker.mjs',
    'src/compiled-wasm-session.mjs', 'sdl/vdu-stream.h', 'sdl/web-host.c', 'sdl/patch-web.mjs'];
const fingerprints = async () => Promise.all(sourcePaths.map(async path => {
    const bytes = await readFile(join(root, path)); return {path, bytes: bytes.length, sha256: digest(bytes)};
}));
const report = {schemaVersion: 1, suite: 'live-sdl-compiled-wasm', engine,
    node: process.version, startedAt: new Date().toISOString(), sourceInputs: await fingerprints(), tests: []};
let browser, server, origin, runtime, runtimeJS, runtimeWasm;
const records = [];
const headers = {'Cross-Origin-Opener-Policy': 'same-origin', 'Cross-Origin-Embedder-Policy': 'require-corp',
    'Cross-Origin-Resource-Policy': 'same-origin'};
const anchors = [[500, 100], [80, 470], [300, 421], [450, 421], [40, 271], [80, 351], [250, 311]];
const anchorPixels = [[0, 0, 0, 255], [255, 0, 0, 255], [0, 255, 0, 255], [0, 0, 255, 255],
    [255, 0, 0, 255], [0, 255, 0, 255], [0, 0, 255, 255]];

function verify(name, run) {
    records.push(name);
    test(`${engine}: ${name}`, {timeout: 60000}, async t => {
        const record = {name, status: 'running'};
        report.tests.push(record);
        try { await run(record, t); record.status = 'passed'; }
        catch (failure) { record.status = 'failed'; record.error = String(failure); throw failure; }
    });
}

async function buildApplications() {
    await mkdir(artifacts, {recursive: true});
    const fixtures = [];
    for (const target of ['wasm32-wasi', 'wasm32-brickwright']) {
        for (const [name, program] of [['graphics', source], ['looping', loopingSource]]) {
            const id = target + '-' + name;
            const generated = compileSource(program, {target, filename: 'live-graphics.bas'}).c;
            const paths = {source: join(artifacts, id + '.bas'), c: join(artifacts, id + '.c'),
                wasm: join(artifacts, id + '.wasm'), build: join(artifacts, id + '.build.json')};
            let reusable = false, wasm;
            try {
                const old = JSON.parse(await readFile(join(artifacts, id + '.identity.json'), 'utf8'));
                wasm = await readFile(paths.wasm);
                reusable = old.sourceSha256 === digest(program) && old.cSha256 === digest(generated) &&
                    old.wasmSha256 === digest(wasm) && await readFile(paths.c, 'utf8') === generated &&
                    await readFile(paths.source, 'utf8') === program;
            } catch (failure) { if (failure.code !== 'ENOENT') throw failure; }
            if (!reusable) {
                await writeFile(paths.source, program); await writeFile(paths.c, generated);
                const receipt = await buildCompiledC({target, sourcePath: paths.c, output: paths.wasm});
                await writeFile(paths.build, JSON.stringify(receipt, null, 2) + '\n');
                wasm = await readFile(paths.wasm);
            }
            const identity = {id, target, sourceSha256: digest(program), cSha256: digest(generated),
                wasmSha256: digest(wasm), wasmBytes: wasm.length};
            await writeFile(join(artifacts, id + '.identity.json'), JSON.stringify(identity, null, 2) + '\n');
            fixtures.push({...identity, paths});
        }
    }
    return fixtures;
}

const pageSource = `<!doctype html><meta charset="utf-8"><link rel="icon" href="data:,"><button id="start">Start</button><canvas id="canvas" width="640" height="500"></canvas>
<script src="/runtime.js"></script><script type="module">
import {createSDLStream} from '/src/sdl-stream.mjs';
import {CompiledWasmSession} from '/src/compiled-wasm-session.mjs';
window.startLive=async options=>{
 window.stream=await createSDLStream({createModule:createCrispBasicSDL,canvas:document.getElementById('canvas'),
  mainScriptUrlOrBlob:location.origin+'/runtime.js',locateFile:()=>location.origin+'/runtime.wasm',capture:true,...options});
 return stream.state;
};
window.startCompiled=async(target,name='graphics')=>{
 window.session=new CompiledWasmSession({timeoutMs:15000}); window.outputCallbacks=0;window.producerDone=false;
 const wasm=new Uint8Array(await(await fetch('/'+target+'-'+name+'.wasm')).arrayBuffer());
 window.producer=session.run(wasm,{onStdout:async bytes=>{await stream.write(bytes);window.outputCallbacks++;}})
 .then(result=>{window.producerDone=true;return result;});
 window.producer.catch(()=>{});
};
document.getElementById('start').onclick=()=>startLive().catch(error=>{window.initializationError=String(error);});
window.ready=true;
</script>`;
const referencePage = `<!doctype html><link rel="icon" href="data:,"><button id="start">Start</button><canvas id="canvas" width="640" height="500"></canvas><script src="/runtime.js"></script><script>
document.getElementById('start').onclick=async()=>{
 try {
  const program=new Uint8Array(await(await fetch('/reference.bas')).arrayBuffer());
  const m=await createCrispBasicSDL({canvas:document.getElementById('canvas'),arguments:['/program.bas'],
   mainScriptUrlOrBlob:location.origin+'/runtime.js',locateFile:()=>location.origin+'/runtime.wasm',print:()=>{},printErr:()=>{},
   preRun:[m=>{m.FS.mkdirTree('/lib');m.FS.writeFile('/program.bas',program);
    m.ENV.CRISP_BASIC_SOURCE='/program.bas';m.ENV.CRISP_BASIC_BATCH='1';m.ENV.CRISP_BASIC_CAPTURE_VDU='1';}]});
  if(m._crisp_sdl_startup_failed())throw Error('reference initialization failed');
  const timer=setInterval(()=>{if(!m._crisp_sdl_finished())return;clearInterval(timer);
   const p=m._crisp_sdl_output(),n=m._crisp_sdl_output_length();
   window.reference={exitCode:m._crisp_sdl_exit_code(),output:Array.from(m.HEAPU8.slice(p,p+n))};},8);
 }catch(error){window.reference={error:String(error)};}
};</script>`;

before(async () => {
    const fixtures = await buildApplications();
    report.applications = fixtures.map(({paths, ...identity}) => identity);
    const receiptBytes = await readFile(join(pack, 'build.json'));
    runtime = JSON.parse(receiptBytes);
    assert.equal(runtime.capabilities.vduStream.version, 1);
    runtimeJS = await readFile(join(pack, runtime.module));
    runtimeWasm = await readFile(join(pack, runtime.wasm));
    for (const [name, bytes] of [[runtime.module, runtimeJS], [runtime.wasm, runtimeWasm]]) {
        const file = runtime.files.find(file => file.path === name);
        assert.equal(digest(bytes), file.sha256); assert.equal(bytes.length, file.bytes);
    }
    report.runtime = {upstreamCommit: runtime.upstreamCommit, compiler: runtime.compiler,
        receiptSha256: digest(receiptBytes), moduleSha256: digest(runtimeJS), wasmSha256: digest(runtimeWasm)};
    const routes = new Map([
        ['/', [Buffer.from(pageSource), 'text/html']], ['/reference', [Buffer.from(referencePage), 'text/html']],
        ['/reference.bas', [Buffer.from(prepareSource(source).numberedSource, 'latin1'), 'application/octet-stream']],
        ['/runtime.js', [runtimeJS, 'text/javascript']], ['/runtime.wasm', [runtimeWasm, 'application/wasm']]
    ]);
    async function addModules(directory) {
        for (const entry of await readdir(directory, {withFileTypes: true})) {
            const path = join(directory, entry.name);
            if (entry.isDirectory()) await addModules(path);
            else if (/\.m?js$/.test(entry.name)) routes.set('/' + relative(root, path).replaceAll('\\', '/'),
                [await readFile(path), 'text/javascript']);
        }
    }
    await addModules(join(root, 'src'));
    for (const fixture of fixtures) routes.set('/' + fixture.id + '.wasm',
        [await readFile(fixture.paths.wasm), 'application/wasm']);
    server = createServer((request, response) => {
        const route = routes.get(new URL(request.url, 'http://localhost').pathname);
        response.writeHead(route ? 200 : 404, {...headers, 'Content-Type': route?.[1] || 'text/plain'});
        response.end(route?.[0] || 'Not found');
    });
    await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
    origin = `http://127.0.0.1:${server.address().port}`;
    const override = process.env.CRISP_BASIC_PLAYWRIGHT;
    const engines = await import(override && isAbsolute(override) ? pathToFileURL(override).href : override || 'playwright');
    const executablePath = process.env['CRISP_BASIC_' + engine.toUpperCase()];
    browser = await engines[engine].launch({headless: headless === '1',
        ...(executablePath ? {executablePath} : {}),
        ...(engine === 'chromium' ? {args: ['--no-sandbox', '--disable-dev-shm-usage',
            '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']} : {})});
    report.browserVersion = browser.version();
}, {timeout: 180000});

after(async () => {
    await browser?.close();
    if (server) await new Promise(resolve => server.close(resolve));
    report.sourceInputsUnchanged = JSON.stringify(report.sourceInputs) === JSON.stringify(await fingerprints());
    report.expectedTests = records.length;
    report.completedAt = new Date().toISOString();
    report.passed = report.sourceInputsUnchanged && report.tests.length === records.length &&
        report.tests.every(record => record.status === 'passed');
    await mkdir(join(root, '.build'), {recursive: true});
    await writeFile(join(root, `.build/sdl-stream-${engine}.json`), JSON.stringify(report, null, 2) + '\n');
    assert.equal(report.passed, true, 'all live SDL tests must actually pass');
});

function trackSDLResources() {
    const workers = [], listeners = [], attempts = [];
    const NativeWorker = window.Worker;
    window.Worker = class extends NativeWorker {
        constructor(...args) {
            super(...args);
            workers.push({worker: this, terminated: false});
        }
        terminate() {
            super.terminate();
            workers.find(entry => entry.worker === this).terminated = true;
        }
    };
    const add = EventTarget.prototype.addEventListener, remove = EventTarget.prototype.removeEventListener;
    const capture = options => typeof options === 'boolean' ? options : Boolean(options?.capture);
    EventTarget.prototype.addEventListener = function(type, callback, options) {
        if (callback && !listeners.some(entry => !entry.removed && entry.target === this &&
            entry.type === type && entry.callback === callback && entry.capture === capture(options)))
            listeners.push({target: this, type, callback, capture: capture(options), removed: false});
        return add.call(this, type, callback, options);
    };
    EventTarget.prototype.removeEventListener = function(type, callback, options) {
        for (const entry of listeners) {
            if (entry.target === this && entry.type === type && entry.callback === callback &&
                entry.capture === capture(options)) entry.removed = true;
        }
        return remove.call(this, type, callback, options);
    };
    window.sdlResources = {
        get attemptCount() { return attempts.length; },
        begin(canvas) {
            // Take the baseline inside the factory, after Playwright installs
            // its own input handlers for the start-button click.
            const attempt = {canvas, workerStart: workers.length, listenerStart: listeners.length,
                module: null, stopCalls: 0, disposeCalls: 0};
            attempts.push(attempt);
            return attempt;
        },
        snapshot(index = attempts.length - 1) {
            const attempt = attempts[index], next = attempts[index + 1];
            if (!attempt) return null;
            return {
                workerTerminated: workers.slice(attempt.workerStart, next?.workerStart).map(entry => entry.terminated),
                listeners: listeners.slice(attempt.listenerStart, next?.listenerStart).filter(entry => !entry.removed &&
                    [window, document, attempt.canvas].includes(entry.target)).map(entry => ({
                    target: entry.target === window ? 'window' : entry.target === document ? 'document' : 'canvas',
                    type: entry.type})),
                pool: attempt.module ? {running: attempt.module.PThread.runningWorkers.length,
                    unused: attempt.module.PThread.unusedWorkers.length} : null,
                stopCalls: attempt.stopCalls, disposeCalls: attempt.disposeCalls,
                canvas: [attempt.canvas.width, attempt.canvas.height]
            };
        }
    };
}

async function open(t, reference = false, tracking = false) {
    const context = await browser.newContext({viewport: {width: 1280, height: 1000}, deviceScaleFactor: 1});
    t.after(() => context.close());
    const page = await context.newPage(), errors = [];
    if (tracking) await page.addInitScript(trackSDLResources);
    page.on('pageerror', failure => errors.push(failure.message));
    await page.goto(origin + (reference ? '/reference' : '/'));
    if (!reference) await page.waitForFunction(() => window.ready);
    assert.equal(await page.evaluate(() => crossOriginIsolated), true);
    if (tracking) await page.evaluate(() => {
        const factory = window.createCrispBasicSDL;
        window.createCrispBasicSDL = options => {
            const attempt = sdlResources.begin(options.canvas);
            return Promise.resolve(factory(options)).then(module => {
                attempt.module = module;
                const stop = module._crisp_sdl_stop, dispose = module._crisp_sdl_dispose;
                module._crisp_sdl_stop = () => { attempt.stopCalls++; return stop(); };
                module._crisp_sdl_dispose = () => { attempt.disposeCalls++; return dispose(); };
                return module;
            });
        };
    });
    await page.locator('#start').click();
    await page.waitForFunction(reference ? () => window.reference : () => window.stream || window.initializationError);
    assert.equal(await page.evaluate(() => window.initializationError || window.reference?.error), undefined);
    t.after(() => assert.deepEqual(errors, [], 'no browser page errors'));
    return page;
}

async function pixelSnapshot(page, name, selector = '#canvas') {
    await page.locator(selector).evaluate(canvas => Object.assign(canvas.style, {
        width: `${canvas.width}px`, height: `${canvas.height}px`, maxWidth: 'none', border: 'none',
        outline: 'none', padding: '0', margin: '0', display: 'block', position: 'fixed',
        left: '0', top: '0', boxSizing: 'content-box'}));
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const png = await page.locator(selector).screenshot({animations: 'disabled'});
    await writeFile(join(artifacts, `${engine}-${name}.png`), png);
    return page.evaluate(async ({image, anchors}) => {
        const decoded = new Image(); decoded.src = 'data:image/png;base64,' + image; await decoded.decode();
        const surface = document.createElement('canvas'); surface.width = decoded.naturalWidth; surface.height = decoded.naturalHeight;
        const context = surface.getContext('2d'); context.drawImage(decoded, 0, 0);
        const rgba = context.getImageData(0, 0, surface.width, surface.height).data;
        return {width: surface.width, height: surface.height,
            sha256: [...new Uint8Array(await crypto.subtle.digest('SHA-256', rgba))].map(x => x.toString(16).padStart(2, '0')).join(''),
            pixels: anchors.map(([x, y]) => [...rgba.slice((y * surface.width + x) * 4, (y * surface.width + x) * 4 + 4)])};
    }, {image: png.toString('base64'), anchors});
}

async function pixels(page, name, selector = '#canvas') {
    // Byte consumption and browser presentation are separate events. Wait for
    // the real surface under a fixed deadline; all anchor and full-image
    // comparisons remain exact, including for a still-running producer.
    const deadline = Date.now() + 3000;
    let actual;
    do {
        actual = await pixelSnapshot(page, name, selector);
        if (JSON.stringify(actual.pixels) === JSON.stringify(anchorPixels)) return actual;
        await page.waitForTimeout(30);
    } while (Date.now() < deadline);
    assert.deepEqual(actual.pixels, anchorPixels, 'SDL must actually present the expected colours');
    return actual;
}

for (const target of ['wasm32-wasi', 'wasm32-brickwright']) {
    verify(`${target} streams through SDL with exact source pixels and bytes`, async (record, t) => {
        const reference = await open(t, true);
        const expected = await reference.evaluate(() => window.reference);
        assert.equal(expected.exitCode, 0);
        const expectedPixels = await pixels(reference, target + '-reference');
        assert.deepEqual(expectedPixels.pixels, anchorPixels);
        assert.deepEqual([expectedPixels.width, expectedPixels.height], [640, 512]);
        const page = await open(t);
        await page.evaluate(target => startCompiled(target), target);
        const result = await page.evaluate(async () => {
            const application = await producer, display = await stream.close();
            await session.dispose();
            return {applicationExit: application.exitCode, stdout: [...application.stdout], stderr: [...application.stderr],
                displayExit: display.exitCode, displayed: [...display.output], callbacks: outputCallbacks, state: stream.state};
        });
        assert.equal(result.applicationExit, 0); assert.equal(result.displayExit, 0);
        assert.equal(result.state, 'completed'); assert.ok(result.callbacks > 0);
        assert.deepEqual(result.stderr, []);
        assert.deepEqual(result.stdout, expected.output); assert.deepEqual(result.displayed, expected.output);
        const actualPixels = await pixels(page, target + '-live');
        assert.deepEqual(actualPixels, expectedPixels);
        record.outputBytes = result.stdout.length; record.outputSha256 = digest(Buffer.from(result.stdout));
        record.canvas = actualPixels; record.callbacks = result.callbacks;
        await page.evaluate(() => stream.dispose());
    });
    verify(`${target} paints before a nonterminating producer finishes`, async (record, t) => {
        const page = await open(t);
        await page.evaluate(target => startCompiled(target, 'looping'), target);
        await page.waitForFunction(() => outputCallbacks > 0 && stream.output.length > 100, undefined, {timeout: 10000});
        assert.equal(await page.evaluate(() => producerDone), false);
        assert.equal(await page.evaluate(() => session.state), 'running');
        const snapshot = await pixels(page, target + '-before-producer-exit');
        assert.deepEqual(snapshot.pixels, anchorPixels);
        const cancelled = await page.evaluate(async () => {
            session.cancel(); let code;
            try { await producer; } catch (error) { code = error.code; }
            const result = await stream.close(); await session.dispose(); await stream.dispose();
            return {code, output: [...result.output], exitCode: result.exitCode, state: session.state};
        });
        assert.equal(cancelled.code, 'cancelled'); assert.equal(cancelled.exitCode, 0);
        assert.equal(cancelled.state, 'disposed');
        record.outputBytes = cancelled.output.length; record.canvasBeforeCompletion = snapshot;
    });
}

verify('binary fragments, all byte values, multiple ring wraps and owned snapshots', async (record, t) => {
    const page = await open(t);
    const result = await page.evaluate(async () => {
        const bytes = new Uint8Array(160000 + 256 * 6);
        for (let value = 0; value < 256; value++) bytes.set([19, 1, 16, value, 255 - value, value], 160000 + value * 6);
        let offset = 0;
        for (const length of [1, 2, 3, 5, 65531, 65535, bytes.length]) {
            const part = bytes.slice(offset, Math.min(bytes.length, offset + length));
            const pending = stream.write(part); part.fill(99); await pending; offset += part.length;
            if (offset === bytes.length) break;
        }
        const final = await stream.close();
        const equal = final.output.length === bytes.length && final.output.every((value, index) => value === bytes[index]);
        await stream.dispose();
        return {equal, bytes: final.bytesWritten, queue: stream.queuedBytes, state: stream.state,
            sha256: [...new Uint8Array(await crypto.subtle.digest('SHA-256', final.output))].map(x => x.toString(16).padStart(2, '0')).join('')};
    });
    assert.equal(result.equal, true); assert.equal(result.bytes, 161536); assert.equal(result.queue, 0);
    assert.equal(result.state, 'disposed'); Object.assign(record, result);
});

verify('empty EOF, blocked writes and startup cancellation release SDL resources', async (record, t) => {
    const page = await open(t, false, true);
    const bounded = async (pending, label) => {
        let timer;
        try {
            // Use a host-side deadline: a synchronous C join deadlock also
            // blocks the page's own timers and must still fail this test.
            return await Promise.race([pending, new Promise((_, reject) => {
                timer = setTimeout(() => reject(new Error(label + ' exceeded 10 seconds')), 10000);
            })]);
        } finally { clearTimeout(timer); }
    };
    const released = (snapshot, label, initialized = true) => {
        assert.ok(snapshot.workerTerminated.length > 0, label + ' actually allocated workers');
        assert.ok(snapshot.workerTerminated.every(Boolean), label + ' terminated every created worker');
        assert.deepEqual(snapshot.listeners, [], label + ' removed its global and canvas event listeners');
        if (initialized) {
            assert.deepEqual(snapshot.pool, {running: 0, unused: 0}, label + ' emptied the pthread pool');
            assert.deepEqual(snapshot.canvas, [0, 0], label + ' destroyed the SDL display');
            assert.equal(snapshot.stopCalls, 1, label + ' stopped the renderer once');
            assert.equal(snapshot.disposeCalls, 1, label + ' disposed the renderer once');
        }
    };
    const empty = await bounded(page.evaluate(async () => {
        const before = sdlResources.snapshot();
        const result = await stream.close(), afterClose = sdlResources.snapshot();
        await stream.dispose();
        return {output: [...result.output], exitCode: result.exitCode, before, afterClose,
            afterDispose: sdlResources.snapshot(), state: stream.state};
    }), 'Empty stream disposal');
    record.empty = empty;
    assert.deepEqual(empty.output, []); assert.equal(empty.exitCode, 0); assert.equal(empty.state, 'disposed');
    assert.ok(empty.before.listeners.length > 0, 'SDL actually registered display event listeners');
    assert.ok(empty.afterClose.canvas.every(size => size > 0), 'close retains the canvas until disposal');
    assert.ok(empty.afterClose.workerTerminated.some(terminated => !terminated), 'close retains display workers');
    assert.ok(empty.afterClose.listeners.length > 0, 'close retains display event handlers');
    assert.equal(empty.afterClose.stopCalls + empty.afterClose.disposeCalls, 0, 'close retains the renderer');
    released(empty.afterDispose, 'Completed stream disposal');

    const customDisplay = await bounded(page.evaluate(async () => {
        // Keep an unrelated #canvas present to catch the pinned SDL2 port's
        // default selector. Every later runtime must use its supplied canvas.
        const unrelated = document.createElement('canvas'); unrelated.id = 'canvas';
        unrelated.width = 73; unrelated.height = 41;
        const context = unrelated.getContext('2d'); context.fillStyle = 'rgb(19,37,73)';
        context.fillRect(0, 0, unrelated.width, unrelated.height);
        document.getElementById('canvas').replaceWith(unrelated);
        const canvas = document.createElement('canvas'); canvas.id = 'custom-display';
        canvas.width = 640; canvas.height = 500; document.body.appendChild(canvas);
        await startLive({canvas});
        await startCompiled('wasm32-wasi');
        const application = await producer; await session.dispose();
        const display = await stream.close();
        return {applicationExit: application.exitCode, displayExit: display.exitCode,
            afterClose: sdlResources.snapshot()};
    }), 'Custom canvas graphics');
    record.customDisplay = customDisplay;
    assert.equal(customDisplay.applicationExit, 0); assert.equal(customDisplay.displayExit, 0);
    customDisplay.pixels = await pixels(page, 'custom-display', '#custom-display');
    assert.deepEqual(customDisplay.pixels.pixels, anchorPixels);
    assert.deepEqual([customDisplay.pixels.width, customDisplay.pixels.height], [640, 512]);
    customDisplay.afterDispose = await bounded(page.evaluate(async () => {
        await stream.dispose(); return sdlResources.snapshot();
    }), 'Custom canvas disposal');
    released(customDisplay.afterDispose, 'Custom canvas disposal');

    const cancellation = await bounded(page.evaluate(async () => {
        const canvas = document.createElement('canvas'); canvas.id = 'custom-cancel';
        canvas.width = 640; canvas.height = 500; document.body.appendChild(canvas);
        const controller = new AbortController();
        const second = await startLive({canvas, signal: controller.signal});
        const before = sdlResources.snapshot();
        controller.abort(); let code;
        try { await stream.closed; } catch (error) { code = error.code; }
        const afterAbort = sdlResources.snapshot();
        await stream.dispose();
        return {second, code, final: stream.state, before, afterAbort, afterDispose: sdlResources.snapshot()};
    }), 'Active stream cancellation');
    record.cancellation = cancellation;
    assert.equal(cancellation.second, 'open'); assert.equal(cancellation.code, 'cancelled');
    assert.equal(cancellation.final, 'disposed');
    released(cancellation.afterAbort, 'Abort signal cleanup');
    released(cancellation.afterDispose, 'Idempotent disposal after abort');

    const blockedWrite = await bounded(page.evaluate(async () => {
        const canvas = document.createElement('canvas'); canvas.id = 'custom-blocked';
        canvas.width = 640; canvas.height = 500; document.body.appendChild(canvas);
        await startLive({canvas});
        let settled = 'pending';
        const writing = stream.write(new Uint8Array(1024 * 1024).fill(65));
        const outcome = writing.then(() => { settled = 'resolved'; return settled; },
            error => { settled = error.code; return settled; });
        await new Promise(resolve => setTimeout(resolve, 20));
        const before = {settled, queuedBytes: stream.queuedBytes, bytesWritten: stream.bytesWritten,
            resources: sdlResources.snapshot()};
        const closed = stream.closed.catch(error => error.code);
        await stream.dispose();
        return {before, writeCode: await outcome, closedCode: await closed, final: stream.state,
            queuedBytes: stream.queuedBytes, afterDispose: sdlResources.snapshot()};
    }), 'Disposal during a blocked SDL write');
    record.blockedWrite = blockedWrite;
    assert.equal(blockedWrite.before.settled, 'pending', 'the producer must still be blocked at disposal');
    assert.ok(blockedWrite.before.queuedBytes > 0);
    assert.ok(blockedWrite.before.bytesWritten > 0 && blockedWrite.before.bytesWritten < 1024 * 1024);
    assert.equal(blockedWrite.writeCode, 'cancelled'); assert.equal(blockedWrite.closedCode, 'cancelled');
    assert.equal(blockedWrite.final, 'disposed'); assert.equal(blockedWrite.queuedBytes, 0);
    released(blockedWrite.afterDispose, 'Blocked-write disposal');

    const immediateAbort = await bounded(page.evaluate(async () => {
        const controller = new AbortController(), before = sdlResources.attemptCount;
        const starting = startLive({signal: controller.signal});
        controller.abort();
        const code = await starting.catch(error => error.code);
        return {code, attempts: sdlResources.attemptCount - before};
    }), 'Immediate startup cancellation');
    record.immediateAbort = immediateAbort;
    assert.deepEqual(immediateAbort, {code: 'cancelled', attempts: 0});

    const workspaceConflict = await bounded(page.evaluate(async () => {
        const before = sdlResources.attemptCount;
        const bytes = Uint8Array.of(1);
        const code = await startLive({workspace: {'assets/font': bytes, assets: bytes}})
            .catch(error => error.code);
        return {code, attempts: sdlResources.attemptCount - before};
    }), 'Workspace path validation');
    record.workspaceConflict = workspaceConflict;
    assert.deepEqual(workspaceConflict, {code: 'workspace-path', attempts: 0});

    const startupAbort = await bounded(page.evaluate(async () => {
        const canvas = document.createElement('canvas'); canvas.id = 'custom-startup';
        canvas.width = 640; canvas.height = 500; document.body.appendChild(canvas);
        const controller = new AbortController(), attempt = sdlResources.attemptCount;
        const starting = startLive({canvas, signal: controller.signal, createModule(options) {
            const loading = createCrispBasicSDL(options);
            controller.abort();
            return loading;
        }});
        let code;
        try { await starting; } catch (error) { code = error.code; }
        return {code, attempt};
    }), 'Cancellation during renderer loading');
    record.startupAbort = startupAbort;
    assert.equal(startupAbort.code, 'cancelled');
    // The factory may allocate its worker pool after the public startup promise
    // has rejected. Wait for that real pool to be released, not just rejection.
    await page.waitForFunction(attempt => {
        const snapshot = sdlResources.snapshot(attempt);
        return snapshot?.workerTerminated.length > 0 && snapshot.workerTerminated.every(Boolean);
    }, startupAbort.attempt, {timeout: 10000});
    startupAbort.afterCleanup = await page.evaluate(attempt => sdlResources.snapshot(attempt), startupAbort.attempt);
    released(startupAbort.afterCleanup, 'Abort during renderer loading', false);
    assert.equal(startupAbort.afterCleanup.stopCalls + startupAbort.afterCleanup.disposeCalls, 0);
    record.unrelatedCanvas = await page.evaluate(() => {
        const canvas = document.getElementById('canvas');
        return {size: [canvas.width, canvas.height], pixel: [...canvas.getContext('2d').getImageData(0, 0, 1, 1).data]};
    });
    assert.deepEqual(record.unrelatedCanvas, {size: [73, 41], pixel: [19, 37, 73, 255]},
        'custom SDL runtimes must leave the unrelated #canvas untouched');
});
