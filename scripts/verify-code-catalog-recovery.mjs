// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {chromium} from 'playwright';

const url = process.argv[2];
assert.ok(url, 'Pass the assembled Brickwright URL.');
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
const errors = [];

async function codePage () {
    const page = await browser.newPage({locale: 'en-US', viewport: {width: 1440, height: 900}, serviceWorkers: 'block'});
    page.setDefaultTimeout(20000);
    page.on('pageerror', error => errors.push(error.message));
    await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
    const response = await page.goto(url, {waitUntil: 'domcontentloaded'});
    assert.ok(response?.ok());
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    await page.getByTestId('bw-device-select').waitFor();
    return page;
}

const openExamples = async page => {
    await page.getByTestId('bw-code-examples-trigger').click();
    return page.getByTestId('bw-code-examples-picker');
};

try {
    const page = await codePage();
    const heldCatalog = Promise.withResolvers();
    const leftCatalog = Promise.withResolvers();
    let wiredRequests = 0;
    await page.route('**/examples/index.json', async route => {
        if (++wiredRequests === 1) {
            leftCatalog.resolve();
            await heldCatalog.promise;
            await route.fulfill({status: 503, body: 'temporarily unavailable'});
        } else {
            const response = await route.fetch();
            const data = await response.json();
            const lesson = {id: 'catalog-recovery-fixture', title: 'Mixed metadata fixture', machine: 'scratch-stage',
                files: {program: 'catalog-recovery-fixture.bw', circuit: {unusable: true}}};
            const entries = Array.isArray(data) ? data : data.examples;
            entries.push(lesson, {id: 'invalid-file-entry', files: {program: true}});
            await route.fulfill({response, json: data});
        }
    });
    await page.route('**/examples/catalog-recovery-fixture.bw', route => route.fulfill({
        contentType: 'text/plain', body: 'WHEN flag clicked:\n  say "Gallery source loaded"\n'
    }));

    try {
        const quick = await openExamples(page);
        await leftCatalog.promise;
        // The game is loaded and visible even while the wired catalogue is held indefinitely.
        await quick.locator('[title=sky_skim]').waitFor({timeout: 10000});
        console.log('PASS Scratch games are usable during a delayed wired catalog response');
        heldCatalog.resolve();
        const wiredRetry = quick.getByTestId('bw-code-example-catalog-retry');
        await wiredRetry.click();
        await wiredRetry.waitFor({state: 'hidden'});
        assert.equal(wiredRequests, 2);
        await quick.locator('[title=sky_skim]').waitFor();
        console.log('PASS wired catalog retries independently of the visible local library');

        await quick.getByTestId('bw-open-full-example-library').click();
        const dialog = page.getByRole('dialog', {name: 'Examples library'});
        const machines = dialog.getByTestId('bw-catalog-machine-filter');
        const languages = dialog.getByTestId('bw-catalog-language-filter');
        const machineOptions = () => machines.locator('option').evaluateAll(options => options.map(option => option.value));
        const languageOptions = () => languages.locator('option').evaluateAll(options => options.map(option => option.value));
        const allMachines = await machineOptions();
        const allLanguages = await languageOptions();
        await languages.selectOption('asm');
        await machines.selectOption('zx48');
        assert.equal(await languages.inputValue(), 'asm');
        assert.equal(await machines.inputValue(), 'zx48');
        assert.deepEqual(await languageOptions(), allLanguages);
        await languages.selectOption('python');
        assert.equal(await machines.inputValue(), 'zx48');
        assert.deepEqual(await machineOptions(), allMachines);
        console.log('PASS language and machine filters retain stable choices across each other');

        const targets = dialog.locator('summary').filter({hasText: 'Targets'});
        await targets.click();
        await dialog.getByRole('checkbox').first().focus();
        await page.keyboard.press('Escape');
        await dialog.waitFor();
        assert.equal(await dialog.getByRole('checkbox').first().isVisible(), false);
        assert.equal(await targets.evaluate(node => node === document.activeElement), true);
        await page.keyboard.press('Escape');
        await dialog.waitFor({state: 'hidden'});
        console.log('PASS Escape closes Targets first and restores its keyboard focus');

        const stage = await openExamples(page);
        const search = stage.getByTestId('bw-catalog-search');
        await search.fill('invalid-file-entry');
        await stage.getByText('No examples match that search.').waitFor();
        await search.fill('mixed metadata fixture');
        await stage.getByRole('button', {name: 'Mixed metadata fixture', exact: true}).click();
        await page.locator('.cm-content').getByText(/Gallery source loaded/).first().waitFor();
        assert.equal(await page.locator('input[class*="project-title-input"]').inputValue(), 'Mixed metadata fixture');
        console.log('PASS valid lessons survive malformed neighboring metadata and retain their catalog titles');
    } finally {
        heldCatalog.resolve();
        await page.close();
    }

    const offline = await codePage();
    let bundleRequests = 0;
    await offline.route('**/chunks/pseudocode-examples*.js', route =>
        ++bundleRequests === 1 ? route.abort('failed') : route.continue());
    const quick = await openExamples(offline);
    const retry = quick.getByTestId('bw-code-example-bundled-retry');
    await retry.waitFor();
    assert.ok(await quick.getByTestId('bw-catalog-item').count() > 0);
    await retry.click();
    await quick.locator('[title=sky_skim]').waitFor();
    assert.equal(bundleRequests, 2);
    console.log('PASS a Scratch bundle failure leaves local lessons available and retries only its bundle');
    assert.deepEqual(errors, []);
} finally {
    await browser.close();
}
