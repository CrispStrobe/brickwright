// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {readXkimFatImage} from '../overlay/scratch-gui/src/lib/bw-machines/kim1-xkim-fat.js';

const [url, archive] = process.argv.slice(2);
assert.ok(url && archive, 'Pass the production app URL and --hosted or the official MikeOS 4.7 ZIP.');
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
const waitText = text => page.waitForFunction(
    `(() => (${screenText})()?.includes(${JSON.stringify(text)}))()`, null, {polling: 250}
);
try {
    await page.goto(url, {waitUntil: 'domcontentloaded'});
    await page.getByTestId('bw-file-menu-trigger').click();
    await page.getByRole('menuitem', {name: 'Machines…', exact: true}).click();
    await dialog.getByRole('searchbox', {name: 'Search firmware'}).fill('MikeOS');
    const row = dialog.locator('[data-machine-media="mikeos-4.7"]');
    const run = row.getByRole('button', {name: 'Run', exact: true});
    if (archive === '--hosted') {
        assert.equal(await run.isEnabled(), true);
        const [response] = await Promise.all([
            page.waitForResponse(/\/mikeos-at\/mikeos-4[.]7-minimal[.]flp$/), run.click()
        ]);
        assert.ok(response.ok(), 'Pinned MikeOS download failed');
    } else {
        await row.getByTestId('bw-mm-local-floppy').setInputFiles(archive);
        await run.click();
    }
    await dialog.waitFor({state: 'hidden'});
    await waitText('Thanks for trying out MikeOS!');
    await page.getByTestId('bw-machine-fullscreen').click();
    await canvas.click();
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Enter');
    await page.waitForFunction(`/(^|\\n)>($|\\n)/.test((${screenText})() || '')`);
    await page.keyboard.type('size lines.bin', {delay: 80});
    await page.keyboard.press('Enter');
    await waitText('Size (in bytes) is: 179');
    await page.keyboard.type('lines', {delay: 80});
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => {
        const video = window.__benchTarget?.video();
        if (video?.width !== 320 || video.height !== 200) return false;
        const node = document.querySelector('[data-testid="bw-machine-canvas"]');
        return node?.width === 320 && node.height === 200 && node.getContext('2d')
            .getImageData(0, 0, 320, 200).data.some((value, index) => index % 4 !== 3 && value > 50);
    });
    await page.keyboard.press('Escape');
    await waitText('Thanks for trying out MikeOS!');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Enter');
    await page.waitForFunction(`/(^|\\n)>($|\\n)/.test((${screenText})() || '')`);
    await page.keyboard.type('copy lines.bin saved.bin', {delay: 80});
    await page.keyboard.press('Enter');
    await waitText('File copied successfully');
    await page.getByRole('button', {name: 'Exit full screen', exact: true}).click();
    const downloading = page.waitForEvent('download');
    await controller.getByRole('button', {name: 'Save image', exact: true}).click();
    const bytes = await readFile(await (await downloading).path());
    assert.equal(bytes.length, 1440 * 1024);
    const files = new Map(readXkimFatImage(bytes).map(file => [file.name, file.bytes]));
    assert.equal(files.get('LINES.BIN')?.length, 179);
    assert.deepEqual(files.get('SAVED.BIN'), files.get('LINES.BIN'));
    assert.deepEqual(errors, []);
    console.log('MikeOS booted from verified media, read LINES.BIN metadata, ran the VGA demo, rebooted with Esc and preserved a copied file on the exported 1.44 MB floppy.');
} catch (error) {
    console.error(errors, await dialog.getByTestId('bw-mm-status').allTextContents(), await page.evaluate(screenText));
    throw error;
} finally {
    await browser.close();
}
