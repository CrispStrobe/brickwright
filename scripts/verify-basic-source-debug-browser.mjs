#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
// Production GUI proof of source-level debugging for authored BASIC: compiled
// BBC BASIC (C89) on the emulated STC89C52RC, built by the local SDCC with the
// large-model supplement, stopped by a gutter breakpoint on a BASIC line and
// stepped through its FOR loop while the UART output grows.
//
// The GPL toolchain is never bundled: the app downloads it from its own
// origin after opt-in. This proof answers those requests from a local copy
// of the same pinned files (the app verifies their SHA-256), so the journey
// runs offline. Hosted compiler requests are blocked and must stay at zero.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {existsSync} from 'node:fs';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {dirname, extname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
import {typeIntoEditor} from './lib/type-into-editor.mjs';
import {isHostedCompilerRequest} from './lib/offline-compiler-policy.mjs';
import {codeEditorCommand, codeEditorCommandEnabled, openCodeDebugger} from './lib/code-ide-browser.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const build = join(root, 'packages/scratch-gui/build');
const toolchain = resolve(process.env.BW_SDCC_DIST || join(root, 'overlay/scratch-gui/src/lib/sdcc-wasm/dist'));
const artifacts = resolve(process.env.BW_BASIC_DEBUG_ARTIFACTS || join(root, 'artifacts/basic-source-debug-browser'));
const GPL_ORIGIN = 'https://crispstrobe.github.io/sdcc-wasm/';
const mime = {'.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
    '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff': 'font/woff', '.woff2': 'font/woff2'};

// Editor lines are the BASIC lines the debugger reports.
const LESSON = [
    'T% = 0',              // 1
    'FOR I% = 1 TO 3',     // 2
    '  T% = T% + I%',      // 3
    '  PRINT T%',          // 4
    'NEXT I%',             // 5
    'END'                  // 6
].join('\n');

let server, browser, page;
let url = process.argv[2] || process.env.PROOF_URL;
const checks = [];
const pageErrors = [];
const hosted = [];
const toolchainServed = [];
const check = (name, value, detail) => {
    checks.push({name, passed: Boolean(value), ...(detail === undefined ? {} : {detail})});
    console.log(`${value ? 'PASS' : 'FAIL'} ${name}${value || detail === undefined ? '' : ` ${JSON.stringify(detail)}`}`);
    assert.ok(value, name);
};
const phase = (value, timeout = 120000) => page.waitForFunction(expected =>
    document.querySelector('[data-testid="bw-code-ide"]')?.getAttribute('data-debug-phase') === expected,
value, {timeout});
const highlighted = () => page.locator('.cm-bw-highlighted-line').allInnerTexts();
const stopText = () => page.getByTestId('bw-code-ide-stop-reason').innerText().catch(() => '');
const stopId = () => page.getByTestId('bw-code-ide-stop-reason').getAttribute('data-stop-id').catch(() => null);
const goToLine = async line => {
    await codeEditorCommand(page, 'goto');
    const input = page.locator('.cm-panel input[name="line"]');
    await input.fill(String(line));
    await input.press('Enter');
    await page.getByTestId('bw-code-ide-cursor').filter({hasText: new RegExp(`L${line} `)}).waitFor();
};
const nextStop = async before => {
    await page.waitForFunction(previous => {
        const node = document.querySelector('[data-testid="bw-code-ide-stop-reason"]');
        return document.querySelector('[data-testid="bw-code-ide"]')?.getAttribute('data-debug-phase') === 'paused' &&
            node && node.getAttribute('data-stop-id') !== previous;
    }, before, {timeout: 120000});
};
const command = async testid => {
    const before = await stopId();
    await page.getByTestId(testid).click();
    await nextStop(before);
    return {text: await stopText(), lines: await highlighted()};
};
// The board's serial output as the Debugger shows it.

