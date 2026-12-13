#!/usr/bin/env node
// The staged interpreter, real editor methods/control JSX and real VduTerminal
// run in Chromium. The surrounding workbench/VM is an intentionally small shell;
// this does not claim a full production GUI bundle or full circuit qualification.
import {chooseLesson} from './lib/electron-gallery-journey.mjs';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {dirname, isAbsolute, resolve} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {setTimeout as delay} from 'node:timers/promises';
import test, {before, after} from 'node:test';
import SB3Creator from '../overlay/scratch-gui/src/lib/sb3-creator.js';
import {packageCrispBasic, CRISPBASIC_DESTINATION} from './package-crispbasic.mjs';
import {createCrispBasicEditorHarness} from './lib/crispbasic-editor-harness.mjs';
import {readPseudocodeImporterSource} from './lib/pseudocode-importer-source.mjs';
import {createCrispBasicBrowserServer} from './lib/crispbasic-browser-server.mjs';
import {packageCrispBasicCompiler} from './package-crispbasic-compiler.mjs';
import {starterKeys, starterLines, starterWorkshops, observeStarterHeadings} from './lib/crispbasic-electron-journeys.mjs';
import {monitorAudio} from '../packages/crisp-basic/tests/helpers/electron-starter-browser.mjs';
import {starterSource} from '../packages/crisp-basic/scripts/electron-starter-locale.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const packageRequire = createRequire(new URL('../packages/crisp-basic/package.json', import.meta.url));
const rootRequire = createRequire(new URL('../package.json', import.meta.url));
const gui = resolve(root, 'overlay/scratch-gui/src');
const compilerAssets = resolve(root, 'packages/scratch-gui/static/crispbasic-compiler');
const boardSource = dirname(rootRequire.resolve('bw-board/board.js'));
let browser, server, origin;
const dynamic = new Map();

before(async () => {
    await packageCrispBasic({check: true});
    await packageCrispBasicCompiler();
    const {transform} = packageRequire('esbuild');
    // The class with its lazily loaded action methods back in place of their stubs.
    const source = readPseudocodeImporterSource();
    // Parse the whole edited component too: the focused harness intentionally
    // includes only the controls and lifecycle methods that it exercises.
    await transform(source, {loader: 'jsx', format: 'esm', target: 'es2020'});
    dynamic.set('/editor.js', (await transform(createCrispBasicEditorHarness(source),
        {loader: 'jsx', format: 'esm', target: 'es2020'})).code);
    dynamic.set('/terminal.js', (await transform(await readFile(resolve(gui,
        'components/tw-pseudocode/vdu-terminal.jsx'), 'utf8'),
    {loader: 'jsx', format: 'esm', target: 'es2020'})).code);
    const toolbar = resolve(gui, 'components/tw-pseudocode');
    dynamic.set('/test-gui/components/tw-pseudocode/electron-files.js', (await transform(
        await readFile(resolve(toolbar, 'electron-files.jsx'), 'utf8'),
        {loader: 'jsx', format: 'esm', target: 'es2020'})).code);
    dynamic.set('/test/toolbar/sim-lab-toolbar.js', (await transform(
        await readFile(resolve(toolbar, 'sim-lab-toolbar.jsx'), 'utf8'),
        {loader: 'jsx', format: 'esm', target: 'es2020'})).code);
    dynamic.set('/test/toolbar/sim-lab-popup-trigger.js', await readFile(resolve(toolbar, 'sim-lab-popup-trigger.js')));
    dynamic.set('/workbench/static/roms/bbcbasic.com', await readFile(resolve(gui, '../static/roms/bbcbasic.com')));
    for (const name of ['bbc-sound.mjs', 'web-audio-sound.mjs']) {
        dynamic.set('/packages/crisp-basic/src/' + name, await readFile(resolve(CRISPBASIC_DESTINATION, 'src', name)));
    }
    dynamic.set('/adapter.js', "export {createCrispBasicRunner} from '/test-gui/lib/crispbasic-runner.js';");
    // The full webpack build substitutes this endpoint. Keep the fixture local
    // and apply the same compile-time substitution before serving the route.
    const assembleRoute = await readFile(resolve(gui, 'lib/bw-asm/assemble-route.js'), 'utf8');
    dynamic.set('/test-gui/lib/bw-asm/assemble-route.js', (await transform(assembleRoute, {
        format: 'esm', target: 'es2020', define: {'process.env.BW_RISCV_CC_ENDPOINT': 'null'}
    })).code);
    // The gallery is a separate ES module. Apply the same CAD setting as the
    // focused editor shell before the browser evaluates its example list.
    const gallery = await readFile(resolve(gui, 'lib/code-example-library.js'), 'utf8');
    dynamic.set('/test-gui/lib/code-example-library.js', (await transform(gallery, {
        format: 'esm', target: 'es2020', define: {'process.env.BW_ENABLE_CAD': 'false'}
    })).code);
    const distributionPolicy = await readFile(resolve(gui, 'lib/distribution-policy.js'), 'utf8');
    dynamic.set('/test-gui/lib/distribution-policy.js', (await transform(distributionPolicy, {
        format: 'esm', target: 'es2020', define: {
            'process.env.BW_REMOTE_CODE_POLICY': '"allow"',
            'process.env.BW_REMOTE_EXTENSIONS_POLICY': 'undefined',
            'process.env.BW_REMOTE_TOOLCHAINS_POLICY': 'undefined',
            'process.env.BW_REMOTE_MACHINE_IMAGES_POLICY': 'undefined'
        }
    })).code);
    const pybadgeCompiler = await readFile(resolve(gui, 'lib/bw-debug/pybadge-compile.js'), 'utf8');
    dynamic.set('/test-gui/lib/bw-debug/pybadge-compile.js', (await transform(pybadgeCompiler, {
        format: 'esm', target: 'es2020', define: {'process.env.BW_CRISPBASIC_PYBADGE_ENDPOINT': 'null'}
    })).code);
    dynamic.set('/test/circuit-fixture.js', await readFile(resolve(root, 'scripts/lib/crispbasic-circuit-fixture.mjs')));
    // Mount the production clock-owner handler against the small host shell.
    // The solver, adapter and ownership event code are real; the surrounding
    // React Circuit tab and its unrelated tools are outside this focused gate.
    const circuitSource = await readFile(resolve(gui, 'components/tw-pseudocode/circuit-tab.jsx'), 'utf8');
    const ownerStart = circuitSource.indexOf('        this._couplingHandler = event => {');
    const ownerEnd = circuitSource.indexOf('        this._couplingOpen = ', ownerStart);
    assert.ok(ownerStart >= 0 && ownerEnd > ownerStart, 'Circuit clock-owner harness boundary changed');
    dynamic.set('/test/circuit-owner.js', `export function mountCircuitOwner(runtime) {
        const host = {props: {vm: {runtime}}, state: {}, setState(patch, ready) {
            Object.assign(this.state, typeof patch === 'function' ? patch(this.state) : patch);
            ready?.();
        }};
        (function () {${circuitSource.slice(ownerStart, ownerEnd)}}).call(host);
        window.addEventListener('bw-circuit-clock-owner', host._couplingHandler);
        return host;
    }`);
    dynamic.set('/test/react.js', 'export default window.React;');
    dynamic.set('/test/react-dom.js', 'export const createPortal = window.ReactDOM.createPortal;');
    dynamic.set('/test/react-dom-client.js', 'export const createRoot = window.ReactDOM.createRoot;');
    dynamic.set('/vendor/react.js', await readFile(resolve(dirname(rootRequire.resolve('react/package.json')), 'umd/react.production.min.js')));
    dynamic.set('/vendor/react-dom.js', await readFile(resolve(dirname(rootRequire.resolve('react-dom/package.json')), 'umd/react-dom.production.min.js')));
    dynamic.set('/vendor/vdu-decoder.js', await readFile(rootRequire.resolve('bw-board/vdu-decoder.js')));
    const html = `<!doctype html><meta charset="utf-8"><base href="/workbench/">
<title>Brickwright CrispBASIC integration verification</title>
<script src="/vendor/react.js"></script><script src="/vendor/react-dom.js"></script>
<script type="importmap">{"imports":{"react":"/test/react.js","react-dom":"/test/react-dom.js","react-dom/client":"/test/react-dom-client.js","bw-board/vdu-decoder.js":"/vendor/vdu-decoder.js","bw-board/":"/vendor/bw-board/"}}</script>
<main id="editor"></main><script type="module">
import {mountCrispBasicEditor} from '/editor.js';
import {createCrispBasicCircuitFixture} from '/test/circuit-fixture.js';
import {mountCircuitOwner} from '/test/circuit-owner.js';
window.circuitFixture = createCrispBasicCircuitFixture();
circuitFixture.runtime.circuitBoard = null;
window.circuitOwner = mountCircuitOwner(circuitFixture.runtime);
window.installCircuitFixture = () => { circuitFixture.runtime.circuitBoard = circuitFixture.board; };
window.unmountEditor = mountCrispBasicEditor(document.getElementById('editor'), {vm: {runtime: circuitFixture.runtime}});
</script>`;
    server = createCrispBasicBrowserServer({html, dynamic, gui, boardSource,
        runtimeAssets: CRISPBASIC_DESTINATION, compilerAssets});
    await new Promise((yes, no) => { server.once('error', no); server.listen(0, '127.0.0.1', yes); });
    origin = `http://127.0.0.1:${server.address().port}/workbench/`;
    const override = process.env.CRISP_BASIC_PLAYWRIGHT;
    const moduleName = override && isAbsolute(override) ? pathToFileURL(override).href : override;
    const {chromium} = moduleName ? await import(moduleName) : packageRequire('playwright');
    browser = await chromium.launch({headless: true,
        ...(process.env.CRISP_BASIC_CHROMIUM ? {executablePath: process.env.CRISP_BASIC_CHROMIUM} : {}),
        args: ['--no-sandbox', '--disable-dev-shm-usage']});
}, {timeout: 30000});

