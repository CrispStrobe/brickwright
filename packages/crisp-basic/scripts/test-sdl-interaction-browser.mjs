#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
// Actual two-way compiled applications and independent pinned SDL source.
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
import {textQueryCases, textQuerySource} from '../tests/fixtures/sdl-text-queries.mjs';
import {runRecordedBrowserCase, finalizeBrowserReceipt} from './browser-qualification-receipt.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const pack = resolve(process.env.CRISP_BASIC_SDL_WEB_PACK || join(root, '.build/sdl-web'));
const artifacts = join(root, '.build/sdl-interactive-applications');
const engine = process.env.CRISPBASIC_BROWSER || 'chromium';
const receiptPath = join(root, `.build/sdl-interaction-${engine}.json`);
assert.ok(['chromium', 'firefox', 'webkit'].includes(engine));
const headless = process.env.CRISPBASIC_BROWSER_HEADLESS ?? '1';
assert.ok(['0', '1'].includes(headless));
const digest = value => createHash('sha256').update(value).digest('hex');
const fixtureNames = ['readback', 'keyboard', 'mouse', 'timing', 'sound',
    'cancel-get', 'cancel-wait', 'cancel-point', 'cancel-tint', 'cancel-sound', 'escape-inkey', 'escape-disabled', 'system-flags', 'function-key', 'escape-trapped', 'os-commands',
    'event-time', 'event-mouse', 'event-close', 'event-move', 'event-sys'];
const sources = new Map(await Promise.all(fixtureNames.map(async name =>
    [name, await readFile(join(root, `examples/compiler/interactive-${name}.bas`), 'utf8')])));
sources.set('text-queries', textQuerySource());
const sourcePaths = ['scripts/test-sdl-interaction-browser.mjs', 'scripts/browser-qualification-receipt.mjs', ...fixtureNames.map(name =>
    `examples/compiler/interactive-${name}.bas`), 'src/sdl-stream.mjs', 'src/graphics-protocol.mjs',
    'src/compiled-wasm.mjs', 'src/compiled-wasm-worker.mjs', 'src/compiled-wasm-session.mjs',
    'src/compiler/index.mjs', 'src/compiler/runtime.mjs', 'src/compiler/extended-platforms.mjs',
    'sdl/vdu-stream.h', 'sdl/web-host.c', 'sdl/patch-web.mjs', 'tests/fixtures/sdl-text-queries.mjs'];
const fingerprints = async () => Promise.all(sourcePaths.map(async path => {
    const bytes = await readFile(join(root, path)); return {path, bytes: bytes.length, sha256: digest(bytes)};
}));
const report = {schemaVersion: 1, suite: 'interactive-sdl-compiled-wasm', engine,
    node: process.version, startedAt: new Date().toISOString(), sourceInputs: await fingerprints(), tests: []};
let browser, server, origin, runtime, runtimeJS, runtimeWasm;
const records = [];
const headers = {'Cross-Origin-Opener-Policy': 'same-origin', 'Cross-Origin-Embedder-Policy': 'require-corp',
    'Cross-Origin-Resource-Policy': 'same-origin'};

function verify(name, run) {
    records.push(name);
    test(`${engine}: ${name}`, {timeout: 90000}, async t => {
        const record = {name, status: 'running'}, started = performance.now();
        report.tests.push(record);
        // The scope registers context/page checks for execution inside the
        // recorded test, before a successful status can be assigned.
        try { await runRecordedBrowserCase(record, scope => run(record, scope), {signal: t.signal}); }
        finally { record.durationMs = Math.round(performance.now() - started); }
    });
}

async function buildApplications() {
    await mkdir(artifacts, {recursive: true});
    const fixtures = [];
    for (const target of ['wasm32-wasi', 'wasm32-brickwright']) {
        for (const name of sources.keys()) {
            const source = sources.get(name);
            const id = target + '-' + name;
            const generated = compileSource(source, {target, filename: `interactive-${name}.bas`}).c;
            const paths = {source: join(artifacts, id + '.bas'), c: join(artifacts, id + '.c'),
                wasm: join(artifacts, id + '.wasm'), build: join(artifacts, id + '.build.json')};
            let reusable = false, wasm;
            try {
                const old = JSON.parse(await readFile(join(artifacts, id + '.identity.json'), 'utf8'));
                wasm = await readFile(paths.wasm);
                reusable = old.sourceSha256 === digest(source) && old.cSha256 === digest(generated) &&
                    old.wasmSha256 === digest(wasm) && await readFile(paths.c, 'utf8') === generated &&
                    await readFile(paths.source, 'utf8') === source;
            } catch (failure) { if (failure.code !== 'ENOENT') throw failure; }
            if (!reusable) {
                await writeFile(paths.source, source); await writeFile(paths.c, generated);
                const receipt = await buildCompiledC({target, sourcePath: paths.c, output: paths.wasm});
                await writeFile(paths.build, JSON.stringify(receipt, null, 2) + '\n');
                wasm = await readFile(paths.wasm);
            }
            const identity = {id, target, sourceSha256: digest(source), cSha256: digest(generated),
                wasmSha256: digest(wasm), wasmBytes: wasm.length};
            await writeFile(join(artifacts, id + '.identity.json'), JSON.stringify(identity, null, 2) + '\n');
            fixtures.push({...identity, paths});
        }
    }
    return fixtures;
}

