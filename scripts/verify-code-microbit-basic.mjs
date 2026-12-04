// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {selectCodeLanguage} from './lib-code-actions.mjs';
import {typeIntoEditor} from './lib/type-into-editor.mjs';
import {validateMicrobitBasicHex} from '../overlay/scratch-gui/src/lib/bw-debug/microbit-basic-firmware.js';

const url = process.argv[2];
const compilerUrl = process.argv[3];
assert.ok(url, 'Pass the assembled Brickwright URL.');
const browser = await chromium.launch({
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
    headless: process.env.BW_BROWSER_HEADED !== '1'
});

try {
    const page = await browser.newPage({viewport: {width: 1600, height: 980}, locale: 'en-US', serviceWorkers: 'block'});
    page.setDefaultTimeout(30_000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('dialog', dialog => dialog.accept());
    await page.addInitScript(() => {
        localStorage.setItem('bw-starter-v1-complete', '1');
        localStorage.setItem('bw-right-pane-hidden', '0');
        localStorage.setItem('bw-diagnostic-capture', '1');
        window.__firmwareLaunches = 0;
        window.addEventListener('bw-asm-rom-ready', () => { window.__firmwareLaunches += 1; });
    });
    await page.goto(url, {waitUntil: 'domcontentloaded'});
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    await selectCodeLanguage(page, '📺 BAS');
    const machine = page.getByTestId('bw-device-select');
    const profile = page.getByTestId('bw-basic-profile');
    await page.waitForFunction(() => document.querySelector('[data-testid="bw-basic-profile"]')?.value === 'crispbasic');
    await machine.selectOption('microbit');
    await page.waitForFunction(() => document.querySelector('[data-testid="bw-basic-profile"]')?.value === 'source:microbit-v2');
    const host = profile.locator('optgroup option[value="crispbasic"]');
    assert.equal(await host.evaluate(option => option.disabled), true);
    assert.equal(await page.getByTestId('bw-code-primary-run-options').count(), 0);

    await page.getByTestId('bw-code-examples-trigger').click();
    const examples = page.getByTestId('bw-code-examples-picker');
    const greeting = examples.getByRole('button', {name: 'A first message', exact: true});
    await greeting.waitFor();
    assert.ok(await examples.getByTestId('bw-catalog-item').count() >= 12);
    await greeting.click();
    await page.getByTestId('bw-code-editor').locator('.cm-content').getByText(/HELLO, BRICKWRIGHT!/).waitFor();
    await page.getByTestId('bw-code-primary-download-options').selectOption('bw-basic-compile');
    const [download] = await Promise.all([
        page.waitForEvent('download'),
        page.getByRole('button', {name: 'Download C source for micro:bit V2', exact: true}).click()
    ]);
    assert.equal(download.suggestedFilename(), 'microbit-v2-basic.c');
    const source = await readFile(await download.path(), 'utf8');
    assert.match(source, /^\/\* CrispBASIC C99 target: microbit-v2 \*\//);
    assert.match(source, /crispbasic_sdk_init/);
    assert.equal(await machine.inputValue(), 'microbit');
    assert.equal(await profile.inputValue(), 'source:microbit-v2');
    assert.match(await page.locator('.cm-content').innerText(), /HELLO, BRICKWRIGHT!/);

    const downloads = page.getByTestId('bw-code-primary-download-options');
    const firmwareOption = downloads.locator('option[value="bw-basic-microbit-hex"]');
    if (compilerUrl) {
        await firmwareOption.waitFor({state: 'attached'});
        await downloads.selectOption('bw-basic-microbit-hex');
        const build = page.getByRole('button', {name: 'Build and download micro:bit V2 HEX', exact: true});
        const compile = async message => {
            await typeIntoEditor(page, `PRINT "${message}"\nPRINT 4.25\nEND\n`);
            const [file, reply] = await Promise.all([
                page.waitForEvent('download', {timeout: 310_000}),
                page.waitForResponse(response => response.url() === compilerUrl && response.request().method() === 'POST',
                    {timeout: 310_000}),
                build.click()
            ]);
            assert.equal(reply.ok(), true);
            assert.match(reply.request().postDataJSON().source, new RegExp(message));
            assert.equal(file.suggestedFilename(), 'microbit-v2-basic.hex');
            const hex = validateMicrobitBasicHex(await readFile(await file.path(), 'utf8'));
            assert.equal(hex, (await reply.json()).hex);
            assert.equal(await machine.inputValue(), 'microbit');
            return hex;
        };
        assert.notEqual(await compile('FIRST BUILD'), await compile('SECOND BUILD'));
        console.log('The micro:bit download action compiled two edited BASIC listings and returned distinct nRF52833 Intel HEX images.');
    } else assert.equal(await firmwareOption.count(), 0);

    await profile.selectOption('__all_profiles__');
    await page.waitForFunction(() =>
        document.querySelector('[data-testid="bw-basic-profile"] option[value="crispbasic"]')?.disabled === false);
    await profile.selectOption('crispbasic');
    await page.waitForFunction(() => {
        const machine = document.querySelector('[data-testid="bw-device-select"]');
        const profile = document.querySelector('[data-testid="bw-basic-profile"]');
        return machine?.value === '' && profile?.value === 'crispbasic';
    });
    for (const [run, message] of [[page.getByTestId('bw-basic-run'), 'BASIC HOST ONE'],
        [page.getByTitle('Go', {exact: true}), 'BASIC HOST TWO']]) {
        await typeIntoEditor(page, `PRINT "${message}"\nEND\n`);
        await run.click();
        await page.getByTestId('bw-basic-output').filter({hasText: message}).waitFor();
        assert.equal(await machine.inputValue(), '');
    }
    assert.equal(await page.evaluate(() => window.__firmwareLaunches), 0);
    await page.getByTestId('bw-settings-menu-trigger').click();
    await page.getByText('Debug log…', {exact: true}).click();
    const log = await page.getByLabel('Diagnostic log entries').inputValue();
    assert.equal((log.match(/BASIC execution resolved .*"machine":"scratch-stage","execution":"browser-wasm"/g) || []).length, 2);
    await page.keyboard.press('Escape');
    assert.equal(await machine.locator('option[value="calliopemini"]').evaluate(option => option.disabled), true);
    await machine.selectOption('__all_machines__');
    await machine.selectOption('calliopemini');
    await page.waitForFunction(() => document.querySelector('[data-testid="bw-device-select"]')?.value === 'calliopemini');
    await page.waitForFunction(() => {
        const profile = document.querySelector('[data-testid="bw-basic-profile"]');
        return !profile || profile.value === '';
    });
    assert.deepEqual(errors, []);
    console.log('micro:bit V2 exported C99 from BASIC. The host profile required an explicit switch to Scratch stage. Calliope offered no BASIC runner.');
} finally {
    await browser.close();
}
