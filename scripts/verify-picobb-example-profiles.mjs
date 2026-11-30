// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {selectCodeLanguage} from './lib-code-actions.mjs';

const url = process.argv[2];
assert.ok(url, 'Pass the assembled Brickwright URL');
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
try {
    const page = await browser.newPage({viewport: {width: 1650, height: 1050}, locale: 'en-US', serviceWorkers: 'block'});
    page.setDefaultTimeout(35000);
    await page.addInitScript(() => {
        localStorage.setItem('bw-starter-v1-complete', '1');
        window.confirm = message => {
            window.__profileConfirmation = message;
            return window.__acceptProfileChange === true;
        };
        window.addEventListener('bw-machine-media-load', event => {
            if (event.detail.picoBasicCommands) window.__picoCommands = event.detail.picoBasicCommands;
        });
    });
    await page.goto(url, {waitUntil: 'domcontentloaded'});
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    await page.getByTestId('bw-device-select').selectOption('pico');
    await selectCodeLanguage(page, '📺 BAS');
    const profile = page.getByTestId('bw-basic-profile');
    await profile.locator('optgroup[label="Other machines"]').waitFor({state: 'attached'});
    await profile.selectOption('pico-crispbasic');
    const openQuick = async () => {
        await page.getByTestId('bw-code-examples-trigger').click();
        const quick = page.getByTestId('bw-code-examples-picker');
        await quick.getByTestId('bw-catalog-item').first().waitFor();
        return quick;
    };
    let quick = await openQuick();
    const first = quick.getByRole('button', {name: 'A first message', exact: true});
    assert.equal(await first.count(), 1);
    await first.click();
    assert.equal(await profile.inputValue(), 'pico-crispbasic');
    const editor = page.getByTestId('bw-code-editor').locator('.cm-content');
    assert.match(await editor.innerText(), /10 PRINT "HELLO, BRICKWRIGHT!"/);
    await page.getByTestId('bw-basic-run').click();
    await page.waitForFunction(() => window.__picoCommands?.at(-1) === 'RUN');
    assert.deepEqual(await page.evaluate(() => window.__picoCommands), ['10 PRINT "HELLO, BRICKWRIGHT!"', '20 END', 'RUN']);
    const terminal = page.getByTestId('bw-picobb-terminal').locator('.xterm-rows');
    await terminal.getByText(/^HELLO, BRICKWRIGHT!$/).waitFor();
    assert.doesNotMatch(await terminal.innerText(), /65280|PROC_crispBegin/);

    quick = await openQuick();
    await quick.getByTestId('bw-open-full-example-library').click();
    const gallery = page.getByRole('dialog', {name: 'Examples library'});
    await gallery.getByTestId('bw-catalog-machine-filter').selectOption('pico');
    await gallery.getByTestId('bw-catalog-language-filter').selectOption('basic');
    const greeting = gallery.getByTestId('bw-catalog-item').filter({hasText: 'A first message'});
    assert.equal(await greeting.count(), 1);
    await greeting.click();
    const stefan = gallery.getByTestId('bw-catalog-variant').filter({hasText: 'Stefan’s BASIC'});
    await stefan.click();
    await page.waitForFunction(() => window.__profileConfirmation?.includes('Stefan’s BASIC'));
    assert.equal(await profile.inputValue(), 'pico-crispbasic');
    await page.evaluate(() => { window.__acceptProfileChange = true; });
    await stefan.click();
    await page.waitForFunction(() => document.querySelector('[data-testid="bw-basic-profile"]')?.value === 'pico-stefan');
    console.log('PicoBB plain output, scoped BASIC examples, and confirmed profile changes passed.');
} finally {
    await browser.close();
}
