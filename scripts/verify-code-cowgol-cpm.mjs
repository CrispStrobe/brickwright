// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {openCodeInfo, selectCodeLanguage} from './lib-code-actions.mjs';
import {typeIntoEditor} from './lib/type-into-editor.mjs';

const url = process.argv[2];
assert.ok(url, 'Pass the URL of the assembled Brickwright frontend');
const browser = await chromium.launch({headless: true, executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
const errors = [];

async function runExample (machine, profileId, lesson, expected, {verifyNavigation = false} = {}) {
    const page = await browser.newPage({viewport: {width: 1650, height: 1050}, locale: 'en-US', serviceWorkers: 'block'});
    page.setDefaultTimeout(45000);
    await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
    page.on('dialog', dialog => dialog.accept());
    page.on('pageerror', error => errors.push(error.message));
    const compilerRequests = [];
    page.context().on('request', request => {
        const path = new URL(request.url()).pathname;
        if (/\/static\/cowgol-(wasm|cpm)\//.test(path)) compilerRequests.push(path);
    });
    try {
        await page.goto(url, {waitUntil: 'domcontentloaded'});
        await page.getByRole('tab', {name: 'Code', exact: true}).click();
        const machinePicker = page.getByTestId('bw-device-select');
        if (machine) await machinePicker.selectOption(machine);
        await selectCodeLanguage(page, '🐄 Cowgol');
        const profile = page.getByTestId('bw-cowgol-profile');
        await profile.selectOption(profileId);
        await page.getByTestId('bw-code-examples-trigger').click();
        const examples = page.getByTestId('bw-code-examples-picker');
        await examples.locator('[data-catalog=ready]').waitFor();
        // 22 Cowgol lessons. On the Z80, 563ca2860b also lists the nine prebuilt
        // CrispLib Z80 Cowgol firmware benches (crisplib-z80-*-cowgol) as titles
        // starting "CrispLib"; elsewhere none is in scope.
        const items = examples.getByTestId('bw-catalog-item');
        const titles = await items.allInnerTexts();
        const firmware = titles.filter(title => title.startsWith('CrispLib '));
        assert.equal(firmware.length, machine === 'z80' ? 9 : 0, firmware.join(', '));
        assert.equal(titles.length - firmware.length, 22);
        const row = examples.getByRole('button', {name: lesson, exact: true});
        assert.equal(await row.getAttribute('aria-expanded'), null, 'the selected compiler needs no variant choice');
        await row.click();
        assert.equal(await machinePicker.inputValue(), machine);
        assert.equal(await profile.inputValue(), profileId);
        await page.getByTestId('bw-code-primary-run-options').locator('..').getByRole('button').click();
        const output = machine ? page.locator('[data-bw-stage-dock=controller]') : page.getByTestId('bw-code-output');
        await output.getByText(expected, {exact: true}).first().waitFor();
        const assembler = profileId.includes('8080') ? 'cowasm-8080' : 'cowasm-z80';
        for (const extension of ['mjs', 'wasm']) {
            assert.ok(compilerRequests.some(path => path.endsWith(`/static/cowgol-wasm/${assembler}.${extension}`)),
                `the ${profileId} route must load the pinned ${assembler}.${extension}`);
        }
        assert.ok(compilerRequests.every(path => !path.includes('/static/cowgol-cpm/')),
            'the browser must not request the retired CP/M bundle');
        assert.equal(await machinePicker.inputValue(), machine);
        assert.equal(await profile.inputValue(), profileId);
        console.log(`${machine || 'Scratch stage'} · ${profileId} ran “${lesson}” and printed ${expected}.`);
        if (verifyNavigation) {
            const editor = page.locator('.cm-content');
            const python = page.locator('[data-code-language-tab="python"][aria-pressed="true"]');
            await selectCodeLanguage(page, '🐍 Py');
            await python.waitFor();
            await output.waitFor({state: 'detached'});
            assert.equal(await machinePicker.inputValue(), machine);
            assert.equal((await editor.innerText()).trim(), '');
            const help = await openCodeInfo(page);
            await help.getByText('Conversion report: Cowgol → Python', {exact: true}).waitFor();
            await help.getByText(/integer quotient/i).waitFor();
            await help.getByRole('button', {name: 'Close Code help'}).click();

            await typeIntoEditor(page, 'print("Python draft")');
            await selectCodeLanguage(page, '🐄 Cowgol');
            await editor.getByText(/celsius.*9.*5.*32/).waitFor();
            assert.equal(await profile.inputValue(), profileId);
            await selectCodeLanguage(page, '🐍 Py');
            await python.waitFor();
            await editor.getByText(/Python draft/).waitFor();
            console.log('After CP/M execution, a refused conversion still opens Python and preserves both drafts.');
        }
    } finally {
        await page.close();
    }
}

try {
    for (const [machine, id] of [['', 'bw-cowgol-in-app-z80-cpm'], ['z80', 'bw-cowgol-native-run']]) {
        await runExample(machine, id, 'Convert Celsius to Fahrenheit', '14', {verifyNavigation: !machine});
    }
    for (const [machine, id] of [['', 'bw-cowgol-in-app-i8080-cpm'], ['z80', 'cowgol-cpm-8080']]) {
        await runExample(machine, id, 'Choose a response', 'below limit');
    }
    assert.deepEqual(errors, []);
} finally {
    await browser.close();
}
