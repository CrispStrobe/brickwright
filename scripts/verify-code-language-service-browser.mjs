#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
// Focused component proof. Builds the shipping CodeMirror wrapper and its real
// packaged language services; no assembled-app, deployment or device claim.
// Run after dependency integration: node scripts/verify-code-language-service-browser.mjs
// Optional: PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH and BW_CODE_LANGUAGE_ARTIFACTS.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {dirname, extname, join, resolve, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const guiRoot = resolve(process.env.BW_INTEGRATED_ROOT || join(root, 'packages/scratch-gui'));
const gui = createRequire(join(guiRoot, 'package.json'));
const webpack = gui('webpack');
const artifacts = resolve(process.env.BW_CODE_LANGUAGE_ARTIFACTS || join(root, 'artifacts/code-language-services'));
const dist = join(artifacts, 'dist');
const receipts = [], requests = [], pageErrors = [], consoleErrors = [], warnings = [];
let browser, server, page, failure;
const check = (name, detail) => {
    receipts.push({name, passed: true, ...(detail === undefined ? {} : {detail})});
    console.log(`PASS ${name}`);
};

await mkdir(dist, {recursive: true});
await writeFile(join(dist, 'index.html'), `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>Code language services qualification</title>
<style>html,body{height:100%;margin:0;font:14px system-ui}h1{font-size:15px;margin:12px}#app{height:calc(100vh - 60px);display:flex;flex-direction:column;padding:0 12px 12px;box-sizing:border-box}</style>
</head><body><h1>Brickwright Code: packaged language services</h1><main id="app"></main><script src="/main.js"></script></body></html>`);
const build = await new Promise((resolveBuild, rejectBuild) => {
    const compiler = webpack({
        mode: 'development', context: root,
        entry: join(root, 'test/fixtures/code-language-services/entry.jsx'),
        output: {path: dist, filename: 'main.js', chunkFilename: '[name].js', publicPath: '/'},
        devtool: false,
        resolve: {extensions: ['.js', '.jsx', '.json'], modules: [join(guiRoot, 'node_modules'), 'node_modules']},
        module: {rules: [{test: /\.jsx$/, use: {loader: gui.resolve('babel-loader'), options: {
            babelrc: false, configFile: false, presets: [gui.resolve('@babel/preset-react')]
        }}}]},
        performance: {hints: false}
    });
    compiler.run((error, stats) => {
        const result = stats?.toJson({all: false, errors: true, warnings: true, assets: true});
        compiler.close(closeError => {
            if (error || closeError || stats?.hasErrors()) {
                rejectBuild(error || closeError || new Error(JSON.stringify(result.errors)));
            } else resolveBuild(result);
        });
    });
});
await writeFile(join(artifacts, 'build.json'), JSON.stringify(build, null, 2));

