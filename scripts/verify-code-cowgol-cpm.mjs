// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {selectCodeLanguage} from './lib-code-actions.mjs';
import {typeIntoEditor} from './lib/type-into-editor.mjs';

const url = process.argv[2];
assert.ok(url, 'Pass the URL of the assembled Brickwright frontend');
const browser = await chromium.launch({headless: true, executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
const page = await browser.newPage({viewport: {width: 1650, height: 1050}, locale: 'en-US', serviceWorkers: 'block'});
page.setDefaultTimeout(35000);
await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
page.on('dialog', dialog => dialog.accept());
page.on('pageerror', error => console.error('Page error:', error.message));
try {
    await page.goto(url, {waitUntil: 'domcontentloaded'});
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    await page.getByTestId('bw-device-select').selectOption('z80');
    await selectCodeLanguage(page, '🐄 Cowgol');
    const source = output => `include "cowgol.coh";\ninclude "brickwright.coh";\nbw_print_number(${output} as int32);\n`;
    await typeIntoEditor(page, source(4242));
    await page.getByTestId('bw-cowgol-native-run').click();
    await page.getByText('4242', {exact: true}).first().waitFor();

    await typeIntoEditor(page, source(8080));
    const runOptions = page.getByTestId('bw-code-primary-run-options');
    const other = await runOptions.locator('option').filter({hasText: 'CP/M (8080)'}).getAttribute('value');
    await runOptions.selectOption(other);
    await page.getByRole('button', {name: /CP\/M \(8080\)/}).first().click();
    await page.getByText('8080', {exact: true}).first().waitFor();
    console.log('Both Cowgol CP/M options compiled in the browser worker and printed the expected guest output.');
} finally {
    await browser.close();
}
