// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile, writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {grafx2StarterBmp} from '../overlay/scratch-gui/src/lib/bw-machines/grafx2-dos.js';
import {readDosFloppyFiles} from '../overlay/scratch-gui/src/lib/bw-machines/kim1-xkim-fat.js';

const [url, floppy, archive, extender, coprocessor, mouse, output] = process.argv.slice(2);
assert.ok(url && floppy && archive && extender && coprocessor && mouse,
    'Pass an app URL, FreeDOS, GrafX2 ZIP, CWSDPMI ZIP, DJGPP ZIP and CuteMouse ZIP.');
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

const showLesson = async () => {
    await page.getByTestId('bw-file-menu-trigger').click();
    await page.getByRole('menuitem', {name: 'Machines…', exact: true}).click();
    await dialog.getByRole('searchbox', {name: 'Search firmware'}).fill('GrafX2');
    return dialog.locator('[data-machine-media="grafx2-dos"]');
};
const setPackages = async row => {
    await row.getByTestId('bw-mm-freedos-guest-media').setInputFiles(floppy);
    await row.getByTestId('bw-mm-freedos-guest-package').setInputFiles(archive);
    await row.getByTestId('bw-mm-grafx2-cwsdpmi').setInputFiles(extender);
    await row.getByTestId('bw-mm-grafx2-djgpp').setInputFiles(coprocessor);
};
const waitEditor = () => page.waitForFunction(() => {
    const c = document.querySelector('[data-testid="bw-machine-canvas"]');
    if (c?.width !== 320 || c.height !== 200) return false;
    const context = c.getContext('2d');
    const cross = context.getImageData(11, 11, 1, 1).data;
    const palette = context.getImageData(257, 164, 1, 1).data;
    return cross[0] > 80 && cross[0] < 165 && cross[0] === cross[1] && palette[2] > 160;
}, null, {timeout: 360000, polling: 400});

const crop = () => canvas.evaluate(c => Array.from(c.getContext('2d').getImageData(0, 0, 24, 24).data));
const decodeBmp = bytes => page.evaluate(async input => {
    const bitmap = await createImageBitmap(new Blob([Uint8Array.from(input)], {type: 'image/bmp'}));
    const rendering = document.createElement('canvas');
    rendering.width = bitmap.width;
    rendering.height = bitmap.height;
    const context = rendering.getContext('2d');
    context.drawImage(bitmap, 0, 0);
    bitmap.close();
    return Array.from(context.getImageData(0, 0, rendering.width, rendering.height).data);
}, Array.from(bytes));

const download = async name => {
    const pending = page.waitForEvent('download', {timeout: 30000});
    await controller.getByRole('button', {name, exact: true}).click();
    const file = await pending;
    return readFile(await file.path());
};

try {
    await page.goto(url, {waitUntil: 'domcontentloaded'});
    let row = await showLesson();
    let run = row.getByRole('button', {name: 'Run', exact: true});
    assert.ok(await run.isDisabled());
    await setPackages(row);
    assert.ok(await run.isDisabled());
    await row.getByTestId('bw-mm-grafx2-mouse').setInputFiles(mouse);
    await run.click();
    await dialog.waitFor({state: 'hidden'});
    await waitEditor();
    const originalDisplay = await crop();
    console.log('GrafX2 displayed the starter and its palette in 320 × 200 VGA.');
    const box = await canvas.boundingBox();
    let x = box.x + box.width * 0.7;
    let y = box.y + box.height * 0.65;
    await page.mouse.click(x, y);
    // Advance the foreground color from the initial palette slot.
    await page.keyboard.press('BracketRight', {delay: 100});
    await page.keyboard.press('BracketRight', {delay: 100});
    const cursor = () => canvas.evaluate(c => {
        const pixels = c.getContext('2d').getImageData(0, 0, 320, 145).data;
        const white = (col, row) => {
            const at = (row * 320 + col) * 4;
            return pixels[at] >= 240 && pixels[at + 1] >= 240 && pixels[at + 2] >= 240;
        };
        for (let row = 6; row < 139; row++) {
            for (let col = 6; col < 314; col++) {
                if (white(col - 4, row) && white(col + 4, row) &&
                    white(col, row - 4) && white(col, row + 4)) return {col, row};
            }
        }
        return null;
    });
    let positioned = false;
    for (let step = 0; step < 50; step++) {
        const position = await cursor();
        assert.ok(position, 'The GrafX2 pointer should be visible on the editing area.');
        if (position.col >= 6 && position.col <= 10 && position.row >= 6 && position.row <= 10) {
            console.log(`The Controller pointer reached the tile at ${position.col},${position.row}.`);
            positioned = true;
            break;
        }
        const delta = distance => Math.sign(distance) * Math.min(18, Math.ceil(Math.abs(distance) / 2));
        x += delta(8 - position.col);
        y += delta(8 - position.row);
        await page.mouse.move(x, y);
        await page.waitForTimeout(220);
    }
    assert.ok(positioned, 'The mouse should reach the tile.');
    await page.mouse.down();
    await page.waitForTimeout(400);
    await page.mouse.move(x + 3, y);
    await page.waitForTimeout(450);
    await page.mouse.up();
    await page.mouse.move(x + 100, y + 40, {steps: 8});
    await page.waitForTimeout(950);
    assert.notDeepEqual(await crop(), originalDisplay, 'A mouse stroke must change the tile.');
    await page.keyboard.press('Shift+F2');
    await page.waitForTimeout(2500);

    const tile = await download('TILE.BMP');
    console.log('Downloaded', tile.length, 'bytes after saving.');
    const files = readDosFloppyFiles(await download('Save image'));
    assert.deepEqual(Buffer.from(files.find(file => file.name === 'TILE.BMP').bytes), tile);
    const [before, after] = await Promise.all([decodeBmp(grafx2StarterBmp()), decodeBmp(tile)]);
    assert.equal(after.length, 24 * 24 * 4);
    assert.notDeepEqual(after, before);
    if (output) await writeFile(output, tile);
    console.log('GrafX2 saved edited pixels, and the direct BMP download matched the floppy.');

    const editedDisplay = await crop();
    row = await showLesson();
    run = row.getByRole('button', {name: 'Run', exact: true});
    await setPackages(row);
    await row.getByTestId('bw-mm-grafx2-mouse').setInputFiles(mouse);
    await row.getByTestId('bw-mm-grafx2-tile').setInputFiles({name: 'TILE.BMP', mimeType: 'image/bmp', buffer: tile});
    await page.evaluate(() => { window.__grafxPrior = window.__benchTarget; });
    await run.click();
    await dialog.waitFor({state: 'hidden'});
    await page.waitForFunction(() => window.__benchTarget && window.__benchTarget !== window.__grafxPrior);
    await waitEditor();
    assert.deepEqual(await crop(), editedDisplay);
    assert.deepEqual(errors, []);
    console.log('A fresh DOS guest reopened the BMP and displayed the saved pixels.');
} catch (error) {
    if (process.env.GRAFX2_FAILURE_SCREEN) await page.screenshot({path: process.env.GRAFX2_FAILURE_SCREEN}).catch(() => {});
    console.error(errors, await controller.getByRole('alert').allTextContents());
    throw error;
} finally {
    await browser.close();
}
