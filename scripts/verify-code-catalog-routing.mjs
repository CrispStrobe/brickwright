// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {chromium} from 'playwright';

const [url] = process.argv.slice(2);
assert.ok(url, 'Pass the assembled Brickwright URL.');
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
const errors = [];
try {
    const page = await browser.newPage({viewport: {width: 1600, height: 1000}, locale: 'en-US', serviceWorkers: 'block'});
    page.setDefaultTimeout(25000);
    page.on('pageerror', error => errors.push(error.message));
    page.on('dialog', dialog => dialog.accept());
    await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
    await page.goto(url, {waitUntil: 'domcontentloaded'});
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    let catalogRequests = 0;
    await page.route('**/examples/index.json', route =>
        ++catalogRequests === 1 ? route.fulfill({status: 503, body: 'temporarily unavailable'}) : route.continue());

    const openQuick = async () => {
        await page.getByTestId('bw-code-examples-trigger').click();
        return page.getByTestId('bw-code-examples-picker');
    };
    let quick = await openQuick();
    const retry = quick.getByTestId('bw-code-example-catalog-retry');
    await retry.waitFor();
    await retry.click();
    await retry.waitFor({state: 'hidden'});
    const filter = quick.getByTestId('bw-catalog-search');
    await filter.fill('calculátor a2 simulator');
    const calculator = quick.getByRole('button', {name: 'A2 calculator faceplate (controller panel)', exact: true});
    await calculator.click();
    await page.locator('[data-bw-stage-dock=controller]').waitFor();
    const code = page.getByTestId('bw-code-editor').locator('.cm-content');
    await code.getByText('set acc to 0', {exact: false}).first().waitFor();
    const codeBefore = await code.textContent();
    assert.match(codeBefore, /set acc to 0/);
    console.log('The quick picker recovers from HTTP 503 and finds a standalone Controller lesson using accent-insensitive terms.');

    let readPassiveSource = false;
    await page.route('**/21-resistor-led/program.bw', route => {
        readPassiveSource = true;
        return route.continue();
    });
    quick = await openQuick();
    await quick.getByTestId('bw-open-full-example-library').click();
    let library = page.getByRole('dialog', {name: 'Examples library'});
    const search = library.getByTestId('bw-catalog-search');
    const language = library.getByTestId('bw-catalog-language-filter');
    await search.fill('réSistor LED no MCU');
    await language.selectOption('pseudocode');
    assert.equal(await library.getByRole('button', {name: /Resistor \+ LED \(no MCU\)/}).count(), 0);
    await language.selectOption('');
    await library.getByRole('button', {name: /Resistor \+ LED \(no MCU\)/}).click();
    await library.waitFor({state: 'hidden'});
    await page.waitForFunction(() => window.__bwActiveExample?.id === '21-resistor-led');
    assert.equal(await code.textContent(), codeBefore);
    assert.equal(readPassiveSource, false);
    await page.locator('[data-testid="bw-circuit-panel-designer"]').first().waitFor();
    console.log('The full library opens the passive resistor circuit in the right pane and preserves the Code draft.');

    quick = await openQuick();
    await quick.getByTestId('bw-open-full-example-library').click();
    library = page.getByRole('dialog', {name: 'Examples library'});
    await library.getByTestId('bw-catalog-machine-filter').selectOption('pdp11-v7');
    await library.getByTestId('bw-catalog-search').fill('42 unix v7');
    await library.getByTestId('bw-catalog-item').filter({hasText: 'Print 42 on UNIX V7'}).click();
    const variants = await library.getByTestId('bw-catalog-variant').allTextContents();
    assert.equal(variants.length, 4);
    assert.ok(variants.every(label => /ACK \(in-app WASM\)/.test(label) &&
        (label.match(/PDP-11/g) || []).length === 1), variants.join('\n'));
    console.log('UNIX V7 variants identify the ACK compiler and show the machine once.');
    assert.deepEqual(errors, []);
} finally {
    await browser.close();
}
