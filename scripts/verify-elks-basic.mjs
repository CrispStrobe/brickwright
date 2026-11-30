// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {openCodeActions} from './lib-code-actions.mjs';
import {typeIntoEditor} from './lib/type-into-editor.mjs';
import {readDosFloppyFiles} from '../overlay/scratch-gui/src/lib/bw-machines/kim1-xkim-fat.js';

const [url] = process.argv.slice(2);
assert.ok(url, 'Pass the URL of the built Brickwright GUI.');
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
try {
    const page = await browser.newPage({viewport: {width: 1500, height: 990}, locale: 'en-US', serviceWorkers: 'block'});
    page.setDefaultTimeout(60000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
    await page.goto(url, {waitUntil: 'domcontentloaded'});
    const dialog = page.getByTestId('bw-machine-manager');
    const openLesson = async () => {
        await page.getByTestId('bw-file-menu-trigger').click();
        await page.getByRole('menuitem', {name: 'Machines…', exact: true}).click();
        await dialog.getByRole('combobox', {name: 'Machine type'}).selectOption('i8086');
        return dialog.locator('[data-lesson-id="lesson-elks-basic"]');
    };
    const controller = page.getByTestId('bw-machine-console');
    const canvas = controller.getByTestId('bw-machine-canvas');
    const editor = page.getByTestId('bw-code-editor').locator('.cm-content[contenteditable="true"]');
    const editorText = () => editor.evaluate(element => element.cmTile.root.view.state.doc.toString());
    const screenText = () => {
        const memory = window.__benchTarget?.readMem?.('mem', 0xb8000, 4000);
        return memory && Array.from({length: 2000}, (_, index) => String.fromCharCode(memory[index * 2] || 32)).join('');
    };
    const waitScreen = (text, absent = '') => page.waitForFunction(
        `(() => { const screen = (${screenText})(); return screen?.includes(${JSON.stringify(text)})
            && (!${JSON.stringify(absent)} || !screen.includes(${JSON.stringify(absent)})); })()`,
        null, {timeout: 120000, polling: 350}
    );
    const answer = async (value, expected) => {
        await canvas.click();
        await page.keyboard.type(value, {delay: 75});
        await page.keyboard.press('Enter');
        await waitScreen(`Total tiles: ${expected}`);
    };
    const lesson = await openLesson();
    const [downloadedMedia] = await Promise.all([
        page.waitForResponse(/\/projects\/elks\/fd1440-fat[.]img$/),
        lesson.getByTestId('bw-mm-lesson-run').click()
    ]);
    assert.ok(downloadedMedia.ok());
    await dialog.waitFor({state: 'hidden'});
    await waitScreen('Tiles across?');
    const original = await editorText();
    assert.match(original, /INPUT A/);
    await answer('6', 42);

    const edited = original.replace('A*7', 'A*8');
    assert.notEqual(edited, original);
    await typeIntoEditor(page, edited);
    const inline = page.getByTestId('bw-basic-run');
    if (await inline.isVisible()) await inline.click();
    else {
        await openCodeActions(page);
        await page.getByTestId('bw-basic-run-menu').click();
    }
    await waitScreen('Tiles across?', 'Total tiles: 42');
    await answer('6', 48);
    const downloading = page.waitForEvent('download');
    await controller.getByRole('button', {name: 'Save image', exact: true}).click();
    const floppy = await readFile(await (await downloading).path());
    const listing = readDosFloppyFiles(floppy).find(file => file.name === 'LESSON.BAS');
    assert.equal(new TextDecoder().decode(listing.bytes), edited);

    let reopenDownloads = 0;
    page.on('request', request => { if (/\/projects\/elks\/fd1440-fat[.]img$/.test(request.url())) reopenDownloads++; });
    const reopen = await openLesson();
    await reopen.getByTestId('bw-mm-lesson-floppy').setInputFiles({
        name: 'elks-lesson.img', mimeType: 'application/octet-stream', buffer: floppy
    });
    await dialog.waitFor({state: 'hidden'});
    assert.equal(await editorText(), edited);
    await waitScreen('Tiles across?', 'Total tiles: 48');
    await answer('7', 56);
    assert.equal(reopenDownloads, 0);
    assert.deepEqual(errors, []);
    console.log('ELKS BASIC opened in BAS, accepted Controller input, ran edited source, and booted the locally reopened floppy.');
} finally {
    await browser.close();
}