const html = `<!doctype html><meta charset="utf-8"><link rel="icon" href="data:,"><button id="start">Start</button><canvas id="canvas" tabindex="0" width="640" height="500"></canvas>
<script src="/runtime.js"></script><script type="module">
import {createSDLStream} from '/src/sdl-stream.mjs';
import {createCompiledWasmSession} from '/src/compiled-wasm-session.mjs';
const query=new URLSearchParams(location.search), fixture=query.get('fixture'), reference=query.has('reference');
const canvas=document.getElementById('canvas');
window.requests=[];window.runtimeMessages=[];window.timerTicks=0;setInterval(()=>window.timerTicks++,5);
window.byteOutput=()=>{
 if(reference&&window.module){const p=module._crisp_sdl_output(),n=module._crisp_sdl_output_length();return [...module.HEAPU8.slice(p,p+n)];}
 return window.stream?[...stream.output]:[];
};
const createModule=async options=>{
 const capture=callback=>value=>{
  if(runtimeMessages.length<64)runtimeMessages.push(String(value).slice(0,2048));
  if(callback)callback(value);
 };
 const attempt=sdlResources.begin(options.canvas), module=await createCrispBasicSDL({...options,
  print:capture(options.print),printErr:capture(options.printErr)});
 attempt.module=module;window.module=module;
 const submit=module._crisp_sdl_request_submit;
 module._crisp_sdl_request_submit=(operation,...args)=>{
  const result=submit(operation,...args);
  if(result===1&&operation===window.cancelOnSubmit){
   window.submittedCancel={operation,state:module._crisp_sdl_request_state()};
   window.cancelAccepted=session.cancel();
  }
  return result;
 };
 return module;
};
window.disposeDisplay=async()=>{
 if(window.stream)await stream.dispose();
 else if(window.module){module._crisp_sdl_stop();module._crisp_sdl_dispose();module.PThread.terminateAllThreads();}
 return sdlResources.snapshot();
};
document.getElementById('start').onclick=async()=>{
 try{
  if(reference){
   const program=new Uint8Array(await(await fetch('/source/'+fixture+'.bas')).arrayBuffer());
   await createModule({canvas,arguments:['/program.bas'],mainScriptUrlOrBlob:location.origin+'/runtime.js',
    locateFile:()=>location.origin+'/runtime.wasm',print:()=>{},printErr:()=>{},
    preRun:[m=>{m.FS.mkdirTree('/lib');m.FS.writeFile('/program.bas',program);
     m.ENV.CRISP_BASIC_SOURCE='/program.bas';m.ENV.CRISP_BASIC_BATCH='1';m.ENV.CRISP_BASIC_CAPTURE_VDU='1';}]});
   if(module._crisp_sdl_startup_failed())throw Error('reference initialization failed (exit '+
    module._crisp_sdl_exit_code()+'): '+runtimeMessages.join(' | '));
   window.ready=true;
   const timer=setInterval(()=>{
    if(!module._crisp_sdl_finished())return;clearInterval(timer);
    window.result={exitCode:module._crisp_sdl_exit_code(),stdout:byteOutput(),displayed:byteOutput()};
   },5);
  }else{
   window.stream=await createSDLStream({createModule,canvas,mainScriptUrlOrBlob:location.origin+'/runtime.js',
    locateFile:()=>location.origin+'/runtime.wasm',capture:true});
   if(!stream.supportsRequests)throw Error('compiled graphics exports unavailable');
   window.ready=true;
  }
 }catch(error){window.failure={code:error.code,message:String(error)};}
};
window.run=async(target,cancelOperation=0)=>{
 window.cancelOnSubmit=cancelOperation;window.session=createCompiledWasmSession({timeoutMs:20000});
 const wasm=new Uint8Array(await(await fetch('/'+target+'-'+fixture+'.wasm')).arrayBuffer());
 window.producer=session.run(wasm,{onStdout:bytes=>stream.write(bytes),onGraphics:async(operation,args,options)=>{
  const request={operation,args:[...args],startedAt:performance.now(),ticksBefore:timerTicks};requests.push(request);
  try{request.results=await stream.request(operation,args,options);}
  catch(error){request.failure={code:error.code,message:String(error)};throw error;}
  request.elapsedMs=performance.now()-request.startedAt;request.ticksAfter=timerTicks;
  return request.results;
 }}).then(async application=>{
  const display=await stream.close();window.result={exitCode:application.exitCode,stdout:[...application.stdout],
   stderr:[...application.stderr],displayed:[...display.output],requests};return window.result;
 }).catch(error=>{window.failure={code:error.code,message:String(error),stdout:[...error.stdout]};})
 .finally(async()=>{await session.dispose();window.producerFinished=true;});
};
window.pageReady=true;
</script>`;

