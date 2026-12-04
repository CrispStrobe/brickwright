// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile, writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {grafx2StarterBmp} from '../overlay/scratch-gui/src/lib/bw-machines/grafx2-dos.js';
import {readDosFloppyFiles} from '../overlay/scratch-gui/src/lib/bw-machines/kim1-xkim-fat.js';

const [url, floppy, archive, extender, coprocessor, mouse, localOutput] = process.argv.slice(2);
const auto = floppy === '--download';
const output = auto ? archive : localOutput;
assert.ok(url && (auto || (floppy && archive && extender && coprocessor && mouse)),
    'Pass the app URL and --download, or supply FreeDOS, GrafX2, CWSDPMI, DJGPP and CuteMouse ZIPs.');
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
    if (auto) return;
    await row.getByTestId('bw-mm-freedos-guest-media').setInputFiles(floppy);
    await row.getByTestId('bw-mm-freedos-guest-package').setInputFiles(archive);
    await row.getByTestId('bw-mm-grafx2-cwsdpmi').setInputFiles(extender);
    await row.getByTestId('bw-mm-grafx2-djgpp').setInputFiles(coprocessor);
    await row.getByTestId('bw-mm-grafx2-mouse').setInputFiles(mouse);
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
const waitForGuestTime = async milliseconds => {
    const now = await page.evaluate(() => Number(window.__benchTarget.timeNs()));
    await page.waitForFunction(end => Number(window.__benchTarget.timeNs()) >= end,
        now + milliseconds * 1_000_000, {polling: 50, timeout: 30000});
};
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
    await setPackages(row);
    assert.ok(await run.isEnabled());
    const guestMedia = auto && page.waitForResponse(response =>
        response.url().endsWith('/projects/dos-guest-media/grafx2.zip') && response.ok());
    await run.click();
    if (guestMedia) await guestMedia;
    await dialog.waitFor({state: 'hidden'});
    await waitEditor();
    const originalDisplay = await crop();
    console.log('GrafX2 displayed the starter and its palette in 320 × 200 VGA.');
    const box = await canvas.boundingBox();
    let x = box.x + box.width * 0.7;
    let y = box.y + box.height * 0.65;
    await controller.focus();
    await page.mouse.move(x, y);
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
    const delta = distance => Math.sign(distance) * Math.min(18, Math.ceil(Math.abs(distance) / 2));
    const move = async (dx, dy) => {
        x += dx;
        y += dy;
        await page.mouse.move(x, y);
        // The DOS mouse driver must sample the movement before the next packet.
        // The toolbar hides the editing crosshair, so use the guest clock here.
        await waitForGuestTime(240);
    };
    const clickGuest = async (button = 'left', duration = 700) => {
        await page.mouse.down({button});
        // Let GrafX2 sample the held button before delivering its release.
        await waitForGuestTime(duration);
        await page.mouse.up({button});
    };
    const aim = async (col, row) => {
        for (let step = 0; step < 50; step++) {
            const position = await cursor();
            assert.ok(position, 'The GrafX2 pointer should be visible on the editing area.');
            if (Math.abs(position.col - col) <= 1 && Math.abs(position.row - row) <= 1) return position;
            await move(delta(col - position.col), delta(row - position.row));
        }
        assert.fail(`The Controller pointer could not reach ${col},${row}.`);
    };
    await aim(258, 133);
    await move(0, 46);
    await clickGuest();
    await page.waitForFunction(() => {
        const c = document.querySelector('[data-testid="bw-machine-canvas"]');
        const [r, g, b] = c.getContext('2d').getImageData(244, 151, 1, 1).data;
        return Math.max(r, g, b) > 32;
    }, null, {timeout: 10000});
    // Pointer capture release clears the Controller's previous position.
    await move(1, 0);
    await move(0, -60);
    const position = await aim(8, 8);
    console.log(`The Controller pointer reached the tile at ${position.col},${position.row}.`);
    await page.mouse.down();
    await waitForGuestTime(400);
    await page.mouse.move(x + 3, y);
    await waitForGuestTime(450);
    await page.mouse.up();
    await move(1, 0);
    await move(90, 36);
    await page.waitForFunction(original => {
        const c = document.querySelector('[data-testid="bw-machine-canvas"]');
        const pixels = c.getContext('2d').getImageData(0, 0, 24, 24).data;
        return pixels.some((channel, index) => channel !== original[index]);
    }, originalDisplay, {timeout: 10000});
    await aim(183, 132);
    await move(0, 31);
    await clickGuest('right', 600);
    const saveDialog = () => {
        const c = document.querySelector('[data-testid="bw-machine-canvas"]');
        return c.getContext('2d').getImageData(120, 94, 1, 1).data[0] > 80;
    };
    await page.waitForFunction(saveDialog, null, {timeout: 12000});
    console.log('GrafX2 opened its overwrite confirmation.');
    // From the toolbar's disk icon, move the relative mouse into Yes.
    await move(1, 0);
    await move(-36, -56);
    await clickGuest();
    await page.waitForFunction(() => {
        const c = document.querySelector('[data-testid="bw-machine-canvas"]');
        return c.getContext('2d').getImageData(120, 94, 1, 1).data[0] === 0;
    }, null, {timeout: 12000});
    // The confirmation closes before DOS flushes the floppy. Give the
    // emulated drive time to finish, then check both exports for the edit.
    await waitForGuestTime(2200);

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
    await row.getByTestId('bw-mm-item-info').click();
    await setPackages(row);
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
