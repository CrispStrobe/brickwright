// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {logoStarter} from '../overlay/scratch-gui/src/lib/bw-machines/berkeley-logo.js';
import {readDosFloppyFiles} from '../overlay/scratch-gui/src/lib/bw-machines/kim1-xkim-fat.js';
import {typeIntoEditor} from './lib/type-into-editor.mjs';
import {decodeTextPixels, fixedTextGlyphs} from './lib/i80386-vga-text.mjs';

const [url, boot] = process.argv.slice(2);
const auto = boot === '--download';
assert.ok(url && boot, 'Pass the Brickwright URL and the FreeDOS 1.4 Floppy Edition ZIP or 120m/x86BOOT.img.');
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
const page = await browser.newPage({viewport: {width: 1480, height: 1000}, locale: 'en-US', serviceWorkers: 'block'});
page.setDefaultTimeout(60000);
await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
const errors = [];
const drops = [];
page.on('pageerror', error => errors.push(error.message));
page.on('crash', () => errors.push('Chromium page crashed.'));
page.on('requestfailed', request => {
    if (request.url().includes('blogo.exe')) drops.push(request.failure()?.errorText);
});
const manager = page.getByTestId('bw-machine-manager');
const canvas = page.getByTestId('bw-machine-canvas');

const screenText = `(() => {
    const canvas = document.querySelector('[data-testid="bw-machine-canvas"]');
    if (canvas?.width !== 720 || canvas.height !== 400) return '';
    const rgba = canvas.getContext('2d').getImageData(0, 0, 720, 400).data;
    return (${decodeTextPixels})({mode: 3, width: 720, height: 400, rgba}, ${JSON.stringify(fixedTextGlyphs())});
})()`;
const waitForText = (pattern, timeout = 20000) =>
    page.waitForFunction(`${pattern}.test(${screenText})`, null, {polling: 250, timeout});

async function command (line) {
    const special = {' ': 'Space', '.': 'Period', '"': 'Shift+Quote', '[': 'BracketLeft', ']': 'BracketRight'};
    for (const character of line) await page.keyboard.press(special[character] || character, {delay: 65});
    await page.keyboard.press('Enter', {delay: 65});
}

function hasSquare (side) {
    const display = document.querySelector('[data-testid="bw-machine-canvas"]');
    if (display?.width !== 640 || display.height !== 200) return false;
    const width = 90;
    const height = 75;
    const {data} = display.getContext('2d').getImageData(317, 30, width, height);
    const light = (x, y) => data[(y * width + x) * 4] > 170;
    let left = width, right = -1, top = height, bottom = -1;
    for (let y = 0; y < height; y++) {
        for (let x = 0; x < width; x++) {
            if (!light(x, y)) continue;
            left = Math.min(left, x);
            right = Math.max(right, x);
            top = Math.min(top, y);
            bottom = Math.max(bottom, y);
        }
    }
    if (Math.abs(right - left - side) > 1 || Math.abs(bottom - top - side * 0.7) > 1) return false;
    for (let x = left; x <= right; x++) if (!light(x, top) || !light(x, bottom)) return false;
    for (let y = top; y <= bottom; y++) if (!light(left, y) || !light(right, y)) return false;
    return !light((left + right) >> 1, (top + bottom) >> 1);
}