before(async () => {
    await mkdir(dirname(receiptPath), {recursive: true});
    await writeFile(receiptPath, JSON.stringify({...report, passed: false}, null, 2) + '\n');
    const fixtures = await buildApplications();
    report.applications = fixtures.map(({paths, ...identity}) => identity);
    const receiptBytes = await readFile(join(pack, 'build.json'));
    runtime = JSON.parse(receiptBytes);
    assert.equal(runtime.capabilities.compiledGraphics.version, 1);
    assert.equal(runtime.capabilities.compiledGraphics.revision, 5);
    assert.equal(runtime.capabilities.compiledGraphics.operations, 24);
    assert.deepEqual(runtime.capabilities.compiledGraphics.hostOSOperations, [40, 41, 42]);
    assert.equal(runtime.capabilities.compiledGraphics.maxTextBytes, 65536);
    assert.equal(runtime.capabilities.vduStream.readback, true);
    runtimeJS = await readFile(join(pack, runtime.module));
    runtimeWasm = await readFile(join(pack, runtime.wasm));
    for (const [name, bytes] of [[runtime.module, runtimeJS], [runtime.wasm, runtimeWasm]]) {
        const file = runtime.files.find(file => file.path === name);
        assert.equal(digest(bytes), file.sha256); assert.equal(bytes.length, file.bytes);
    }
    for (const input of runtime.localSourceInputs)
        assert.equal(digest(await readFile(join(root, input.path))), input.sha256, 'fresh SDL runtime source: ' + input.path);
    report.runtime = {upstreamCommit: runtime.upstreamCommit, compiler: runtime.compiler,
        receiptSha256: digest(receiptBytes), moduleSha256: digest(runtimeJS), wasmSha256: digest(runtimeWasm)};
    const routes = new Map([
        ['/', [Buffer.from(html), 'text/html']], ['/runtime.js', [runtimeJS, 'text/javascript']],
        ['/runtime.wasm', [runtimeWasm, 'application/wasm']]
    ]);
    for (const [name, source] of sources) routes.set('/source/' + name + '.bas',
        [Buffer.from(prepareSource(source).numberedSource, 'latin1'), 'application/octet-stream']);
    async function addModules(directory) {
        for (const entry of await readdir(directory, {withFileTypes: true})) {
            const path = join(directory, entry.name);
            if (entry.isDirectory()) await addModules(path);
            else if (entry.name.endsWith('.mjs')) routes.set('/' + relative(root, path).replaceAll('\\', '/'),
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
    await finalizeBrowserReceipt(report, {
        cleanups: [['browser', () => browser?.close()], ['server', async () => {
            if (!server?.listening) return;
            server.closeAllConnections();
            await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
        }]],
        inspectInputs: async () => ({
            sourceInputsUnchanged: JSON.stringify(report.sourceInputs) === JSON.stringify(await fingerprints()),
            runtimeUnchanged: Boolean(report.runtime && digest(await readFile(join(pack, 'build.json'))) === report.runtime.receiptSha256 &&
                digest(await readFile(join(pack, runtime.module))) === report.runtime.moduleSha256 &&
                digest(await readFile(join(pack, runtime.wasm))) === report.runtime.wasmSha256)
        }),
        writeReceipt: value => writeFile(receiptPath, JSON.stringify(value, null, 2) + '\n'),
        expectedTests: records.length
    });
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
            const attempt = {canvas, workerStart: workers.length, listenerStart: listeners.length, module: null};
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
                canvas: [attempt.canvas.width, attempt.canvas.height]
            };
        }
    };
}

async function observeAudio(context) {
    await context.addInitScript(() => {
        window.observedAudioSamples = 0;
        const Audio = window.AudioContext || window.webkitAudioContext;
        if (!Audio) return;
        const original = Audio.prototype.createScriptProcessor;
        Audio.prototype.createScriptProcessor = function(...args) {
            const node = original.apply(this, args);
            let prototype = node, descriptor;
            while (prototype && !descriptor) {
                descriptor = Object.getOwnPropertyDescriptor(prototype, 'onaudioprocess');
                prototype = Object.getPrototypeOf(prototype);
            }
            // Observe the actual buffer immediately after SDL's producer has
            // filled it. Browsers may recycle it before a deferred timer runs.
            Object.defineProperty(node, 'onaudioprocess', {
                configurable: true,
                get() { return descriptor.get.call(node); },
                set(callback) {
                    descriptor.set.call(node, typeof callback === 'function' ? function(event) {
                        callback.call(this, event);
                        for (const sample of event.outputBuffer.getChannelData(0)) {
                            if (sample !== 0) window.observedAudioSamples++;
                        }
                    } : callback);
                }
            });
            return node;
        };
    });
}

async function open(t, fixture, {reference = false} = {}) {
    const context = await browser.newContext({viewport: {width: 1280, height: 1000}, deviceScaleFactor: 1});
    t.after(() => context.close());
    await context.addInitScript(trackSDLResources);
    await observeAudio(context);
    const page = await context.newPage(), errors = [];
    page.on('pageerror', failure => errors.push(failure.message));
    await page.goto(origin + '?fixture=' + fixture + (reference ? '&reference=1' : ''));
    await page.waitForFunction(() => window.pageReady);
    assert.equal(await page.evaluate(() => crossOriginIsolated), true);
    await page.locator('#start').click();
    await page.waitForFunction(() => window.ready || window.failure);
    assert.equal(await page.evaluate(() => window.failure), undefined);
    t.after(() => assert.deepEqual(errors, [], 'no browser page errors'));
    return page;
}

async function finished(page) {
    await page.waitForFunction(() => window.result || window.failure, undefined, {timeout: 25000});
    const outcome = await page.evaluate(() => ({result: window.result, failure: window.failure}));
    assert.equal(outcome.failure, undefined, JSON.stringify(outcome.failure));
    assert.equal(outcome.result.exitCode, 0);
    assert.deepEqual(outcome.result.stdout, outcome.result.displayed);
    if (outcome.result.stderr) assert.deepEqual(outcome.result.stderr, []);
    return outcome.result;
}

async function marker(page, text) {
    try {
        await page.waitForFunction(text => String.fromCharCode(...byteOutput()).includes(text) || window.failure,
            text, {timeout: 15000});
    } catch (cause) {
        const seen = await page.evaluate(() => String.fromCharCode(...byteOutput())).catch(() => '?');
        throw new Error(`marker ${JSON.stringify(text)} not printed; output so far ${JSON.stringify(seen)}`, {cause});
    }
    assert.equal(await page.evaluate(() => window.failure), undefined);
}

async function keyboard(page) {
    for (const [markerText, key] of [['K1:', 'a'], ['K2:', 'b'], ['K3:', 'c'], ['K4:', 'd']]) {
        await marker(page, markerText);
        await page.keyboard.press(key);
    }
}

async function mouse(page) {
    await marker(page, 'MOUSE:');
    // Source stdout can become visible before SDL handles MODE's resize event.
    // Wait for MODE 8's real backing dimensions before fixing the CSS size;
    // otherwise a stale 500px style scales input against the later 512px canvas.
    await page.waitForFunction(() => {
        const canvas = document.getElementById('canvas');
        return canvas.width === 640 && canvas.height === 512;
    });
    await page.locator('#canvas').evaluate(canvas => Object.assign(canvas.style, {
        width: `${canvas.width}px`, height: `${canvas.height}px`, maxWidth: 'none', border: 'none',
        padding: '0', margin: '0', display: 'block', position: 'fixed', left: '0', top: '0'}));
    await page.mouse.move(123, 234);
    await page.mouse.down({button: 'left'});
    await page.keyboard.down('Shift');
    await page.keyboard.press('m');
}

async function bounded(pending, label) {
    let timer;
    try { return await Promise.race([pending, new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error(label + ' exceeded 10 seconds')), 10000);
    })]); }
    finally { clearTimeout(timer); }
}
function released(snapshot, label) {
    assert.ok(snapshot.workerTerminated.length > 0, label + ' allocated real workers');
    assert.ok(snapshot.workerTerminated.every(Boolean), label + ' terminated every worker');
    assert.deepEqual(snapshot.listeners, [], label + ' removed global and canvas listeners');
    assert.deepEqual(snapshot.pool, {running: 0, unused: 0});
    assert.deepEqual(snapshot.canvas, [0, 0]);
}

