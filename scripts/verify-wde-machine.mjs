// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {readXkimFatImage} from '../overlay/scratch-gui/src/lib/bw-machines/kim1-xkim-fat.js';
import {createWdeSampleDisk} from '../overlay/scratch-gui/src/lib/bw-machines/wde-dos.js';

const [url, floppy, archive] = process.argv.slice(2);
const auto = floppy === '--download';
assert.ok(url && floppy && (auto || (archive)), 'Pass an app URL and --download or the FreeDOS boot media, wde ZIP.');
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
const page = await browser.newPage({
    viewport: {width: 1550, height: 980}, locale: 'en-US', serviceWorkers: 'block', acceptDownloads: true
});
page.setDefaultTimeout(90000);
const errors = [];
page.on('pageerror', error => errors.push(error.message));
page.on('crash', () => errors.push('Chromium page crashed.'));
await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
const dialog = page.getByTestId('bw-machine-manager');
const controller = page.getByTestId('bw-machine-console');
const canvas = controller.getByTestId('bw-machine-canvas');
const openMachines = async query => {
    await page.getByTestId('bw-file-menu-trigger').click();
    await page.getByRole('menuitem', {name: 'Machines…', exact: true}).click();
    await dialog.getByRole('searchbox', {name: 'Search firmware'}).fill(query);
};
const screenText = () => {
    const bytes = window.__benchTarget?.readMem('mem', 0xb8000, 8000);
    return bytes && Array.from({length: 50}, (_, row) => String.fromCharCode(
        ...Array.from({length: 80}, (_, col) => bytes[(row * 80 + col) * 2] || 32)).trimEnd()).join('\n');
};
const waitText = expression => page.waitForFunction(
    `(${expression}).test((${screenText})() || '')`, null, {polling: 250, timeout: 30000}
);
const press = key => page.keyboard.press(key, {delay: 65});
const findSample = bytes => readXkimFatImage(bytes).find(file => file.name === 'SAMPLE.TXT');
const openSample = async () => {
    await press('Control+Home');
    await waitText(/BRICKWRT/);
    await press('PageDown');
    await press('PageDown');
    await press('PageDown');
    await waitText(/SAMPLE/);
    await press('Enter');
    await waitText(/[BC]RICKWRIGHT FAT/);
};

try {
    await page.goto(url, {waitUntil: 'domcontentloaded'});
    await openMachines('WDe');
    const row = dialog.locator('[data-machine-media="wde-dos"]').filter({visible: true});
    const run = row.getByRole('button', {name: 'Run', exact: true});
    assert.equal(await run.isEnabled(), true);
    assert.equal(await row.locator('input[type="file"]').count(), 0);
    if (!auto) {
        await row.getByTestId('bw-mm-item-info').click();
        await row.getByTestId('bw-mm-freedos-guest-media').setInputFiles(floppy);
        await row.getByTestId('bw-mm-freedos-guest-package').setInputFiles(archive);
    }
    const downloads = auto && Promise.all([
        page.waitForResponse(/\/freedos-1200[.]img$/),
        page.waitForResponse(/\/tools\/wde-dos[.]zip$/)
    ]);
    await run.click();
    if (downloads) assert.ok((await downloads).every(response => response.ok()), 'The pinned WDe media downloaded.');
    await dialog.waitFor({state: 'hidden'});
    await canvas.waitFor();
    await waitText(/BRICKWRT/);
    await waitText(/F7-Save/);
    const menuRow = (await page.evaluate(screenText)).split('\n').findIndex(line => line.includes('F7-Save'));
    assert.ok(menuRow >= 42);

    const frame = await page.evaluate(row => {
        const {width, height, rgba} = window.__benchTarget.video();
        const menuPixels = rgba.subarray(row * 8 * width * 4, (row + 1) * 8 * width * 4);
        const colours = new Set();
        for (let i = 0; i < menuPixels.length; i += 4) {
            colours.add((menuPixels[i] << 16) | (menuPixels[i + 1] << 8) | menuPixels[i + 2]);
        }
        return {height, menuColours: colours.size};
    }, menuRow);
    assert.ok(frame.height >= (menuRow + 1) * 8 && frame.height <= 50 * 8);
    await page.waitForFunction(height => document.querySelector('[data-testid="bw-machine-canvas"]')?.height === height,
        frame.height);
    assert.ok(frame.menuColours > 1, 'Controller must paint the bottom menu');
    await page.getByTestId('bw-machine-fullscreen').click();
    await canvas.click();
    await openSample();
    await waitText(/BRICKWRIGHT FAT/);
    await press('Tab');
    await press('Shift+c');
    await waitText(/CRICKWRIGHT FAT/);
    await press('F7');
    await waitText(/Finished Writing to Disk/);
    await press('Enter');
    await waitText(/F7-Save/);
    await press('Escape');
    await waitText(/Quit/);
    await press('y');
    await waitText(/^A:\\>$/m);

    const exported = page.waitForEvent('download');
    await controller.getByRole('button', {name: 'Save image', exact: true}).click();
    const download = await exported;
    const bytes = await readFile(await download.path());
    assert.equal(bytes.length, 1200 * 1024);
    const nested = readXkimFatImage(bytes).find(file => file.name === 'LAB.IMG');
    assert.ok(nested);
    const decode = new TextDecoder();
    assert.equal(decode.decode(findSample(nested.bytes).bytes), 'CRICKWRIGHT FAT LAB\r\n');
    assert.equal(decode.decode(findSample(createWdeSampleDisk()).bytes), 'BRICKWRIGHT FAT LAB\r\n');

    await page.getByRole('button', {name: 'Exit full screen', exact: true}).click();
    await openMachines('FreeDOS VGA');
    await dialog.getByTestId('bw-mm-free386-floppy').setInputFiles({
        name: download.suggestedFilename(), mimeType: 'application/octet-stream', buffer: bytes
    });
    await page.evaluate(() => { window.__wdePriorTarget = window.__benchTarget; });
    await dialog.getByTestId('bw-mm-free386-run').click();
    await dialog.waitFor({state: 'hidden'});
    await page.waitForFunction(() => window.__benchTarget && window.__benchTarget !== window.__wdePriorTarget);
    await waitText(/BRICKWRT/);
    await canvas.click();
    await openSample();
    await waitText(/CRICKWRIGHT FAT/);
    assert.deepEqual(errors, []);
    console.log(`WDe showed ${frame.height / 8} text rows in Controller and reopened the edited sample after booting the exported floppy.`);
} catch (error) {
    console.error(errors, await dialog.getByTestId('bw-mm-status').allTextContents(), await page.evaluate(screenText));
    throw error;
} finally {
    await browser.close();
}
