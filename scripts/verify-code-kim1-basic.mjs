// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {selectCodeLanguage} from './lib-code-actions.mjs';
import {typeIntoEditor} from './lib/type-into-editor.mjs';

const [url] = process.argv.slice(2);
assert.ok(url, 'Pass the assembled Brickwright URL.');
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
try {
    const page = await browser.newPage({viewport: {width: 1600, height: 980}, locale: 'en-US', serviceWorkers: 'block'});
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('dialog', dialog => dialog.accept());
    await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
    await page.goto(url, {waitUntil: 'domcontentloaded'});
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    await selectCodeLanguage(page, '📺 BAS');
    const machine = page.getByTestId('bw-device-select');
    const profile = page.getByTestId('bw-basic-profile');
    await machine.selectOption('kim1');
    await page.waitForFunction(() => document.querySelector('[data-testid="bw-basic-profile"]')?.value === 'source:kim1');
    await page.getByTestId('bw-code-examples-trigger').click();
    const gallery = page.getByTestId('bw-code-examples-picker');
    const lesson = gallery.getByRole('button', {name: 'Send a KIM-1 terminal greeting', exact: true});
    await lesson.waitFor();
    assert.equal(await gallery.getByTestId('bw-catalog-item').count(), 12);
    await lesson.click();
    const listing = page.getByTestId('bw-code-editor').locator('.cm-content');
    await listing.getByText('KIM-1 BASIC READY', {exact: false}).waitFor();
    const marker = 'KIM-1 EDITED LISTING';
    await typeIntoEditor(page, `PRINT "${marker}"\nEND\n`);

    const label = 'Download C source for Expanded KIM-1';
    await page.getByTestId('bw-code-primary-download-options').selectOption({label});
    const [download] = await Promise.all([
        page.waitForEvent('download'), page.getByRole('button', {name: label, exact: true}).click()
    ]);
    assert.equal(download.suggestedFilename(), 'kim1-basic.c');
    const source = await readFile(await download.path(), 'utf8');
    assert.match(source, /^\/\* CrispBASIC C89 target: kim1 \*\//);
    const literal = Array.from(marker, char => `\\${char.charCodeAt(0).toString(8).padStart(3, '0')}`).join('');
    assert.ok(source.includes(`"${literal}"`), 'the compact compiler emitted the edited string bytes');
    assert.ok((await listing.innerText()).includes(marker));
    assert.equal(await machine.inputValue(), 'kim1');
    assert.equal(await profile.inputValue(), 'source:kim1');
    assert.equal(await page.getByTestId('bw-code-primary-run-options').count(), 0);
    assert.deepEqual(errors, []);
    console.log('KIM-1 BASIC passed machine and profile selection, twelve lessons, and edited C89 download.');
} finally {
    await browser.close();
}
