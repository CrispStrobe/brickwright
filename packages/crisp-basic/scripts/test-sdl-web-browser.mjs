#!/usr/bin/env node
// Packaging parity: the full SDL host loaded as separate runtime/source files
// is compared byte-for-byte with the generated single document while offline.
import nodeTest, {before, after} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {createServer} from 'node:http';
import {mkdir, mkdtemp, readFile, rename, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {dirname, isAbsolute, join, relative, resolve, sep} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {bundleSDLWeb} from '../src/bundle-sdl-web.mjs';
import {bundleVDU} from '../src/vdu-replay.mjs';
import {prepareSource} from '../src/source.mjs';
import {serveBundle} from '../src/serve-bundle.mjs';
import {workspace, build, execute} from '../tests/compiler-regression-helpers.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const runtimePack = resolve(process.env.CRISP_BASIC_SDL_WEB_PACK || join(root, '.build/sdl-web'));
const resultsDirectory = resolve(process.env.CRISPBASIC_SDL_BROWSER_RESULTS || join(root, '.build/sdl-web-browser-results'));
const engineName = process.env.CRISPBASIC_BROWSER || 'chromium';
if (!['chromium', 'firefox', 'webkit'].includes(engineName))
    throw new TypeError('CRISPBASIC_BROWSER must be chromium, firefox, or webkit');
if (process.env.CRISPBASIC_BROWSER_HEADLESS !== undefined && !['0', '1'].includes(process.env.CRISPBASIC_BROWSER_HEADLESS))
    throw new TypeError('CRISPBASIC_BROWSER_HEADLESS must be 0 or 1');
const headless = process.env.CRISPBASIC_BROWSER_HEADLESS !== '0';
const executablePath = process.env['CRISP_BASIC_' + engineName.toUpperCase()];
const digest = value => createHash('sha256').update(value).digest('hex');
async function sourceFingerprints() {
    const found = new Map();
    async function visit(name) {
        const path = resolve(root, name);
        const key = relative(root, path).split(sep).join('/');
        assert.ok(key !== '..' && !key.startsWith('../') && !isAbsolute(key), 'qualification source stays in this repository');
        if (found.has(key)) return;
        const bytes = await readFile(path);
        found.set(key, {path: key, bytes: bytes.length, sha256: digest(bytes)});
        if (!/\.(?:mjs|js)$/.test(path)) return;
        for (const match of bytes.toString('utf8').matchAll(/\b(?:import|export)\s+(?:[^'";]*?\bfrom\s*)?(['"])([^'"]+)\1/g)) {
            if (match[2].startsWith('.')) await visit(relative(root, resolve(dirname(path), match[2])));
        }
    }
    await visit('scripts/test-sdl-web-browser.mjs');
    return [...found.values()].sort((left, right) => left.path.localeCompare(right.path));
}
const sourceInputs = await sourceFingerprints();
const qualification = {
    schemaVersion: 1, suite: 'full-sdl-offline-browser', engine: engineName,
    startedAt: new Date().toISOString(), node: process.version,
    platform: process.platform, architecture: process.arch, sourceInputs, tests: [],
    launch: {headless, executablePath: executablePath || 'playwright-bundled'},
    offlinePolicy: engineName === 'webkit' ? 'deny every HTTP(S) and WebSocket request; permit embedded blob/data resources' :
        'browser network offline emulation'
};
const registeredTests = [];
function test(name, options, run) {
    registeredTests.push(name);
    nodeTest(`${engineName}: ${name}`, options, async t => {
        const record = {name, status: 'running'};
        const start = performance.now();
        qualification.tests.push(record);
        try { await run(t, record); record.status = 'passed'; }
        catch (error) {
            record.status = 'failed';
            record.error = {name: error.name, message: error.message};
            throw error;
        } finally { record.durationMs = Math.round(performance.now() - start); }
    });
}
let browser, temporary, runtimeJS, runtimeWasm;
const headers = {
    'Cross-Origin-Opener-Policy': 'same-origin',
    'Cross-Origin-Embedder-Policy': 'require-corp',
    'Cross-Origin-Resource-Policy': 'same-origin'
};
before(async () => {
    const override = process.env.CRISP_BASIC_PLAYWRIGHT;
    const engines = await import(override && isAbsolute(override) ? pathToFileURL(override).href : override || 'playwright');
    temporary = await mkdtemp(join(tmpdir(), 'crisp-sdl-browser-'));
    await mkdir(resultsDirectory, {recursive: true});
    const receiptBytes = await readFile(join(runtimePack, 'build.json'));
    const receipt = JSON.parse(receiptBytes);
    [runtimeJS, runtimeWasm] = await Promise.all([
        readFile(join(runtimePack, receipt.module)), readFile(join(runtimePack, receipt.wasm))
    ]);
    qualification.runtime = {receiptSha256: digest(receiptBytes), upstreamCommit: receipt.upstreamCommit,
        compiler: receipt.compiler, module: receipt.module, wasm: receipt.wasm,
        moduleSha256: digest(runtimeJS), wasmSha256: digest(runtimeWasm)};
    browser = await engines[engineName].launch({headless,
        ...(executablePath ? {executablePath} : {}),
        ...(engineName === 'chromium' ? {
            args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
        } : {})});
    qualification.browserVersion = browser.version();
    const probe = await referenceServer({source: 'END'});
    const page = await browser.newPage();
    try {
        await page.goto(probe.url);
        qualification.browserCapabilities = await page.evaluate(() => {
            let sharedWasmMemory = false;
            try { sharedWasmMemory = new WebAssembly.Memory({initial: 1, maximum: 1, shared: true}).buffer instanceof SharedArrayBuffer; }
            catch { /* The required capability assertion below preserves failure. */ }
            return {crossOriginIsolated, sharedArrayBuffer: typeof SharedArrayBuffer === 'function', sharedWasmMemory,
                webgl: Boolean(document.createElement('canvas').getContext('webgl'))};
        });
        assert.deepEqual(qualification.browserCapabilities, {
            crossOriginIsolated: true, sharedArrayBuffer: true, sharedWasmMemory: true, webgl: true
        }, 'full SDL requires genuine isolated shared WASM memory and a real WebGL context');
    } finally { await page.close(); await probe.close(); }
}, {timeout: 30000});
after(async () => {
    try { if (browser) await browser.close(); }
    finally {
        if (temporary) await rm(temporary, {recursive: true, force: true});
        qualification.sourceInputsUnchanged = JSON.stringify(sourceInputs) === JSON.stringify(await sourceFingerprints());
        qualification.runtimeUnchanged = Boolean(qualification.runtime &&
            digest(await readFile(join(runtimePack, 'build.json'))) === qualification.runtime.receiptSha256 &&
            digest(await readFile(join(runtimePack, qualification.runtime.module))) === qualification.runtime.moduleSha256 &&
            digest(await readFile(join(runtimePack, qualification.runtime.wasm))) === qualification.runtime.wasmSha256);
        qualification.expectedTests = registeredTests.length;
        qualification.completedAt = new Date().toISOString();
        qualification.passed = qualification.sourceInputsUnchanged && qualification.runtimeUnchanged &&
            qualification.tests.length === registeredTests.length &&
            qualification.tests.every(record => record.status === 'passed');
        await mkdir(resultsDirectory, {recursive: true});
        const output = join(resultsDirectory, `browser-results-${engineName}.json`);
        const staging = `${output}.tmp-${process.pid}`;
        await writeFile(staging, JSON.stringify(qualification, null, 2) + '\n');
        await rename(staging, output);
        assert.ok(qualification.sourceInputsUnchanged, 'qualification source inputs changed during execution');
        assert.ok(qualification.runtimeUnchanged, 'SDL runtime inputs changed during execution');
        assert.equal(qualification.tests.length, registeredTests.length, 'the complete SDL browser suite must execute');
    }
});

const fixtures = [
    {name: 'EVAL and raw memory', source: 'DIM m% 4\n?m%=65\nPRINT "SDL:";EVAL("6*7");CHR$(?m%)\nEND', text: 'SDL:42A\r\n'},
    {name: 'structured control and dynamic LOCAL', source: 'DIM a%(2)\nFOR i%=0 TO 2:a%(i%)=i%*i%:NEXT\nPROCsum\nEND\nDEF PROCsum\nLOCAL i%\nFOR i%=0 TO 2:PRINT ;FNdouble(a%(i%)):NEXT\nENDPROC\nDEF FNdouble(x%)=x%*2', text: '0\r\n2\r\n8\r\n'},
    {name: 'SDL graphics and point readback', source: 'MODE 8\nGCOL 0,1\nRECTANGLE FILL 0,0,100,100\nPRINT POINT(20,20)\nEND', tail: '         1\r\n'},
    {name: 'upstream WebAssembly SYS wrapper', source: 'DIM v% 3\nSYS "SDL_memset",v%,90,3\nPRINT ;?v%\nEND', text: '90\r\n'},
    {name: 'queued keyboard INPUT', source: 'INPUT "" name$\nPRINT name$\nEND', input: 'Ada\n', tail: 'Ada\r\n'},
    {name: 'binary resources and virtual output files', source: 'f%=OPENIN("data/input.bin")\nREPEAT\nx%=BGET#f%\nPRINT ;x%\nUNTIL EOF#f%\nCLOSE#f%\nf%=OPENOUT("result.bin")\nBPUT#f%,254\nCLOSE#f%\nEND',
        asset: [0, 13, 255, 65], text: '0\r\n13\r\n255\r\n65\r\n', file: '/result.bin', fileBytes: [254]},
    {name: 'SOUND and ENVELOPE produce PCM samples', source: 'ENVELOPE 1,1,0,0,0,0,0,0,126,0,-126,-126,126,126\nSOUND 1,1,53,10\nWAIT 30\nPRINT "sound complete"\nEND', text: 'sound complete\r\n', audio: true},
    {name: 'raw VDU byte capture', source: 'VDU 0,255\nPRINT "bytes"\nEND', bytes: [0, 255, 98, 121, 116, 101, 115, 13, 10]},
    {name: 'optional Box2D is an explicit unknown SYS', source: 'ON ERROR PRINT "unavailable:";ERR:END\nSYS "B2D_GetProcAddress"\nEND', text: 'unavailable:51\r\n'},
    {name: 'upstream WebAssembly assembler refusal', source: 'ON ERROR PRINT REPORT$:END\nDIM code% 32\nP%=code%\n[\n]\nEND', text: 'Assembler code is not supported in WebAssembly\r\n'}
];

async function referenceServer(fixture) {
    // Deliberately do not reuse the page renderer or its embedded payload.
    const html = `<!doctype html><link rel="icon" href="data:,"><button id="start">Start</button><canvas id="canvas" width="640" height="500"></canvas><script src="/runtime.js"></script><script>
document.getElementById('start').onclick=async()=>{
 try {
  const program=new Uint8Array(await(await fetch('/program.bas')).arrayBuffer());
  const asset=new Uint8Array(await(await fetch('/asset.bin')).arrayBuffer());
  const m=await createCrispBasicSDL({canvas:document.getElementById('canvas'),arguments:['/program.bas'],
   mainScriptUrlOrBlob:location.origin+'/runtime.js',locateFile:n=>'/runtime.wasm',print:()=>{},printErr:()=>{},
   preRun:[m=>{m.FS.mkdirTree('/lib');m.FS.mkdirTree('/data');m.FS.writeFile('/program.bas',program);m.FS.writeFile('/data/input.bin',asset);
    m.ENV.CRISP_BASIC_SOURCE='/program.bas';m.ENV.CRISP_BASIC_BATCH='1';m.ENV.CRISP_BASIC_CAPTURE_VDU='1';}]});
  if(m._crisp_sdl_startup_failed())throw Error('reference initialization failed');
  for(const ch of ${JSON.stringify(fixture.input || '')}.replace(/\\r\\n?/g,'\\n')) {
   const byte=ch==='\\n'?13:ch.charCodeAt(0);while(!m._crisp_sdl_write_key(byte))await new Promise(r=>setTimeout(r,5));
  }
  const timer=setInterval(()=>{if(!m._crisp_sdl_finished())return;clearInterval(timer);
   const p=m._crisp_sdl_output(),n=m._crisp_sdl_output_length();
   window.referenceResult={status:'completed',exitCode:m._crisp_sdl_exit_code(),output:Array.from(m.HEAPU8.slice(p,p+n))};},10);
 }catch(e){window.referenceResult={status:'failed',error:String(e)};}
};</script>`;
    const routes = new Map([
        ['/', [Buffer.from(html), 'text/html']], ['/runtime.js', [runtimeJS, 'text/javascript']],
        ['/runtime.wasm', [runtimeWasm, 'application/wasm']],
        ['/program.bas', [Buffer.from(prepareSource(fixture.source).numberedSource, 'latin1'), 'application/octet-stream']],
        ['/asset.bin', [Buffer.from(fixture.asset || []), 'application/octet-stream']]
    ]);
    const server = createServer((request, response) => {
        const route = routes.get(request.url);
        response.writeHead(route ? 200 : 404, {...headers, 'Content-Type': route?.[1] || 'text/plain'});
        response.end(route?.[0] || 'Not found');
    });
    await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
    return {url: `http://127.0.0.1:${server.address().port}/`, close: () => new Promise(resolve => server.close(resolve))};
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

async function offline(context) {
    if (engineName !== 'webkit') { await context.setOffline(true); return; }
    // Playwright's WebKit network-offline emulation also rejects blob: script
    // loads, which never use the network. Deny every network transport instead;
    // the exact single-document HTTP request assertion remains mandatory.
    await context.route(/^https?:\/\//, route => route.abort('internetdisconnected'));
    await context.routeWebSocket(/^wss?:\/\//, socket => socket.close({code: 1001, reason: 'offline qualification'}));
}

async function canvasSnapshot(page, anchors, expectedAnchors, artifactName) {
    // Screenshot the displayed surface rather than reading a possibly discarded
    // WebGL backbuffer. Normalize CSS so source and bundle have one device pixel
    // per canvas pixel, independent of the surrounding application's styling.
    await page.locator('#canvas').evaluate(canvas => {
        Object.assign(canvas.style, {width: `${canvas.width}px`, height: `${canvas.height}px`,
            maxWidth: 'none', border: 'none', outline: 'none', padding: '0', margin: '0',
            display: 'block', position: 'fixed', left: '0', top: '0', boxSizing: 'content-box'});
    });
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const snapshot = async () => {
        const png = await page.locator('#canvas').screenshot({animations: 'disabled'});
        if (artifactName) await writeFile(join(resultsDirectory, artifactName), png);
        return page.evaluate(async ({image, anchors}) => {
        const decoded = new Image();
        decoded.src = 'data:image/png;base64,' + image;
        await decoded.decode();
        const surface = document.createElement('canvas');
        surface.width = decoded.naturalWidth;
        surface.height = decoded.naturalHeight;
        const context = surface.getContext('2d', {willReadFrequently: true});
        context.drawImage(decoded, 0, 0);
        const rgba = context.getImageData(0, 0, surface.width, surface.height).data;
        const sha256 = [...new Uint8Array(await crypto.subtle.digest('SHA-256', rgba))]
            .map(value => value.toString(16).padStart(2, '0')).join('');
        return {width: surface.width, height: surface.height, sha256,
            pixels: anchors.map(([x, y]) => [...rgba.slice((y * surface.width + x) * 4, (y * surface.width + x) * 4 + 4)])};
        }, {image: png.toString('base64'), anchors});
    };
    // Runtime completion and byte consumption do not imply that the browser's
    // compositor has presented the new surface yet. Observe actual screenshots
    // until the independent RGB anchors are visible; never synthesize pixels.
    const deadline = Date.now() + 3000;
    let result;
    do {
        result = await snapshot();
        if (!expectedAnchors || JSON.stringify(result.pixels) === JSON.stringify(expectedAnchors)) return result;
        await page.waitForTimeout(30);
    } while (Date.now() < deadline);
    return result;
}

for (const [index, fixture] of fixtures.entries()) {
    test('offline full SDL: ' + fixture.name, {timeout: 60000}, async (t, record) => {
        record.sourceSha256 = digest(fixture.source);
        const reference = await referenceServer(fixture);
        const referenceContext = await browser.newContext();
        let expected;
        try {
            const page = await referenceContext.newPage();
            await page.goto(reference.url);
            await page.locator('#start').click();
            await page.waitForFunction(() => window.referenceResult, undefined, {timeout: 20000});
            expected = await page.evaluate(() => window.referenceResult);
            assert.equal(expected.status, 'completed', expected.error);
            assert.equal(expected.exitCode, 0);
            const bytes = Buffer.from(expected.output);
            if (fixture.text !== undefined) assert.equal(bytes.toString('latin1'), fixture.text);
            if (fixture.tail !== undefined) assert.ok(bytes.toString('latin1').endsWith(fixture.tail));
            if (fixture.bytes !== undefined) assert.deepEqual([...bytes], fixture.bytes);
            record.reference = {exitCode: expected.exitCode, output: expected.output};
        } finally { await referenceContext.close(); await reference.close(); }
        const asset = join(temporary, `asset-${index}.bin`);
        if (fixture.asset) await writeFile(asset, Buffer.from(fixture.asset));
        const output = join(temporary, `fixture-${index}.html`);
        await bundleSDLWeb(fixture.source, {filename: `fixture-${index}.bas`, output, runtimePack,
            assets: fixture.asset ? [{source: asset, path: 'data/input.bin'}] : []});
        const server = await serveBundle(output, {port: 0});
        const context = await browser.newContext();
        try {
            await observeAudio(context);
            const page = await context.newPage();
            const requests = [], pageErrors = [];
            page.on('request', request => { if (/^https?:/.test(request.url())) requests.push(request.url()); });
            page.on('pageerror', error => pageErrors.push(error.message));
            await page.goto(server.url);
            assert.equal(await page.evaluate(() => crossOriginIsolated), true);
            await offline(context);
            await page.locator('#capture').check();
            await page.locator('#start').click();
            if (fixture.input) await page.evaluate(input => window.crispbasicSDL.writeInput(input), fixture.input);
            await page.waitForFunction(() => ['completed', 'failed'].includes(window.crispbasicSDL.status), undefined, {timeout: 20000});
            const actual = await page.evaluate(() => ({status: crispbasicSDL.status, exitCode: crispbasicSDL.exitCode,
                output: [...crispbasicSDL.output], errors: crispbasicSDL.errors}));
            assert.equal(actual.status, 'completed', JSON.stringify(actual.errors));
            assert.equal(actual.exitCode, expected.exitCode);
            assert.deepEqual(actual.output, expected.output);
            assert.deepEqual(requests, [server.url], 'the document must be the only HTTP request');
            assert.deepEqual(pageErrors, []);
            if (fixture.file) assert.deepEqual(await page.evaluate(path => [...crispbasicSDL.readFile(path)], fixture.file), fixture.fileBytes);
            if (fixture.audio) {
                // BASIC completion can precede the audio device's first real
                // callback. Wait for observed PCM, never infer sound from bytes
                // or replace the browser's audio implementation.
                await page.waitForFunction(() => observedAudioSamples > 0, undefined, {timeout: 3000});
                record.audioSamples = await page.evaluate(() => observedAudioSamples);
                assert.ok(record.audioSamples > 0, 'SDL should produce nonzero PCM audio');
            }
            record.offline = {exitCode: actual.exitCode, output: actual.output, requests, pageErrors};
        } finally { await context.close(); await server.close(); }
    });
}

test('compiled VDU replay shares exact offline SDL pixels with source graphics', {timeout: 60000}, async (t, record) => {
    // The original BASIC runs in full SDL; the comparison stream comes from the
    // independent C99 compiler and a native executable, never an interpreter tee.
    // OFF removes caret blink as a source of nondeterministic pixel differences.
    const source = 'MODE 8\nOFF\nCOLOUR 0,0,0,0\n' +
        'COLOUR 1,255,0,0\nCOLOR 2,0,255,0\nCOLOUR 3,0,0,255\n' +
        'GCOL 0,128\nCLG\nGCOL 0,1\nRECTANGLE FILL 40,40,240,160\n' +
        'GCOL 0,2\nCIRCLE FILL 600,180,70\nGCOL 0,3\nELLIPSE FILL 900,180,80,40\n' +
        'GCOL 0,1\nLINE 40,480,240,480\nORIGIN 100,300\nGCOL 0,2\n' +
        'MOVE 20,20\nDRAW BY 200,0\nGCOL 0,3\nPLOT 69,400,100\n' +
        'ORIGIN 0,0\nVDU 27,12,0,255\nEND\n';
    const compiled = await execute(await build(await workspace(t), source, [], 'binary64'));
    assert.equal(compiled.status, 0, compiled.stderr.toString());
    assert.equal(compiled.stderr.length, 0);
    // The final VDU 255 glyph must also be on the presented surface. A WebKit
    // failure showed every shape anchor before this last glyph was visible.
    // Wait independently for the fixed glyph anchor in BOTH executions, then
    // still require equality of every RGBA pixel (not only these anchors).
    const anchors = [[500, 100], [80, 470], [300, 421], [450, 421], [40, 271], [80, 351], [250, 311], [10, 10]];
    const anchorPixels = [[0, 0, 0, 255], [255, 0, 0, 255], [0, 255, 0, 255], [0, 0, 255, 255],
        [255, 0, 0, 255], [0, 255, 0, 255], [0, 0, 255, 255], [206, 206, 206, 255]];
    const reference = await referenceServer({source});
    const referenceContext = await browser.newContext({viewport: {width: 1280, height: 1000}, deviceScaleFactor: 1});
    let expected;
    try {
        const page = await referenceContext.newPage();
        await page.goto(reference.url);
        await page.locator('#start').click();
        await page.waitForFunction(() => window.referenceResult, undefined, {timeout: 20000});
        const result = await page.evaluate(() => window.referenceResult);
        assert.equal(result.status, 'completed', result.error);
        assert.equal(result.exitCode, 0);
        assert.deepEqual(Buffer.from(result.output), compiled.stdout);
        expected = await canvasSnapshot(page, anchors, anchorPixels, `canvas-reference-${engineName}.png`);
        assert.equal(expected.width, 640);
        assert.equal(expected.height, 512);
        assert.deepEqual(expected.pixels, anchorPixels, 'independent RGB anchors must be visible');
    } finally { await referenceContext.close(); await reference.close(); }

    const output = join(temporary, 'compiled-vdu-replay.html');
    await bundleVDU(compiled.stdout, {filename: 'compiled-graphics.vdu', target: 'web', output, runtimePack});
    const server = await serveBundle(output, {port: 0});
    const context = await browser.newContext({viewport: {width: 1280, height: 1000}, deviceScaleFactor: 1});
    try {
        const page = await context.newPage(), requests = [], pageErrors = [];
        page.on('request', request => { if (/^https?:/.test(request.url())) requests.push(request.url()); });
        page.on('pageerror', error => pageErrors.push(error.message));
        await page.goto(server.url);
        assert.equal(await page.evaluate(() => crossOriginIsolated), true);
        await offline(context);
        await page.locator('#capture').check();
        await page.locator('#start').click();
        await page.waitForFunction(() => ['completed', 'failed'].includes(crispbasicSDL.status), undefined, {timeout: 20000});
        const result = await page.evaluate(() => ({status: crispbasicSDL.status, exitCode: crispbasicSDL.exitCode,
            output: [...crispbasicSDL.output], errors: crispbasicSDL.errors}));
        assert.equal(result.status, 'completed', JSON.stringify(result.errors));
        assert.equal(result.exitCode, 0);
        assert.deepEqual(Buffer.from(result.output), compiled.stdout);
        const actual = await canvasSnapshot(page, anchors, anchorPixels, `canvas-replay-${engineName}.png`);
        assert.deepEqual(actual, expected, 'all SDL canvas pixels must match independent source execution');
        assert.deepEqual(actual.pixels, anchorPixels);
        assert.deepEqual(requests, [server.url], 'VDU replay must require only its offline HTML document');
        assert.deepEqual(pageErrors, []);
        record.sourceSha256 = digest(source);
        record.compiledVduBytes = compiled.stdout.length;
        record.compiledVduSha256 = digest(compiled.stdout);
        record.canvas = actual;
        t.diagnostic(JSON.stringify({compiledVduBytes: compiled.stdout.length, canvas: actual}));
    } finally { await context.close(); await server.close(); }
});

test('SDL replay can hold for a key without echoing or appending output bytes', {timeout: 30000}, async () => {
    const capture = Buffer.from([12, 65, 0, 255, 13, 10]);
    const output = join(temporary, 'held-vdu-replay.html');
    await bundleVDU(capture, {filename: 'held.vdu', target: 'web', output, runtimePack, hold: true});
    const server = await serveBundle(output, {port: 0});
    const context = await browser.newContext();
    try {
        const page = await context.newPage();
        await page.goto(server.url);
        await offline(context);
        await page.locator('#capture').check();
        await page.locator('#start').click();
        await page.waitForFunction(length => crispbasicSDL.output.length === length, capture.length, {timeout: 20000});
        assert.equal(await page.evaluate(() => crispbasicSDL.status), 'running');
        assert.deepEqual(await page.evaluate(() => [...crispbasicSDL.output]), [...capture]);
        await page.evaluate(() => crispbasicSDL.writeInput('x'));
        await page.waitForFunction(() => ['completed', 'failed'].includes(crispbasicSDL.status), undefined, {timeout: 10000});
        const result = await page.evaluate(() => ({status: crispbasicSDL.status, exitCode: crispbasicSDL.exitCode,
            output: [...crispbasicSDL.output], errors: crispbasicSDL.errors}));
        assert.equal(result.status, 'completed', JSON.stringify(result.errors));
        assert.equal(result.exitCode, 0);
        assert.deepEqual(result.output, [...capture]);
    } finally { await context.close(); await server.close(); }
});

test('full SDL file-origin diagnostic and explicit Stop', {timeout: 40000}, async () => {
    const output = join(temporary, 'stop.html');
    await bundleSDLWeb('REPEAT\nUNTIL FALSE', {filename: 'stop.bas', output, runtimePack});
    const context = await browser.newContext();
    const server = await serveBundle(output, {port: 0});
    try {
        const page = await context.newPage();
        await page.goto(pathToFileURL(output).href);
        const failed = await page.evaluate(() => crispbasicSDL.run());
        assert.equal(failed.status, 'failed');
        assert.match(failed.error, /crispbasic serve/);
        await page.goto(server.url);
        await page.locator('#start').click();
        await page.waitForFunction(() => crispbasicSDL.status === 'running');
        await page.locator('#stop').click();
        assert.equal(await page.evaluate(() => crispbasicSDL.status), 'cancelled');
    } finally { await context.close(); await server.close(); }
});

test('full SDL capture is opt-in and ordinary execution is unbounded', {timeout: 30000}, async () => {
    const output = join(temporary, 'default.html');
    await bundleSDLWeb('PRINT "visible on canvas"\nEND', {filename: 'default.bas', output, runtimePack});
    const server = await serveBundle(output, {port: 0});
    const context = await browser.newContext();
    try {
        const page = await context.newPage();
        await page.goto(server.url);
        assert.equal(await page.locator('#capture').isChecked(), false);
        const result = await page.evaluate(async () => {
            const result = await crispbasicSDL.run();
            return {...result, output: [...result.output], execution: crispbasicSDL.metadata.execution};
        });
        assert.equal(result.status, 'completed');
        assert.equal(result.exitCode, 0);
        assert.equal(result.captured, false);
        assert.deepEqual(result.output, []);
        assert.equal(result.execution.outputLimit, false);
        assert.equal(result.execution.timeout, false);
    } finally { await context.close(); await server.close(); }
});

test('source-loader failure resolves the completion promise with its diagnostic', {timeout: 30000}, async () => {
    const output = join(temporary, 'invalid.html');
    await bundleSDLWeb('PRINT "' + 'A'.repeat(300) + '"\nEND', {filename: 'invalid.bas', output, runtimePack});
    const server = await serveBundle(output, {port: 0});
    const context = await browser.newContext();
    try {
        const page = await context.newPage();
        await page.goto(server.url);
        const result = await page.evaluate(() => crispbasicSDL.run({capture: true}));
        assert.equal(result.status, 'failed');
        assert.equal(result.exitCode, 65);
        assert.match(result.error, /source line 1: Tokenized line or program exceeds capacity/);
    } finally { await context.close(); await server.close(); }
});
