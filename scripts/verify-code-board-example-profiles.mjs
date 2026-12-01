// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {openCodeInfo, selectCodeLanguage} from './lib-code-actions.mjs';

const url = process.argv[2];
assert.ok(url, 'Pass the assembled Brickwright URL');
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
const open = async (target, language) => {
    const page = await browser.newPage({viewport: {width: 1560, height: 960}, locale: 'en-US', serviceWorkers: 'block'});
    await page.addInitScript(() => {
        localStorage.setItem('bw-starter-v1-complete', '1');
        localStorage.setItem('bw-right-pane-hidden', '0');
    });
    page.on('dialog', dialog => dialog.accept());
    await page.goto(url, {waitUntil: 'domcontentloaded'});
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    const machine = page.getByTestId('bw-device-select');
    await machine.selectOption(target);
    await page.waitForFunction(id => document.querySelector('[data-testid=bw-device-select]')?.value === id, target);
    await selectCodeLanguage(page, language);
    return {page, machine};
};

try {
    for (const target of ['microbit', 'calliopemini']) {
        const {page, machine} = await open(target, '🐍 Py');
        const trigger = page.getByTestId('bw-code-examples-trigger');
        await trigger.click();
        const quick = page.getByTestId('bw-code-examples-picker');
        const pulse = quick.getByRole('button', {name: 'Pulse a digital output', exact: true});
        await pulse.waitFor();
        assert.equal(await quick.getByTestId('bw-catalog-item').count(), 10);
        await pulse.click();
        await page.locator('.cm-content').getByText(/Pulse train done/).waitFor();
        assert.equal(await machine.inputValue(), target);
        assert.equal(await page.locator('[data-code-language-tab=python]').getAttribute('aria-pressed'), 'true');
        if (target === 'microbit') {
            await page.getByTestId('bw-code-run').click();
            await page.getByTestId('bw-microbit-serial').getByText('Pulse train done', {exact: false}).first().waitFor();
            await trigger.click();
            await quick.getByTestId('bw-open-full-example-library').click();
            const full = page.getByRole('dialog', {name: 'Examples library'});
            await full.getByTestId('bw-catalog-machine-filter').selectOption(target);
            await full.getByTestId('bw-catalog-language-filter').selectOption('python');
            assert.equal(await full.getByTestId('bw-catalog-item').count(), 10);
        }
        await page.close();
    }

    const {page, machine} = await open('z80', '🔧 C');
    await page.getByTestId('bw-code-examples-trigger').click();
    const quick = page.getByTestId('bw-code-examples-picker');
    const example = quick.getByRole('button', {name: 'A first message', exact: true});
    await example.waitFor();
    assert.equal(await quick.getByRole('button', {name: 'Send a Z80 arithmetic result with SDCC', exact: true}).count(), 1);
    await example.click();
    assert.equal(await machine.inputValue(), 'z80');
    const run = page.getByTestId('bw-ack-run');
    assert.match(await run.getAttribute('aria-label'), /ACK \(in-app WASM\).*CP\/M/);
    await run.click();
    await page.locator('[data-bw-stage-dock=controller]').getByText('Hello, Brickwright!', {exact: true}).first().waitFor();
    const help = (await openCodeInfo(page)).getByTestId('bw-language-profile-help');
    await help.getByText('What is a language profile?', {exact: true}).click();
    await help.getByText(/ACK C uses ANSI C/).waitFor();
    assert.match(await help.innerText(), /__ACK/);
    console.log('The board example menus exposed their machine-specific lessons. micro:bit Python and Z80 C ran in their selected simulators.');
} finally {
    await browser.close();
}