async function pixelSnapshot(page, name) {
    await page.locator('#canvas').evaluate(canvas => Object.assign(canvas.style, {
        width: `${canvas.width}px`, height: `${canvas.height}px`, maxWidth: 'none', border: 'none',
        outline: 'none', padding: '0', margin: '0', display: 'block', position: 'fixed', left: '0', top: '0'}));
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const png = await page.locator('#canvas').screenshot({animations: 'disabled'});
    await writeFile(join(artifacts, `${engine}-${name}.png`), png);
    return page.evaluate(async image => {
        const decoded = new Image(); decoded.src = 'data:image/png;base64,' + image; await decoded.decode();
        const surface = document.createElement('canvas'); surface.width = decoded.naturalWidth; surface.height = decoded.naturalHeight;
        const context = surface.getContext('2d'); context.drawImage(decoded, 0, 0);
        const rgba = context.getImageData(0, 0, surface.width, surface.height).data;
        const x = 30, y = 481;
        return {width: surface.width, height: surface.height,
            sha256: [...new Uint8Array(await crypto.subtle.digest('SHA-256', rgba))].map(x => x.toString(16).padStart(2, '0')).join(''),
            greenPixel: [...rgba.slice((y * surface.width + x) * 4, (y * surface.width + x) * 4 + 4)]};
    }, png.toString('base64'));
}