await mkdir(artifacts, {recursive: true});
try {
    for (const name of ['sdcc.js', 'runtime-large.json']) {
        if (!existsSync(join(toolchain, name))) throw new Error(`No ${name} in the SDCC toolchain copy at ${toolchain}`);
    }
    if (!url) {
        await readFile(join(build, 'index.html'));
        server = createServer(async (req, res) => {
            try {
                const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
                const file = resolve(build, `.${pathname.endsWith('/') ? `${pathname}index.html` : pathname}`);
                if (!file.startsWith(`${build}/`)) throw new Error('path outside build');
                const body = await readFile(file);
                res.writeHead(200, {'content-type': mime[extname(file)] || 'application/octet-stream'});
                res.end(body);
            } catch {
                if (!res.headersSent) res.writeHead(404);
                res.end('not found');
            }
        });
        await new Promise((done, reject) => server.once('error', reject).listen(0, '127.0.0.1', done));
        url = `http://127.0.0.1:${server.address().port}/`;
    }
    browser = await chromium.launch({headless: true, executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
        args: ['--disable-dev-shm-usage']});
    page = await browser.newPage({viewport: {width: 1500, height: 1000}, locale: 'en-US', serviceWorkers: 'block'});
    page.setDefaultTimeout(30000);
    page.on('pageerror', error => pageErrors.push(error.stack || error.message));
    page.on('dialog', dialog => dialog.accept());
    await page.route('**/*', async route => {
        const request = route.request();
        if (isHostedCompilerRequest(request, url)) {
            hosted.push(request.url());
            return route.abort('blockedbyclient');
        }
        if (request.url().startsWith(GPL_ORIGIN)) {
            const name = new URL(request.url()).pathname.split('/').pop();
            const file = join(toolchain, name);
            if (!existsSync(file)) return route.fulfill({status: 404, body: 'not staged'});
            toolchainServed.push(name);
            return route.fulfill({status: 200, body: await readFile(file),
                contentType: mime[extname(file)] || 'application/octet-stream'});
        }
        return route.continue();
    });
    await page.addInitScript(() => {
        localStorage.clear();
        sessionStorage.clear();
        localStorage.setItem('bw-starter-v1-complete', '1');
        localStorage.setItem('bw-right-pane-hidden', '0');
        localStorage.setItem('bw-debug-dock', 'right');
        localStorage.setItem('bw-sdcc-toolchain', 'local');
    });
    const navigation = await page.goto(url, {waitUntil: 'domcontentloaded', timeout: 90000});
    assert.ok(navigation?.ok(), `production frontend returned HTTP ${navigation?.status()}`);
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    await page.getByTestId('bw-code-ide-edit').waitFor();
    // Code's stepper lives in the Debugger pane; the top bar holds the editor tools.
    await openCodeDebugger(page);
    await page.getByTestId('bw-device-select').selectOption('stc89c52rc');
    await page.getByTestId('bw-lang-row').locator('button[aria-label="📺 BAS"]').click();
    await typeIntoEditor(page, LESSON);
    // The compiled C89 profile is a later choice; the default stays the interpreter.
    const profiles = await page.getByTestId('bw-basic-profile').locator('option')
        .evaluateAll(list => list.map(option => [option.value, option.textContent, option.disabled]));
    check('compiled BBC BASIC (C89) is a selectable profile on the STC89C52RC',
        profiles.some(([value, , disabled]) => value === 'bbc-c89' && !disabled), profiles);
    await page.getByTestId('bw-basic-profile').selectOption('bbc-c89');
    // The compiled route's Run is "Build C and emulate"; it may sit in the
    // split Run menu or stand alone, depending on the other routes offered.
    const runOptions = page.getByTestId('bw-code-primary-run-options');
    const options = await runOptions.count() ? await runOptions.locator('option')
        .evaluateAll(list => list.map(option => [option.value, option.textContent])) : [];
    const emulate = options.find(([, label]) => /emulate/i.test(label));
    if (emulate) await runOptions.selectOption(emulate[0]);
    const runButton = page.locator('[data-testid="bw-basic-compiled-run"]:visible').first();
    check('the compiled profile offers Build C and emulate', Boolean(emulate) || await runButton.count() === 1, options);

    await goToLine(4);
    await page.locator('.cm-content').first().press('F9');
    check('F9 places a breakpoint on the BASIC PRINT line', await page.locator('.cm-bw-breakpoint').count() === 1);
    if (emulate) await page.getByTestId(emulate[0]).click();
    else await runButton.click();
    await phase('paused', 240000);
    await page.getByTestId('bw-code-ide-stop-reason').waitFor();
    let stop = {text: await stopText(), lines: await highlighted()};
    check('the breakpoint stops the STC89 before PRINT T% runs', /Ln 4\b/.test(stop.text) && /breakpoint/.test(stop.text) &&
        stop.lines.some(line => line.includes('PRINT T%')), stop);
    check('the gutter shows the BASIC breakpoint bound in the image', await page.locator('.cm-bw-breakpoint-bound').count() === 1);
    await page.screenshot({path: join(artifacts, '01-basic-breakpoint.png'), fullPage: true});

    // Clear it so the steps follow the loop without re-stopping at line 4.
    await page.locator('.cm-bw-breakpoint').first().click();
    await page.waitForFunction(() => document.querySelectorAll('.cm-bw-breakpoint').length === 0);
    const visited = [];
    for (let n = 0; n < 4; n++) {
        stop = await command('bw-code-ide-line-over');
        visited.push(Number(stop.text.match(/Ln (\d+)/)?.[1]));
    }
    check('source steps follow the FOR loop on BASIC lines', JSON.stringify(visited) === JSON.stringify([5, 3, 4, 5]), visited);
    // PRINT output reaches the board's UART and the Controller's terminal.
    const terminal = page.getByTestId('bw-machine-terminal').getByTestId('bw-serial-console');
    await terminal.waitFor();
    const output = (await terminal.innerText()).replace(/\s+/g, ' ').trim();
    check('the serial terminal shows exactly the first two loop values', output === '1 3', output);
    await page.screenshot({path: join(artifacts, '02-basic-steps.png'), fullPage: true});

    await page.getByTestId('bw-code-ide-stop').click();
    await phase('idle');
    await page.locator('.cm-bw-highlighted-line').waitFor({state: 'detached'});
    check('the BASIC journey makes no hosted compiler request', hosted.length === 0, hosted);
    check('the large-model supplement came through the opt-in download path',
        toolchainServed.includes('runtime-large.json'), toolchainServed);
    check('the production GUI has no uncaught JavaScript error', pageErrors.length === 0, pageErrors);
} catch (error) {
    checks.push({name: 'complete BASIC source-debug journey', passed: false, detail: error.stack || String(error)});
    console.error(error);
    if (page) {
        await page.screenshot({path: join(artifacts, 'failure.png'), fullPage: true}).catch(() => {});
        await writeFile(join(artifacts, 'failure.txt'), await page.locator('body').innerText().catch(() => '')).catch(() => {});
    }
    process.exitCode = 1;
} finally {
    await writeFile(join(artifacts, 'report.json'), `${JSON.stringify({url, browser: browser?.version(), checks,
        pageErrors, hosted, toolchainServed}, null, 2)}\n`);
    await browser?.close();
    if (server) await new Promise(done => server.close(done));
}
