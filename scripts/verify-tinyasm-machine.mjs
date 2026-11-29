// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {readXkimFatImage} from '../overlay/scratch-gui/src/lib/bw-machines/kim1-xkim-fat.js';
import {tinyasmSample} from '../overlay/scratch-gui/src/lib/bw-machines/tinyasm-dos.js';

const [url, floppy, archive] = process.argv.slice(2);
assert.ok(url && floppy && archive, 'Pass the app URL, official FreeDOS boot floppy and TinyASM ZIP.');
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
const openMachines = async query => {
    await page.getByTestId('bw-file-menu-trigger').click();
    await page.getByRole('menuitem', {name: 'Machines…', exact: true}).click();
    await dialog.getByRole('searchbox', {name: 'Search firmware'}).fill(query);
};
const runMachine = async run => {
    await page.evaluate(() => { window.__tinyasmPriorTarget = window.__benchTarget; });
    await run.click();
    await dialog.waitFor({state: 'hidden'});
    await page.waitForFunction(() => window.__benchTarget && window.__benchTarget !== window.__tinyasmPriorTarget);
    await canvas.waitFor();
};
const launch = async source => {
    await openMachines('TinyASM');
    const row = dialog.locator('[data-machine-media="tinyasm-dos"]');
    const run = row.getByRole('button', {name: 'Run', exact: true});
    assert.equal(await run.isDisabled(), true);
    await row.getByTestId('bw-mm-freedos-guest-media').setInputFiles(floppy);
    assert.equal(await run.isDisabled(), true);
    await row.getByTestId('bw-mm-freedos-guest-package').setInputFiles(archive);
    if (source) await row.getByTestId('bw-mm-freedos-guest-source').setInputFiles({
        name: 'hello.asm', mimeType: 'text/plain', buffer: Buffer.from(source)
    });
    await runMachine(run);
};
const videoText = () => {
    const bytes = window.__benchTarget?.readMem('mem', 0xb8000, 4000);
    return bytes && String.fromCharCode(...bytes.filter((_, index) => index % 2 === 0));
};
const waitText = text => page.waitForFunction(
    `(() => (${videoText})()?.includes(${JSON.stringify(text)}))()`, null, {polling: 250}
);
const saveFloppy = async () => {
    const downloading = page.waitForEvent('download');
    await controller.getByRole('button', {name: 'Save image', exact: true}).click();
    const download = await downloading;
    return readFile(await download.path());
};

try {
    await page.goto(url, {waitUntil: 'domcontentloaded'});
    await launch();
    await waitText('Hello from the XT!');
    await waitText('A:\\>');
    await page.getByTestId('bw-machine-fullscreen').click();
    await page.getByRole('button', {name: 'Exit full screen', exact: true}).click();

    const changed = 'Assembled by TinyASM in DOS!';
    await launch(tinyasmSample.join('\n').replace('Hello from the XT!', changed));
    await waitText(changed);
    await waitText('A:\\>');
    const bytes = await saveFloppy();
    assert.equal(bytes.length, 720 * 1024);
    const files = new Map(readXkimFatImage(bytes).map(file => [file.name, file.bytes]));
    for (const name of ['HELLO.ASM', 'HELLO.LST']) {
        assert.ok(Buffer.from(files.get(name)).includes(changed), name);
    }
    const expectedCom = Buffer.concat([Buffer.from('ba0c01b409cd21b8004ccd21', 'hex'),
        Buffer.from(changed + '\r\n$')]);
    assert.deepEqual(Buffer.from(files.get('HELLO.COM')), expectedCom);

    await openMachines('Boot a local 8086 floppy');
    await dialog.getByTestId('bw-mm-local-xt-floppy').setInputFiles({
        name: 'tinyasm.img', mimeType: 'application/octet-stream', buffer: bytes
    });
    await runMachine(dialog.getByTestId('bw-mm-local-xt-run'));
    await waitText(changed);
    await waitText('A:\\>');
    await canvas.click();
    await page.keyboard.type('hello', {delay: 70});
    await page.keyboard.press('Enter');
    await page.waitForFunction(`(${videoText})()?.split(${JSON.stringify(changed)}).length === 3`);

    await launch('org 0x100\nmov mystery, 1\n');
    await waitText('A:\\>');
    const rejectedFiles = readXkimFatImage(await saveFloppy());
    assert.equal(rejectedFiles.some(file => file.name === 'HELLO.COM'), false);
    assert.deepEqual(errors, []);
    console.log('TinyASM assembled the sample and edited source, saved the listing and COM, ran the saved COM after reboot, and rejected invalid ASM.');
} catch (error) {
    console.error(errors, await dialog.getByTestId('bw-mm-status').allTextContents(), await page.evaluate(videoText));
    throw error;
} finally {
    await browser.close();
}
