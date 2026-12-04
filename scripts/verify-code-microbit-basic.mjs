// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {openCodeActions, selectCodeLanguage} from './lib-code-actions.mjs';
import {typeIntoEditor} from './lib/type-into-editor.mjs';

const url = process.argv[2];
assert.ok(url, 'Pass the assembled Brickwright URL');
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
try {
    const page = await browser.newPage({viewport: {width: 1550, height: 960}, locale: 'en-US', serviceWorkers: 'block'});
    await page.addInitScript(() => {
        localStorage.setItem('bw-starter-v1-complete', '1');
        localStorage.setItem('bw-right-pane-hidden', '0');
        localStorage.setItem('bw-diagnostic-capture', '1');
        window.__firmwareLaunches = 0;
        window.addEventListener('bw-asm-rom-ready', () => { window.__firmwareLaunches += 1; });
    });
    page.on('dialog', dialog => dialog.accept());
    await page.goto(url, {waitUntil: 'domcontentloaded'});
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    const machine = page.getByTestId('bw-device-select');
    await machine.selectOption('microbit');
    await page.waitForFunction(() => document.querySelector('[data-testid=bw-device-select]')?.value === 'microbit');
    await selectCodeLanguage(page, '📺 BAS');
    const profile = page.getByTestId('bw-basic-profile');
    assert.match(await profile.locator('option:checked').textContent(), /CrispBASIC \(in app\)/);
    assert.deepEqual(await profile.locator('option:enabled').evaluateAll(options => options.map(option => option.value)),
        ['crispbasic', '__all_profiles__']);
    const verifyBrowserOutput = async (control, message) => {
        await typeIntoEditor(page, `PRINT "${message}"\nEND\n`);
        const selectedRun = page.getByTestId('bw-code-primary-run-options').locator('option:checked');
        assert.match(await selectedRun.textContent(), /Run BASIC in app/);
        await control.click();
        // gate-shapes-allow (EVENT-AS-STATE): each call prints its own message (BASIC HOST ONE / TWO), so only this run satisfies it.
        await page.getByTestId('bw-basic-output').filter({hasText: message}).waitFor();
        assert.equal(await machine.inputValue(), 'microbit');
    };
    const run = page.getByTestId('bw-basic-run');
    await verifyBrowserOutput(run, 'BASIC HOST ONE');
    await verifyBrowserOutput(page.getByTitle('Go', {exact: true}), 'BASIC HOST TWO');
    await openCodeActions(page);
    const [download] = await Promise.all([
        page.waitForEvent('download'),
        page.getByTestId('bw-basic-compile-menu').filter({hasText: 'Download C source for micro:bit V2'}).click()
    ]);
    assert.equal(download.suggestedFilename(), 'microbit-v2-basic.c');
    const c = await readFile(await download.path(), 'utf8');
    assert.match(c, /^\/\* CrispBASIC C99 target: microbit-v2 \*\//);
    assert.match(c, /crispbasic_sdk_init/);
    assert.equal(await machine.inputValue(), 'microbit');
    assert.equal(await profile.inputValue(), 'crispbasic');
    assert.match(await page.locator('.cm-content').innerText(), /PRINT "BASIC HOST TWO"/);
    assert.equal(await page.evaluate(() => window.__firmwareLaunches), 0);
    await page.getByTestId('bw-settings-menu-trigger').click();
    await page.getByText('Debug log…', {exact: true}).click();
    const log = await page.getByLabel('Diagnostic log entries').inputValue();
    assert.equal((log.match(/BASIC execution resolved .*"machine":"microbit","execution":"browser-wasm"/g) || []).length, 2);
    console.log('micro:bit BASIC identifies browser execution for Run and green flag, then downloads explicit V2 SDK C.');
} finally {
    await browser.close();
}
