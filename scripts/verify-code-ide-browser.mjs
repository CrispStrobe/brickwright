#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
// Production GUI proof: authored Code -> local assembler -> the same running
// machine in the IDE. No private React/VM state and no hosted compiler needed.
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {dirname, extname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
import {selectCodeLanguage} from './lib-code-actions.mjs';
import {typeIntoEditor} from './lib/type-into-editor.mjs';
import {codeEditorCommand, codeEditorCommandEnabled, openCodeDebugger} from './lib/code-ide-browser.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const build = join(root, 'packages/scratch-gui/build');
const artifacts = resolve(process.env.BW_CODE_IDE_ARTIFACTS || join(root, 'artifacts/code-ide-browser'));
const mime = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
    '.wasm': 'application/wasm', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff': 'font/woff', '.woff2': 'font/woff2'};
let server, browser, page;
let url = process.argv[2] || process.env.PROOF_URL;
const checks = [];
const pageErrors = [];
const hosted = [];
const qualifications = ['This journey runs the real 8086 machine with its local JavaScript assembler. It does not qualify the CrispBASIC interpreter or its WASM runtime.'];
const check = (name, value, detail) => {
    checks.push({name, passed: Boolean(value), ...(detail === undefined ? {} : {detail})});
    console.log(`${value ? 'PASS' : 'FAIL'} ${name}`);
    assert.ok(value, `${name}${detail === undefined ? '' : `: ${JSON.stringify(detail)}`}`);
};
const phase = value => page.waitForFunction(expected => document.querySelector('[data-testid="bw-code-ide"]')
    ?.getAttribute('data-debug-phase') === expected, value);
const source = () => page.getByTestId('bw-code-editor').locator('.cm-content').first();
const inspection = () => page.getByTestId('bw-code-ide-inspection');
const readRegisters = () => inspection().locator('table').first().locator('tbody tr').evaluateAll(rows =>
    Object.fromEntries(rows.map(row => [row.querySelector('th')?.textContent?.toLowerCase(),
        row.querySelector('td')?.textContent])));

await mkdir(artifacts, {recursive: true});
try {
    if (!url) {
        await readFile(join(build, 'index.html'));
        server = createServer(async (req, res) => {
            try {
                const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
                const file = resolve(build, `.${pathname.endsWith('/') ? `${pathname}index.html` : pathname}`);
                if (!file.startsWith(`${build}/`)) throw new Error('path outside build');
                const content = await readFile(file);
                res.writeHead(200, {'content-type': mime[extname(file)] || 'application/octet-stream'});
                res.end(content);
            } catch { res.writeHead(404); res.end('not found'); }
        });
        await new Promise((done, reject) => server.once('error', reject).listen(0, '127.0.0.1', done));
        url = `http://127.0.0.1:${server.address().port}/`;
    }
    browser = await chromium.launch({headless: true,
        executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
        args: ['--disable-dev-shm-usage']});
    page = await browser.newPage({viewport: {width: 1440, height: 1000}, locale: 'en-US', serviceWorkers: 'block'});
    page.setDefaultTimeout(30000);
    page.on('pageerror', error => pageErrors.push(error.stack || error.message));
    page.on('dialog', dialog => dialog.accept());
    await page.route('https://stc-compiler.vercel.app/**', route => {
        hosted.push(route.request().url());
        return route.abort('blockedbyclient');
    });
    await page.addInitScript(() => {
        localStorage.clear();
        sessionStorage.clear();
        localStorage.setItem('bw-starter-v1-complete', '1');
        localStorage.setItem('bw-right-pane-hidden', '0');
        localStorage.setItem('bw-debug-dock', 'right');
    });
    const navigation = await page.goto(url, {waitUntil: 'domcontentloaded', timeout: 90000});
    assert.ok(navigation?.ok(), `production frontend returned HTTP ${navigation?.status()}`);
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    await page.getByTestId('bw-code-ide-edit').waitFor();
    // Code's stepper lives in the Debugger pane; the top bar holds the editor tools.
    await openCodeDebugger(page);
    const ide = page.getByTestId('bw-code-ide');
    await page.getByTestId('bw-device-select').selectOption('i8086');
    await selectCodeLanguage(page, '🔩 ASM');
    const program = '; IDE_FIND_ME\norg 100h\nmov ax, 0\nmain_loop:\n  inc ax\n  call tick\n  jmp main_loop\ntick:\n  inc bx\n  ret';
    await typeIntoEditor(page, program);
    check('editor commands appear beside authored Code', await codeEditorCommandEnabled(page, 'find'));

    await codeEditorCommand(page, 'find');
    const search = page.locator('.cm-search');
    const find = search.locator('input[name="search"]');
    await find.waitFor();
    check('Find keeps focus in its search input', await find.evaluate(element => element === document.activeElement));
    await find.fill('');
    await find.pressSequentially('IDE_FIND_ME');
    await find.press('Enter');
    await page.getByTestId('bw-code-ide-cursor').filter({hasText: /· 11$/}).waitFor();
    await search.locator('button[name="close"]').click();
    await codeEditorCommand(page, 'replace');
    await search.locator('input[name="replace"]').fill('IDE_REPLACED');
    await search.locator('input[name="replace"]').press('Tab');
    await search.locator('button[name="replaceAll"]').click();
    await page.waitForFunction(() => document.querySelector('.cm-content')?.textContent.includes('IDE_REPLACED'));
    check('Replace changes the authored document', !(await source().innerText()).includes('IDE_FIND_ME'));
    await search.locator('button[name="close"]').click();
    await codeEditorCommand(page, 'goto');
    const line = page.locator('.cm-panel input[name="line"]');
    await line.fill('5');
    await line.press('Enter');
    await page.getByTestId('bw-code-ide-cursor').filter({hasText: /^L5 C1$/}).waitFor();
    check('Go to line updates the visible source cursor', true);

    await page.getByTestId('bw-asm-assemble').click();
    await phase('running');
    check('the actual Code-built machine attaches without a manual claim',
        await ide.getAttribute('data-debug-connected') === 'true' &&
        await page.getByTestId('bw-code-ide-attach').count() === 0);
    await page.evaluate(() => { window.__codeIdeProofImage = window.__bwPendingMedia?.detail; });
    await page.getByTestId('bw-code-ide-pause').click();
    await phase('paused');
    check('Pause controls the existing machine from Code', await page.getByTestId('bw-code-ide-continue').isEnabled());
    check('machine instructions do not invent an authored source location',
        await page.locator('.cm-bw-highlighted-line').count() === 0);

    const granularity = page.getByTestId('bw-code-ide-step-kind');
    if (await granularity.count()) await granularity.selectOption('insn');
    await page.getByTestId('bw-code-ide-inspect').click();
    await inspection().waitFor();
    const before = await readRegisters();
    check('Inspect shows real paused CPU registers', Object.keys(before).length > 2, before);
    const pc = Object.hasOwn(before, 'ip') ? 'ip' : 'pc';
    assert.ok(before[pc], 'the paused register view must expose the program counter');
    await page.getByTestId('bw-code-ide-step').click();
    await phase('paused');
    await page.getByTestId('bw-code-ide-inspect').click();
    const after = await readRegisters();
    check('instruction stepping advances the same machine and returns paused', after[pc] !== before[pc], {before, after});
    check('stepping does not build a replacement program',
        await page.evaluate(() => window.__bwPendingMedia?.detail === window.__codeIdeProofImage));

    // The test program contains one near CALL (E8 rel16). Read the emitted
    // public image to locate it; the test does not guess the runtime load base.
    const callIp = await page.evaluate(() => 0x100 + window.__bwPendingMedia.detail.rom.indexOf(0xe8));
    assert.ok(callIp >= 0x100, 'the authored loop must contain a real CALL');
    const number = value => Number.parseInt(value, 10);
    const inspectAfter = async command => {
        await page.getByTestId(`bw-code-ide-${command}`).click();
        await phase('paused');
        await page.getByTestId('bw-code-ide-inspect').click();
        return readRegisters();
    };
    const reachCall = async current => {
        for (let count = 0; number(current.ip) !== callIp && count < 8; count++) {
            current = await inspectAfter('step');
        }
        assert.equal(number(current.ip), callIp, 'the instruction stepper must reach this loop CALL');
        return current;
    };
    const atCall = await reachCall(after);
    const over = await inspectAfter('over');
    check('Step over runs the real CALL and returns through its scheduler',
        number(over.ip) === callIp + 3 && over.sp === atCall.sp &&
        number(over.bx) === ((number(atCall.bx) + 1) & 0xffff), {atCall, over});
    const nextCall = await reachCall(over);
    const insideCall = await inspectAfter('step');
    assert.equal(number(insideCall.sp), number(nextCall.sp) - 2, 'instruction step enters the subroutine');
    const out = await inspectAfter('out');
    check('Step out completes the active subroutine and restores its caller',
        number(out.ip) === callIp + 3 && out.sp === nextCall.sp &&
        number(out.bx) === ((number(insideCall.bx) + 1) & 0xffff), {insideCall, out});
    await page.screenshot({path: join(artifacts, '01-paused-machine.png'), fullPage: true});

    await openCodeDebugger(page);
    const panel = page.locator('[data-debug-panel]:visible').first();
    await panel.waitFor();
    check('Open debugger shows the same paused execution owner', await panel.getAttribute('data-debug-phase') === 'paused' &&
        await page.evaluate(() => window.__bwPendingMedia?.detail === window.__codeIdeProofImage));
    await page.getByTestId('bw-code-ide-inspect').click();
    const afterOpening = await readRegisters();
    check('opening the debugger does not advance or reset the program counter',
        afterOpening.ip === out.ip && afterOpening.sp === out.sp && afterOpening.cycles === out.cycles,
        {before: out, after: afterOpening});
    await panel.locator('[data-debug-run]').click();
    await phase('running');
    await panel.getByRole('button', {name: 'Pause', exact: true}).click();
    await phase('paused');
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    check('debugger Continue and Pause publish back into Code',
        await page.getByTestId('bw-code-ide-continue').isEnabled() &&
        await page.evaluate(() => window.__bwPendingMedia?.detail === window.__codeIdeProofImage));

    await page.getByTestId('bw-code-ide-continue').click();
    await phase('running');
    check('Continue clears obsolete paused inspection', await inspection().count() === 0);
    await source().click();
    await page.keyboard.press('F5');
    await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
    check('F5 while running does not assemble or replace the active Code machine',
        await page.evaluate(() => window.__bwPendingMedia?.detail === window.__codeIdeProofImage));
    await page.getByTestId('bw-code-ide-stop').click();
    await phase('idle');
    check('Stop returns to idle and removes execution commands',
        await page.getByTestId('bw-code-ide-step').isDisabled() &&
        await page.getByTestId('bw-code-ide-continue').isDisabled() &&
        await page.getByTestId('bw-code-ide-stop').isDisabled());

    await page.getByTestId('bw-asm-assemble').click();
    await phase('running');
    check('rerunning the same authored source after Stop attaches a fresh machine',
        await page.getByTestId('bw-code-ide-attach').count() === 0 &&
        await page.evaluate(() => window.__bwPendingMedia?.detail !== window.__codeIdeProofImage));
    await page.getByTestId('bw-code-ide-stop').click();
    await phase('idle');

    // Routes and compiler targets are in the Code info popover.
    await page.getByTestId('bw-code-info').click();
    await page.getByTestId('bw-code-ide-targets').locator(':scope > summary').click();
    check('platform and run-route capability information is available in Code',
        await page.getByTestId('bw-code-ide-targets').locator('tr[data-route-id]').count() > 0);
    await page.keyboard.press('Escape');
    for (const width of [1440, 940, 768]) {
        await page.setViewportSize({width, height: 1000});
        // Every control in the Code top bar's trailing group must be on screen;
        // what does not fit moves into ⋯ instead of scrolling out of reach.
        const layout = await page.getByTestId('bw-code-actions-trigger').evaluate(trigger => {
            const row = trigger.closest('[data-testid="bw-lang-row"]') || trigger.parentElement;
            const offscreen = [...row.querySelectorAll('button, select')].filter(control => {
                const rect = control.getBoundingClientRect();
                return rect.width && control.closest('[data-bw-scroll-row-end]') &&
                    (rect.left < -1 || rect.right > innerWidth + 1);
            }).map(control => control.getAttribute('aria-label') || control.dataset.testid);
            const own = trigger.getBoundingClientRect();
            return {trigger: {left: own.left, right: own.right}, viewport: innerWidth, offscreen};
        });
        const inBar = await page.getByTestId('bw-code-ide-find').isVisible().catch(() => false);
        const reachable = inBar || await codeEditorCommandEnabled(page, 'find');
        check(`Code top bar controls stay reachable at ${width}px`, layout.offscreen.length === 0 &&
            layout.trigger.right <= layout.viewport + 1 && reachable, {...layout, findInBar: inBar});
    }
    await page.setViewportSize({width: 768, height: 1000});
    check('a narrow bar keeps the cursor and offers the editor commands in the ⋯ menu',
        !await page.getByTestId('bw-code-ide-find').isVisible().catch(() => false) &&
        await page.getByTestId('bw-code-ide-cursor').isVisible() && await codeEditorCommandEnabled(page, 'find'));
    await page.screenshot({path: join(artifacts, '02-narrow-code.png'), fullPage: true});
    check('local machine journey makes no hosted compiler request', hosted.length === 0, hosted);
    check('production GUI has no uncaught JavaScript error', pageErrors.length === 0, pageErrors);
} catch (error) {
    checks.push({name: 'complete Code IDE journey', passed: false, detail: error.stack || String(error)});
    console.error(error);
    if (page) {
        await page.screenshot({path: join(artifacts, 'failure.png'), fullPage: true}).catch(() => {});
        await writeFile(join(artifacts, 'failure.txt'), await page.locator('body').innerText().catch(() => '')).catch(() => {});
    }
    process.exitCode = 1;
} finally {
    await writeFile(join(artifacts, 'report.json'), `${JSON.stringify({url, browser: browser?.version(), checks, pageErrors, hosted, qualifications}, null, 2)}\n`);
    await browser?.close();
    if (server) await new Promise(done => server.close(done));
}
