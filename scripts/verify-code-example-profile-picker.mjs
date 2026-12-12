// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {closeCodeActions, openCodeActions, selectCodeLanguage} from './lib-code-actions.mjs';
import spectrumCExamples from '../overlay/scratch-gui/src/lib/code-example-spectrum-c.js';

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
            return window.__approveExampleMachineSwitch === true;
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
        await quick.locator('[data-catalog=ready]').waitFor();
    };
    await openExamples();
    const titles = await quick.getByTestId('bw-catalog-item').locator('span').allTextContents();
    assert.ok(!titles.includes('Say a message from C via Blocks'));
    assert.equal(new Set(titles).size, titles.length);
    assert.equal(await quick.getByRole('button', {name: 'A first message', exact: true}).count(), 1);
    await quick.getByRole('button', {name: 'A first message', exact: true}).click();
    assert.equal(await machine.inputValue(), '');
    assert.equal(await profile.inputValue(), 'bw-ack-in-app-cpm-run');
    await page.getByTestId('bw-code-editor').locator('.cm-content').getByText('#include <stdio.h>').waitFor();
    await page.getByTestId('bw-ack-in-app-cpm-run').click();
    await page.getByText('Hello, Brickwright!', {exact: true}).first().waitFor();
    assert.deepEqual(compileRequests, []);

    await profile.selectOption('bw-run-direct-c');
    assert.equal(await run.inputValue(), 'bw-run-direct-c');
    await openExamples();
    assert.equal(await quick.getByRole('button', {name: 'A first message', exact: true}).count(), 0);
    await quick.getByRole('button', {name: 'Say a message from C via Blocks', exact: true}).waitFor();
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
    const variantNames = await variants.allTextContents();
    assert.ok(variantNames.length > 1, 'The greeting has variants for multiple targets');
    assert.equal(new Set(variantNames).size, variantNames.length);
    await gallery.locator('[data-testid="bw-catalog-variant"][title="c-greeting"]').click();
    await page.waitForFunction(() => /different run profile/.test(window.__exampleProfileConfirmation || ''));
    assert.equal(await profile.inputValue(), 'bw-run-direct-c');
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
    await closeCodeActions(page);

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
    // A machine with a single C profile only shows the compiler choice
    // or hides the row. Check the actual Run selection in both cases.
    assert.equal(await profile.count(), 0);
    assert.equal(await run.inputValue(), 'bw-run-c-riscv');
    assert.equal(await page.getByTestId('bw-riscv-c-route').inputValue(), 'browser');
    await runSimulatorExample('riscv32', 'bw-run-c-riscv');

    if (process.env.BW_VERIFY_CATALOG_MATRIX === '1' || process.env.BW_CODE_CATALOG_INVENTORY) {
        await openExamples();
        await quick.getByTestId('bw-open-full-example-library').click();
        const cells = await gallery.evaluate(async dialog => {
            const find = id => dialog.querySelector(`[data-testid="${id}"]`);
            const machines = find('bw-catalog-machine-filter');
            const languages = find('bw-catalog-language-filter');
            const options = select => [...select.options].map(option => option.value);
            const set = async (select, value) => {
                select.value = value;
                select.dispatchEvent(new Event('change', {bubbles: true}));
                await new Promise(resolve => setTimeout(resolve, 0));
            };
            const cells = [];
            for (const machineId of options(machines)) {
                await set(machines, machineId);
                for (const languageId of options(languages)) {
                    await set(languages, languageId);
                    const rows = [...dialog.querySelectorAll('[data-testid="bw-catalog-item"] span:first-child')];
                    const titles = rows.map(row => row.textContent.trim());
                    if (new Set(titles).size !== titles.length) throw new Error(`Duplicate example in ${machineId}/${languageId}`);
                    cells.push({machine: machineId, language: languageId, titles});
                }
            }
            return cells;
        });
        assert.ok(cells.length > 50);
        if (process.env.BW_CODE_CATALOG_INVENTORY) {
            const response = await page.request.get(new URL('brickwright-build.json', url).href);
            const build = response.ok() ? await response.json() : null;
            await writeFile(process.env.BW_CODE_CATALOG_INVENTORY, JSON.stringify({build, cells}, null, 2) + '\n');
        }
        console.log(`Checked ${cells.length} live gallery machine × language filters.`);
    }

    // The Machines handoff names the execution core z80 for both Spectrum variants.
    // The picker must use the machine in the boot config and must not inherit a BASIC host route.
    for (const [id, label] of [['zx48', 'ZX Spectrum 48K'], ['zx128', 'ZX Spectrum 128K']]) {
        await page.evaluate(({id, label}) => window.dispatchEvent(new CustomEvent('bw-code-machine-selected', {
            detail: {kind: 'z80', config: {machine: id}, title: label}
        })), {id, label});
        await page.waitForFunction(value => document.querySelector('[data-testid="bw-device-select"]')?.value === value, id);
        // Spectrum C has one route. Other machines are accessible from
        // C options in More Code controls, including after a handoff.
        assert.equal(await row.count(), 0);
        await openCodeActions(page);
        const menu = page.getByTestId('bw-code-actions-menu');
        await menu.getByText('C options', {exact: true}).click();
        const spectrumProfile = menu.getByTestId('bw-c-options-menu').getByTestId('bw-c-profile');
        await spectrumProfile.waitFor();
        assert.equal(await spectrumProfile.inputValue(), 'bw-run-c-spectrum');
        await closeCodeActions(page);
        await openExamples();
        assert.equal(await quick.getByTestId('bw-catalog-panel').getAttribute('data-device'), id);
        assert.equal(await profile.count(), 0);
        assert.equal(await run.inputValue(), 'bw-run-c-spectrum');
        const spectrumTitles = spectrumCExamples.map(example => example.title.en).sort();
        const quickTitles = await quick.getByTestId('bw-catalog-item').locator('span').allTextContents();
        assert.deepEqual(quickTitles.map(title => title.trim()).sort(), spectrumTitles, `${label} C examples`);
        await quick.getByTestId('bw-open-full-example-library').click();
        const machineFilter = gallery.getByTestId('bw-catalog-machine-filter');
        await machineFilter.selectOption(id);
        await gallery.getByTestId('bw-catalog-language-filter').selectOption('basic');
        const countdown = gallery.getByTestId('bw-catalog-item').filter({hasText: 'A countdown'});
        assert.equal(await countdown.count(), 0, `${label} must exclude the Scratch stage BASIC lesson`);
        await machineFilter.selectOption('stage');
        await countdown.waitFor();
        assert.equal(await countdown.count(), 1);
        await gallery.getByRole('button', {name: 'Close', exact: true}).click();
    }

    if (!await gallery.isVisible()) {
        await openExamples();
        await quick.getByTestId('bw-open-full-example-library').click();
    }
    await gallery.getByTestId('bw-catalog-machine-filter').selectOption('arduino-uno');
    await gallery.getByTestId('bw-catalog-language-filter').selectOption('asm');
    await gallery.getByTestId('bw-catalog-search').fill('Blink 0');
    const blink = gallery.getByTestId('bw-catalog-item').filter({hasText: 'Blink 0'});
    const editor = page.getByTestId('bw-code-editor').locator('.cm-content');
    const before = {machine: await machine.inputValue(), profile: await run.inputValue(),
        source: await editor.innerText()};
    assert.ok(before.machine && before.machine !== 'arduino-uno', 'Blink 0 must require a machine switch');
    await page.evaluate(() => {
        window.__exampleProfileConfirmation = null;
        window.__approveExampleMachineSwitch = false;
    });
    await blink.click();
    await page.waitForFunction(() => /Blink 0.*switch from/i.test(window.__exampleProfileConfirmation || ''));
    assert.deepEqual({machine: await machine.inputValue(), profile: await run.inputValue(),
        source: await editor.innerText()}, before, 'cancelling the example preserves the current Code session');

    await page.evaluate(() => {
        window.__exampleProfileConfirmation = null;
        window.__approveExampleMachineSwitch = true;
    });
    await blink.click();
    await page.waitForFunction(() => /Blink 0.*switch from/i.test(window.__exampleProfileConfirmation || ''));
    await page.waitForFunction(() => document.querySelector('[data-testid="bw-device-select"]')?.value === 'arduino-uno');
    assert.equal(await page.locator('[data-code-language-tab=asm]').getAttribute('aria-pressed'), 'true');
    assert.match(await editor.innerText(), /PB0|PORTB|out/i);
    console.log('Grouped examples, explicit variants, C profiles, Spectrum machine scope, offline CP/M and the cross-machine assembly example passed.');
} finally {
    await browser.close();
}
