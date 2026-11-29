// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {readDosFloppyFiles} from '../overlay/scratch-gui/src/lib/bw-machines/kim1-xkim-fat.js';

const [url, floppy, archive, extender] = process.argv.slice(2);
const auto = floppy === '--download';
assert.ok(url && floppy && (auto || (archive && extender)), 'Pass an app URL and --download or the FreeDOS boot media, gifsicle ZIP and CWSDPMI ZIP.');
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
const page = await browser.newPage({viewport: {width: 1550, height: 980}, locale: 'en-US', serviceWorkers: 'block'});
page.setDefaultTimeout(120000);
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
const waitText = expression => page.waitForFunction(
    `(${expression}).test((${screenText})() || '')`, null, {polling: 500, timeout: 480000}
);

try {
    await page.goto(url, {waitUntil: 'domcontentloaded'});
    await page.getByTestId('bw-file-menu-trigger').click();
    await page.getByRole('menuitem', {name: 'Machines…', exact: true}).click();
    await dialog.getByRole('searchbox', {name: 'Search firmware'}).fill('gifsicle');
    const row = dialog.locator('[data-machine-media="gifsicle-dos"]');
    const run = row.getByRole('button', {name: 'Run', exact: true});
    assert.equal(await run.isEnabled(), true);
    assert.equal(await row.locator('input[type="file"]').count(), 0);
    if (!auto) {
        await row.getByTestId('bw-mm-item-info').click();
        await row.getByTestId('bw-mm-freedos-guest-media').setInputFiles(floppy);
        await row.getByTestId('bw-mm-freedos-guest-package').setInputFiles(archive);
        await row.getByTestId('bw-mm-cwsdpmi-package').setInputFiles(extender);
    }
    await run.click();
    await dialog.waitFor({state: 'hidden'});
    await canvas.waitFor();
    await waitText(/^Building DEMO\.GIF\.\.\.$/m);
    await waitText(/^DEMO\.GIF ready$/m);
    await canvas.click();
    await page.keyboard.type('dir demo.gif', {delay: 65});
    await page.keyboard.press('Enter');
    await waitText(/^DEMO\s+GIF\s+\d+/m);

    const exported = page.waitForEvent('download');
    await controller.getByRole('button', {name: 'Save image', exact: true}).click();
    const disk = await readFile(await (await exported).path());
    const gif = readDosFloppyFiles(disk).find(file => file.name === 'DEMO.GIF');
    assert.ok(gif);
    const decoded = await page.evaluate(async bytes => {
        const decoder = new ImageDecoder({data: Uint8Array.from(bytes), type: 'image/gif'});
        try {
            await decoder.tracks.ready;
            const {frameCount, repetitionCount} = decoder.tracks.selectedTrack;
            const frames = [];
            for (let frameIndex = 0; frameIndex < frameCount; frameIndex++) {
                const {image} = await decoder.decode({frameIndex});
                try {
                    const {displayWidth: width, displayHeight: height, duration} = image;
                    const pixels = document.createElement('canvas');
                    pixels.width = width;
                    pixels.height = height;
                    const context = pixels.getContext('2d');
                    context.drawImage(image, 0, 0);
                    const pixel = x => Array.from(context.getImageData(x, 7, 1, 1).data).slice(0, 3);
                    frames.push({width, height, duration, left: pixel(4), right: pixel(16)});
                } finally {
                    image.close();
                }
            }
            return {frames, repetitionCount};
        } finally {
            decoder.close();
        }
    }, Array.from(gif.bytes));
    const amber = [255, 170, 48];
    const dark = [20, 30, 43];
    assert.deepEqual(decoded.frames, [
        {width: 24, height: 16, duration: 80000, left: amber, right: dark},
        {width: 24, height: 16, duration: 240000, left: dark, right: amber}
    ]);
    assert.equal(decoded.repetitionCount, Infinity);
    assert.deepEqual(errors, []);
    console.log('gifsicle wrote a looping 24 × 16 animation with 80 ms and 240 ms frames. Chromium decoded both frames from the exported floppy.');
} catch (error) {
    console.error(errors, await dialog.getByTestId('bw-mm-status').allTextContents(), await page.evaluate(screenText));
    throw error;
} finally {
    await browser.close();
}