after(async () => {
    try { await browser?.close(); }
    finally {
        if (server?.listening) {
            server.closeAllConnections();
            await new Promise((yes, no) => server.close(error => error ? no(error) : yes()));
        }
    }
});

async function pageFor (t, setup) {
    const page = await browser.newPage();
    const errors = [], requests = [], failedLoads = [], workers = new Set();
    page.on('pageerror', error => errors.push(error.stack || error.message));
    page.on('response', response => {
        if (response.status() >= 400 && response.request().resourceType() === 'script') {
            failedLoads.push(`${response.status()} ${new URL(response.url()).pathname}`);
        }
    });
    page.on('request', request => requests.push(request.url()));
    page.on('worker', worker => { workers.add(worker); worker.once('close', () => workers.delete(worker)); });
    t.after(async () => {
        try {
            await page.evaluate(() => window.unmountEditor?.());
            const until = Date.now() + 3000;
            while ((workers.size || page.workers().length) && Date.now() < until) await delay(10);
            assert.equal(workers.size, 0, 'editor left a live worker after unmount');
            assert.equal(page.workers().length, 0);
            assert.deepEqual(errors, []);
        } finally { await page.close(); }
    });
    if (setup) await setup(page);
    await page.goto(origin);
    try {
        await page.waitForFunction(() => Boolean(window.crispBasicEditor), null, {timeout: 8000});
    } catch (error) {
        const detail = [...errors, ...failedLoads].join('; ') || error.message;
        throw new Error(`The BASIC editor shell did not mount: ${detail}`, {cause: error});
    }
    return {page, requests};
}

async function runSource (page, source) {
    await page.locator('[data-testid="bw-crispbasic-source"]').fill(source);
    const previous = await page.evaluate(() => crispBasicEditor.state.basicOutputRunId);
    await page.locator('[data-testid="bw-basic-run"]').click();
    await page.waitForFunction(previous => crispBasicEditor.state.basicOutputRunId > previous &&
        !crispBasicEditor.state.running, previous);
    return page.evaluate(() => ({output: crispBasicEditor.state.output,
        raw: crispBasicEditor.state.basicRawOutput, status: crispBasicEditor.state.status,
        diagnostic: crispBasicEditor.state.basicDiagnostic, runId: crispBasicEditor.state.basicOutputRunId}));
}

test('the BASIC shell loads the gallery without a Node global or CAD examples', {timeout: 15000}, async t => {
    const {page} = await pageFor(t);
    const result = await page.evaluate(async () => {
        const {examplesForCode, resolveCodeExampleTarget} = await import('/test-gui/lib/code-example-library.js');
        const pico = examplesForCode.find(example => example.profile === 'pico-bbcbasic');
        return {
            processType: typeof globalThis.process,
            hasCad: examplesForCode.some(example => example.origin === 'cad'),
            sameResolver: crispBasicEditor.state.codeExampleLibrary.resolveCodeExampleTarget === resolveCodeExampleTarget,
            target: pico && resolveCodeExampleTarget(pico, 'pico')
        };
    });
    assert.deepEqual(result, {processType: 'undefined', hasCad: false, sameResolver: true, target: 'pico'});
});

test('browser loads the engine on Run and executes actual generated BBC BASIC below a URL prefix', {timeout: 15000}, async t => {
    const {page, requests} = await pageFor(t);
    assert.equal(requests.some(url => url.includes('/static/crispbasic/')), false);
    const creator = new SB3Creator();
    creator.parse('WHEN flag clicked:\n  print "HELLO"\n  REPEAT 3:\n    print "X"');
    const generated = creator.generateBASIC(creator.project, {profile: 'bbc', lineNumbers: false});
    assert.equal(generated.ok, true);
    const result = await runSource(page, generated.basic);
    assert.equal(result.diagnostic, null, result.diagnostic?.message || result.status);
    assert.equal(result.output, 'HELLO\r\nX\r\nX\r\nX\r\n', result.status);
    assert.ok(requests.some(url => url.endsWith('/workbench/static/crispbasic/browser.mjs')));
    assert.equal(await page.evaluate(() => crossOriginIsolated), false);
    assert.equal(await page.locator('[data-testid="bw-basic-run"]').isEnabled(), true);
});

