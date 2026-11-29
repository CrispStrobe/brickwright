// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {FUNSCII} from 'bw-board/funscii-font.js';
import {microWebIndex} from '../overlay/scratch-gui/src/lib/bw-machines/microweb-dos.js';

const [url, floppy, archive] = process.argv.slice(2);
assert.ok(url && floppy && archive, 'Pass the app URL, official FreeDOS 1.2 MB boot floppy and MicroWeb ZIP.');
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

const textPattern = (text, scale, bold = false) => Array.from({length: 8 * scale}, (_, y) => {
    const width = 8 * scale;
    return [...text].flatMap(char => {
        const bits = FUNSCII[char.charCodeAt(0) * 8 + Math.floor(y / scale)];
        const ink = x => x >= 0 && x < width && (bits & (1 << Math.floor(x / scale))) !== 0;
        return Array.from({length: width + Number(bold)}, (_, x) =>
            ink(x) || (bold && x % 8 !== 0 && ink(x - 1)) ||
            (bold && x === 8 && ink(x - 1)));
    });
});
// The CGA display shortens the GIF vertically. Three consecutive middle
// scanlines preserve all three original blocks and both sides of the frame.
const mapPattern = Array.from({length: 3}, () => Array.from({length: 48}, (_, x) =>
    x < 2 || x >= 46 || (x >= 6 && x < 15) || (x >= 21 && x < 27) || (x >= 33 && x < 42)));
const hasPattern = ({pattern, xLimit, minY, maxY}) => {
    const surface = document.querySelector('[data-testid="bw-machine-canvas"]');
    if (surface?.width !== 640 || surface.height !== 200) return false;
    const {data} = surface.getContext('2d').getImageData(0, 0, 640, 200);
    for (let y = minY; y <= maxY; y++) {
        for (let x = 0; x <= xLimit; x++) {
            const match = pattern.every((line, row) => line.every((ink, col) =>
                (data[((y + row) * 640 + x + col) * 4] < 128) === ink));
            if (match) return true;
        }
    }
    return false;
};
const waitPattern = (pattern, minY = 22, maxY = 100, xLimit = 24) =>
    page.waitForFunction(hasPattern, {pattern, xLimit, minY, maxY}, {polling: 250});
const waitHeading = heading => waitPattern(textPattern(heading, 2, true));
const waitForDos = () => page.waitForFunction(() => {
    const target = window.__benchTarget;
    if (target?.video()?.mode !== 3) return false;
    const bytes = target.readMem('mem', 0xb8000, 4000);
    const text = String.fromCharCode(...bytes.filter((_, index) => index % 2 === 0));
    return text.includes('A:\\>');
});
const openLesson = async content => {
    await page.getByTestId('bw-file-menu-trigger').click();
    await page.getByRole('menuitem', {name: 'Machines…', exact: true}).click();
    await dialog.getByRole('searchbox', {name: 'Search firmware'}).fill('MicroWeb');
    const row = dialog.locator('[data-machine-media="microweb-dos"]');
    const run = row.getByRole('button', {name: 'Run', exact: true});
    assert.equal(await run.isDisabled(), true);
    await row.getByTestId('bw-mm-freedos-guest-media').setInputFiles(floppy);
    await row.getByTestId('bw-mm-freedos-guest-package').setInputFiles(archive);
    if (content) await row.getByTestId('bw-mm-microweb-page').setInputFiles({
        name: 'index.htm', mimeType: 'text/html', buffer: Buffer.from(content)
    });
    await run.click();
    await dialog.waitFor({state: 'hidden'});
    await canvas.waitFor();
};

try {
    await page.goto(url, {waitUntil: 'domcontentloaded'});
    await openLesson();
    await waitHeading('OFFLINE ATLAS');
    await waitPattern(textPattern('Open the floppy map', 1).slice(0, 7), 30, 130);
    await page.getByTestId('bw-machine-fullscreen').click();
    await canvas.click();
    await page.keyboard.press('Tab');
    await waitPattern(textPattern('file://A:/MAP.HTM', 1), 184, 192);
    await page.keyboard.press('Enter');
    await waitHeading('FLOPPY MAP');
    await waitPattern(mapPattern, 35, 125);
    await waitPattern(textPattern('Back to the atlas', 1).slice(0, 7), 50, 145);
    await page.keyboard.press('Tab');
    await waitPattern(textPattern('file://A:/INDEX.HTM', 1), 184, 192);
    await page.keyboard.press('Enter');
    await waitHeading('OFFLINE ATLAS');
    await page.keyboard.press('Escape');
    await waitForDos();
    await page.getByRole('button', {name: 'Exit full screen', exact: true}).click();
    await openLesson(microWebIndex.join('\n').replaceAll('OFFLINE ATLAS', 'EDITED ATLAS'));
    await waitHeading('EDITED ATLAS');
    assert.deepEqual(errors, []);
    console.log('MicroWeb rendered both offline pages and the GIF, navigated both links, returned to DOS, and displayed an edited start page.');
} catch (error) {
    console.error(errors, await dialog.getByTestId('bw-mm-status').allTextContents());
    const captured = await canvas.screenshot({timeout: 5000}).catch(() => null);
    if (captured && process.env.BW_MICROWEB_FAILURE_SCREEN) {
        const {writeFile} = await import('node:fs/promises');
        await writeFile(process.env.BW_MICROWEB_FAILURE_SCREEN, captured);
    }
    throw error;
} finally {
    await browser.close();
}
