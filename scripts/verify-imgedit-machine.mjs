// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {imgEditStarterBmp} from '../overlay/scratch-gui/src/lib/bw-machines/imgedit-dos.js';
import {readDosFloppyFiles} from '../overlay/scratch-gui/src/lib/bw-machines/kim1-xkim-fat.js';

const [url, floppy = '--hosted', archive, mouseDriver] = process.argv.slice(2);
const hosted = floppy === '--hosted';
assert.ok(url && (hosted || (archive && mouseDriver)),
    'Pass the app URL for a hosted run or the URL followed by all three local files.');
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
const openMachines = async query => {
    await page.getByTestId('bw-file-menu-trigger').click();
    await page.getByRole('menuitem', {name: 'Machines…', exact: true}).click();
    await dialog.getByRole('searchbox', {name: 'Search firmware'}).fill(query);
};

function preview () {
    const display = document.querySelector('[data-testid="bw-machine-canvas"]');
    if (display?.width !== 320 || display.height !== 200) return null;
    const pixels = display.getContext('2d').getImageData(227, 77, 24, 24).data;
    const result = {cross: 0, white: 0};
    for (let i = 0; i < pixels.length; i += 4) {
        const [red, green, blue] = pixels.subarray(i, i + 3);
        if (red > 8 && red < 240 && red === green && red === blue) result.cross++;
        if (red > 240 && green > 240 && blue > 240) result.white++;
    }
    return result;
}

function statusStrip () {
    const display = document.querySelector('[data-testid="bw-machine-canvas"]');
    const data = display.getContext('2d').getImageData(165, 186, 154, 13).data;
    let hash = 2166136261;
    for (const byte of data) hash = Math.imul(hash ^ byte, 16777619);
    return hash;
}

const poll = {timeout: 180000, polling: 350};
const waitPreview = white =>
    page.waitForFunction(`(() => { const p = (${preview})(); return p?.cross === 13 && p.white === ${white}; })()`, null, poll);
const decodeBmp = bytes => page.evaluate(async data => {
    const image = await createImageBitmap(new Blob([Uint8Array.from(data)], {type: 'image/bmp'}));
    try {
        const canvas = document.createElement('canvas');
        canvas.width = image.width;
        canvas.height = image.height;
        const context = canvas.getContext('2d');
        context.drawImage(image, 0, 0);
        return Array.from(context.getImageData(0, 0, image.width, image.height).data);
    } finally {
        image.close();
    }
}, Array.from(bytes));

try {
    await page.goto(url, {waitUntil: 'domcontentloaded'});
    await openMachines('ImgEdit');
    const row = dialog.locator('[data-machine-media="imgedit-dos"]');
    const run = row.getByRole('button', {name: 'Run', exact: true});
    if (hosted && !archive) {
        assert.ok(await run.isEnabled());
        const [boot, editor, mouse] = await Promise.all([
            page.waitForResponse(/\/freedos-1200[.]img$/),
            page.waitForResponse(/\/projects\/imgedit-dos\/imgedit[.]zip$/),
            page.waitForResponse(/\/cutemouse[.]zip$/),
            run.click()
        ]);
        assert.ok(boot.ok() && editor.ok() && mouse.ok());
    } else {
        const packageInput = row.getByTestId('bw-mm-freedos-guest-package');
        if (!await packageInput.isVisible()) await row.getByTestId('bw-mm-item-info').click();
        await packageInput.setInputFiles(archive);
        if (!hosted) {
            await row.getByTestId('bw-mm-freedos-guest-media').setInputFiles(floppy);
            await row.getByTestId('bw-mm-cutemouse-package').setInputFiles(mouseDriver);
        }
        await run.click();
    }
    await dialog.waitFor({state: 'hidden'});
    await canvas.waitFor();
    await waitPreview(0);
    const clean = await page.evaluate(statusStrip);

    // The Controller supplies relative motion to the PS/2 device.
    const box = await canvas.boundingBox();
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.move(x - 65, y - 48, {steps: 32});
    await page.mouse.down();
    await waitPreview(1);
    await page.mouse.up();
    assert.notEqual(await page.evaluate(statusStrip), clean);

    await page.keyboard.press('Alt+s');
    await page.waitForFunction(`(${statusStrip})() === ${clean}`, null, poll);
    const exported = page.waitForEvent('download');
    await controller.getByRole('button', {name: 'Save image', exact: true}).click();
    const download = await exported;
    const disk = await readFile(await download.path());
    const saved = readDosFloppyFiles(disk).find(file => file.name === 'DOT.BMP');
    assert.ok(saved);
    const [original, changed] = await Promise.all([decodeBmp(imgEditStarterBmp()), decodeBmp(saved.bytes)]);
    assert.equal(changed.length, 24 * 24 * 4);
    const different = [];
    for (let i = 0; i < changed.length; i += 4) {
        if (changed.slice(i, i + 4).some((channel, offset) => channel !== original[i + offset])) {
            different.push({before: original.slice(i, i + 4), after: changed.slice(i, i + 4)});
        }
    }
    assert.deepEqual(different, [{before: [0, 0, 0, 255], after: [252, 252, 252, 255]}]);

    await openMachines('FreeDOS VGA');
    await dialog.getByTestId('bw-mm-free386-floppy').setInputFiles({
        name: download.suggestedFilename(), mimeType: 'application/octet-stream', buffer: disk
    });
    await page.evaluate(() => { window.__imgEditPrior = window.__benchTarget; });
    await dialog.getByTestId('bw-mm-free386-run').click();
    await dialog.waitFor({state: 'hidden'});
    await page.waitForFunction(() => window.__benchTarget && window.__benchTarget !== window.__imgEditPrior);
    await waitPreview(1);
    assert.deepEqual(errors, []);
    console.log('ImgEdit painted one pixel, saved DOT.BMP, and reopened the edit after booting the exported floppy.');
} catch (error) {
    console.error(errors, await dialog.getByTestId('bw-mm-status').allTextContents());
    if (process.env.BW_IMGEDIT_FAILURE_SCREEN && await canvas.isVisible()) {
        await canvas.screenshot({path: process.env.BW_IMGEDIT_FAILURE_SCREEN});
    }
    throw error;
} finally {
    await browser.close();
}
