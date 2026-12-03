// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {typeIntoEditor} from './lib/type-into-editor.mjs';
import {tpasmOutput, tpasmSample} from '../overlay/scratch-gui/src/lib/bw-machines/tpasm-dos.js';
import {readDosFloppyFiles} from '../overlay/scratch-gui/src/lib/bw-machines/kim1-xkim-fat.js';

const [url, floppy, archive, runtime] = process.argv.slice(2);
const auto = floppy === '--download';
assert.ok(url && (auto || (floppy && archive && runtime)),
    'Pass the app URL and --download, or supply FreeDOS, TPASM and DJGPP ZIPs.');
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
    `(${expression}).test((${screenText})() || '')`, null, {polling: 500, timeout: 720000}
);
const downloadFile = async button => {
    const pending = page.waitForEvent('download');
    await button.click();
    const file = await pending;
    return {name: file.suggestedFilename(), buffer: await readFile(await file.path())};
};

try {
    await page.goto(url, {waitUntil: 'domcontentloaded'});
    await page.getByTestId('bw-file-menu-trigger').click();
    await page.getByRole('menuitem', {name: 'Machines…', exact: true}).click();
    await dialog.getByRole('searchbox', {name: 'Search firmware'}).fill('TPASM');
    const row = dialog.locator('[data-machine-media="tpasm-dos"]');
    const run = row.getByRole('button', {name: 'Run', exact: true});
    assert.ok(await run.isEnabled());
    if (!auto) {
        await row.getByTestId('bw-mm-item-info').click();
        await row.getByTestId('bw-mm-freedos-guest-media').setInputFiles(floppy);
        await row.getByTestId('bw-mm-freedos-guest-package').setInputFiles(archive);
        await row.getByTestId('bw-mm-tpasm-runtime').setInputFiles(runtime);
    }
    const guestMedia = auto && page.waitForResponse(response =>
        response.url().endsWith('/projects/dos-guest-media/tpasm-dos.zip') && response.ok());
    await run.click();
    if (guestMedia) await guestMedia;
    await dialog.waitFor({state: 'hidden'});
    await canvas.waitFor();
    const editor = page.locator('.cm-content').first();
    const assemble = page.getByTestId('bw-asm-assemble');
    await page.getByRole('button', {name: 'Assemble (TPASM)', exact: true}).waitFor();
    assert.equal(await editor.evaluate(el => el.cmTile.root.view.state.doc.toString()), tpasmSample);

    const changed = tpasmSample.replace('#$2A', '#$2B');
    await typeIntoEditor(page, changed);
    await page.evaluate(() => { window.__tpasmPrior = window.__benchTarget; });
    await assemble.click();
    await page.waitForFunction(() => window.__benchTarget && window.__benchTarget !== window.__tpasmPrior);
    console.log('The edited source started a fresh FreeDOS build.');
    await waitText(/^PROG\.HEX ready$/m);
    console.log('The DOS guest wrote PROG.HEX.');
    const hex = await downloadFile(controller.getByRole('button', {name: tpasmOutput, exact: true}));
    assert.equal(hex.name, tpasmOutput);
    assert.equal(hex.buffer.toString(), ':07020000A200A92B951000DC\r\n:00000001FF\r\n');

    const disk = await downloadFile(controller.getByRole('button', {name: 'Save image', exact: true}));
    const files = new Map(readDosFloppyFiles(disk.buffer).map(file => [file.name, Buffer.from(file.bytes)]));
    assert.deepEqual(files.get(tpasmOutput), hex.buffer);
    assert.match(files.get('PROG.LST').toString(), /00000204\s+95 10/);
    assert.match(files.get('PROG.ASM').toString(), /lda #\$2B/);

    await page.getByTestId('bw-file-menu-trigger').click();
    await page.getByRole('menuitem', {name: 'Machines…', exact: true}).click();
    await dialog.getByRole('searchbox', {name: 'Search firmware'}).fill('KIM-1: Wired I/O');
    await dialog.locator('[data-machine-example="kim1-wired-io"]').getByRole('button', {name: 'Open', exact: true}).click();
    await dialog.waitFor({state: 'hidden'});
    await page.getByTestId('bw-ctl-widget-kim1').waitFor();
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    const kim1Code = page.locator('[data-kim1-view="code"]:visible');
    await kim1Code.getByLabel('KIM-1 program file').setInputFiles({name: hex.name, mimeType: 'text/plain', buffer: hex.buffer});
    await kim1Code.getByText('PROG.HEX is ready to load.', {exact: true}).waitFor();
    assert.match(await kim1Code.locator('.cm-content').textContent(), /A200A92B951000DC/);
    await kim1Code.locator('[data-kim1-run-source]').click();
    await page.waitForFunction(() => {
        const kim1 = window.__board?.getDeviceState('kim1');
        return kim1?.ram[0x10] === 43 && kim1.cpu.a === 43 && !kim1.running;
    });
    assert.deepEqual(errors, []);
    console.log('TPASM assembled edited source on the 386. Its exported Intel HEX ran on the KIM-1 and stored 43 in RAM.');
} catch (error) {
    console.error(errors, await dialog.getByTestId('bw-mm-status').allTextContents(), await page.evaluate(screenText));
    throw error;
} finally {
    await browser.close();
}
