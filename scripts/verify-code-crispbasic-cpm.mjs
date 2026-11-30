// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {selectCodeLanguage} from './lib-code-actions.mjs';
import {typeIntoEditor} from './lib/type-into-editor.mjs';

const url = process.argv[2];
assert.ok(url, 'Pass a Brickwright URL built with the tested ACK CP/M endpoint');
const browser = await chromium.launch({headless: true, executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
const page = await browser.newPage({viewport: {width: 1650, height: 1050}, locale: 'en-US', serviceWorkers: 'block'});
page.setDefaultTimeout(35000);
await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
page.on('dialog', dialog => dialog.accept());
try {
    await page.goto(url, {waitUntil: 'domcontentloaded'});
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    await page.getByTestId('bw-device-select').selectOption('z80');
    await selectCodeLanguage(page, '📺 BAS');
    await page.getByTestId('bw-basic-profile').selectOption('crispbasic');
    const source = 'DIM A%(2)\nA%()=10,20,30\nPRINT A%(1)+23';
    await typeIntoEditor(page, source);
    await page.getByTestId('bw-code-actions-trigger').click();
    await page.getByTestId('bw-basic-compile-target').click();
    const targets = page.getByTestId('bw-code-target-dialog');
    assert.equal(await targets.getByRole('combobox').locator('option').count(), 34);
    await targets.getByRole('button', {name: 'Cancel'}).click();
    await page.keyboard.press('Escape');
    await page.getByTestId('bw-code-primary-run-options').selectOption('bw-basic-cpm-compiled-run');
    const response = page.waitForResponse(result => result.request().method() === 'POST' && result.url().endsWith('/compile'));
    await page.getByTestId('bw-basic-cpm-compiled-run').click();
    const artifact = await (await response).json();
    assert.equal(artifact.success, true, JSON.stringify(artifact));
    assert.equal(artifact.language, 'c');
    assert.equal(artifact.platform, 'cpm');
    assert.equal(artifact.format, 'com');
    await page.getByText('43', {exact: true}).first().waitFor();
    assert.equal(await page.getByTestId('bw-device-select').inputValue(), 'z80');
    assert.match(await page.locator('.cm-content').first().innerText(), /DIM A%\(2\)/);
    console.log('CrispBASIC array initializer compiled to C89, ran through ACK CP/M, and preserved its BASIC source.');
} finally {
    await browser.close();
}
