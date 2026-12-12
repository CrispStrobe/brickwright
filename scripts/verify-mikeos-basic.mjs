// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {openCodeInfo, selectCodeLanguage} from './lib-code-actions.mjs';
import {typeIntoEditor} from './lib/type-into-editor.mjs';
import {readXkimFatImage} from '../overlay/scratch-gui/src/lib/bw-machines/kim1-xkim-fat.js';
import {mikeosBasicSample} from '../overlay/scratch-gui/src/lib/bw-machines/mikeos-basic.js';

const [url, media] = process.argv.slice(2);
assert.ok(url && media, 'Pass the app URL and --hosted or the original MikeOS ZIP or floppy.');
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
    return bytes && String.fromCharCode(...bytes.filter((_, index) => index % 2 === 0));
};
const waitText = (text, absent = '') => page.waitForFunction(
    `(() => { const screen = (${screenText})(); return screen?.includes(${JSON.stringify(text)})
        && (!${JSON.stringify(absent)} || !screen.includes(${JSON.stringify(absent)})); })()`
);
const answer = async (input, result) => {
    await canvas.click();
    await page.keyboard.type(input);
    await page.keyboard.press('Enter');
    await waitText(`Total tiles: ${result}`);
};
const openLesson = async () => {
    await page.getByTestId('bw-file-menu-trigger').click();
    await page.getByRole('menuitem', {name: 'Machines…', exact: true}).click();
    await dialog.getByRole('searchbox', {name: 'Search firmware'}).fill('MikeOS BASIC');
    return dialog.locator('[data-machine-media="mikeos-basic"]');
};
try {
    await page.goto(url, {waitUntil: 'domcontentloaded'});
    if (media === '--hosted') {
        await page.getByRole('tab', {name: 'Code', exact: true}).click();
        await selectCodeLanguage(page, '📺 BAS');
        const machine = page.getByTestId('bw-device-select');
        if (await machine.locator('option[value="i80386"]').isDisabled()) await machine.selectOption('__all_machines__');
        await machine.selectOption('i80386');
        await page.waitForFunction(() => document.querySelector('[data-testid="bw-device-select"]')?.value === 'i80386' &&
            document.querySelector('[data-testid="bw-basic-profile"]')?.value === 'mikeos-basic');
        await typeIntoEditor(page, mikeosBasicSample);
        await page.getByTestId('bw-basic-run').click();
        await waitText('Tiles across?');
        await answer('6', '42');
        console.log('The 80386 Code profile boots the authored MikeOS BASIC listing and accepts Controller keyboard input.');
        await page.reload({waitUntil: 'domcontentloaded'});
    }
    const row = await openLesson();
    const run = row.getByRole('button', {name: 'Run', exact: true});
    if (media === '--hosted') {
        assert.equal(await run.isEnabled(), true);
        const [response] = await Promise.all([
            page.waitForResponse(/\/mikeos-at\/mikeos-4[.]7-minimal[.]flp$/), run.click()
        ]);
        assert.ok(response.ok(), 'Pinned MikeOS download failed');
    } else {
        await row.getByTestId('bw-mm-local-floppy').setInputFiles(media);
        await run.click();
    }
    await dialog.waitFor({state: 'hidden'});
    await waitText('Tiles across?');
    const editor = page.locator('.cm-content').first();
    assert.equal(await editor.evaluate(el => el.cmTile.root.view.state.doc.toString()), mikeosBasicSample);
    await answer('6', '42');

    const changed = mikeosBasicSample.replace('A * 7', 'A * 8');
    await typeIntoEditor(page, changed);
    const runBasic = page.getByTestId('bw-basic-run');
    if (await runBasic.isVisible()) await runBasic.click();
    else {
        await page.getByTestId('bw-code-actions-trigger').click();
        await page.getByTestId('bw-basic-run-menu').click();
    }
    await waitText('Tiles across?', 'Total tiles: 42');
    await answer('6', '48');
    await typeIntoEditor(page, changed.replace('A * 8', 'A * 9'));
    await page.getByTitle('Go', {exact: true}).click();
    await waitText('Tiles across?', 'Total tiles: 48');
    await answer('6', '54');

    await typeIntoEditor(page, changed.replace('TILE CALCULATOR', 'Grüße'));
    await page.getByTitle('Go', {exact: true}).click();
    const info = await openCodeInfo(page);
    await info.getByText(/MikeOS BASIC source must be plain ASCII/).waitFor();
    await waitText('Total tiles: 54');
    const downloading = page.waitForEvent('download');
    await controller.getByRole('button', {name: 'Save image', exact: true}).click();
    const bytes = await readFile(await (await downloading).path());
    const saved = readXkimFatImage(bytes).find(file => file.name === 'AUTORUN.BAS');
    assert.equal(new TextDecoder().decode(saved?.bytes), changed.replace('A * 8', 'A * 9'));
    await page.reload({waitUntil: 'domcontentloaded'});
    const reopen = await openLesson();
    await page.route(/\/mikeos-at\/mikeos-4[.]7-minimal[.]flp$/, async route => route.abort());
    await reopen.getByTestId('bw-mm-local-floppy').setInputFiles({
        name: 'saved-mikeos.flp', mimeType: 'application/octet-stream', buffer: bytes
    });
    await reopen.getByRole('button', {name: 'Run', exact: true}).click();
    await dialog.waitFor({state: 'hidden'});
    await waitText('Tiles across?', 'Total tiles: 54');
    const restored = changed.replace('A * 8', 'A * 9');
    await page.waitForFunction(text => Array.from(document.querySelectorAll('.cm-content')).some(
        node => node.cmTile?.root.view.state.doc.toString() === text
    ), restored);
    await answer('6', '54');
    assert.deepEqual(errors, []);
    console.log('MikeOS BASIC ran the sample and two edits, saved the last valid source, and restored and reran it from the exported floppy without downloading media.');
} catch (error) {
    console.error(errors, await dialog.getByTestId('bw-mm-status').allTextContents(), await page.evaluate(screenText));
    throw error;
} finally {
    await browser.close();
}
