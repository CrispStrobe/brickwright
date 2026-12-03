// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {openCodeActions} from './lib-code-actions.mjs';
import {typeIntoEditor} from './lib/type-into-editor.mjs';
import {dojsSample} from '../overlay/scratch-gui/src/lib/bw-machines/dojs-dos.js';
import {readDosFloppyFiles} from '../overlay/scratch-gui/src/lib/bw-machines/kim1-xkim-fat.js';

const [url, floppy, archive, runtime] = process.argv.slice(2);
const auto = floppy === '--download';
assert.ok(url && (auto || (floppy && archive && runtime)), 'Pass the app URL, FreeDOS boot media, DOjS DOS ZIP and DJGPP 2.05 ZIP.');
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
const page = await browser.newPage({viewport: {width: 1550, height: 980}, locale: 'en-US', serviceWorkers: 'block'});
page.setDefaultTimeout(90000);
await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
const errors = [];
page.on('pageerror', error => errors.push(error.message));
page.on('crash', () => errors.push('Chromium page crashed.'));
const dialog = page.getByTestId('bw-machine-manager');
const controller = page.getByTestId('bw-machine-console');
const canvas = controller.getByTestId('bw-machine-canvas');
const checkSquare = (present, absent) => page.waitForFunction(([x, background]) => {
    const display = document.querySelector('[data-testid="bw-machine-canvas"]');
    if (display?.width !== 320 || display.height !== 240) return false;
    const gfx = display.getContext('2d');
    const fg = gfx.getImageData(x, 46, 1, 1).data;
    const bg = gfx.getImageData(background, 46, 1, 1).data;
    return fg[0] === 0 && fg[1] === 255 && fg[2] === 0 && !bg[0] && !bg[1] && !bg[2];
}, [present, absent], {timeout: 600000, polling: 400});

const download = async name => {
    const pending = page.waitForEvent('download');
    await controller.getByRole('button', {name, exact: true}).click();
    const file = await pending;
    return readFile(await file.path());
};

try {
    await page.goto(url, {waitUntil: 'domcontentloaded'});
    await page.getByTestId('bw-file-menu-trigger').click();
    await page.getByRole('menuitem', {name: 'Machines…', exact: true}).click();
    await dialog.getByRole('searchbox', {name: 'Search firmware'}).fill('DOjS');
    const row = dialog.locator('[data-machine-media="dojs-dos"]');
    const run = row.getByRole('button', {name: 'Run', exact: true});
    assert.ok(await run.isEnabled());
    if (!auto) {
        await row.getByTestId('bw-mm-item-info').click();
        await row.getByTestId('bw-mm-freedos-guest-media').setInputFiles(floppy);
        await row.getByTestId('bw-mm-freedos-guest-package').setInputFiles(archive);
        await row.getByTestId('bw-mm-dojs-runtime').setInputFiles(runtime);
    }
    const guestMedia = auto && page.waitForResponse(response =>
        response.url().endsWith('/projects/dojs-dos/dojs-vga.zip') && response.ok());
    await run.click();
    if (guestMedia) await guestMedia;
    await dialog.waitFor({state: 'hidden'});
    await canvas.waitFor();
    const editor = page.locator('.cm-content').first();
    assert.equal(await editor.evaluate(el => el.cmTile.root.view.state.doc.toString()), dojsSample);

    const before = dojsSample.replace('var squareX = 32;', 'var squareX = 88;');
    await typeIntoEditor(page, before);
    await page.evaluate(() => { window.__dojsPreviousTarget = window.__benchTarget; });
    const inlineRun = page.getByTestId('bw-code-run').filter({hasText: 'DOjS'});
    if (await inlineRun.isVisible()) await inlineRun.click();
    else {
        await openCodeActions(page);
        await page.getByTestId('bw-code-run-menu').filter({hasText: 'DOjS'}).click();
    }
    await page.waitForFunction(() => window.__benchTarget && window.__benchTarget !== window.__dojsPreviousTarget);
    console.log('The Code edit started a new DOjS session.');

    await checkSquare(96, 40);
    await controller.getByRole('button', {name: 'Full screen', exact: true}).click();
    await controller.getByRole('button', {name: 'Exit full screen', exact: true}).waitFor();
    await canvas.click({position: {x: 10, y: 12}});
    await page.keyboard.press('Space');
    await checkSquare(160, 96);
    console.log('The original VGA frame displayed at 320×240, and Space moved the square in full screen.');
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => document.querySelector('[data-testid="bw-machine-canvas"]')?.height === 400);

    const bmp = await download('FRAME.BMP');
    const disk = readDosFloppyFiles(await download('Save image'));
    assert.deepEqual(Buffer.from(disk.find(file => file.name === 'FRAME.BMP').bytes), bmp);
    assert.equal(bmp.toString('ascii', 0, 2), 'BM');
    assert.equal(bmp.readInt32LE(18), 320);
    assert.equal(bmp.readInt32LE(22), 240);
    assert.equal(bmp.readUInt16LE(28), 8);
    const pixels = bmp.readUInt32LE(10);
    assert.equal(bmp[pixels + (239 - 46) * 320 + 160], 10);
    assert.equal(bmp[pixels + (239 - 46) * 320 + 96], 0);
    assert.match(Buffer.from(disk.find(file => file.name === 'SKETCH.JS').bytes).toString(), /var squareX = 88;/);
    assert.deepEqual(errors, []);
    console.log('The direct BMP download matches the VGA frame on the exported floppy.');
} finally {
    await browser.close();
}
