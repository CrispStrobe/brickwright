// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {selectCodeLanguage} from './lib-code-actions.mjs';

const url = process.argv[2];
assert.ok(url, 'Pass the assembled Brickwright URL');
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
const withCode = async check => {
    const page = await browser.newPage({viewport: {width: 1650, height: 1050}, locale: 'en-US', serviceWorkers: 'block'});
    page.setDefaultTimeout(45000);
    try {
        await page.addInitScript(() => {
            localStorage.setItem('bw-starter-v1-complete', '1');
            window.confirm = () => true;
        });
        page.on('dialog', dialog => dialog.accept());
        await page.goto(url, {waitUntil: 'domcontentloaded'});
        await page.getByRole('tab', {name: 'Code', exact: true}).click();
        await check(page);
    } finally {
        await page.close();
    }
};

const sample = (label, title, action, output, outputTestId) => withCode(async page => {
    await selectCodeLanguage(page, label);
    await page.getByTestId('bw-code-examples-trigger').click();
    const picker = page.getByTestId('bw-code-examples-picker');
    await picker.getByRole('searchbox').fill(title);
    await picker.getByRole('button', {name: title, exact: true}).click();
    await picker.waitFor({state: 'hidden'});
    assert.equal(await page.getByTestId('bw-device-select').inputValue(), '');
    assert.equal(await page.getByTestId('bw-code-primary-run-options').inputValue(), action);
    await page.getByTestId(action).click();
    const result = outputTestId ? page.getByTestId(outputTestId).filter({hasText: output}) :
        page.getByText(output).filter({visible: true}).last();
    await result.waitFor({timeout: 90000});
});

try {
    await sample('📺 BAS', 'Add up stock on hand', 'bw-basic-cpm-compiled-run', /STOCK\s*30/);
    await sample('λ fe', 'Calculate how many items fit', 'bw-fe-run', /\b40\b/, 'bw-fe-output');
    await sample('🔺 Forth', 'Find a perimeter on the stack', 'bw-forth-run', /\b42\b/, 'bw-code-output');
    await sample('○ Tcl', 'Count matching readings in a list', 'bw-tcl-run', /Matches: 2/, 'bw-tcl-output');
    console.log('The compiled CP/M example and all three DOS interpreter examples ran from their in-app Code profiles.');

    await withCode(async page => {
        await page.getByTestId('bw-code-examples-trigger').click();
        await page.getByTestId('bw-open-full-example-library').click();
        const gallery = page.getByRole('dialog', {name: 'Examples library'});
        await gallery.getByRole('searchbox').fill('Write a label on the SPIKE matrix');
        await gallery.getByRole('button', {name: /Write a label on the SPIKE matrix/}).click();
        await gallery.waitFor({state: 'hidden'});
        assert.equal(await page.getByTestId('bw-code-primary-run-options').inputValue(), 'bw-spike3-run');
        await page.getByTestId('bw-spike3-run').click();
        await page.getByTestId('bw-spike3-console').getByText('MATRIX READY', {exact: true}).waitFor();
        console.log('The SPIKE matrix example ran through the selected virtual-hub profile.');
    });
} finally {
    await browser.close();
}
