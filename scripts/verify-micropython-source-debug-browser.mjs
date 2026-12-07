#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
// Production GUI proof of source-level debugging for MicroPython typed in
// Code: the micro:bit simulator's settrace firmware runs the editor text under
// the line tracer, a gutter breakpoint stops it, and the arrow, steps and
// Continue all refer to the editor's own lines.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {dirname, extname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
import {typeIntoEditor} from './lib/type-into-editor.mjs';
import {codeEditorCommand, codeEditorCommandEnabled, openCodeDebugger} from './lib/code-ide-browser.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const build = join(root, 'packages/scratch-gui/build');
const artifacts = resolve(process.env.BW_MICROPYTHON_DEBUG_ARTIFACTS || join(root, 'artifacts/micropython-source-debug-browser'));
const mime = {'.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
    '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff': 'font/woff', '.woff2': 'font/woff2'};

// Editor lines are the lines the debugger reports.
const LESSON = [
    'from microbit import *',   // 1
    'n = 0',                    // 2
    'while n < 3:',             // 3
    '    n += 1',               // 4
    '    display.scroll(n)'     // 5
].join('\n');

let server, browser, page;
let url = process.argv[2] || process.env.PROOF_URL;
const checks = [];
const pageErrors = [];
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

await mkdir(artifacts, {recursive: true});
try {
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
    await page.addInitScript(() => {
        localStorage.clear();
        sessionStorage.clear();
        localStorage.setItem('bw-starter-v1-complete', '1');
    });
    const navigation = await page.goto(url, {waitUntil: 'domcontentloaded', timeout: 90000});
    assert.ok(navigation?.ok(), `production frontend returned HTTP ${navigation?.status()}`);
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    await page.getByTestId('bw-code-ide-edit').waitFor();
    await page.getByTestId('bw-device-select').selectOption('microbit');
    const python = page.getByTestId('bw-lang-row').locator('button[aria-label="🐍 Py"]');
    await python.click();
    await typeIntoEditor(page, LESSON);
    await goToLine(4);
    await page.locator('.cm-content').first().press('F9');
    check('F9 places a breakpoint on the typed line', await page.locator('.cm-bw-breakpoint').count() === 1);
    const runOptions = page.getByTestId('bw-code-primary-run-options');
    await runOptions.selectOption('bw-microbit-python-debug');
    await page.getByTestId('bw-microbit-python-debug').click();
    // The simulator flashes on its own Play gesture (audio needs a user event),
    // exactly as for the generated-program debugger.
    const boardPlay = page.frameLocator('[data-testid="bw-microbit-iframe"]').locator('.play-button').first();
    await boardPlay.waitFor({timeout: 60000});
    await boardPlay.click();
    await phase('paused', 120000);
    await page.getByTestId('bw-code-ide-stop-reason').waitFor();
    let stop = {text: await stopText(), lines: await highlighted()};
    check('the simulator stops on the typed breakpoint line', /Ln 4\b/.test(stop.text) && /breakpoint/.test(stop.text) &&
        stop.lines.some(line => line.includes('n += 1')), stop);
    check('a typed program is not shown as a generated excerpt',
        await page.getByTestId('bw-code-ide-generated-stop').count() === 0);
    await page.screenshot({path: join(artifacts, '01-micropython-breakpoint.png'), fullPage: true});
    stop = await command('bw-code-ide-step');
    check('a line step moves to the next typed line', /Ln 5\b/.test(stop.text) && /step/.test(stop.text) &&
        stop.lines.some(line => line.includes('display.scroll')), stop);
    stop = await command('bw-code-ide-continue');
    check('Continue runs the loop and stops at the breakpoint again', /Ln 4\b/.test(stop.text) && /breakpoint/.test(stop.text), stop);
    // Move the breakpoint while paused: line 4 off, line 5 on, then Continue.
    await page.locator('.cm-bw-breakpoint').first().click();
    await goToLine(5);
    await page.locator('.cm-content').first().press('F9');
    await page.waitForFunction(() => document.querySelectorAll('.cm-bw-breakpoint-bound').length === 1);
    stop = await command('bw-code-ide-continue');
    check('a breakpoint moved while paused takes effect on Continue', /Ln 5\b/.test(stop.text) &&
        /breakpoint/.test(stop.text), stop);
    await page.getByTestId('bw-code-ide-stop').click();
    // The micro:bit pane releases its session on Stop: Code is then idle or
    // no longer connected to any machine.
    await page.waitForFunction(() => {
        const phase = document.querySelector('[data-testid="bw-code-ide"]')?.getAttribute('data-debug-phase');
        return !phase || phase === 'idle';
    });
    check('Stop ends the simulator session and its stop location',
        await page.locator('.cm-bw-highlighted-line').count() === 0);
    check('the production GUI has no uncaught JavaScript error', pageErrors.length === 0, pageErrors);
} catch (error) {
    checks.push({name: 'complete MicroPython source-debug journey', passed: false, detail: error.stack || String(error)});
    console.error(error);
    if (page) {
        await page.screenshot({path: join(artifacts, 'failure.png'), fullPage: true}).catch(() => {});
        await writeFile(join(artifacts, 'failure.txt'), await page.locator('body').innerText().catch(() => '')).catch(() => {});
    }
    process.exitCode = 1;
} finally {
    await writeFile(join(artifacts, 'report.json'), `${JSON.stringify({url, browser: browser?.version(), checks, pageErrors},
        null, 2)}\n`);
    await browser?.close();
    if (server) await new Promise(done => server.close(done));
}
