#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
// Production GUI proof of source-level debugging: authored C typed in Code,
// compiled by the local SDCC toolchain WITH its listing, run on the emulated
// STC12, stopped by a gutter breakpoint, stepped by source line, and opened
// in the Debugger at the same machine state.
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
const artifacts = resolve(process.env.BW_SOURCE_DEBUG_ARTIFACTS || join(root, 'artifacts/code-source-debug-browser'));
const GPL_ORIGIN = 'https://crispstrobe.github.io/sdcc-wasm/';
const mime = {'.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
    '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff': 'font/woff', '.woff2': 'font/woff2'};

// Line numbers are part of the journey; keep them aligned with the comments.
const LESSON = [
    '#include <8051.h>',                                        // 1
    'unsigned char count;',                                     // 2
    '',                                                         // 3
    'void tick(void) {',                                        // 4
    '    count++;',                                             // 5
    '}',                                                        // 6
    '',                                                         // 7
    'void main(void) {',                                        // 8
    '    unsigned char i;',                                     // 9
    '    P1 = 0;',                                              // 10
    '    for (i = 0; i < 2; i++) {',                            // 11
    '        P1 ^= 0x01;',                                      // 12
    '        tick();',                                          // 13
    '    }',                                                    // 14
    '    while (1) {',                                          // 15
    '        if (count & 1) P1 |= 0x02; else P1 &= ~0x02;',     // 16
    '        count++;',                                         // 17
    '    }',                                                    // 18
    '}'                                                         // 19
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
const ide = () => page.getByTestId('bw-code-ide-edit');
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
const inspect = async () => {
    await page.getByTestId('bw-code-ide-inspect').click();
    const panel = page.getByTestId('bw-code-ide-inspection');
    await panel.waitFor();
    return panel.locator('table').evaluateAll(tables => Object.fromEntries(tables.map(table => [
        table.querySelector('caption')?.textContent,
        Object.fromEntries([...table.querySelectorAll('tbody tr')].map(row =>
            [row.querySelector('th')?.textContent, row.querySelector('td')?.textContent]))
    ])));
};
const portBit = (values, bit) => (Number.parseInt(values['Special function registers']?.P1, 10) >> bit) & 1;
// Wait for the stop that FOLLOWS a command, not the one already on screen.
const nextStop = async before => {
    await page.waitForFunction(previous => {
        const node = document.querySelector('[data-testid="bw-code-ide-stop-reason"]');
        return document.querySelector('[data-testid="bw-code-ide"]')?.getAttribute('data-debug-phase') === 'paused' &&
            node && node.getAttribute('data-stop-id') !== previous;
    }, before, {timeout: 60000});
};
const command = async testid => {
    const before = await stopId();
    await page.getByTestId(testid).click();
    await nextStop(before);
    return {text: await stopText(), lines: await highlighted()};
};

await mkdir(artifacts, {recursive: true});
try {
    if (!existsSync(join(toolchain, 'sdcc.js'))) throw new Error(`No SDCC toolchain copy at ${toolchain}`);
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
        // The user's own opt-in to the downloaded local SDCC toolchain.
        localStorage.setItem('bw-sdcc-toolchain', 'local');
    });
    const navigation = await page.goto(url, {waitUntil: 'domcontentloaded', timeout: 90000});
    assert.ok(navigation?.ok(), `production frontend returned HTTP ${navigation?.status()}`);
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    await ide().waitFor();
    // Code's stepper lives in the Debugger pane; the top bar holds the editor tools.
    await openCodeDebugger(page);
    await page.getByTestId('bw-device-select').selectOption('stc12c5a60s2');
    // The button carries both its wide and narrow labels; its accessible
    // label is exact. A locator click waits for the lazily rendered row.
    await page.getByTestId('bw-lang-row').locator('button[aria-label="🔧 C"]').click();
    await typeIntoEditor(page, LESSON);

    // A breakpoint set BEFORE Run, on the port write, from the keyboard.
    await goToLine(12);
    await page.locator('.cm-content').first().press('F9');
    check('F9 places a breakpoint on the cursor line',
        await page.locator('.cm-bw-breakpoint').count() === 1);

    const runOptions = page.getByTestId('bw-code-primary-run-options');
    // The direct SDCC route, not ACK: only SDCC's listing is read as a map.
    await runOptions.selectOption('bw-run-direct-c');
    await page.getByTestId('bw-run-direct-c').click();
    await phase('paused', 180000);
    await page.getByTestId('bw-code-ide-stop-reason').waitFor();
    const kinds = await page.getByTestId('bw-code-ide-step-kind').locator('option')
        .evaluateAll(options => options.map(option => option.value));
    check('Line is the default step size beside the source', kinds[0] === 'line' &&
        await page.getByTestId('bw-code-ide-step-kind').inputValue() === 'line', kinds);
    let stop = {text: await stopText(), lines: await highlighted()};
    check('the breakpoint stops the real 8051 before the port write runs',
        /Ln 12\b/.test(stop.text) && /breakpoint/.test(stop.text) && stop.lines.some(line => line.includes('P1 ^= 0x01')), stop);
    check('the gutter shows the breakpoint bound in the running image',
        await page.locator('.cm-bw-breakpoint-bound').count() === 1);
    let values = await inspect();
    check('Inspect reads the port latch at the stop: P1.0 is still 0', portBit(values, 0) === 0, values);
    check('Inspect lists the C global from the compiler listing: count is 0', /^0\b/.test(values.Variables?.count || ''), values);
    const pcAtBreak = values.Registers?.pc;
    await page.screenshot({path: join(artifacts, '01-breakpoint.png'), fullPage: true});

    const granularity = page.getByTestId('bw-code-ide-step-kind');
    if (await granularity.count()) await granularity.selectOption('line');
    stop = await command('bw-code-ide-step');
    check('one line step moves the arrow to the next executed line', /Ln 13\b/.test(stop.text) &&
        stop.lines.some(line => line.includes('tick();')), stop);
    values = await inspect();
    check('the step retired exactly the port write: P1.0 is now 1', portBit(values, 0) === 1, values);

    stop = await command('bw-code-ide-step');
    check('Step enters the authored callee', /Ln 5\b/.test(stop.text) && stop.lines.some(line => line.includes('count++')), stop);
    stop = await command('bw-code-ide-line-out');
    check('Step out returns to the caller mid-statement', /Ln 13\b/.test(stop.text) && /inside line/.test(stop.text) &&
        /returned/.test(stop.text), stop);
    values = await inspect();
    check('after tick() returns, Inspect shows count = 1', /^1\b/.test(values.Variables?.count || ''), values);
    stop = await command('bw-code-ide-step');
    check('the loop goes back to its header, not to the next text line', /Ln 11\b/.test(stop.text), stop);

    await goToLine(16);
    stop = await command('bw-code-ide-run-to-cursor');
    check('an intervening breakpoint ends Run to cursor first', /Ln 12\b/.test(stop.text) && /breakpoint/.test(stop.text), stop);
    // Clear the breakpoint from the gutter while paused; the live image rebinds.
    await page.locator('.cm-bw-breakpoint').first().click();
    await page.waitForFunction(() => document.querySelectorAll('.cm-bw-breakpoint').length === 0);
    await goToLine(16);
    stop = await command('bw-code-ide-run-to-cursor');
    check('Run to cursor then stops at the requested line', /Ln 16\b/.test(stop.text) && /reached/.test(stop.text), stop);
    await page.screenshot({path: join(artifacts, '02-run-to-cursor.png'), fullPage: true});

    // Editing the source invalidates the location; the toolbar says why.
    const editor = page.locator('.cm-content').first();
    await editor.press('End');
    await editor.pressSequentially(' ');
    await page.waitForFunction(() => document.querySelectorAll('.cm-bw-highlighted-line').length === 0);
    check('an edited source no longer shows the running location',
        /no longer holds the source/.test(await page.getByTestId('bw-code-ide-state').getAttribute('title')));
    await editor.press('Backspace');
    await page.waitForFunction(() => document.querySelectorAll('.cm-bw-highlighted-line').length === 1);
    check('restoring the exact compiled text restores the location', true);

    values = await inspect();
    const pcInCode = values.Registers?.pc;
    await openCodeDebugger(page);
    const panel = page.locator('[data-debug-panel]:visible').first();
    await panel.waitFor();
    check('the Debugger shows the same paused machine', await panel.getAttribute('data-debug-phase') === 'paused');
    const debuggerStop = panel.locator('[data-debug-source-stop]');
    await debuggerStop.waitFor();
    const codeStopId = await stopId();
    check('the Debugger names the same source line and stop as Code',
        /line 16\b/.test(await debuggerStop.innerText()) && await debuggerStop.getAttribute('data-stop-id') === codeStopId,
        {debuggerStop: await debuggerStop.innerText(), debuggerId: await debuggerStop.getAttribute('data-stop-id'), codeStopId});
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    values = await inspect();
    check('opening the Debugger does not move the program counter', values.Registers?.pc === pcInCode &&
        pcInCode !== pcAtBreak, {pcInCode, after: values.Registers?.pc, pcAtBreak});

    await page.getByTestId('bw-code-ide-stop').click();
    await phase('idle');
    await page.locator('.cm-bw-highlighted-line').waitFor({state: 'detached'});
    check('the local journey makes no hosted compiler request', hosted.length === 0, hosted);
    check('the SDCC toolchain came from the opt-in download path', toolchainServed.includes('sdcc.wasm'), toolchainServed);
    check('the production GUI has no uncaught JavaScript error', pageErrors.length === 0, pageErrors);
} catch (error) {
    checks.push({name: 'complete source-debug journey', passed: false, detail: error.stack || String(error)});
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
