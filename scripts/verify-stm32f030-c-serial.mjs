// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {chromium} from 'playwright';
import {selectCodeLanguage} from './lib-code-actions.mjs';

const [url] = process.argv.slice(2);
assert.ok(url, 'Pass the assembled Brickwright URL.');
const endpoint = 'https://stc-compiler.vercel.app/compile';
const {images} = JSON.parse(readFileSync(new URL('../test/fixtures/stm32f030-c-starters.json', import.meta.url)));
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
const errors = [];

async function runExample (id, name, verify) {
    const page = await browser.newPage({viewport: {width: 1440, height: 900}, locale: 'en-US', serviceWorkers: 'block'});
    page.setDefaultTimeout(20000);
    page.on('dialog', dialog => dialog.accept());
    page.on('pageerror', error => errors.push(error.message));
    try {
        await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
        await page.goto(url);
        await page.getByRole('tab', {name: 'Code', exact: true}).click();
        await selectCodeLanguage(page, '🔧 C');
        const machine = page.getByTestId('bw-device-select');
        if (await machine.locator('option[value=stm32f030]').isDisabled()) await machine.selectOption('__all_machines__');
        await machine.selectOption('stm32f030');
        await page.getByTestId('bw-code-examples-trigger').click();
        const picker = page.getByTestId('bw-code-examples-picker');
        await picker.locator('[data-catalog=ready]').waitFor();
        await picker.getByRole('button', {name, exact: true}).click();
        assert.equal(await machine.inputValue(), 'stm32f030');

        const route = page.getByTestId('bw-code-primary-run-options');
        if (await route.count()) await route.selectOption('bw-run-direct-c');
        const matches = request => request.url() === endpoint && request.method() === 'POST';
        const requested = page.waitForRequest(matches, {timeout: 65000});
        const responded = page.waitForResponse(response => matches(response.request()), {timeout: 65000});
        await page.getByTestId('bw-run-direct-c').click();
        const [{code, target, format, language}, response] = await Promise.all([
            requested.then(request => request.postDataJSON()),
            responded
        ]);
        assert.deepEqual([target, format, language], ['stm32f030', 'bin', 'c']);
        assert.equal(createHash('sha256').update(code).digest('hex'), images[id].sourceSha256);
        assert.ok(response.ok(), `Compiler HTTP ${response.status()}`);
        const result = await response.json();
        assert.equal(result.success, true, result.error);
        await verify(page);
        assert.equal(await machine.inputValue(), 'stm32f030');
    } finally {
        await page.close();
    }
}

try {
    await runExample('serial-hello', 'Send a greeting over USART1', async page => {
        await page.getByTestId('bw-serial-console').filter({hasText: 'Hello from STM32F030!'}).filter({visible: true})
            .first().waitFor({timeout: 60000});
    });
    console.log('The STM32F030 C example compiled through the hosted toolchain and displayed its USART1 greeting.');
    await runExample('serial-echo', 'Echo typed characters in uppercase', async page => {
        const input = page.getByTestId('bw-serial-input').filter({visible: true}).first();
        await input.fill('aZ4');
        await input.press('Enter');
        await page.getByTestId('bw-serial-console').filter({hasText: /^AZ4$/}).filter({visible: true})
            .first().waitFor({timeout: 60000});
    });
    console.log('The hosted STM32F030 echo example received typed terminal input and displayed the firmware response.');
    assert.deepEqual(errors, []);
} finally {
    await browser.close();
}