test('Compile BASIC loads the locked compiler on demand and retains the authored document', {timeout: 15000}, async t => {
    const {page, requests} = await pageFor(t);
    assert.equal(requests.some(url => url.includes('/static/crispbasic-compiler/')), false);
    const source = 'PRINT "compiled browser"\nEND\n';
    await page.getByTestId('bw-crispbasic-source').fill(source);
    await page.getByTestId('bw-basic-compile').click();
    await page.waitForFunction(() => !crispBasicEditor.state.busy &&
        (crispBasicEditor.state.lang === 'c' || crispBasicEditor.state.basicDiagnostic));
    const result = await page.evaluate(() => ({lang: crispBasicEditor.state.lang,
        document: crispBasicEditor.state.codeDocument, c: crispBasicEditor.activeCode(),
        diagnostic: crispBasicEditor.state.basicDiagnostic}));
    assert.equal(result.diagnostic, null);
    assert.equal(result.lang, 'c');
    assert.equal(result.document.lang, 'basic');
    assert.equal(result.document.code, source);
    assert.equal(result.document.projections.c.sourceRevision, result.document.revision);
    assert.equal(result.document.projections.c.code, result.c);
    assert.match(result.c, /^\/\* CrispBASIC C99 target: native \*\//);
    assert.match(result.c, /int main\(/);
    assert.ok(requests.some(url => url.endsWith('/workbench/static/crispbasic-compiler/src/compiler/index.mjs')));
    assert.equal(requests.some(url => url.includes('/static/crispbasic/')), false,
        'the compiler route must not load an interpreter');
});

test('Compile BASIC exposes a separate Problem without replacing the authored listing or execution marker', {timeout: 15000}, async t => {
    const {page, requests} = await pageFor(t);
    // EVAL compiles since CrispBASIC 69ff5fe; a native call is still refused.
    const source = 'REM physical line one\nPRINT USR(0)\n';
    await page.getByTestId('bw-crispbasic-source').fill(source);
    await page.getByTestId('bw-basic-compile').click();
    await page.waitForFunction(() => !crispBasicEditor.state.busy && Boolean(crispBasicEditor.state.basicDiagnostic));
    const result = await page.evaluate(() => ({lang: crispBasicEditor.state.lang,
        source: crispBasicEditor.activeCode(), diagnostic: crispBasicEditor.state.basicDiagnostic,
        highlightedLine: crispBasicEditor.highlightedLine, c: crispBasicEditor.state.buffers.c,
        problems: crispBasicEditor.visibleCodeProblems()}));
    assert.equal(result.lang, 'basic');
    assert.equal(result.source, source);
    assert.equal(result.c, '');
    assert.equal(result.diagnostic.line, 2);
    assert.equal(result.highlightedLine, null);
    assert.equal(result.problems.length, 1);
    assert.equal(result.problems[0].line, 2);
    assert.equal(result.problems[0].from, source.indexOf('USR'));
    assert.equal(result.problems[0].locationKind, 'point');
    assert.match(result.diagnostic.message, /native calls/);
    assert.equal(requests.some(url => url.includes('/static/crispbasic/')), false);
});

test('real VDU output paints the mounted renderer and survives an identical second run', {timeout: 15000}, async t => {
    const {page} = await pageFor(t);
    // MODE 2 has all 16 logical colours on the compact canvas. MODE 0 is monochrome.
    const source = 'MODE 2\nGCOL 0,1\nMOVE 0,0\nDRAW 640,512\nEND\n';
    const first = await runSource(page, source);
    assert.equal(first.diagnostic, null);
    const pixel = () => page.locator('[data-testid="bw-vdu-terminal"] canvas').evaluate(canvas =>
        // Logical Y=256 is canvas Y=191; sample inside the descending
        // segment at pixel centre (80.5,190.5), away from its antialias edge.
        [...canvas.getContext('2d').getImageData(80, 190, 1, 1).data]);
    const colour = await pixel();
    assert.deepEqual(colour, [255, 0, 0, 255], 'MODE 2 draws logical colour 1 as red');
    const second = await runSource(page, source);
    assert.equal(second.raw, first.raw);
    assert.ok(second.runId > first.runId);
    assert.deepEqual(await pixel(), colour);
});

test('real BASIC canvas uses origins, relative lines, points, triangles and rectangles', {timeout: 15000}, async t => {
    const {page} = await pageFor(t);
    const sample = (x, y) => page.locator('[data-testid="bw-vdu-terminal"] canvas').evaluate((canvas, point) =>
        [...canvas.getContext('2d').getImageData(...point, 1, 1).data], [x, y]);
    const first = await runSource(page, 'MODE 2\nORIGIN 320,256\nGCOL 0,1\nMOVE 0,0\nDRAW BY 640,0\nGCOL 0,2\nPLOT 69,320,256\nEND\n');
    assert.equal(first.diagnostic, null);
    assert.deepEqual(await sample(160, 191), [255, 0, 0, 255], 'relative line retains the shifted origin');
    assert.deepEqual(await sample(160, 127), [0, 255, 0, 255], 'absolute point includes the origin');
    const second = await runSource(page, 'MODE 2\nGCOL 0,2\nMOVE 0,0\nMOVE 640,0\nPLOT 85,0,512\nGCOL 0,4\nMOVE 640,512\nPLOT 101,1000,800\nEND\n');
    assert.equal(second.diagnostic, null);
    assert.deepEqual(await sample(40, 222), [0, 255, 0, 255], 'the triangle has a filled interior');
    assert.deepEqual(await sample(220, 90), [0, 0, 255, 255], 'the rectangle has a filled interior');
    assert.equal(await page.locator('[data-testid="bw-vdu-unsupported"]').count(), 0);
});

test('Electron graphics and the last text row reach the full size canvas, then reset in MODE 0', {timeout: 15000}, async t => {
    const {page} = await pageFor(t);
    const canvas = page.locator('[data-testid="bw-vdu-terminal"] canvas');
    for (const mode of [1, 9]) {
        const result = await runSource(page, `MODE ${mode}\nGCOL 0,1\nMOVE 640,256\nPLOT 153,80,0\nPRINT TAB(2,31);"LAST";\nEND\n`);
        assert.equal(result.diagnostic, null);
        assert.deepEqual(await canvas.evaluate(c => {
            const ctx = c.getContext('2d');
            const last = ctx.getImageData(32, 496, 64, 16).data;
            return [c.width, c.height, ...ctx.getImageData(320, 384, 1, 1).data,
                last.some((v, i) => i % 4 !== 3 && v > 128)];
        }), [640, 512, 255, 0, 0, 255, true]);
        assert.equal(await page.locator('[data-testid="bw-vdu-unsupported"]').count(), 0);
    }
    await runSource(page, 'MODE 0\nPRINT "compact"\nEND\n');
    assert.deepEqual(await canvas.evaluate(c => [c.width, c.height]), [320, 256]);
});

test('MODE 0 uses white for colour 1 and a second EOR restores the black pixel', {timeout: 15000}, async t => {
    const {page} = await pageFor(t);
    const source = 'MODE 0\nGCOL 3,1\nPLOT 69,640,512\n';
    const pixel = () => page.getByTestId('bw-vdu-terminal').locator('canvas').evaluate(canvas =>
        [...canvas.getContext('2d').getImageData(160, 127, 1, 1).data]);
    for (const [extra, value] of [['', 255], ['PLOT 69,640,512\n', 0]]) {
        const result = await runSource(page, source + extra + 'END\n');
        assert.equal(result.diagnostic, null);
        assert.equal(await page.getByTestId('bw-vdu-unsupported').count(), 0);
        assert.deepEqual(await pixel(), [value, value, value, 255]);
    }
});

test('unsupported canvas commands produce visible diagnostics and reset with a new run', {timeout: 15000}, async t => {
    const {page} = await pageFor(t);
    // PLOT 153 now paints a filled circle. Arc PLOT 161 is still unsupported.
    const result = await runSource(page, 'MODE 0\nPLOT 161,64,64\nGCOL 5,1\nDRAW 100,100\nEND\n');
    assert.equal(result.diagnostic, null, 'the interpreter and renderer have separate capabilities');
    const notice = page.locator('[data-testid="bw-vdu-unsupported"]');
    assert.match(await notice.textContent(), /PLOT 161.*GCOL 5/);
    await runSource(page, 'MODE 0\nPRINT "clear"\nEND\n');
    assert.equal(await notice.count(), 0);
});

test('the input form resumes recursion and clears its waiting state', {timeout: 15000}, async t => {
    const {page} = await pageFor(t);
    await page.locator('[data-testid="bw-crispbasic-source"]').fill('PRINT FNask(3)\nEND\nDEF FNask(n%)\nLOCAL a$\nIF n%>0 THEN =FNask(n%-1)\nINPUT "" a$\n=a$\n');
    await page.locator('[data-testid="bw-basic-run"]').click();
    await page.waitForFunction(() => crispBasicEditor.state.basicInputMethod === 'line');
    await page.locator('[data-testid="bw-crispbasic-input"]').fill('Ada');
    await page.locator('[data-testid="bw-crispbasic-send"]').click();
    await page.waitForFunction(() => !crispBasicEditor.state.running);
    assert.equal(await page.evaluate(() => crispBasicEditor.state.output), '\r\nAda\r\n');
    assert.equal(await page.evaluate(() => crispBasicEditor.state.basicInputMethod), null);
});

test('key input preserves Latin-1 and End input reaches BASIC error handling', {timeout: 15000}, async t => {
    const {page} = await pageFor(t);
    await page.locator('[data-testid="bw-crispbasic-source"]').fill('a$=GET$\nPRINT a$\nEND\n');
    await page.locator('[data-testid="bw-basic-run"]').click();
    await page.waitForFunction(() => crispBasicEditor.state.basicInputMethod === 'key');
    await page.locator('[data-testid="bw-crispbasic-input"]').fill('é');
    await page.locator('[data-testid="bw-crispbasic-send"]').click();
    await page.waitForFunction(() => !crispBasicEditor.state.running);
    assert.equal(await page.evaluate(() => crispBasicEditor.state.output), 'é\r\n');
    await page.locator('[data-testid="bw-crispbasic-source"]').fill('ON ERROR PRINT "closed":END\nINPUT "" a$\nEND\n');
    await page.locator('[data-testid="bw-basic-run"]').click();
    await page.waitForFunction(() => crispBasicEditor.state.basicInputMethod === 'line');
    await page.locator('[data-testid="bw-crispbasic-end-input"]').click();
    await page.waitForFunction(() => !crispBasicEditor.state.running);
    assert.equal(await page.evaluate(() => crispBasicEditor.state.output), 'closed\r\n');
    assert.equal(await page.evaluate(() => crispBasicEditor.state.basicDiagnostic), null);
});

test('Stop remains responsive during a tight C loop; Reset and the next run release the old worker', {timeout: 15000}, async t => {
    const {page} = await pageFor(t);
    await page.locator('[data-testid="bw-crispbasic-source"]').fill('REPEAT\nUNTIL FALSE\n');
    await page.locator('[data-testid="bw-basic-run"]').click();
    await page.waitForFunction(() => crispBasicEditor._crispBasicRun?.runner?.state === 'running');
    const ticks = await page.evaluate(async () => {
        let ticks = 0; const timer = setInterval(() => ticks++, 5);
        await new Promise(resolve => setTimeout(resolve, 80)); clearInterval(timer); return ticks;
    });
    assert.ok(ticks >= 3);
    await page.locator('[data-testid="bw-crispbasic-stop"]').click();
    await page.waitForFunction(() => !crispBasicEditor.state.running);
    await page.locator('[data-testid="bw-crispbasic-reset"]').click();
    await page.waitForFunction(() => !crispBasicEditor.state.basicResetting);
    const result = await runSource(page, 'PRINT "fresh"\nEND\n');
    assert.equal(result.output, 'fresh\r\n'); assert.equal(result.diagnostic, null);
});

test('source errors expose the filename and physical line, while Latin-1 stays exact', {timeout: 15000}, async t => {
    const {page} = await pageFor(t);
    await page.evaluate(() => new Promise(resolve => crispBasicEditor.setState({basicFilename: 'lesson.bas'}, resolve)));
    const error = await runSource(page, '100 REM first\n\n450 ERROR 100,"expected"\n');
    assert.equal(error.diagnostic.line, 3);
    assert.match(error.diagnostic.message, /lesson\.bas:3: expected/);
    const text = await runSource(page, 'PRINT "é"\nVDU 128,255\nEND\n');
    assert.equal(text.output, 'é\r\n\x80\xff');
    assert.equal(text.raw, text.output);
});

test('missing packaged engine produces actionable feedback without a Z80 fallback', {timeout: 15000}, async t => {
    const {page, requests} = await pageFor(t, page => page.route('**/static/crispbasic/browser.mjs', route =>
        route.fulfill({status: 404, body: 'missing runtime'})));
    const result = await runSource(page, 'PRINT "missing"\nEND\n');
    assert.match(result.diagnostic.message, /npm run build:crispbasic/);
    assert.equal(result.output, '');
    assert.equal(requests.some(url => /bbcbasic\.com|basic\.rom/.test(url)), false);
    assert.equal(await page.locator('[data-testid="bw-basic-run"]').isEnabled(), true);
});

test('unmount while awaiting input terminates the interpreter worker', {timeout: 15000}, async t => {
    const {page} = await pageFor(t);
    await page.locator('[data-testid="bw-crispbasic-source"]').fill('INPUT "" a$\nEND\n');
    await page.locator('[data-testid="bw-basic-run"]').click();
    await page.waitForFunction(() => crispBasicEditor.state.basicInputMethod === 'line');
    await page.evaluate(() => window.unmountEditor());
    // pageFor's cleanup asserts browser-level worker ownership is empty.
});

test('Connect Circuit runs ordinary BASIC against the displayed board and releases it on completion', {timeout: 15000}, async t => {
    const {page} = await pageFor(t);
    await page.evaluate(() => installCircuitFixture());
    const checkbox = page.locator('[data-testid="bw-crispbasic-connect-circuit"]');
    assert.equal(await checkbox.isChecked(), false);
    assert.equal(await checkbox.locator('..').locator('svg').getAttribute('aria-hidden'), 'true');
    await checkbox.check();
    await page.locator('[data-testid="bw-crispbasic-source"]').fill(`PROCpinMode(13,"output")
PROCdigitalWrite(13,1)
PROCpinMode(2,"input-pullup")
PRINT STR$(FNdigitalRead(2))
PROCdelay(25)
PRINT STR$(FNmillis)
INPUT "" a$
PRINT STR$(FNdigitalRead(2))
END
`);
    await page.locator('[data-testid="bw-basic-run"]').click();
    await page.waitForFunction(() => crispBasicEditor.state.basicInputMethod === 'line' ||
        !crispBasicEditor.state.running);
    const paused = await page.evaluate(() => ({
        diagnostic: crispBasicEditor.state.basicDiagnostic,
        waiting: crispBasicEditor.state.basicInputMethod,
        currentMa: -circuitFixture.board.branchCurrent('led', 'anode') * 1000,
        timeNs: circuitFixture.board.timeNs.toString(),
        clockOwned: Boolean(circuitFixture.board._externalClock),
        shownBoard: circuitOwner.state.board === circuitFixture.board
    }));
    assert.equal(paused.diagnostic, null);
    assert.equal(paused.waiting, 'line');
    assert.ok(paused.currentMa > 10 && paused.currentMa < 16, JSON.stringify(paused));
    assert.equal(paused.timeNs, '25000000');
    assert.equal(paused.clockOwned, true);
    assert.equal(paused.shownBoard, true);
    assert.equal(await checkbox.isDisabled(), true);
    await page.evaluate(() => circuitFixture.board.setControl('button', 1));
    await page.locator('[data-testid="bw-crispbasic-input"]').fill('continue');
    await page.locator('[data-testid="bw-crispbasic-send"]').click();
    await page.waitForFunction(() => !crispBasicEditor.state.running);
    const completed = await page.evaluate(() => ({output: crispBasicEditor.state.output,
        diagnostic: crispBasicEditor.state.basicDiagnostic,
        released: circuitFixture.board._externalClock === null,
        noOwner: !circuitFixture.runtime.bwCrispBasicSimulation,
        inputOnly: circuitFixture.board.getPinStates().every(pin => pin.mode === 'input'),
        power: circuitFixture.board.powered,
        shownBoard: circuitOwner.state.board
    }));
    assert.deepEqual(completed, {output: '1\r\n25\r\n\r\n0\r\n', diagnostic: null,
        released: true, noOwner: true, inputOnly: true, power: false, shownBoard: null});
});

test('Stop interrupts a solver delay without advancing or driving the circuit after cleanup', {timeout: 15000}, async t => {
    const {page} = await pageFor(t);
    await page.evaluate(() => installCircuitFixture());
    await page.locator('[data-testid="bw-crispbasic-connect-circuit"]').check();
    await page.locator('[data-testid="bw-crispbasic-source"]').fill('PROCpinMode(13,"output")\nPROCdigitalWrite(13,1)\nPROCdelay(50000)\nPRINT "late"\nEND\n');
    await page.locator('[data-testid="bw-basic-run"]').click();
    await page.waitForFunction(() => circuitFixture.board.timeNs > 0n);
    await page.locator('[data-testid="bw-crispbasic-stop"]').click();
    await page.waitForFunction(() => !crispBasicEditor.state.running);
    const stopped = await page.evaluate(() => ({time: circuitFixture.board.timeNs.toString(),
        output: crispBasicEditor.state.output, lease: Boolean(circuitFixture.board._externalClock),
        owner: Boolean(circuitFixture.runtime.bwCrispBasicSimulation),
        inputs: circuitFixture.board.getPinStates().every(pin => pin.mode === 'input')}));
    assert.ok(BigInt(stopped.time) > 0n && BigInt(stopped.time) < 50000000000n);
    assert.equal(stopped.output, '');
    assert.equal(stopped.lease, false);
    assert.equal(stopped.owner, false);
    assert.equal(stopped.inputs, true);
    await delay(40);
    assert.equal(await page.evaluate(() => circuitFixture.board.timeNs.toString()), stopped.time);
    const next = await runSource(page, 'PRINT STR$(FNmillis)\nPROCdelay(3)\nPRINT STR$(FNmillis)\nEND\n');
    assert.equal(next.output, '0\r\n3\r\n');
    assert.equal(next.diagnostic, null);
});

test('a missing Circuit board is an explicit refusal and unchecked ordinary BASIC remains usable', {timeout: 15000}, async t => {
    const {page} = await pageFor(t);
    const checkbox = page.locator('[data-testid="bw-crispbasic-connect-circuit"]');
    await checkbox.check();
    const refused = await runSource(page, 'PROCpinMode(13,"output")\nEND\n');
    assert.ok(refused.diagnostic);
    assert.match(refused.diagnostic.message, /circuit|board/i);
    assert.equal(refused.output, '');
    assert.equal(await page.evaluate(() => Boolean(circuitFixture.runtime.bwCrispBasicSimulation)), false);
    await checkbox.uncheck();
    const ordinary = await runSource(page, 'PRINT "ordinary"\nEND\n');
    assert.equal(ordinary.output, 'ordinary\r\n');
    assert.equal(ordinary.diagnostic, null);
});

test('replacing the active board cancels its BASIC run without changing the replacement board', {timeout: 15000}, async t => {
    const {page} = await pageFor(t);
    await page.evaluate(() => installCircuitFixture());
    await page.locator('[data-testid="bw-crispbasic-connect-circuit"]').check();
    await page.locator('[data-testid="bw-crispbasic-source"]').fill('PROCpinMode(13,"output")\nPROCdigitalWrite(13,1)\nINPUT "" a$\nPRINT "late"\nEND\n');
    await page.locator('[data-testid="bw-basic-run"]').click();
    await page.waitForFunction(() => crispBasicEditor.state.basicInputMethod === 'line');
    await page.evaluate(async () => {
        const {createCrispBasicCircuitFixture} = await import('/test/circuit-fixture.js');
        const replacement = createCrispBasicCircuitFixture().board;
        replacement.setPower(true);
        replacement.setPin('d13', 'pushpull', true);
        window.replacementBoard = replacement;
        circuitFixture.runtime.circuitBoard = replacement;
        window.dispatchEvent(new CustomEvent('bw-board-ready', {detail: {board: replacement}}));
    });
    await page.waitForFunction(() => !crispBasicEditor.state.running);
    const result = await page.evaluate(() => ({
        output: crispBasicEditor.state.output,
        oldLease: Boolean(circuitFixture.board._externalClock),
        current: circuitFixture.runtime.circuitBoard === replacementBoard,
        power: replacementBoard.powered, time: replacementBoard.timeNs.toString(),
        drive: replacementBoard.getPinStates().find(pin => pin.pin === 'd13')
    }));
    assert.deepEqual(result, {output: '', oldLease: false, current: true,
        power: true, time: '0', drive: {pin: 'd13', mode: 'pushpull', driveHigh: true}});
});

test('timed INKEY publishes its prompt, focused arrows stay live and INPUT returns to line editing',
    {timeout: 15000}, async t => {
        const {page} = await pageFor(t);
        await page.getByTestId('bw-crispbasic-source').fill(`PRINT "Ready>";
REPEAT
  k%=INKEY(2)
UNTIL k%>=0
PRINT k%
PRINT GET
INPUT "" a$
PRINT "reply=";a$
END
`);
        await page.getByTestId('bw-basic-run').click();
        const direct = page.getByTestId('bw-crispbasic-direct-keys');
        await direct.click();
        assert.match(await page.evaluate(() => crispBasicEditor.state.output), /Ready>/);
        await page.keyboard.press('ArrowRight');
        await page.keyboard.press('Enter');
        await page.waitForFunction(() => crispBasicEditor.state.basicInputMethod === 'line');
        assert.equal(await direct.count(), 0);
        await page.getByTestId('bw-crispbasic-input').fill('Grüße');
        await page.getByTestId('bw-crispbasic-send').click();
        await page.waitForFunction(() => !crispBasicEditor.state.running);
        assert.match(await page.evaluate(() => crispBasicEditor.state.output), /Ready>\s*137\s+13\s+reply=Grüße/);
    });

test('Electron PIANO plays a note through the packaged browser runtime and releases its key target',
    {timeout: 15000}, async t => {
        const {page, requests} = await pageFor(t, p => p.addInitScript(monitorAudio));
        const source = await readFile(resolve(root, 'packages/crisp-basic/examples/electron-starter/piano.bas'), 'utf8');
        await page.getByTestId('bw-crispbasic-source').fill(source);
        await page.getByTestId('bw-basic-run').click();
        const direct = page.getByTestId('bw-crispbasic-direct-keys');
        await direct.click();
        await page.keyboard.press('a');
        await page.waitForFunction(() => window.peak() > 0.005);
        for (const name of ['bbc-sound', 'web-audio-sound']) {
            assert.ok(requests.some(url => url.endsWith('/workbench/static/crispbasic/src/' + name + '.mjs')));
        }
        await page.keyboard.press('Escape');
        assert.equal(await direct.evaluate(el => document.activeElement === el), false);
        await direct.click();
        await page.keyboard.press('q');
        await page.waitForFunction(() => !crispBasicEditor.state.running && window.peak() === 0);
        assert.equal(await direct.count(), 0);
        assert.equal(await page.getByTestId('bw-crispbasic-diagnostic').count(), 0);
        assert.equal(await page.getByTestId('bw-vdu-unsupported').count(), 0);
    });

// The standalone source files have no CHAIN dependency. Use the production
// controls, compiler pin, packaged interpreter and renderer for every journey.
// Feed the same sequences as the supplier's external consumer probe.
for (const language of ['en', 'de']) {
    test(`Electron Starter in the Code controls (${language})`, {timeout: 120000}, async t => {
        const {page, requests} = await pageFor(t, p => p.addInitScript(monitorAudio));
        page.on('dialog', dialog => dialog.accept());
        const folder = resolve(root, 'packages/crisp-basic/examples/electron-starter');
        const read = name => readFile(resolve(folder, name), 'utf8');
        const [manifest, cards] = await Promise.all([read('manifest.json'), read('de/activities.json')]);
        const {programs} = JSON.parse(manifest);
        const german = JSON.parse(cards);
        assert.deepEqual(programs.map(p => p.id).filter(id => id !== 'intro').sort(), Object.keys(starterKeys).sort());
        const direct = page.getByTestId('bw-crispbasic-direct-keys');
        const press = key => page.keyboard.press(key === '→' ? 'ArrowRight' :
            key === '\r' ? 'Enter' : key === ' ' ? 'Space' : key);
        for (const [id, keys] of Object.entries(starterKeys)) {
            await t.test(id, {timeout: 20000}, async lesson => {
                lesson.after(async () => {
                    if (await page.evaluate(() => crispBasicEditor.state.running)) {
                        await page.getByTestId('bw-crispbasic-stop').click();
                        await page.waitForFunction(() => !crispBasicEditor.state.running);
                    }
                });
                const source = await read(id + '.bas');
                const listing = starterSource(source, id, language);
                const controls = (language === 'de' ? german[id] : programs.find(p => p.id === id)).controls;
                await chooseLesson(page, language + '-' + id);
                await page.waitForFunction(filename => crispBasicEditor.state.basicFilename === filename,
                    id + '-' + language + '.bas', {timeout: 5000});
                assert.ok(requests.some(url => url.endsWith('/electron/' + id + '-' + language + '.bas')));
                assert.equal(await page.getByTestId('bw-crispbasic-source').inputValue(), listing);
                assert.equal(await page.evaluate(() => crispBasicEditor.state.status), controls);

                await page.evaluate(() => { window.meters.length = 0; });
                await page.getByTestId('bw-basic-run').click();
                for (const line of starterLines[id] || []) {
                    await page.waitForFunction(() => crispBasicEditor.state.basicInputMethod === 'line');
                    await page.getByTestId('bw-crispbasic-input').fill(line);
                    await page.getByTestId('bw-crispbasic-send').click();
                }
                await direct.click();
                for (const key of keys) await press(key);
                if (['piano', 'bugzap', 'gomoku'].includes(id)) {
                    await page.waitForFunction(() => window.peak() > 0.005, null, {timeout: 5000});
                }
                if (id === 'piano') {
                    const output = await page.evaluate(() => crispBasicEditor.state.basicRawOutput);
                    assert.ok(output.includes(language === 'de' ? 'Rücktaste löscht' : 'Backspace delete'));
                    assert.ok(!output.includes(language === 'de' ? 'Backspace delete' : 'Rücktaste löscht'));
                }
                const canvas = page.getByTestId('bw-vdu-terminal').locator('canvas');
                await page.waitForFunction(() => {
                    const screen = document.querySelector('[data-testid=bw-vdu-terminal] canvas');
                    if (screen?.width !== 640 || screen.height !== 512) return false;
                    const pixels = new Uint32Array(screen.getContext('2d').getImageData(0, 256, 640, 256).data.buffer);
                    return pixels.some(pixel => pixel !== pixels[0]);
                }, null, {timeout: 5000});
                assert.equal(await canvas.count(), 1);
                const unsupported = page.getByTestId('bw-vdu-unsupported');
                const warnings = await unsupported.allTextContents();
                await press('q');
                if (id === 'turtle') await press('\r');
                await page.waitForFunction(() => !crispBasicEditor.state.running, null, {timeout: 5000});
                assert.deepEqual(warnings, []);
                assert.deepEqual(await unsupported.allTextContents(), []);
                const outcome = await page.evaluate(() => ({
                    diagnostic: crispBasicEditor.state.basicDiagnostic,
                    completed: crispBasicEditor.state.status === crispBasicEditor.L.basicCrispCompleted(0)
                }));
                assert.deepEqual(outcome, {diagnostic: null, completed: true});
            });
        }
    });
}

test('edited full-resolution INTRO visits PIANO, changes language and stops a child', {timeout: 40000}, async t => {
    const {page, requests} = await pageFor(t);
    page.on('dialog', dialog => dialog.accept());
    const editor = page.getByTestId('bw-crispbasic-source');
    const direct = page.getByTestId('bw-crispbasic-direct-keys');
    const press = async (...keys) => {
        await direct.click();
        for (const key of keys) await page.keyboard.press(key);
    };
    const wait = text => page.waitForFunction(text => crispBasicEditor.state.basicRawOutput.includes(text) &&
        crispBasicEditor.state.basicInputMethod === 'key', text, {timeout: 6000});
    for (const language of ['en', 'de']) {
        const de = language === 'de';
        const start = requests.length;
        await chooseLesson(page, language + '-intro');
        await page.waitForFunction(language => crispBasicEditor.state.basicFilename === 'intro-' + language + '.bas', language);
        const programs = requests.slice(start).filter(url => /\/electron\/.*\.bas$/.test(url));
        assert.equal(new Set(programs).size, 19);
        assert.equal(await page.getByTestId('bw-electron-learner').count(), 0);
        const source = (await editor.inputValue()).replace('ELECTRON STARTER"', 'MY MENU"');
        await editor.fill(source);
        await page.getByTestId('bw-basic-run').click();
        await wait(de ? 'WILLKOMMEN' : 'WELCOME');
        await press('Space');
        await wait('MY MENU');
        await press('3', 'Enter');
        await wait(de ? 'Rücktaste löscht' : 'Backspace delete');
        await press('a', 'q');
        await wait(de ? 'besucht' : 'visited');
        await wait('MY MENU');
        await press('l', 'Enter');
        await wait(de ? 'visited' : 'besucht');
        await wait('MY MENU');
        if (de) {
            await press('3', 'Enter');
            await wait('Backspace delete');
            await page.getByTestId('bw-crispbasic-stop').click();
        } else {
            await press('q', 'Enter');
        }
        await page.waitForFunction(() => !crispBasicEditor.state.running);
        assert.equal(await editor.inputValue(), source);
        assert.equal(await page.getByTestId('bw-crispbasic-diagnostic').count(), 0);
        assert.equal(await page.evaluate(de => crispBasicEditor.state.status === (de ?
            crispBasicEditor.L.basicCrispStopped : crispBasicEditor.L.basicCrispCompleted(0)), de), true);
    }
});

test('an edited document survives a delayed or declined Electron selection', {timeout: 15000}, async t => {
    const {page} = await pageFor(t);
    const editor = page.getByTestId('bw-crispbasic-source');
    let resume, requested;
    const delayed = new Promise(resolve => { resume = resolve; });
    const fetching = new Promise(resolve => { requested = resolve; });
    await page.route('**/electron/piano-en.bas', async route => {
        requested();
        await delayed;
        await route.continue();
    });
    const original = 'PRINT "my work"\n';
    await editor.fill(original);
    const oldRequest = chooseLesson(page, 'en-piano');
    await fetching;
    const changed = 'PRINT "newer edit"\n';
    await editor.fill(changed);
    let dialogs = 0;
    page.on('dialog', async dialog => { dialogs++; await dialog.dismiss(); });
    resume();
    await oldRequest;
    assert.equal(dialogs, 0);
    assert.equal(await editor.inputValue(), changed);
    const declined = page.waitForEvent('dialog');
    await chooseLesson(page, 'de-keyboard');
    await declined;
    assert.equal(await editor.inputValue(), changed);
    assert.equal(await page.evaluate(() => crispBasicEditor.state.basicFilename), 'browser-editor.bas');

    await page.route('**/electron/greeter-en.bas', route => route.fulfill({
        status: 200, contentType: 'text/html', body: '<!doctype html><title>Home</title>'
    }));
    await assert.rejects(chooseLesson(page, 'en-greeter'), /packaged Electron listing/);
    await page.waitForFunction(() => crispBasicEditor.state.status === crispBasicEditor.L.stError(crispBasicEditor.L.basicExampleError));
    assert.equal(dialogs, 1);
    assert.equal(await editor.inputValue(), changed);
});

test('learner records survive reload, switch languages and stay out of drafts and other slots',
    {timeout: 45000}, async t => {
        const {page} = await pageFor(t);
        page.on('dialog', dialog => dialog.accept());
        const slot = page.getByTestId('bw-electron-learner');
        const summary = page.getByTestId('bw-electron-results');
        const editor = page.getByTestId('bw-crispbasic-source');
        const record = (id, n = 2) => page.evaluate(key => JSON.parse(localStorage.getItem(key)),
            'crisp-starter-v1-' + n + '-' + id);
        const select = async (id, language = 'en') => {
            await chooseLesson(page, language + '-' + id);
            await page.waitForFunction(filename => crispBasicEditor.state.basicFilename === filename,
                id + '-' + language + '.bas');
            await slot.selectOption('2');
        };
        const play = async (...keys) => {
            const original = await editor.inputValue();
            await page.getByTestId('bw-basic-run').click();
            await page.getByTestId('bw-crispbasic-direct-keys').click();
            assert.ok(await slot.isDisabled());
            for (const key of keys) await page.keyboard.press(key);
            await page.keyboard.press('q');
            await page.waitForFunction(() => !crispBasicEditor.state.running);
            assert.equal(await page.getByTestId('bw-crispbasic-diagnostic').count(), 0);
            assert.equal(await editor.inputValue(), original);
        };
        await select('greeter');
        await play('A', 'd', 'a', 'Enter');
        assert.equal((await record('greeter'))[0], 1);
        assert.equal(await record('greeter', 1), null);
        await select('keyboard');
        await play('1', 'x', 'a');
        const first = await record('keyboard');
        assert.equal(first.length, 582);
        assert.deepEqual(first.slice(1, 3), [1, 1]);
        assert.deepEqual((await record('keyboard-days'))[0].slice(1, 3), [1, 1]);
        await select('rivergame');
        await play('h');
        assert.equal((await record('rivergame'))[6], 1);
        await page.reload();
        await select('keyboard', 'de');
        assert.match(await summary.textContent(), /Hits 1 · Misses 1/);
        await play('1', 'a');
        assert.deepEqual((await record('keyboard')).slice(1, 3), [2, 1]);
        await slot.selectOption('3');
        assert.equal(await summary.textContent(), 'New');
        await slot.selectOption('2');
        await page.getByTestId('bw-electron-clear').click();
        assert.equal(await record('keyboard'), null);
        assert.equal(await record('keyboard-days'), null);
        assert.equal((await record('rivergame'))[6], 1);
        await select('greeter', 'de');
        await play('B', 'o', 'Enter');
        const saved = await record('greeter');
        assert.equal(saved[0], 2);
        const forged = 'REM LEARN LOAD\nVDU 1,211,1,76\nFOR I%=1 TO 32:VDU 1,0:NEXT\nREM LEARN SAVE\nEND\n';
        await editor.fill(forged);
        await page.getByTestId('bw-electron-paused').waitFor();
        assert.equal(await slot.count(), 0);
        await page.getByTestId('bw-basic-run').click();
        await page.waitForFunction(() => !crispBasicEditor.state.running);
        assert.deepEqual(await record('greeter'), saved);
    });


test('Z80 INTRO and standalone lessons share a slot across reload, language and interpreter changes',
    {timeout: 90000}, async t => {
        const {page} = await pageFor(t);
        page.on('dialog', dialog => dialog.accept());
        const slot = page.getByTestId('bw-electron-learner');
        const summary = page.getByTestId('bw-electron-results');
        const editor = page.getByTestId('bw-crispbasic-source');
        const visitors = page.getByTestId('bw-electron-visitors');
        const run = page.getByTestId('bw-basic-run');
        const keys = page.getByTestId('bw-crispbasic-direct-keys');
        const type = async (...names) => {
            for (const key of names) await page.keyboard.press(key);
        };
        const z80 = async () => {
            await page.getByTestId('bw-crispbasic-source').waitFor();
            await page.evaluate(() => crispBasicEditor.setState({libraryTarget: 'z80', basicProfile: 'bbc', basicEngine: 'z80'}));
        };
        const choose = async (value, filename) => {
            await chooseLesson(page, value);
            await page.waitForFunction(name => crispBasicEditor.state.basicFilename === name, filename);
            await slot.selectOption('2');
        };
        const ready = async part => {
            await page.waitForFunction(text => !crispBasicEditor.state.running ||
                crispBasicEditor.state.basicRawOutput.includes(text), part, {timeout: 15000});
            const state = await page.evaluate(() => crispBasicEditor.state);
            assert.ok(state.running, state.output || state.status);
        };
        const done = () => page.waitForFunction(() => !crispBasicEditor.state.running);
        await z80();
        await choose('en-intro', 'intro.bas');
        const listing = await editor.inputValue();
        await run.click();
        await keys.click();
        assert.ok(await slot.isDisabled());
        await ready('WELCOME TO');
        await type('Space', '5', 'Enter');
        await ready('Tab back to menu');
        await type('1', 'x', 'a', 'Tab', 'q');
        await ready('CHOOSE AN ACTIVITY');
        await type('3', 'Enter');
        await ready('P I A N O');
        await type('a', 's', 'd', 'q');
        await ready('CHOOSE AN ACTIVITY');
        await type('l', 'Enter');
        await ready('PROGRAMM WÄHLEN');
        await type('3', 'Enter');
        await ready('3/96');
        await type('q');
        await ready('PROGRAMM WÄHLEN');
        await type('q', 'Enter');
        await done();
        assert.equal(await editor.inputValue(), listing);
        assert.match(await summary.textContent(), /2 activities saved/);
        await page.reload();
        await choose('de-keyboard', 'keyboard-de.bas');
        assert.match(await summary.textContent(), /Hits 1 · Misses 1/);
        await z80();
        await choose('de-piano', 'de-piano.bas');
        assert.match(await summary.textContent(), /3\/96/);
        await slot.selectOption('1');
        assert.equal(await summary.textContent(), 'New');
        await slot.selectOption('2');
        await page.getByTestId('bw-electron-clear').click();
        assert.equal(await summary.textContent(), 'New');
        await choose('en-greeter', 'greeter.bas');
        assert.equal(await visitors.isChecked(), false);
        await visitors.check();
        await run.click();
        await keys.click();
        await type('A', 'd', 'a', 'Enter', 't', 'H', 'i', 'Enter', 'q');
        await done();
        assert.match(await summary.textContent(), /1\/8 visitors/);
        assert.ok(!(await editor.inputValue()).includes('Ada'));
        await page.reload();
        await z80();
        await choose('de-greeter', 'de-greeter.bas');
        assert.equal(await visitors.isChecked(), false);
        await visitors.check();
        await run.click();
        await keys.click();
        await ready('Ada');
        await type('A', 'd', 'a', 'Enter');
        await ready('Besuch 2');
        await type('q');
        await done();
        await editor.fill('1 REM BW-LIVE\n2 END\n');
        await page.getByTestId('bw-electron-paused').waitFor();
        assert.equal(await slot.count(), 0);
        await choose('de-intro', 'de-intro.bas');
        await page.getByTestId('bw-electron-clear').click();
        assert.equal(await summary.textContent(), 'New');
        assert.deepEqual(await page.evaluate(() => Object.keys(localStorage).filter(k =>
            k.includes('-v1-2-'))), []);
    });

test('denied storage marks temporary results and retains them between lessons', {timeout: 20000}, async t => {
    const {page} = await pageFor(t, p => p.addInitScript(() => {
        Object.defineProperty(window, 'localStorage', {get: () => { throw new Error('Unavailable'); }});
    }));
    page.on('dialog', dialog => dialog.accept());
    await chooseLesson(page, 'en-rivergame');
    const slot = page.getByTestId('bw-electron-learner');
    await slot.selectOption('3');
    assert.match(await page.getByTestId('bw-electron-results').textContent(), /Temporary/);
    await page.getByTestId('bw-basic-run').click();
    await page.getByTestId('bw-crispbasic-direct-keys').click();
    await page.keyboard.press('h');
    await page.keyboard.press('q');
    await page.waitForFunction(() => !crispBasicEditor.state.running);
    await slot.selectOption('1');
    assert.match(await page.getByTestId('bw-electron-results').textContent(), /New/);
    await slot.selectOption('3');
    assert.match(await page.getByTestId('bw-electron-results').textContent(), /Hints 1/);
});

// Eight lesson selections, each mounting the gallery, running the listing and
// waiting for its heading: 47 s on an idle machine, over 60 s under load.
test('the four workshop shortcuts draw translated headings in the Code preview', {timeout: 120000}, async t => {
    const {page} = await pageFor(t);
    page.on('dialog', dialog => dialog.accept());
    await page.evaluate(observeStarterHeadings);
    for (const [id, workshop] of Object.entries(starterWorkshops)) {
        for (const language of ['en', 'de']) {
            await chooseLesson(page, language + '-' + id);
            await page.waitForFunction(filename => crispBasicEditor.state.basicFilename === filename,
                id + '-' + language + '.bas');
            await page.evaluate(() => { window.starterText = ''; });
            await page.getByTestId('bw-basic-run').click();
            await page.getByTestId('bw-crispbasic-direct-keys').click();
            for (const key of workshop.keys) await page.keyboard.press(key);
            await page.waitForFunction(title => window.starterText.includes(title), workshop[language], {timeout: 5000});
            await page.keyboard.press('q');
            await page.waitForFunction(() => !crispBasicEditor.state.running);
            assert.equal(await page.getByTestId('bw-crispbasic-diagnostic').count(), 0);
            assert.equal(await page.getByTestId('bw-vdu-unsupported').count(), 0);
        }
    }
});

test('Electron learner download and selective import between isolated Code browsers',
    {timeout: 60000}, async t => {
        async function visit (slot, lesson) {
            const {page} = await pageFor(t);
            page.on('dialog', dialog => dialog.accept());
            const get = name => page.getByTestId('bw-electron-' + name);
            await page.evaluate(() => crispBasicEditor.setState({libraryTarget: 'z80', basicProfile: 'bbc', basicEngine: 'z80'}));
            await chooseLesson(page, lesson);
            await get('learner').selectOption(slot);
            const play = async (...keys) => {
                await page.getByTestId('bw-basic-run').click();
                await page.getByTestId('bw-crispbasic-direct-keys').click();
                assert.equal(await get('files').count(), 0);
                await page.waitForFunction(() => crispBasicEditor.state.basicRawOutput.length > 0);
                for (const key of keys) await page.keyboard.press(key, {delay: 40});
                await page.waitForFunction(() => !crispBasicEditor.state.running);
            };
            return {page, get, play};
        }
        const source = await visit('2', 'en-piano');
        await source.play('a', 's', 'q');
        await chooseLesson(source.page, 'en-greeter');
        await source.get('visitors').check();
        await source.play('A', 'd', 'a', 'Enter', 't', 'H', 'i', 'Enter', 'q');
        await chooseLesson(source.page, 'en-intro');
        await source.get('results').filter({hasText: '2 activities saved'}).waitFor();
        const download = async visitors => {
            await source.get('files').click();
            const consent = source.page.getByTestId('bw-file-visitors');
            assert.equal(await consent.isChecked(), false);
            if (visitors) await consent.check();
            const ready = source.page.waitForEvent('download');
            await source.get('export').click();
            const file = await ready;
            return {name: file.suggestedFilename(), mimeType: 'application/json', buffer: await readFile(await file.path())};
        };
        const work = await download(false);
        assert.doesNotMatch(work.buffer.toString(), /Ada|visitors|Hi/);
        const full = await download(true);
        assert.match(full.buffer.toString(), /Ada/);
        const target = await visit('3', 'de-intro');
        const {page, get} = target;
        assert.match(await get('results').textContent(), /New/);
        await get('files').click();
        await get('file').setInputFiles({...work, buffer: Buffer.from('{"version":1}')});
        await page.getByRole('alert').filter({hasText: 'Invalid Electron file'}).waitFor();
        await get('file').setInputFiles(full);
        const visitors = page.getByTestId('bw-file-visitors');
        assert.equal(await visitors.isChecked(), false);
        await get('cancel').click();
        assert.match(await get('results').textContent(), /New/);
        await get('files').click();
        await get('file').setInputFiles(full);
        await get('import').click();
        await get('results').filter({hasText: '2 activities saved'}).waitFor();
        assert.equal(await page.evaluate(() => JSON.stringify(localStorage).includes('Ada')), false);
        await get('files').click();
        await get('file').setInputFiles(full);
        await get('import').waitFor();
        assert.ok(await get('import').isDisabled());
        await get('replace').check();
        await visitors.check();
        assert.ok(await get('import').isDisabled(), 'changed selection needs fresh consent');
        await get('replace').check();
        await get('import').click();
        assert.equal(await get('visitors').isChecked(), false);
        assert.equal(await page.evaluate(() => JSON.stringify(localStorage).includes('Ada')), true);
        await chooseLesson(page, 'de-piano');
        await get('results').filter({hasText: '2/96'}).waitFor();
        await target.play('d', 'q');
        assert.match(await get('results').textContent(), /3\/96/);
        await get('learner').selectOption('2');
        assert.match(await get('results').textContent(), /New/);
        await page.getByTestId('bw-crispbasic-source').fill('1 END\n');
        await get('paused').waitFor();
        assert.equal(await get('files').count(), 0);
    });

test('Electron UEF download, cancel, replace and audible playback on a second learner',
    {timeout: 60000}, async t => {
        const {page} = await pageFor(t, p => p.addInitScript(monitorAudio));
        page.on('dialog', dialog => dialog.accept());
        const get = name => page.getByTestId('bw-electron-' + name);
        await page.evaluate(() => crispBasicEditor.setState({libraryTarget: 'z80', basicProfile: 'bbc', basicEngine: 'z80'}));
        const start = async () => {
            await page.getByTestId('bw-basic-run').click();
            await page.getByTestId('bw-crispbasic-direct-keys').click();
            await page.waitForFunction(() => crispBasicEditor.state.basicRawOutput.includes('P I A N O'));
        };
        const finish = async () => {
            await page.keyboard.press('q');
            await page.waitForFunction(() => !crispBasicEditor.state.running);
        };
        const download = async () => {
            await get('files').click();
            await page.getByTestId('bw-tape-piano').click();
            await get('dialog').filter({hasText: 'score.uef'}).waitFor();
            const ready = page.waitForEvent('download');
            await get('export').click();
            const file = await ready;
            assert.equal(file.suggestedFilename(), 'score.uef');
            return readFile(await file.path());
        };

        await chooseLesson(page, 'en-piano');
        await get('learner').selectOption('1');
        await start();
        for (const key of ['a', 's', 'Space', 'd']) await page.keyboard.press(key, {delay: 40});
        await finish();
        await get('results').filter({hasText: '4/96'}).waitFor();
        const buffer = await download();
        assert.equal(buffer.subarray(0, 10).toString(), 'UEF File!\0');

        await chooseLesson(page, 'de-piano');
        await get('learner').selectOption('2');
        await start();
        await page.keyboard.press('j', {delay: 40});
        await finish();
        await get('results').filter({hasText: '1/96'}).waitFor();
        const upload = async () => {
            await get('files').click();
            await get('file').setInputFiles({name: 'score.uef', mimeType: 'application/octet-stream', buffer});
            await get('replace').waitFor();
            assert.ok(await get('import').isDisabled());
            await get('replace').check();
        };
        await upload();
        await get('cancel').click();
        assert.match(await get('results').textContent(), /1\/96/);
        await upload();
        await get('import').click();
        await get('results').filter({hasText: '4/96'}).waitFor();
        await start();
        await page.waitForFunction(() => crispBasicEditor.state.basicRawOutput.includes('4/96') && window.peak() === 0);
        await page.keyboard.press('p');
        await page.waitForFunction(() => window.peak() > 0.005);
        await finish();
        assert.deepEqual(await download(), buffer);
    });
