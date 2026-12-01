// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {selectCodeLanguage} from './lib-code-actions.mjs';

const url = process.argv[2];
assert.ok(url, 'Pass the assembled Brickwright URL');
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
try {
    const page = await browser.newPage({viewport: {width: 1600, height: 1000}, locale: 'en-US', serviceWorkers: 'block'});
    page.setDefaultTimeout(45000);
    await page.addInitScript(() => {
        localStorage.setItem('bw-starter-v1-complete', '1');
        window.confirm = message => {
            window.__exampleProfileConfirmation = message;
            return false;
        };
        window.addEventListener('bw-asm-rom-ready', event => {
            const {target, rom, image} = event.detail;
            window.__exampleBoot = {target, bytes: rom?.length ||
                image?.segments.reduce((sum, segment) => sum + segment.bytes.length, 0)};
        });
    });
    const compileRequests = [];
    page.on('request', request => {
        if (request.method() === 'POST' && new URL(request.url()).pathname === '/compile') compileRequests.push(request.url());
    });
    await page.goto(url, {waitUntil: 'domcontentloaded'});
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    await selectCodeLanguage(page, '🔧 C');
    const machine = page.getByTestId('bw-device-select');
    const profile = page.getByTestId('bw-c-profile');
    const run = page.getByTestId('bw-code-primary-run-options');
    const row = page.getByTestId('bw-c-options-row');
    await row.waitFor();
    assert.equal(await machine.inputValue(), '');
    assert.equal(await profile.inputValue(), 'bw-ack-in-app-cpm-run');
    assert.equal(await run.inputValue(), 'bw-ack-in-app-cpm-run');
    assert.equal(await profile.locator('option[value="machine:i8086"]').evaluate(option => option.disabled), true);

    const quick = page.getByTestId('bw-code-examples-picker');
    const openExamples = async () => {
        await page.getByTestId('bw-code-examples-trigger').click();
        await quick.getByTestId('bw-catalog-item').first().waitFor();
    };
    await openExamples();
    const titles = await quick.getByTestId('bw-catalog-item').locator('span').allTextContents();
    assert.ok(titles.includes('Say a message from C via Blocks'));
    assert.equal(new Set(titles).size, titles.length);
    assert.equal(await quick.getByRole('button', {name: 'A first message', exact: true}).count(), 1);
    await quick.getByRole('button', {name: 'A first message', exact: true}).click();
    assert.equal(await machine.inputValue(), '');
    assert.equal(await profile.inputValue(), 'bw-ack-in-app-cpm-run');
    assert.match(await page.getByTestId('bw-code-editor').locator('.cm-content').innerText(), /#include <stdio.h>/);
    await page.getByTestId('bw-ack-in-app-cpm-run').click();
    await page.getByText('Hello, Brickwright!', {exact: true}).first().waitFor();
    assert.deepEqual(compileRequests, []);

    await profile.selectOption('bw-run-direct-c');
    assert.equal(await run.inputValue(), 'bw-run-direct-c');
    await openExamples();
    await quick.getByRole('button', {name: 'A first message', exact: true}).click();
    assert.match(await page.evaluate(() => window.__exampleProfileConfirmation), /different run profile/);
    assert.equal(await profile.inputValue(), 'bw-run-direct-c');
    await openExamples();
    await quick.getByTestId('bw-open-full-example-library').click();

    const gallery = page.getByRole('dialog', {name: 'Examples library'});
    const distinct = (await gallery.getByTestId('bw-catalog-item').all()).map(button => button.locator('span').first());
    const galleryTitles = await Promise.all(distinct.map(span => span.textContent()));
    assert.equal(new Set(galleryTitles).size, galleryTitles.length);
    await gallery.getByTestId('bw-catalog-language-filter').selectOption('c');
    const greeting = gallery.getByTestId('bw-catalog-item').filter({hasText: 'A first message'});
    assert.equal(await greeting.count(), 1);
    await greeting.click();
    const variants = gallery.getByTestId('bw-catalog-variant');
    assert.deepEqual((await variants.evaluateAll(buttons => buttons.map(button => button.title))).sort(),
        ['c-greeting', 'c-i8086-greeting', 'c-riscv32-greeting', 'c-z80-greeting']);
    await gallery.getByRole('button', {name: 'Close', exact: true}).click();

    await profile.selectOption('__all_profiles__');
    await profile.selectOption('machine:i8086');
    await page.waitForFunction(() => document.querySelector('[data-testid="bw-device-select"]')?.value === 'i8086');
    await openExamples();
    await quick.getByRole('button', {name: 'A first message', exact: true}).click();
    assert.equal(await machine.inputValue(), 'i8086');
    assert.equal(await profile.inputValue(), 'bw-run-c-8086');
    assert.equal(await run.inputValue(), 'bw-run-c-8086');
    await row.getByRole('button', {name: 'Hide C options row'}).click();
    await row.waitFor({state: 'hidden'});
    await page.getByTestId('bw-code-actions-trigger').click();
    await page.getByText('C options', {exact: true}).click();
    await page.getByTestId('bw-c-options-menu').getByRole('button', {name: 'Show C options row'}).click();
    await row.waitFor();

    const runSimulatorExample = async (target, action) => {
        await page.evaluate(() => { window.__exampleBoot = null; });
        await page.getByTestId(action).click();
        await page.waitForFunction(machineId => window.__exampleBoot?.target === machineId &&
            window.__exampleBoot.bytes > 0, target);
        await page.getByText('Hello, Brickwright!', {exact: false}).filter({visible: true}).last().waitFor();
    };
    await runSimulatorExample('i8086', 'bw-run-c-8086');
    await profile.selectOption('__all_profiles__');
    await profile.selectOption('machine:riscv32');
    await page.waitForFunction(() => document.querySelector('[data-testid="bw-device-select"]')?.value === 'riscv32');
    await openExamples();
    await quick.getByRole('button', {name: 'A first message', exact: true}).click();
    assert.equal(await profile.inputValue(), 'bw-run-c-riscv');
    assert.equal(await page.getByTestId('bw-riscv-c-route').inputValue(), 'browser');
    await runSimulatorExample('riscv32', 'bw-run-c-riscv');

    if (process.env.BW_VERIFY_CATALOG_MATRIX === '1') {
        await openExamples();
        await quick.getByTestId('bw-open-full-example-library').click();
        const summary = await gallery.evaluate(async dialog => {
            const find = id => dialog.querySelector(`[data-testid="${id}"]`);
            const machines = find('bw-catalog-machine-filter');
            const languages = find('bw-catalog-language-filter');
            const options = select => [...select.options].map(option => option.value);
            const set = async (select, value) => {
                select.value = value;
                select.dispatchEvent(new Event('change', {bubbles: true}));
                await new Promise(resolve => setTimeout(resolve, 0));
            };
            let checked = 0;
            for (const machineId of options(machines)) {
                await set(machines, machineId);
                for (const languageId of options(languages)) {
                    await set(languages, languageId);
                    const rows = [...dialog.querySelectorAll('[data-testid="bw-catalog-item"] span:first-child')];
                    const titles = rows.map(row => row.textContent.trim());
                    if (new Set(titles).size !== titles.length) throw new Error(`Duplicate example in ${machineId}/${languageId}`);
                    checked++;
                }
            }
            return checked;
        });
        assert.ok(summary > 50);
        console.log(`Checked ${summary} live gallery machine × language filters.`);
    }

    console.log('Grouped examples, explicit variants, C profiles, and an offline CP/M execution passed.');
} finally {
    await browser.close();
}