try {
    await page.goto(url, {waitUntil: 'domcontentloaded'});
    await page.getByTestId('bw-file-menu-trigger').click();
    await page.getByRole('menuitem', {name: 'Machines…', exact: true}).click();
    await manager.getByRole('combobox', {name: 'Machine type'}).selectOption('i8086');
    const row = manager.locator('[data-machine-media="berkeley-logo-dos"]');
    const run = row.getByRole('button', {name: 'Run', exact: true});
    assert.ok(await run.isEnabled());
    await row.getByTestId('bw-mm-item-info').click();
    const media = row.getByTestId('bw-mm-freedos-guest-media');
    await media.setInputFiles({name: 'bad.img', mimeType: 'application/octet-stream', buffer: Buffer.alloc(1200 * 1024)});
    await run.click();
    await manager.getByText(/FreeDOS floppy checksum differs/).waitFor();
    await media.setInputFiles(auto ? [] : boot);
    const bootDownload = auto && page.waitForResponse(response =>
        response.url().endsWith('/projects/dos-guest-media/freedos-1200.img') && response.ok());
    const fetched = page.waitForResponse(response => response.url().endsWith('/blogo.exe') && response.ok());
    await run.click();
    await fetched;
    if (bootDownload) await bootDownload;
    await manager.waitFor({state: 'hidden'});
    await canvas.waitFor();
    const waitForSquare = side => page.waitForFunction(hasSquare, side, {polling: 250, timeout: 60000});
    await waitForSquare(60);
    console.log('The starter drew a 60-unit square in CGA.');
    const editor = page.locator('.cm-content').first();
    assert.equal(await editor.evaluate(element => element.cmTile.root.view.state.doc.toString()), logoStarter);
    const controller = page.getByTestId('bw-machine-console');
    const download = async name => {
        const pending = page.waitForEvent('download');
        await controller.getByRole('button', {name, exact: true}).click();
        const file = await pending;
        return readFile(await file.path());
    };
    const fullscreen = page.getByTestId('bw-machine-fullscreen');
    await fullscreen.click();
    await fullscreen.getByText('Exit full screen', {exact: true}).waitFor();
    await waitForSquare(60);
    await fullscreen.click();
    await fullscreen.getByText('Full screen', {exact: true}).waitFor();

    const larger = logoStarter.replace('square 60', 'square 80');
    await typeIntoEditor(page, larger);
    const runLogo = page.getByTestId('bw-code-logo-run');
    if (await runLogo.isVisible()) {
        await runLogo.click();
    } else {
        await page.getByTestId('bw-code-actions-trigger').click();
        await page.getByTestId('bw-code-logo-run-menu').click();
    }
    await waitForSquare(80);
    const source = await download('SQUARE.LGO');
    assert.equal(source.toString().replace(/\r\n/g, '\n').trimEnd(), larger.trimEnd());
    const floppy = readDosFloppyFiles(await download('Save image'));
    assert.deepEqual(Buffer.from(floppy.find(file => file.name === 'SQUARE.LGO').bytes), source);
    console.log('Run Logo drew the edited 80-unit square, and source export matched the guest floppy.');

    const smaller = logoStarter.replace('square 60', 'square 40');
    const codeActions = page.getByTestId('bw-code-actions-trigger');
    await codeActions.click();
    await page.getByTestId('bw-open-file').locator('input').setInputFiles({
        name: 'SMALL.LG', mimeType: 'text/plain', buffer: Buffer.from(smaller)
    });
    await page.waitForFunction(text =>
        document.querySelector('.cm-content')?.cmTile?.root.view.state.doc.toString() === text, smaller);
    await codeActions.click();
    const pendingSave = page.waitForEvent('download');
    await page.getByTestId('bw-save-file').click();
    const saved = await pendingSave;
    assert.match(saved.suggestedFilename(), /[.]lgo$/);
    assert.equal(await readFile(await saved.path(), 'utf8'), smaller);
    // Save keeps the overflow open. Dismiss it by focusing the editor.
    await editor.click();
    await page.getByTitle('Go', {exact: true}).click();
    await waitForSquare(40);
    await canvas.click();
    await command('textscreen');
    await waitForText(/\?\s*$/);
    await command('print sum 40 2');
    await waitForText(/^42\s*$/m);
    assert.deepEqual(errors, []);
    assert.deepEqual(drops, []);
    console.log('The green flag drew the edited 40-unit square, and the Controller prompt returned 42.');
} catch (error) {
    console.error(errors, drops, await manager.allTextContents());
    if (await canvas.isVisible()) {
        console.error(await page.evaluate(screenText));
        if (process.env.LOGO_FAILURE_SCREEN) await canvas.screenshot({path: process.env.LOGO_FAILURE_SCREEN});
    }
    throw error;
} finally {
    await browser.close();
}
