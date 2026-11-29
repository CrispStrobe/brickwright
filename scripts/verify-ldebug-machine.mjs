// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {chromium} from 'playwright';

const [url, floppy, archive] = process.argv.slice(2);
const auto = floppy === '--download';
assert.ok(url && floppy && (auto || (archive)), 'Pass an app URL and --download or the FreeDOS boot media, ldebug ZIP.');
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
const page = await browser.newPage({viewport: {width: 1550, height: 980}, locale: 'en-US', serviceWorkers: 'block'});
page.setDefaultTimeout(90000);
const errors = [];
page.on('pageerror', error => errors.push(error.message));
page.on('crash', () => errors.push('Chromium page crashed.'));
await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
const dialog = page.getByTestId('bw-machine-manager');
const controller = page.getByTestId('bw-machine-console');
const canvas = controller.getByTestId('bw-machine-canvas');
const screenText = () => {
    const bytes = window.__benchTarget?.readMem('mem', 0xb8000, 4000);
    return bytes && Array.from({length: 25}, (_, row) => String.fromCharCode(
        ...Array.from({length: 80}, (_, col) => bytes[(row * 80 + col) * 2] || 32)).trimEnd()).join('\n');
};
const waitText = (expression, timeout = 20000) => page.waitForFunction(
    `(${expression}).test((${screenText})() || '')`, null, {timeout, polling: 250}
);
const command = async text => {
    await page.keyboard.type(text, {delay: 65});
    await page.keyboard.press('Enter');
};
try {
    await page.goto(url, {waitUntil: 'domcontentloaded'});
    await page.getByTestId('bw-file-menu-trigger').click();
    await page.getByRole('menuitem', {name: 'Machines…', exact: true}).click();
    await dialog.getByRole('searchbox', {name: 'Search firmware'}).fill('lDebug');
    const row = dialog.locator('[data-machine-media="ldebug-dos"]');
    const run = row.getByRole('button', {name: 'Run', exact: true});
    assert.equal(await run.isEnabled(), true);
    assert.equal(await row.locator('input[type="file"]').count(), 0);
    if (!auto) {
        await row.getByTestId('bw-mm-item-info').click();
        await row.getByTestId('bw-mm-freedos-guest-media').setInputFiles(floppy);
        await row.getByTestId('bw-mm-freedos-guest-package').setInputFiles(archive);
    }
    await run.click();
    await dialog.waitFor({state: 'hidden'});
    await canvas.waitFor();
    await waitText(/(?:^|\n)-\s*$/, 90000);
    await page.getByTestId('bw-machine-fullscreen').click();
    await canvas.click();
    await command('g 103');
    await waitText(/AX=002A[^\n]*\n[^\n]*IP=0103/i);
    await command('t');
    await waitText(/IP=0106/i);
    await command('g');
    await waitText(/^PATH: EQUAL$/m);
    await command('q');
    await waitText(/^A:\\>$/m);

    await command('ldebugu branch.com');
    await waitText(/(?:^|\n)-\s*$/);
    await command('g 103');
    await waitText(/IP=0103/i);
    await command('r ax 2b');
    await command('t');
    await waitText(/AX=002B[^\n]*\n[^\n]*IP=0106/i);
    await command('g');
    await waitText(/^PATH: DIFFERENT$/m);
    await command('q');
    await waitText(/^A:\\>$/m);
    await page.getByRole('button', {name: 'Exit full screen', exact: true}).click();
    assert.deepEqual(errors, []);
    console.log('lDebug hit the CMP breakpoint, single-stepped to JNZ, and produced both branches after editing AX. Q returned to FreeDOS.');
} catch (error) {
    console.error(errors, await dialog.getByTestId('bw-mm-status').allTextContents(), await page.evaluate(screenText));
    throw error;
} finally {
    await browser.close();
}