async function textQueries(record, t, target) {
    const reference = await open(t, 'text-queries', {reference: true});
    const expected = await finished(reference);
    const text = Buffer.from(expected.stdout).toString('latin1');
    const observations = [...text.matchAll(/\|TEXTQ(\d+)\|([-\d,]+)\r\n/g)].map(match =>
        ({index: Number(match[1]), values: match[2].split(',').map(Number)}));
    assert.equal(observations.length, textQueryCases.length, 'every independent source query group completed');
    // Compile and execute the same source through the public worker host and
    // actual SDL renderer. The separate host-only checks below still isolate
    // transport correctness from the source-language emitter.
    const compiled = await open(t, 'text-queries');
    await compiled.evaluate(target => run(target), target);
    const compiledResult = await finished(compiled);
    assert.deepEqual(compiledResult.stdout, expected.stdout,
        'compiled cursor, character, string and width queries match every full SDL source output byte');
    assert.deepEqual(compiledResult.requests.map(request => request.operation),
        textQueryCases.flatMap(value => value.queries.map(query => query.operation)),
        'the source-language expressions use the expected revision-2 host operations');
    record.compiledTextQueries = {
        scope: 'BBC source compiled to WASM; production worker, graphics ABI and full SDL renderer',
        application: report.applications.find(value => value.id === target + '-text-queries'),
        queryCount: compiledResult.requests.length, outputSha256: digest(Buffer.from(compiledResult.stdout)),
        requests: compiledResult.requests.map(request => ({operation: request.operation,
            ...(request.operation === 16 ? {textBytes: request.args.length,
                textSha256: digest(Buffer.from(request.args))} : {args: request.args}), results: request.results})),
        cleanup: await bounded(compiled.evaluate(() => disposeDisplay()), 'compiled text query display disposal')
    };
    released(record.compiledTextQueries.cleanup, 'compiled text queries');
    const page = await open(t, 'text-queries');
    const actual = await page.evaluate(async cases => {
        if (stream.graphicsRevision < 2 || ![13,14,15,16].every(operation => stream.supportsOperation(operation)))
            throw Error('SDL text query revision 2 is unavailable');
        const results = [];
        for (const value of cases) {
            const output = stream.write(Uint8Array.from(value.bytes));
            const values = [], packed = [];
            for (const query of value.queries) {
                const args = query.operation === 16
                    ? Uint8Array.from({length: query.args.length * query.repeat}, (_, i) => query.args[i % query.args.length])
                    : query.args;
                const [reply] = await stream.request(query.operation, args);
                packed.push(reply);
                if (query.select) {
                    const bytes = [];
                    if (reply >= 0) {
                        for (let i = 0; i < 4; ++i) {
                            const byte = (reply >>> (i * 8)) & 255;
                            if (!byte) break;
                            bytes.push(byte);
                        }
                    }
                    values.push(query.select === 'length' ? bytes.length : bytes[query.select - 1]);
                } else values.push(reply);
            }
            await output;
            results.push({name: value.name, values, packed});
        }
        await stream.close();
        return results;
    }, textQueryCases);
    actual.forEach((value, index) => {
        assert.equal(observations[index].index, index);
        assert.deepEqual(value.values, observations[index].values, value.name + ': every host query matches full SDL BASIC');
        textQueryCases[index].queries.forEach((query, position) => {
            if (query.expected !== undefined) assert.equal(value.values[position], query.expected,
                value.name + ': independent ' + query.name + ' anchor');
        });
    });
    record.hostTextQueries = {scope: 'revision-2 host operations; compiler source emitter not used',
        sourceSha256: digest(sources.get('text-queries')), groups: actual,
        queryCount: textQueryCases.reduce((sum, value) => sum + value.queries.length, 0),
        referenceOutputSha256: digest(Buffer.from(expected.stdout)),
        cleanup: await bounded(page.evaluate(() => disposeDisplay()), 'text query display disposal')};
    released(record.hostTextQueries.cleanup, 'text queries');
    await bounded(reference.evaluate(() => disposeDisplay()), 'text query reference disposal');
}