try {
    server = createServer(async (req, res) => {
        try {
            const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
            if (pathname === '/favicon.ico') { res.writeHead(204); res.end(); return; }
            const filename = resolve(dist, `.${pathname === '/' ? '/index.html' : pathname}`);
            if (!filename.startsWith(dist + sep)) { res.writeHead(403); res.end(); return; }
            const contents = await readFile(filename);
            res.writeHead(200, {'Content-Type': extname(filename) === '.html' ? 'text/html' : 'text/javascript',
                'Cache-Control': 'no-store'});
            res.end(contents);
        } catch { res.writeHead(404); res.end('not found'); }
    });
    await new Promise((done, reject) => server.once('error', reject).listen(0, '127.0.0.1', done));
    const url = `http://127.0.0.1:${server.address().port}/`;
    browser = await chromium.launch({headless: true,
        executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
        args: ['--disable-dev-shm-usage']});
    const context = await browser.newContext({viewport: {width: 1100, height: 760}, serviceWorkers: 'block'});
    page = await context.newPage();
    page.setDefaultTimeout(15000);
    page.on('pageerror', error => pageErrors.push(error.message));
    page.on('console', message => {
        if (message.type() === 'error') consoleErrors.push(message.text());
        if (message.type() === 'warning') warnings.push(message.text());
    });
    page.on('request', request => requests.push(request.url()));
    await page.route('**/*', route => new URL(route.request().url()).origin === new URL(url).origin
        ? route.continue() : route.abort('blockedbyclient'));
    await page.goto(url);
    await page.waitForFunction(() => window.ideLanguageBrowser?.editor()?._view);
    const snapshot = () => page.evaluate(() => window.ideLanguageBrowser.snapshot());
    const mount = async options => {
        await page.evaluate(value => window.ideLanguageBrowser.mount(value), options);
        await page.locator('.cm-content').click();
        await page.keyboard.press('Control+End');
    };
    const select = position => page.evaluate(value => window.ideLanguageBrowser.select(value), position);
    const expectText = async expected => assert.equal((await snapshot()).text, expected);
    const complete = async () => {
        await page.keyboard.press('Control+Space');
        await page.locator('.cm-tooltip-autocomplete').waitFor();
    };
    assert.equal(await page.getByTestId('bw-code-language-tools').count(), 0);
    assert.ok(!requests.some(request => /bw-code-language-javascript/.test(request)));
    check('unsupported languages do not load or advertise the JavaScript provider');

    let releaseProvider;
    const providerGate = new Promise(done => { releaseProvider = done; });
    await page.route('**/bw-code-language-javascript.js', async route => {
        await providerGate;
        await route.continue();
    });
    const providerRequest = page.waitForRequest(request => request.url().endsWith('/bw-code-language-javascript.js'));
    await mount({source: 'console.lo'});
    await page.keyboard.press('Control+Space');
    await providerRequest;
    await page.evaluate(() => window.ideLanguageBrowser.update({lang: 'unsupported',
        languageServiceContext: {language: 'unsupported', runtime: null, profile: '', environment: 'changed'}}));
    releaseProvider();
    await page.unroute('**/bw-code-language-javascript.js');
    await page.waitForLoadState('networkidle');
    await page.waitForFunction(() => !document.querySelector('.cm-tooltip-autocomplete'));
    assert.equal(await page.getByTestId('bw-code-language-tools').count(), 0);
    await expectText('console.lo');
    check('a delayed real provider chunk cannot publish into another language');

    await mount({source: 'console.lo'});
    await complete();
    await page.locator('.cm-completionLabel').filter({hasText: /^log$/}).click();
    await expectText('console.log');
    assert.equal((await snapshot()).undoDepth, 1);
    await page.keyboard.press('Control+z');
    await expectText('console.lo');
    check('Ctrl-Space completes the actual console API as one undoable edit');

    await mount({source: '', controlled: true});
    await page.keyboard.type('console.l', {delay: 25});
    await page.locator('.cm-tooltip-autocomplete').waitFor();
    await page.locator('.cm-completionLabel').filter({hasText: /^log$/}).click();
    await expectText('console.log');
    await page.keyboard.press('Control+z');
    await expectText('console.l');
    check('typing completion survives synchronous parent rerenders and per-edit source identities');

    const symbols = "const greeting = 'Hello';\nfunction greet(name, suffix) {\n  const local = suffix;\n  return name + local;\n}\ngreet(greeting, '!');";
    await mount({source: symbols, breakpoints: [3], highlightedLine: 3,
        diagnostic: {from: 6, to: 14, severity: 'warning', message: 'Fixture diagnostic'}});
    await select(symbols.lastIndexOf('greet(') + 2);
    const beforeNavigation = await snapshot();
    await page.keyboard.press('F12');
    await page.waitForFunction(() => window.ideLanguageBrowser.snapshot().selected === 'greet');
    let afterNavigation = await snapshot();
    assert.equal(afterNavigation.selection.ranges[0].anchor, symbols.indexOf('greet('));
    for (const key of ['text', 'breakpoints', 'highlighted', 'diagnosticCount', 'undoDepth']) {
        assert.deepEqual(afterNavigation[key], beforeNavigation[key], `definition navigation changed ${key}`);
    }
    check('F12 selects the real local definition without disturbing diagnostics or debug state');
    await page.getByTestId('bw-code-outline-toggle').click();
    const outline = page.getByTestId('bw-code-outline');
    await outline.getByRole('button', {name: /^greet\b/}).click();
    assert.equal((await snapshot()).selected, 'greet');
    await outline.getByRole('button', {name: /greeting/}).click();
    assert.equal((await snapshot()).selected, 'greeting');
    check('the keyboard-accessible outline navigates exact current source names');
    await page.screenshot({path: join(artifacts, 'outline.png'), fullPage: true});

    await mount({source: "console.log('hello');"});
    const logPosition = await page.evaluate(() => window.ideLanguageBrowser.position(9));
    await page.mouse.move(logPosition.left + 2, (logPosition.top + logPosition.bottom) / 2);
    const hover = page.locator('.cm-tooltip-bw-symbol');
    await hover.waitFor();
    assert.match(await hover.innerText(), /console\.log|log\(/);
    check('pointer hover shows packaged console API information');
    await page.mouse.move(0, 0);

    const signatureSource = "function greet(name, suffix, times) { return name + suffix; }\ngreet('hello', Math.max(1, 2), ";
    await mount({source: signatureSource});
    await page.keyboard.press('Control+Shift+Space');
    const help = page.getByTestId('bw-code-language-help');
    await help.waitFor();
    assert.match(await help.innerText(), /greet/);
    assert.match(await help.innerText(), /times/);
    assert.equal(await help.getAttribute('data-active-parameter'), '2');
    check('signature help resolves a local function after nested call arguments');

    await mount({source: 'console.lo'});
    await page.evaluate(() => window.ideLanguageBrowser.holdCompletion());
    await page.waitForFunction(() => window.ideLanguageBrowser.heldCompletion().ready);
    await page.keyboard.type('x');
    await page.keyboard.press('Control+z');
    await expectText('console.lo');
    await page.evaluate(() => window.ideLanguageBrowser.releaseCompletion());
    await page.waitForFunction(() => window.ideLanguageBrowser.heldCompletion().finished);
    const held = await page.evaluate(() => window.ideLanguageBrowser.heldCompletion());
    assert.equal(held.current, false);
    assert.equal(held.empty, true, 'edit then undo must reject a delayed real completion at the editor boundary');
    check('edit and undo cannot revive a delayed real provider reply');

    await mount({source: 'codeRun.sl'});
    await complete();
    const archived = await page.evaluate(() => window.ideLanguageBrowser.archiveCompletion());
    assert.ok(archived.includes('sleep'));
    assert.match(await page.locator('.cm-tooltip-autocomplete').innerText(), /sleep/);
    await page.evaluate(() => window.ideLanguageBrowser.update({languageServiceContext: {
        language: 'javascript', runtime: 'javascript-console', profile: 'classic', environment: 'console'
    }}));
    await page.waitForFunction(() => !document.querySelector('.cm-tooltip-autocomplete'));
    await page.evaluate(() => window.ideLanguageBrowser.applyArchivedCompletion('sleep'));
    await expectText('codeRun.sl');
    await page.keyboard.press('Enter');
    assert.ok(!(await snapshot()).text.includes('sleep'), 'a cached owned API must not be accepted after switching profile');
    check('a profile change dismisses stale owned-task suggestions before acceptance');

    await mount({source: 'codeRun.sl', runtime: null, environment: 'simulator'});
    assert.equal(await page.getByTestId('bw-code-language-tools').count(), 0);
    assert.equal(await page.evaluate(() => window.ideLanguageBrowser.command('complete')), false);
    check('a simulator or guest runtime does not advertise console-provider APIs');

    await mount({source: 'console.lo', readOnly: true});
    assert.equal(await page.evaluate(() => window.ideLanguageBrowser.command('complete')), false);
    await expectText('console.lo');
    await page.evaluate(() => window.ideLanguageBrowser.update({isVisible: false}));
    for (const command of ['complete', 'signature', 'definition', 'outline']) {
        assert.equal(await page.evaluate(name => window.ideLanguageBrowser.command(name), command), false);
    }
    check('read-only completion and hidden-editor commands cannot mutate or steal focus');

    await mount({source: 'console.lo'});
    await complete();
    await page.keyboard.press('Escape');
    const offlineStart = requests.length;
    await context.setOffline(true);
    await mount({source: "const localValue = 42;\nlocalV"});
    await complete();
    await page.locator('.cm-completionLabel').filter({hasText: /^localValue$/}).click();
    await expectText("const localValue = 42;\nlocalValue");
    await page.keyboard.press('F12');
    await page.waitForFunction(() => window.ideLanguageBrowser.snapshot().selected === 'localValue');
    await page.getByTestId('bw-code-outline-toggle').click();
    await page.getByTestId('bw-code-outline').getByRole('button', {name: /localValue/}).waitFor();
    assert.equal(requests.length, offlineStart, 'cached packaged provider must not issue further requests');
    check('completion, definition and outline work offline using already loaded packaged assets');
    await context.setOffline(false);

    // A single lazy chunk owns both the mixed grammar and the provider.
    // Go offline after the grammar arrives, before the first service request.
    const inline = '[.entry LD #42:RTS]\nCALL entry';
    await mount({lang: 'basic', profile: 'bbc', runtime: null, source: inline, controlled: true});
    assert.ok(!requests.some(request => request.includes('bw-code-language-bbc6502')));
    const mixedAsset = page.waitForResponse(response => response.url().endsWith('/bw-code-language-bbc6502.js'));
    await page.evaluate(() => window.ideLanguageBrowser.update({languageServiceContext: {
        language: 'basic', profile: 'bbc6502', runtime: 'bbc6502'
    }}));
    await (await mixedAsset).finished();
    const mixedStart = requests.length;
    await context.setOffline(true);
    await select(inline.indexOf('LD') + 2);
    await complete();
    await page.locator('.cm-completionLabel').filter({hasText: /^LDA$/}).click();
    await expectText(inline.replace('LD', 'LDA'));
    await page.getByTestId('bw-code-symbol-info').click();
    await help.waitFor();
    assert.match(await help.innerText(), /LDA #n.*&A9.*2 cycles/);
    await page.locator('.cm-content').focus();
    await page.keyboard.press('Control+z');
    await expectText(inline);
    await page.keyboard.press('Control+End');
    await page.keyboard.press('F12');
    await page.waitForFunction(() => window.ideLanguageBrowser.snapshot().selected === '.entry');
    await page.evaluate(() => window.ideLanguageBrowser.update({languageServiceContext: {
        language: 'basic', profile: 'bbc', runtime: null
    }}));
    assert.equal(await page.getByTestId('bw-code-language-tools').count(), 0);
    assert.equal(requests.length, mixedStart, '6502 help must already be available with the grammar');
    check('only the mixed BASIC profile loads the shared 6502 chunk, then completes, times and navigates offline');
    await context.setOffline(false);

    await page.setViewportSize({width: 380, height: 700});
    await mount({source: symbols, locale: 'de'});
    await page.getByTestId('bw-code-outline-toggle').focus();
    await page.keyboard.press('Enter');
    await page.getByTestId('bw-code-outline').waitFor();
    const dimensions = await page.evaluate(() => ({width: document.documentElement.clientWidth,
        scroll: document.documentElement.scrollWidth}));
    assert.ok(dimensions.scroll <= dimensions.width + 1, JSON.stringify(dimensions));
    await page.getByTestId('bw-code-outline').getByRole('button', {name: /^greet\b/}).focus();
    await page.keyboard.press('Enter');
    assert.equal((await snapshot()).selected, 'greet');
    check('the compact German outline supports keyboard navigation without page overflow');
    await page.screenshot({path: join(artifacts, 'compact.png'), fullPage: true});

    // Python takes the same shipping service boundary. Keep this after the
    // JavaScript journey so a second provider must still load independently.
    await page.setViewportSize({width: 1100, height: 760});
    const mountPython = options => mount({lang: 'python', runtime: 'skulpt', profile: 'skulpt',
        environment: 'console', ...options});
    assert.ok(!requests.some(request => /bw-code-language-python/.test(request)),
        'JavaScript work must not load the optional Python provider');
    let releasePythonProvider;
    const pythonProviderGate = new Promise(done => { releasePythonProvider = done; });
    await page.route('**/bw-code-language-python.js', async route => {
        await pythonProviderGate;
        await route.continue();
    });
    const pythonProviderRequest = page.waitForRequest(request => request.url().endsWith('/bw-code-language-python.js'));
    await mountPython({source: 'pri'});
    await page.keyboard.press('Control+Space');
    await pythonProviderRequest;
    await page.evaluate(() => window.ideLanguageBrowser.update({lang: 'micropython',
        languageServiceContext: {language: 'micropython', runtime: 'pico-micropython',
            profile: 'pico-simulator', environment: 'pico'}}));
    releasePythonProvider();
    await page.unroute('**/bw-code-language-python.js');
    await page.waitForLoadState('networkidle');
    await page.waitForFunction(() => !document.querySelector('.cm-tooltip-autocomplete'));
    assert.equal(await page.getByTestId('bw-code-language-tools').count(), 0);
    assert.equal(await page.evaluate(() => window.ideLanguageBrowser.command('complete')), false);
    await expectText('pri');
    check('Python loads independently and a delayed chunk cannot publish into a MicroPython board profile');

    await mountPython({source: 'pri'});
    await complete();
    await page.locator('.cm-completionLabel').filter({hasText: /^print$/}).click();
    await expectText('print');
    assert.equal((await snapshot()).undoDepth, 1);
    await page.keyboard.press('Control+z');
    await expectText('pri');
    check('Python Ctrl-Space inserts a Skulpt built-in as one undoable edit');

    await mountPython({source: '', controlled: true});
    await page.keyboard.type('pri', {delay: 25});
    await page.locator('.cm-tooltip-autocomplete').waitFor();
    await page.locator('.cm-completionLabel').filter({hasText: /^print$/}).click();
    await expectText('print');
    await page.keyboard.press('Control+z');
    await expectText('pri');
    check('Python automatic completion survives controlled parent revisions');

    const pythonSymbols = "greeting = 'Hello'\ndef greet(name, suffix, times):\n    local = suffix\n    return name + local\ngreet(greeting, '!', 2)";
    await mountPython({source: pythonSymbols, breakpoints: [3], highlightedLine: 3,
        diagnostic: {from: 0, to: 8, severity: 'warning', message: 'Fixture Python diagnostic'}});
    await select(pythonSymbols.lastIndexOf('greet(') + 2);
    const beforePythonNavigation = await snapshot();
    await page.keyboard.press('F12');
    await page.waitForFunction(() => window.ideLanguageBrowser.snapshot().selected === 'greet');
    assert.equal((await snapshot()).selection.ranges[0].anchor, pythonSymbols.indexOf('greet('));
    await select(pythonSymbols.indexOf('return name') + 'return na'.length);
    await page.keyboard.press('F12');
    await page.waitForFunction(() => window.ideLanguageBrowser.snapshot().selected === 'name');
    const afterPythonNavigation = await snapshot();
    assert.equal(afterPythonNavigation.selection.ranges[0].anchor, pythonSymbols.indexOf('name,'));
    for (const key of ['text', 'breakpoints', 'highlighted', 'diagnosticCount', 'undoDepth']) {
        assert.deepEqual(afterPythonNavigation[key], beforePythonNavigation[key], `Python navigation changed ${key}`);
    }
    check('Python F12 resolves functions and parameters while preserving Problems, breakpoints and history');

    await page.keyboard.press('Control+Shift+o');
    const pythonOutline = page.getByTestId('bw-code-outline');
    await pythonOutline.getByRole('button', {name: /^greet\b/}).waitFor();
    await pythonOutline.getByRole('button', {name: /^local\b/}).click();
    assert.equal((await snapshot()).selected, 'local');
    assert.equal((await snapshot()).selection.ranges[0].anchor, pythonSymbols.indexOf('local ='));
    await pythonOutline.getByRole('button', {name: /^greeting\b/}).click();
    assert.equal((await snapshot()).selected, 'greeting');
    check('Python outline follows exact module and function-local declarations');
    await page.screenshot({path: join(artifacts, 'python-outline.png'), fullPage: true});

    await mountPython({source: 'print("hello")'});
    await select(2);
    await page.getByTestId('bw-code-symbol-info').focus();
    await page.keyboard.press('Enter');
    await help.waitFor();
    assert.match(await help.innerText(), /print/);
    const printPosition = await page.evaluate(() => window.ideLanguageBrowser.position(2));
    await page.mouse.move(printPosition.left + 2, (printPosition.top + printPosition.bottom) / 2);
    await hover.waitFor();
    assert.match(await hover.innerText(), /print/);
    await page.mouse.move(0, 0);
    check('Python keyboard symbol information and pointer hover share the packaged built-in metadata');

    const pythonSignature = "def greet(name, suffix, times):\n    return name + suffix\ngreet('hello', str(len([1, 2])), ";
    await mountPython({source: pythonSignature});
    await page.keyboard.press('Control+Shift+Space');
    await help.waitFor();
    assert.match(await help.innerText(), /greet/);
    assert.match(await help.innerText(), /times/);
    assert.equal(await help.getAttribute('data-active-parameter'), '2');
    check('Python signature help counts nested calls and collection arguments correctly');

    await mountPython({source: 'pri'});
    await page.evaluate(() => window.ideLanguageBrowser.holdCompletion());
    await page.waitForFunction(() => window.ideLanguageBrowser.heldCompletion().ready);
    await page.evaluate(() => window.ideLanguageBrowser.update({lang: 'javascript',
        languageServiceContext: {language: 'javascript', runtime: 'javascript-console',
            profile: 'classic', environment: 'console'}}));
    await page.evaluate(() => window.ideLanguageBrowser.releaseCompletion());
    await page.waitForFunction(() => window.ideLanguageBrowser.heldCompletion().finished);
    const pythonHeld = await page.evaluate(() => window.ideLanguageBrowser.heldCompletion());
    assert.equal(pythonHeld.current, false);
    assert.equal(pythonHeld.empty, true);
    await expectText('pri');
    await mountPython({source: 'pri'});
    const pythonArchived = await page.evaluate(() => window.ideLanguageBrowser.archiveCompletion());
    assert.ok(pythonArchived.includes('print'));
    await page.evaluate(() => window.ideLanguageBrowser.update({languageServiceContext: {
        language: 'python', runtime: 'pico-micropython', profile: 'pico-simulator', environment: 'pico'
    }}));
    assert.equal(await page.getByTestId('bw-code-language-tools').count(), 0);
    await page.evaluate(() => window.ideLanguageBrowser.applyArchivedCompletion('print'));
    await expectText('pri');
    check('switching from Python rejects delayed replies and retained completion callbacks');

    await mountPython({source: 'local_value = 42\nlocal_v'});
    const pythonOfflineStart = requests.length;
    await context.setOffline(true);
    await complete();
    await page.locator('.cm-completionLabel').filter({hasText: /^local_value$/}).click();
    await expectText('local_value = 42\nlocal_value');
    await page.keyboard.press('F12');
    await page.waitForFunction(() => window.ideLanguageBrowser.snapshot().selected === 'local_value');
    await page.getByTestId('bw-code-outline-toggle').click();
    await page.getByTestId('bw-code-outline').getByRole('button', {name: /^local_value\b/}).waitFor();
    assert.equal(requests.length, pythonOfflineStart, 'cached Python assistance must not issue further requests');
    check('Python completion, definition and outline work offline with previously loaded packaged assets');
    await context.setOffline(false);

    await page.setViewportSize({width: 380, height: 700});
    await mountPython({source: pythonSymbols, locale: 'de'});
    await page.getByRole('group', {name: 'Sprachwerkzeuge'}).waitFor();
    await page.getByTestId('bw-code-outline-toggle').focus();
    await page.keyboard.press('Enter');
    await page.getByTestId('bw-code-outline').getByRole('button', {name: /^greet\b/}).focus();
    await page.keyboard.press('Enter');
    assert.equal((await snapshot()).selected, 'greet');
    const pythonDimensions = await page.evaluate(() => ({width: document.documentElement.clientWidth,
        scroll: document.documentElement.scrollWidth}));
    assert.ok(pythonDimensions.scroll <= pythonDimensions.width + 1, JSON.stringify(pythonDimensions));
    check('Python language tools and outline remain keyboard accessible in a compact German layout');
    await page.screenshot({path: join(artifacts, 'python-compact.png'), fullPage: true});

    assert.deepEqual(pageErrors, []);
    assert.deepEqual(consoleErrors, []);
    assert.ok(requests.every(request => new URL(request).origin === new URL(url).origin));
    check('the focused browser journey has no exceptions or external service requests');
} catch (error) {
    failure = error;
    console.error(error.stack || error.message);
    await page?.screenshot({path: join(artifacts, 'failure.png'), fullPage: true}).catch(() => {});
    if (page) await writeFile(join(artifacts, 'failure.html'), await page.content()).catch(() => {});
} finally {
    await writeFile(join(artifacts, 'report.json'), JSON.stringify({
        scope: 'Focused shipping-component browser qualification; not an assembled-app, deployment or device proof',
        browser: browser ? await browser.version() : null,
        passed: !failure, receipts, pageErrors, consoleErrors, warnings, requests,
        failure: failure ? {message: failure.message, stack: failure.stack} : null
    }, null, 2));
    await browser?.close();
    if (server) await new Promise(done => server.close(done));
}
if (failure) process.exitCode = 1;
