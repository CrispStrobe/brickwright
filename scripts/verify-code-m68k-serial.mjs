// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {m68kSerialDemo} from '../overlay/scratch-gui/src/lib/bw-machines/m68k-terminal.js';
import {typeIntoEditor} from './lib/type-into-editor.mjs';

const url = process.argv[2];
assert.ok(url, 'Pass the assembled Brickwright URL.');
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
try {
    const page = await browser.newPage({viewport: {width: 1650, height: 1050}, locale: 'en-US', serviceWorkers: 'block'});
    await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(url, {waitUntil: 'domcontentloaded'});
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    const draft = 'WHEN flag clicked:\n  say "Keep this draft"';
    await typeIntoEditor(page, draft);
    const openBench = () => page.getByTestId('bw-device-select').selectOption('m68k-serial');
    const terminal = page.getByTestId('bw-machine-terminal');
    const serial = terminal.locator('.xterm-rows');
    await openBench();
    const localRom = page.getByTestId('bw-mm-m68k-rom');
    await localRom.setInputFiles({name: 'invalid.rom', mimeType: 'application/octet-stream', buffer: Buffer.alloc(7)});
    await page.getByTestId('bw-mm-status').getByText(/must contain reset vectors/).waitFor();
    await page.getByTestId('bw-mm-m68k-run').click();
    await serial.getByText('68000 ready', {exact: false}).waitFor();
    await terminal.locator('.xterm-helper-textarea').pressSequentially('UART42');
    await serial.getByText('UART42', {exact: false}).waitFor();
    await page.getByTestId('bw-machine-terminal-reset').click();
    await page.waitForFunction(() => (document.querySelector('.xterm-rows')?.textContent.match(/68000 ready/g) || []).length === 2);
    await page.getByTestId('bw-return-to-code').click();
    assert.equal((await page.getByTestId('bw-code-editor').locator('.cm-content').innerText()).trim(), draft);
    await page.locator('[class*="stop-all_stop-all"]:visible').first().click();
    await terminal.waitFor({state: 'detached'});

    await openBench();
    await localRom.setInputFiles({name: 'local.rom', mimeType: 'application/octet-stream', buffer: Buffer.from(m68kSerialDemo())});
    await serial.getByText('68000 ready', {exact: false}).waitFor();
    await terminal.locator('.xterm-helper-textarea').pressSequentially('LOCAL');
    await serial.getByText('LOCAL', {exact: false}).waitFor();
    assert.deepEqual(errors, []);
    console.log('68000 picker, ROM validation, demo and local ROM UART, Reset, Stop, and return to the Code draft passed.');
} finally {
    await browser.close();
}