for (const target of ['wasm32-wasi', 'wasm32-brickwright']) {
    for (const fixture of ['readback', 'keyboard', 'mouse', 'timing', 'sound', 'system-flags']) {
        verify(`${target} ${fixture} matches actual full SDL source`, async (record, t) => {
            const reference = await open(t, fixture, {reference: true});
            if (fixture === 'keyboard') await keyboard(reference);
            if (fixture === 'mouse') await mouse(reference);
            const expected = await finished(reference);
            record.reference = {exitCode: expected.exitCode, output: expected.stdout};
            if (fixture === 'sound') {
                await reference.waitForFunction(() => observedAudioSamples > 0, undefined, {timeout: 5000});
                record.referenceAudioSamples = await reference.evaluate(() => observedAudioSamples);
            }
            const page = await open(t, fixture);
            await page.evaluate(target => run(target), target);
            if (fixture === 'keyboard') await keyboard(page);
            if (fixture === 'mouse') await mouse(page);
            const actual = await finished(page);
            record.compiled = actual;
            assert.deepEqual(actual.stdout, expected.stdout, 'complete binary output matches independent source');
            const text = Buffer.from(actual.stdout).toString('latin1');
            if (fixture === 'readback') {
                assert.deepEqual(actual.requests.map(request => request.results[0]), [1,255,2,65280,2,65280,-1,-1]);
                assert.ok(text.includes('1:255\r\n') && text.includes('2:65280\r\n') && text.includes('-1:-1\r\n'));
                assert.deepEqual(actual.stdout.slice(-2), [0,255]);
                const expectedPixels = await pixelSnapshot(reference, target + '-reference');
                let actualPixels = await pixelSnapshot(page, target + '-compiled');
                // SDL completion can precede the compositor's final glyph.
                // Each new capture waits for two animation frames. Keep the
                // exact full-frame assertion and retain the last PNG on failure.
                for (let attempt = 1; attempt < 5 && actualPixels.sha256 !== expectedPixels.sha256; attempt++) {
                    actualPixels = await pixelSnapshot(page, target + '-compiled');
                }
                assert.deepEqual(actualPixels.greenPixel, [0,255,0,255]);
                assert.deepEqual(actualPixels, expectedPixels, 'complete rendered canvas RGBA is exact');
                record.canvas = actualPixels;
            } else if (fixture === 'keyboard') {
                assert.ok(text.endsWith('K1:97\r\nK2:98\r\nK3:99\r\nK4:100\r\n-1:0\r\n'));
                assert.deepEqual(actual.requests.map(request => request.results[0]), [97,98,99,100,-1,-1]);
            } else if (fixture === 'mouse') {
                assert.ok(text.endsWith('MOUSE:246:554:4:-1:-1\r\n'), JSON.stringify(text));
                assert.deepEqual(actual.requests.find(request => request.operation === 5).results, [246,554,4]);
            } else if (fixture === 'timing') {
                assert.equal(text, 'timing-ok\r\n');
                const wait = actual.requests.find(request => request.operation === 6);
                assert.ok(wait.elapsedMs >= 90 && wait.elapsedMs < 5000, 'real WAIT must elapse');
                assert.ok(wait.ticksAfter - wait.ticksBefore >= 3, 'main-thread timers progress during compiled WAIT');
            } else if (fixture === 'system-flags') {
                // The *SYS byte and ESCDIS bit after each form, from the
                // pinned bbccli.c rules (%i into a char; onoff).
                assert.equal(text, ['0:0', '4:0', '4:0', '255:0', '8:0', '0:0', '0:0', '6:0', '12:0', '12:1', '12:0',
                    '12:1', '12:1', '2:0'].join('\r\n') + '\r\n');
                const show = [19, 19];
                assert.deepEqual(actual.requests.map(request => request.operation), [...show,
                    ...Array(8).fill([18, ...show]).flat(), ...Array(3).fill([17, ...show]).flat(),
                    19, ...show, 17, 19, 18, ...show]);
            } else if (fixture === 'sound') {
                assert.equal(text, 'sound complete\r\n');
                await page.waitForFunction(() => observedAudioSamples > 0, undefined, {timeout: 5000});
                record.compiledAudioSamples = await page.evaluate(() => observedAudioSamples);
                assert.ok(record.referenceAudioSamples > 0 && record.compiledAudioSamples > 0);
            }
            record.cleanup = await bounded(page.evaluate(() => disposeDisplay()), 'completed display disposal');
            released(record.cleanup, 'completed ' + fixture);
            await bounded(reference.evaluate(() => disposeDisplay()), 'reference display disposal');
            if (fixture === 'readback') await textQueries(record, t, target);
        });
    }

    verify(`${target} OS commands and host values match actual full SDL source`, async (record, t) => {
        // Host operations 40-42 (revision 5). The reference page runs the
        // program as /program.bas, which becomes its @dir$ and @cmd$; the
        // compiled program's host loaded no program. Every other byte,
        // including host errors and *CD output, must be identical.
        const reference = await open(t, 'os-commands', {reference: true});
        const expected = await finished(reference);
        const page = await open(t, 'os-commands');
        await page.evaluate(target => run(target), target);
        const actual = await finished(page);
        record.reference = {exitCode: expected.exitCode, output: expected.stdout};
        record.compiled = actual;
        const lines = bytes => Buffer.from(bytes).toString('latin1').split('\r\n');
        const want = lines(expected.stdout), got = lines(actual.stdout);
        assert.equal(want[4], '/'); assert.equal(want[5], '[/program.bas]');
        assert.match(got[4], /\/$/); assert.match(got[5], /^\[.*\]$/);
        record.hostValues = {reference: want.slice(0, 6), compiled: got.slice(0, 6)};
        assert.deepEqual([...got.slice(0, 4), ...got.slice(6)], [...want.slice(0, 4), ...want.slice(6)]);
        assert.ok(want.includes('/tmp/oscmd') && want.includes('/tmp/oscmd/two') && want.includes('spooled'), want.join('|'));
        const operations = new Set(actual.requests.map(request => request.operation));
        for (const operation of [40, 41]) assert.ok(operations.has(operation), `operation ${operation} used`);
        record.cleanup = await bounded(page.evaluate(() => disposeDisplay()), 'completed display disposal');
        released(record.cleanup, 'completed os-commands');
        await bounded(reference.evaluate(() => disposeDisplay()), 'reference display disposal');
    });

    verify(`${target} cancellation releases blocked input timing sound and readback requests`, async (record, t) => {
        record.cases = [];
        for (const fixture of ['cancel-get', 'cancel-wait', 'cancel-point', 'cancel-tint', 'cancel-sound']) {
            const page = await open(t, fixture);
            const operation = fixture === 'cancel-point' ? 1 : fixture === 'cancel-tint' ? 2 : 0;
            await page.evaluate(({target, operation}) => run(target, operation), {target, operation});
            if (!operation) {
                await page.waitForFunction(fixture => {
                    const pending = requests.filter(request => !request.results);
                    return pending.some(request => request.operation === (fixture === 'cancel-get' ? 4 : fixture === 'cancel-wait' ? 6 : 7)) &&
                        (fixture !== 'cancel-sound' || requests.filter(request => request.operation === 7).length >= 5);
                }, fixture, {timeout: 10000});
                assert.equal(await page.evaluate(() => session.cancel()), true);
            }
            await page.waitForFunction(() => window.producerFinished, undefined, {timeout: 10000});
            const outcome = await bounded(page.evaluate(async () => ({failure: window.failure,
                submittedCancel: window.submittedCancel, cancelAccepted: window.cancelAccepted,
                requests: window.requests, cleanup: await disposeDisplay()})), 'cancelled display disposal');
            assert.equal(outcome.failure.code, 'cancelled');
            if (operation) {
                assert.deepEqual(outcome.submittedCancel, {operation, state: 1});
                assert.equal(outcome.cancelAccepted, true);
            }
            released(outcome.cleanup, fixture);
            record.cases.push({fixture, ...outcome});
        }
    });

    verify(`${target} physical Escape stops pending input and timing requests`, async (record, t) => {
        record.cases = [];
        for (const [fixture, operation] of [['cancel-get', 4], ['escape-inkey', 3], ['cancel-wait', 6]]) {
            const reference = await open(t, fixture, {reference: true});
            await marker(reference, 'waiting');
            await reference.keyboard.press('Escape');
            await reference.waitForFunction(() => window.result || window.failure, undefined, {timeout: 5000});
            const source = await reference.evaluate(() => ({result: window.result, failure: window.failure}));
            assert.equal(source.failure, undefined);
            assert.equal(source.result.exitCode, 17);
            assert.equal(Buffer.from(source.result.stdout).toString('latin1'), 'waiting\r\nEscape at line 2\r\n');
            await bounded(reference.evaluate(() => disposeDisplay()), 'Escape reference disposal');

            const page = await open(t, fixture);
            await page.evaluate(target => run(target), target);
            await page.waitForFunction(operation => requests.some(request => request.operation === operation &&
                !request.results && !request.failure), operation, {timeout: 5000});
            await page.keyboard.press('Escape');
            await page.waitForFunction(() => window.producerFinished, undefined, {timeout: 5000});
            const outcome = await page.evaluate(() => ({result: window.result, failure: window.failure,
                requests: window.requests, state: stream.state, displayed: byteOutput()}));
            assert.equal(outcome.result, undefined, 'Escape must not produce a successful result');
            assert.equal(outcome.failure?.code, 'graphics-callback');
            assert.match(outcome.failure.message, /Escape/);
            assert.deepEqual(outcome.failure.stdout, [...Buffer.from('waiting')]);
            assert.equal(outcome.state, 'failed');
            assert.equal(outcome.requests.at(-1).operation, operation);
            assert.equal(outcome.requests.at(-1).results, undefined);
            assert.equal(outcome.requests.at(-1).failure?.code, 'escape');
            assert.match(outcome.requests.at(-1).failure.message, /Escape/);
            const cleanup = await bounded(page.evaluate(() => disposeDisplay()), 'Escape compiled disposal');
            released(cleanup, fixture + ' Escape');
            record.cases.push({fixture, reference: source.result, ...outcome, cleanup});
        }
    });
    verify(`${target} *KEY definitions expand through the original key reader`, async (record, t) => {
        // F2 is key 2. The definition expands to "ab" and CR; after *KEY 2
        // clears it, F2 returns its own key code again.
        record.cases = [];
        const fixture = 'function-key';
        const reference = await open(t, fixture, {reference: true});
        for (const text of ['waiting', 'plain']) {
            await marker(reference, text);
            await reference.waitForTimeout(300);
            await reference.keyboard.press('F2');
        }
        const expected = await finished(reference);
        const page = await open(t, fixture);
        await page.evaluate(target => run(target), target);
        const pendingGets = count => page.waitForFunction(count => requests.filter(request => request.operation === 4).length === count &&
            !requests.at(-1).results && !requests.at(-1).failure, count, {timeout: 5000});
        await pendingGets(1); await page.keyboard.press('F2');
        await pendingGets(4); await page.keyboard.press('F2');
        const actual = await finished(page);
        assert.deepEqual(actual.stdout, expected.stdout, 'complete binary output matches independent source');
        const text = Buffer.from(actual.stdout).toString('latin1');
        assert.match(text, /^waiting97:98:13\r\nplain\d+\r\n$/);
        assert.deepEqual(actual.requests.map(request => request.operation), [20, 4, 4, 4, 20, 4]);
        assert.deepEqual(actual.requests[0].args, [2, 97, 98, 13]);
        assert.deepEqual(actual.requests[4].args, [2]);
        const cleanup = await bounded(page.evaluate(() => disposeDisplay()), 'function-key compiled disposal');
        released(cleanup, fixture);
        await bounded(reference.evaluate(() => disposeDisplay()), 'function-key reference disposal');
        record.cases.push({fixture, reference: expected, compiled: actual, cleanup});
    });

    verify(`${target} ON ERROR traps Escape during GET and INKEY as error 17`, async (record, t) => {
        // Revision 4: with a handler active the host reports Escape (status
        // 17) and the program raises it; the reference handler runs the same.
        record.cases = [];
        const fixture = 'escape-trapped', expected = 'firstE17:Escape\r\nsecondE17:Escape\r\n';
        const reference = await open(t, fixture, {reference: true});
        for (const text of ['first', 'second']) {
            await marker(reference, text);
            await reference.waitForTimeout(300);
            await reference.keyboard.press('Escape');
        }
        const source = await finished(reference);
        assert.equal(Buffer.from(source.stdout).toString('latin1'), expected);
        await bounded(reference.evaluate(() => disposeDisplay()), 'trapped-Escape reference disposal');

        const page = await open(t, fixture);
        await page.evaluate(target => run(target), target);
        const pending = operation => page.waitForFunction(operation => requests.some(request =>
            request.operation === operation && !request.results && !request.failure), operation, {timeout: 5000});
        await pending(4); await page.keyboard.press('Escape');
        await pending(3); await page.keyboard.press('Escape');
        const actual = await finished(page);
        assert.deepEqual(actual.stdout, source.stdout, 'complete binary output matches independent source');
        assert.deepEqual(actual.requests.map(request => [request.operation, request.args, request.results]),
            [[21, [1], []], [4, [], {status: 17}], [3, [60000], {status: 17}]]);
        const cleanup = await bounded(page.evaluate(() => disposeDisplay()), 'trapped-Escape compiled disposal');
        released(cleanup, fixture);
        record.cases.push({fixture, reference: source, compiled: actual, cleanup});
    });

    verify(`${target} ON TIME, MOUSE, CLOSE, MOVE and SYS handlers match the reference SDL interpreter`, async (record, t) => {
        // Revision 5. The timer and mouse clicks are real. The browser cannot
        // produce SDL_QUIT, window or gesture events, so both runs receive
        // them through the pack's crisp_sdl_test_push_event hook, which posts
        // them into the unchanged upstream SDL event loop.
        record.cases = [];
        const push = (page, ...args) => page.evaluate(args => module._crisp_sdl_test_push_event(...args), args);
        const inject = {
            'event-time': async () => {},
            'event-mouse': async page => {
                await marker(page, 'CLICK:');
                await page.waitForFunction(() => {
                    const canvas = document.getElementById('canvas');
                    return canvas.width === 640 && canvas.height === 512;
                });
                await page.locator('#canvas').evaluate(canvas => Object.assign(canvas.style, {
                    width: `${canvas.width}px`, height: `${canvas.height}px`, maxWidth: 'none', border: 'none',
                    padding: '0', margin: '0', display: 'block', position: 'fixed', left: '0', top: '0'}));
                await page.waitForTimeout(200);
                await page.mouse.click(123, 234, {button: 'left'});
                await page.waitForTimeout(200);
                await page.mouse.click(300, 100, {button: 'right'});
            },
            'event-close': async page => {
                await marker(page, 'ready'); await page.waitForTimeout(200);
                assert.equal(await push(page, 1, 0, 0, 0), 1); assert.equal(await push(page, 1, 0, 0, 0), 1);
            },
            'event-move': async page => {
                await marker(page, 'ready'); await page.waitForTimeout(200);
                // SDL_WINDOWEVENT_RESIZED (5) 300x200, then MOVED (4) to 10,20.
                assert.equal(await push(page, 2, 5, 300, 200), 1); assert.equal(await push(page, 2, 4, 10, 20), 1);
            },
            'event-sys': async page => {
                await marker(page, 'ready'); await page.waitForTimeout(200);
                assert.equal(await push(page, 3, 6554, 32768, 16384), 1);
            }
        };
        for (const fixture of Object.keys(inject)) {
            const reference = await open(t, fixture, {reference: true});
            await inject[fixture](reference);
            const source = await finished(reference);
            await bounded(reference.evaluate(() => disposeDisplay()), fixture + ' reference disposal');
            const page = await open(t, fixture);
            await page.evaluate(target => run(target), target);
            await inject[fixture](page);
            const actual = await finished(page);
            assert.deepEqual(actual.stdout, source.stdout, `${fixture}: complete binary output matches the reference`);
            const delivered = actual.requests.filter(request => request.operation === 24 && request.results?.[0]);
            assert.ok(actual.requests.some(request => request.operation === 23 && request.args[1] === 1), fixture);
            assert.ok(delivered.length >= 1, fixture + ' delivered an event through operation 24');
            const cleanup = await bounded(page.evaluate(() => disposeDisplay()), fixture + ' compiled disposal');
            released(cleanup, fixture);
            record.cases.push({fixture, reference: Buffer.from(source.stdout).toString('latin1'),
                trapRequests: actual.requests.filter(request => request.operation === 23).map(request => request.args),
                delivered: delivered.map(request => request.results), polls: actual.requests.filter(request => request.operation === 24).length});
        }
    });

    verify(`${target} *ESC OFF queues Escape as 27 and *ESC ON restores interruption`, async (record, t) => {
        // Escape is pressed only while the program waits for a key, so both
        // GET and INKEY observe the host's ESCDIS state, not a race.
        record.cases = [];
        const fixture = 'escape-disabled', expected = 'waiting27\r\n27\r\narmed';
        const reference = await open(t, fixture, {reference: true});
        for (const text of ['waiting', 'waiting27', 'armed']) {
            await marker(reference, text);
            // The interpreter checks Escape between statements; let it enter
            // the GET/INKEY wait so the error names the waiting line.
            await reference.waitForTimeout(300);
            await reference.keyboard.press('Escape');
        }
        await reference.waitForFunction(() => window.result || window.failure, undefined, {timeout: 5000});
        const source = await reference.evaluate(() => ({result: window.result, failure: window.failure}));
        assert.equal(source.failure, undefined);
        assert.equal(source.result.exitCode, 17);
        assert.equal(Buffer.from(source.result.stdout).toString('latin1'), expected + '\r\nEscape at line 9\r\n');
        await bounded(reference.evaluate(() => disposeDisplay()), 'disabled-Escape reference disposal');

        const page = await open(t, fixture);
        await page.evaluate(target => run(target), target);
        const pending = operation => page.waitForFunction(operation => requests.some(request =>
            request.operation === operation && !request.results && !request.failure), operation, {timeout: 5000});
        await pending(4); await page.keyboard.press('Escape');
        await pending(3); await page.keyboard.press('Escape');
        await page.waitForFunction(() => requests.filter(request => request.operation === 4).length === 2 &&
            !requests.at(-1).results && !requests.at(-1).failure, undefined, {timeout: 5000});
        await page.keyboard.press('Escape');
        await page.waitForFunction(() => window.producerFinished, undefined, {timeout: 5000});
        const outcome = await page.evaluate(() => ({result: window.result, failure: window.failure,
            requests: window.requests, state: stream.state}));
        assert.equal(outcome.result, undefined, 're-enabled Escape must not produce a successful result');
        assert.deepEqual(outcome.failure.stdout, [...Buffer.from(expected, 'latin1')]);
        assert.deepEqual(outcome.requests.map(request => [request.operation, request.args, request.results]),
            [[17, [1], []], [4, [], [27]], [3, [60000], [27]], [17, [0], []], [4, [], undefined]]);
        assert.equal(outcome.requests.at(-1).failure?.code, 'escape');
        const cleanup = await bounded(page.evaluate(() => disposeDisplay()), 'disabled-Escape compiled disposal');
        released(cleanup, fixture);
        record.cases.push({fixture, reference: source.result, ...outcome, cleanup});
    });
}
