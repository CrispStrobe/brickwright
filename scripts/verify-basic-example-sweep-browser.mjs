#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
// Browser acceptance for the BASIC example-sweep fixes in a production build
// served WITHOUT cross-origin isolation (like the hosted app), with only the
// SDL viewer document isolated (vercel.json):
// - BBC BASIC (Z80) runs a BBC screen program past MODE and takes typed keys;
// - 6502 BASIC refuses BBC BASIC source with a named construct;
// - CrispBASIC · SDL (Controller) opens its own isolated window;
// - CrispBASIC CPC accepts an unnumbered listing.
//
//   node scripts/verify-basic-example-sweep-browser.mjs <build-dir> <program.bas>
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {extname, join, normalize, resolve} from 'node:path';
import {chromium} from 'playwright-core';
import {selectCodeLanguage} from './lib-code-actions.mjs';

const build = resolve(process.argv[2] || 'packages/scratch-gui/build');
const program = await readFile(resolve(process.argv[3]), 'latin1');
const TYPES = {'.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json',
    '.wasm': 'application/wasm', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png'};
const server = createServer(async (request, response) => {
    let path = decodeURIComponent(new URL(request.url, 'http://x').pathname);
    if (path.endsWith('/')) path += 'index.html';
    const file = normalize(join(build, path));
    const headers = path === '/static/crispbasic-sdl/viewer.html' ?
        {'Cross-Origin-Opener-Policy': 'same-origin', 'Cross-Origin-Embedder-Policy': 'require-corp'} : {};
    try {
        if (!file.startsWith(build)) throw new Error('outside');
        const body = await readFile(file);
        response.writeHead(200, {...headers, 'Content-Type': TYPES[extname(file)] || 'application/octet-stream'});
        response.end(body);
    } catch {
        response.writeHead(404); response.end();
    }
});
await new Promise(done => server.listen(0, '127.0.0.1', done));
const url = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
const page = await browser.newPage({viewport: {width: 1440, height: 960}});
const failures = [];
const pageErrors = [];
page.on('pageerror', error => pageErrors.push(error.message));
page.on('dialog', dialog => dialog.accept());
const check = (condition, message, detail = '') => {
    console.log(`${condition ? 'ok  ' : 'FAIL'} ${message}${detail ? ` — ${String(detail).replace(/\s+/g, ' ').slice(0, 220)}` : ''}`);
    if (!condition) failures.push(message);
};

const profile = () => page.getByRole('combobox', {name: /Profile/i});
async function machine (id) {
    const select = page.getByTestId('bw-device-select');
    await select.selectOption(id);
    await page.waitForFunction(value => document.querySelector('[data-testid=bw-device-select]')?.value === value, id);
    await selectCodeLanguage(page, '📺 BAS');
    await profile().waitFor({timeout: 30000});
}
async function choose (value) {
    if (await profile().locator(`option[value="${value}"]`).count() === 0 ||
        await profile().locator(`option[value="${value}"]`).isDisabled()) {
        await profile().selectOption('__all_profiles__');
    }
    await profile().selectOption(value);
    await page.waitForTimeout(500);
}
async function setSource (text) {
    const editor = page.locator('.cm-content:visible').first();
    await editor.click();
    await page.keyboard.press(process.platform === 'darwin' ? 'Meta+a' : 'Control+a');
    await page.keyboard.insertText(text);
}
const run = () => page.getByTestId('bw-basic-run').click();
const statusText = () => page.locator('body').innerText();

try {
    await page.addInitScript(() => { localStorage.setItem('bw-starter-v1-complete', '1'); });
    await page.goto(url, {waitUntil: 'domcontentloaded', timeout: 90000});
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    await selectCodeLanguage(page, '📺 BAS');
    await profile().waitFor({timeout: 30000});
    check(await page.evaluate(() => !crossOriginIsolated), 'the app document is not cross-origin isolated');

    // BBC BASIC (Z80) on the Z80 bench: past MODE, keys reach INKEY$, Q ends the run.
    await machine('z80');
    await choose('bbc');
    await setSource(program);
    await run();
    const keys = page.getByTestId('bw-basic-keys');
    await keys.waitFor({timeout: 60000});
    await page.waitForTimeout(3000);
    const text = await statusText();
    check(!/Sorry at line/.test(text), 'BBC BASIC (Z80) runs past MODE/COLOUR/OFF', text.match(/Sorry[^\n]*/)?.[0]);
    check(await page.getByTestId('bw-vdu-terminal').isVisible(), 'the bench VDU terminal shows the program');
    await keys.click();
    await page.keyboard.press('d');
    await page.keyboard.press('q');
    await keys.waitFor({state: 'detached', timeout: 30000}).then(() => check(true, 'Q typed into the key field ends the program'),
        error => check(false, 'Q typed into the key field ends the program', error.message));
    await page.screenshot({path: 'artifacts/basic-example-sweep/bbc-z80.png'}).catch(() => {});

    // 6502 BASIC on the Eater 6502: dialect refusal.
    await machine('eater6502');
    await choose('ms');
    await setSource(program);
    await run();
    const diagnostic = page.getByTestId('bw-crispbasic-diagnostic');
    await diagnostic.waitFor({timeout: 15000}).catch(() => {});
    const refusal = await diagnostic.innerText().catch(() => '');
    check(/uses PROC call, which is BBC BASIC/.test(refusal), '6502 BASIC refuses BBC BASIC with a named construct', refusal);

    // SDL: an isolated window on a non-isolated host.
    await machine('');
    await choose('crispbasic-sdl');
    await setSource(program);
    const popupPromise = page.context().waitForEvent('page', {timeout: 20000});
    await run();
    const popup = await popupPromise.catch(() => null);
    check(Boolean(popup), 'CrispBASIC · SDL opens its own window');
    if (popup) {
        await popup.waitForLoadState();
        await popup.waitForTimeout(4000);
        check(await popup.evaluate(() => crossOriginIsolated), 'the SDL window is cross-origin isolated');
        const frame = popup.frames().find(candidate => candidate !== popup.mainFrame());
        await frame?.click('#start');
        await popup.waitForTimeout(4000);
        const state = await frame?.evaluate(() => crispbasicSDL.status);
        check(state === 'running', 'the full SDL interpreter runs the program', state);
        await popup.screenshot({path: 'artifacts/basic-example-sweep/sdl-window.png'}).catch(() => {});
        await frame?.evaluate(() => crispbasicSDL.writeInput('q'));
        await popup.waitForTimeout(2000);
        const after = await frame?.evaluate(() => crispbasicSDL.status).catch(() => 'closed');
        check(after === 'completed' || after === 'closed', 'Q ends the SDL run', after);
    }

    // CrispBASIC CPC: an unnumbered listing is numbered, not refused.
    await choose('crispbasic-cpc');
    await setSource(program);
    await run();
    await page.waitForTimeout(8000);
    const cpc = await statusText();
    check(!/Every line needs a line number/.test(cpc), 'CrispBASIC CPC accepts an unnumbered listing');
} catch (error) {
    check(false, 'browser journey completes', error.stack);
    await page.screenshot({path: 'artifacts/basic-example-sweep/failure.png'}).catch(() => {});
} finally {
    await browser.close();
    server.close();
}
check(pageErrors.length === 0, 'no page errors', pageErrors.join(' | '));
process.exit(failures.length ? 1 : 0);
