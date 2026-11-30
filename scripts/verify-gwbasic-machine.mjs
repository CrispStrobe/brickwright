// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {readDosFloppyFiles} from '../overlay/scratch-gui/src/lib/bw-machines/kim1-xkim-fat.js';

const [url, manifest] = process.argv.slice(2);
assert.ok(url, 'Pass the Brickwright URL and optionally a GW-BASIC manifest URL.');
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
try {
    const page = await browser.newPage({viewport: {width: 1500, height: 990}, locale: 'en-US', serviceWorkers: 'block'});
    page.setDefaultTimeout(30000);
    await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('crash', () => errors.push('Chromium page crashed'));
    await page.goto(url, {waitUntil: 'domcontentloaded'});
    await page.getByTestId('bw-file-menu-trigger').click();
    await page.getByText('Machines…', {exact: true}).click();
    const manager = page.getByTestId('bw-machine-manager');
    if (manifest) {
        await manager.getByTestId('bw-mm-import-text').fill(manifest);
        await manager.getByTestId('bw-mm-import').click();
        const row = manager.getByTestId('bw-mm-row').filter({hasText: 'GW-BASIC (FreeDOS XT)'});
        await row.getByTestId('bw-mm-run').click();
    } else {
        await manager.getByRole('combobox', {name: 'Machine type'}).selectOption('i8086');
        const row = manager.locator('[data-machine-media="gwbasic-dos"]');
        await row.getByRole('button', {name: 'Run', exact: true}).click();
    }
    const canvas = page.getByTestId('bw-machine-canvas');
    await canvas.waitFor();
    const text = () => {
        const bytes = window.__benchTarget?.readMem?.('mem', 0xb8000, 4000);
        return bytes && Array.from({length: 2000}, (_, index) => String.fromCharCode(bytes[index * 2] || 32)).join('');
    };
    const waitForScreen = (pattern, timeout = 25000) => page.waitForFunction(
        `(() => (${pattern}).test((${text})() || ''))()`, null, {timeout, polling: 400}
    );
    await waitForScreen(/GW-BASIC RESULT +91/, 90000);
    await canvas.click();
    await page.keyboard.type('20 for i=1 to 7', {delay: 75});
    await page.keyboard.press('Enter');
    await waitForScreen(/20 for i=1 to 7/i);
    await page.keyboard.type('run', {delay: 100});
    await page.keyboard.press('Enter');
    await waitForScreen(/GW-BASIC RESULT +140/);
    const [download] = await Promise.all([
        page.waitForEvent('download'), page.getByRole('button', {name: 'Save image', exact: true}).click()
    ]);
    const saved = readDosFloppyFiles(await readFile(await download.path())).find(file => file.name === 'RESULT.TXT');
    assert.ok(saved);
    assert.equal(new TextDecoder().decode(saved.bytes).split('\x1a')[0].trim(), '140');
    assert.deepEqual(errors, []);
    console.log('GW-BASIC accepted the Controller keyboard edit and exported RESULT.TXT containing 140.');
} finally {
    await browser.close();
}
