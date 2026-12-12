#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import JSZip from 'jszip';
import {openCodeActions, selectCodeLanguage} from './lib-code-actions.mjs';

const [app, program, output] = process.argv.slice(2);
assert.ok(app && program && output,
    'Usage: node scripts/verify-crisplib-basic-editor-export.mjs APP_URL LCD20_EXAMPLE.bas OUTPUT.zip');
const source = (await readFile(program, 'utf8')).replace('CRISPLIB', 'BRICKLAB').trimEnd();
assert.match(source, /FNCircuitLcd20Text\("BRICKLAB"\)/);
const origin = new URL(app).origin;
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
try {
    const page = await browser.newPage({locale: 'en-US', viewport: {width: 1440, height: 980},
        serviceWorkers: 'block', acceptDownloads: true});
    page.setDefaultTimeout(45000);
    await page.route(/.*/, route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
    await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
    await page.goto(app, {waitUntil: 'domcontentloaded'});
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    const editor = page.getByTestId('bw-code-editor').locator('.cm-content');
    await editor.waitFor({state: 'visible'});
    await selectCodeLanguage(page, '📺 BAS');
    const profile = page.getByTestId('bw-basic-profile');
    if (await profile.locator('option[value="crispbasic"]').count()) await profile.selectOption('crispbasic');
    await editor.click();
    await page.keyboard.press('ControlOrMeta+a');
    await page.keyboard.press('Backspace');
    await page.keyboard.insertText(source);
    await page.waitForFunction(() => document.querySelector('[data-testid="bw-code-editor"] .cm-content')
        ?.innerText.includes('BRICKLAB'));
    await openCodeActions(page);
    await page.getByTestId('bw-basic-export-circuit-firmware').click();
    const dialog = page.getByRole('dialog', {name: 'Choose a CrispLib firmware profile'});
    await dialog.getByRole('combobox').selectOption('stm32f030-lcd20');
    const pending = page.waitForEvent('download');
    await dialog.getByRole('button', {name: 'Continue'}).click();
    const download = await pending;
    assert.equal(download.suggestedFilename(), 'crispbasic-stm32f030-lcd20.zip');
    await download.saveAs(output);
    const zip = await JSZip.loadAsync(await readFile(output), {checkCRC32: true});
    assert.equal(await zip.file('program.bas').async('text'), source);
    assert.match(await zip.file('build.sh').async('text'), /lcd20 build stm32f030/);
    assert.match(await editor.innerText(), /BRICKLAB/);
    console.log('Code Editor downloaded the edited LCD source and matching build recipe.');
} finally {
    await browser.close();
}
