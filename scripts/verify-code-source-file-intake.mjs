#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
// Serve a production build on localhost and pass its URL as the first argument.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {openCodeActions} from './lib-code-actions.mjs';

const url = process.argv[2];
assert.ok(url, 'Pass the production Brickwright URL.');
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
try {
    const page = await browser.newPage({locale: 'en-US', viewport: {width: 1440, height: 900}, acceptDownloads: true});
    page.setDefaultTimeout(30_000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('dialog', dialog => dialog.accept());
    await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
    const response = await page.goto(url, {waitUntil: 'domcontentloaded'});
    assert.ok(response?.ok());
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    const machine = page.getByTestId('bw-device-select');
    const source = page.getByTestId('bw-code-editor').locator('.cm-content').first();
    const machineIs = id => page.waitForFunction(value =>
        document.querySelector('[data-testid="bw-device-select"]')?.value === value, id);
    const select = async id => {
        await machine.selectOption(id);
        await machineIs(id);
    };
    const open = async (name, contents) => {
        await openCodeActions(page);
        await page.getByTestId('bw-open-file').locator('input[type=file]').setInputFiles({
            name, mimeType: 'text/plain', buffer: Buffer.from(contents)
        });
    };
    const contains = text => source.filter({hasText: text}).waitFor();

    await select('microbit');
    await open('microbit.py', 'print("FILE_MICROBIT")\n');
    await contains('FILE_MICROBIT');
    await machineIs('microbit');
    await page.getByTestId('bw-micropython-bar').waitFor();
    assert.equal(await page.getByTestId('bw-microbit-flash').isEnabled(), true);
    assert.equal(await source.getAttribute('contenteditable'), 'true');
    await source.press('End');
    await page.keyboard.insertText(' # edited');
    await contains('# edited');
    await page.getByTestId('bw-code-run').click();
    const simulator = page.getByTestId('bw-microbit-sim-pane');
    await simulator.getByTestId('bw-microbit-serial').getByText('FILE_MICROBIT', {exact: false}).waitFor();
    await simulator.getByTestId('bw-microbit-stop').click();
    console.log('PASS imported MicroPython is editable and runs on micro:bit');

    await open('bad.py', 'print("discard")\u0000');
    await page.locator('[data-testid="bw-code-editor"][data-code-operation-status*="not a plain-text source file"]').waitFor();
    await contains('FILE_MICROBIT');
    await machineIs('microbit');
    console.log('PASS a disguised binary preserves source and machine');

    await open('led.bw', '\uFEFFDEVICE ARDUINO-UNO\nCLOCK 16000000\n');
    await contains('ARDUINO-UNO');
    await machineIs('arduino-uno');
    await open('same-board.c', 'int main(void) { return 53; }\n');
    await contains('return 53');
    await machineIs('arduino-uno');
    console.log('PASS declared device and compatible C source keep the intended board');

    await open('plain.py', 'print("FILE_IN_APP")\n');
    await contains('FILE_IN_APP');
    await machineIs('');
    await page.getByTestId('bw-micropython-bar').waitFor({state: 'detached'});
    await page.getByTestId('bw-code-run').click();
    await page.getByTestId('bw-code-output').getByText('FILE_IN_APP', {exact: true}).waitFor();
    console.log('PASS host Python leaves the AVR route and runs in app');

    const listing = '10 PRINT "FILE_BASIC"\n20 END\n';
    await open('numbered.BAS', listing);
    await contains('FILE_BASIC');
    await openCodeActions(page);
    const saving = page.waitForEvent('download');
    await page.getByTestId('bw-save-file').click();
    const download = await saving;
    assert.equal(download.suggestedFilename(), 'numbered.BAS');
    assert.equal(await readFile(await download.path(), 'utf8'), listing);
    console.log('PASS BASIC Save writes the original filename and exact source');
    assert.deepEqual(errors, []);
} finally {
    await browser.close();
}
