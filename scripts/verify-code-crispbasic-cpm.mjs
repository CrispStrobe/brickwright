// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {selectCodeLanguage} from './lib-code-actions.mjs';
import {typeIntoEditor} from './lib/type-into-editor.mjs';

const url = process.argv[2];
assert.ok(url, 'Pass a Brickwright URL with the packaged CrispBASIC and ACK compilers');
const browser = await chromium.launch({headless: true, executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
try {
    const page = await browser.newPage({viewport: {width: 1650, height: 1050}, locale: 'en-US', serviceWorkers: 'block'});
    const origin = new URL(url).origin;
    const posts = [];
    page.on('request', request => { if (request.method() === 'POST') posts.push(request.url()); });
    await page.route('**/*', route =>
        new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
    page.setDefaultTimeout(45000);
    await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
    page.on('dialog', dialog => dialog.accept());
    await page.goto(url, {waitUntil: 'domcontentloaded'});
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    await page.getByTestId('bw-device-select').selectOption('z80');
    await selectCodeLanguage(page, '📺 BAS');
    await page.getByTestId('bw-basic-profile').selectOption('crispbasic-cpm');
    const source = 'DIM A%(2)\nA%()=10,20,30\nPRINT A%(1)+23';
    await typeIntoEditor(page, source);
    await page.getByTestId('bw-code-actions-trigger').click();
    await page.getByTestId('bw-basic-compile-target').click();
    const targets = page.getByTestId('bw-code-target-dialog');
    const targetIds = await targets.getByRole('combobox').locator('option').evaluateAll(options =>
        options.map(option => option.value));
    assert.ok(targetIds.includes('cpm8080'));
    assert.equal(new Set(targetIds).size, targetIds.length);
    await targets.getByRole('button', {name: 'Cancel'}).click();
    await page.keyboard.press('Escape');
    const run = page.getByTestId('bw-basic-cpm-compiled-run');
    const compiler = '**/static/crispbasic-compiler/src/compiler/index.mjs';
    const release = Promise.withResolvers();
    try {
        await page.route(compiler, async route => {
            await release.promise;
            await route.continue();
        });
        await Promise.all([page.waitForRequest(compiler), run.click()]);
        const c = page.getByTestId('bw-lang-row').getByRole('button', {name: '🔧 C', exact: true});
        assert.ok(await c.isEnabled(), 'the C tab must remain selectable during BASIC compilation');
        await page.getByTestId('bw-code-stop').click();
        await run.and(page.locator(':enabled')).waitFor();
        release.resolve();
        await page.unroute(compiler);
    } finally {
        release.resolve();
    }
    await run.click();
    await page.locator('[data-bw-stage-dock="controller"]').getByText('43', {exact: true}).first().waitFor();
    assert.deepEqual(posts, []);
    assert.equal(await page.getByTestId('bw-device-select').inputValue(), 'z80');
    assert.match(await page.locator('.cm-content').first().innerText(), /DIM A%\(2\)/);
    console.log('CrispBASIC array initializer compiled to C89, ran through ACK CP/M, and preserved its BASIC source.');
} finally {
    await browser.close();
}
