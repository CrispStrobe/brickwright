// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {selectCodeLanguage} from './lib-code-actions.mjs';

const url = process.argv[2];
assert.ok(url, 'Pass the assembled Brickwright URL configured with an AVR Cowgol service');
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
try {
    const page = await browser.newPage({viewport: {width: 1560, height: 960}, locale: 'en-US', serviceWorkers: 'block'});
    await page.addInitScript(() => {
        localStorage.setItem('bw-starter-v1-complete', '1');
        localStorage.setItem('bw-diagnostic-capture', '1');
        window.__cowgolNanoRuns = [];
        window.addEventListener('bw-asm-rom-ready', ({detail}) => {
            window.__cowgolNanoRuns.push({target: detail?.target, kind: detail?.kind, chip: detail?.firmware?.device});
        });
    });
    let declineSwitch = false;
    let switchPrompt;
    page.on('dialog', dialog => {
        if (!declineSwitch) return dialog.accept();
        switchPrompt = dialog.message();
        return dialog.dismiss();
    });
    await page.goto(url, {waitUntil: 'domcontentloaded'});
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    const machine = page.getByTestId('bw-device-select');
    await machine.selectOption('arduino-nano');
    await page.waitForFunction(() => document.querySelector('[data-testid="bw-device-select"]').value === 'arduino-nano');
    await selectCodeLanguage(page, '🐄 Cowgol');
    await page.getByTestId('bw-code-examples-trigger').click();
    const example = page.getByTestId('bw-code-examples-picker').getByRole('button', {name: 'Choose a response', exact: true});
    assert.equal(await example.getAttribute('aria-expanded'), null, 'the active target already resolves its variant');
    await example.click();
    // gate-shapes-allow (EVENT-AS-STATE): the clicked example's own source appearing IS the verdict that it loaded.
    await page.locator('.cm-content').getByText(/below limit/).waitFor();
    assert.equal(await machine.inputValue(), 'arduino-nano');
    const run = page.getByTestId('bw-cowgol-native-run');
    await run.waitFor();
    const options = await page.getByTestId('bw-code-primary-run-options').locator('option').allTextContents();
    assert.ok(options.length > 0);
    assert.ok(options.every(option => !/CP\/M/i.test(option)));
    const [request] = await Promise.all([
        page.waitForRequest(request => request.method() === 'POST' && new URL(request.url()).pathname === '/compile'),
        run.click()
    ]);
    assert.equal(request.postDataJSON().target, 'arduino-nano');
    assert.equal((await request.response()).status(), 200);
    await page.waitForFunction(() => window.__cowgolNanoRuns.some(run => run.target === 'arduino-nano'));
    assert.deepEqual(await page.evaluate(() => window.__cowgolNanoRuns.at(-1)),
        {target: 'arduino-nano', kind: 'avr8js', chip: 'atmega328p'});
    const output = page.locator('[data-bw-stage-dock="controller"]').getByText('below limit', {exact: false});
    await output.first().waitFor();
    assert.equal(await machine.inputValue(), 'arduino-nano');
    const runs = await page.evaluate(() => window.__cowgolNanoRuns.length);
    const [flagRequest] = await Promise.all([
        page.waitForRequest(request => request.method() === 'POST' && new URL(request.url()).pathname === '/compile'),
        page.locator('[data-right-pane] img[class*="green-flag_green-flag"]:visible').click()
    ]);
    assert.equal(flagRequest.postDataJSON().target, 'arduino-nano');
    assert.equal((await flagRequest.response()).status(), 200);
    await page.waitForFunction(length => window.__cowgolNanoRuns.length > length, runs);
    await output.first().waitFor();
    assert.equal(await machine.inputValue(), 'arduino-nano');
    await page.getByTestId('bw-settings-menu-trigger').click();
    await page.getByText('Debug log…', {exact: true}).click();
    const log = await page.getByLabel('Diagnostic log entries').inputValue();
    assert.match(log, /\[examples\] editor route resolved .*"machine":"arduino-nano"/);
    assert.match(log, /\[cowgol\] starting simulator .*"engine":"avr8js","compilerTarget":"arduino-nano"/);
    await page.getByTestId('bw-debug-log').getByRole('button', {name: 'Close'}).click();
    await page.getByTestId('bw-code-examples-trigger').click();
    await page.getByTestId('bw-open-full-example-library').click();
    const gallery = page.getByRole('dialog', {name: 'Examples library'});
    await gallery.getByTestId('bw-catalog-machine-filter').selectOption('stage');
    await gallery.getByTestId('bw-catalog-language-filter').selectOption('cowgol');
    declineSwitch = true;
    await gallery.getByTestId('bw-catalog-item').filter({hasText: 'Choose a response'}).click();
    await gallery.getByTestId('bw-catalog-variant').filter({hasText: 'CP/M (Z80)'}).click();
    assert.match(switchPrompt, /Scratch stage.*Arduino Nano/);
    assert.equal(await machine.inputValue(), 'arduino-nano');
    await gallery.getByRole('button', {name: 'Close', exact: true}).click();
    const profile = page.getByTestId('bw-cowgol-profile');
    const otherMachines = profile.locator('optgroup[label="Other machines"]');
    assert.equal(await profile.inputValue(), 'bw-cowgol-native-run');
    const stage = otherMachines.locator('option[value="machine:"]');
    const z80 = otherMachines.locator('option[value="machine:z80"]');
    assert.equal(await stage.evaluate(option => option.disabled), true);
    assert.equal(await z80.evaluate(option => option.disabled), true);
    await profile.selectOption('__all_profiles__');
    assert.equal(await machine.inputValue(), 'arduino-nano');
    assert.equal(await profile.inputValue(), 'bw-cowgol-native-run');
    assert.equal(await stage.evaluate(option => option.disabled), false);
    assert.equal(await z80.evaluate(option => option.disabled), false);

    const source = await page.locator('.cm-content').innerText();
    declineSwitch = false;
    await profile.selectOption('machine:z80');
    await page.waitForFunction(() => document.querySelector('[data-testid="bw-device-select"]').value === 'z80');
    assert.equal(await page.locator('.cm-content').innerText(), source);
    assert.equal(await profile.locator('option[value="cowgol-cpm-8080"]').count(), 1);
    assert.equal(await stage.evaluate(option => option.disabled), true);
    await profile.selectOption('__all_profiles__');
    await profile.selectOption('machine:');
    await page.waitForFunction(() => document.querySelector('[data-testid="bw-device-select"]').value === '');
    assert.equal(await page.locator('.cm-content').innerText(), source);
    for (const cpu of ['z80', 'i8080']) {
        assert.equal(await profile.locator(`option[value="bw-cowgol-in-app-${cpu}-cpm"]`).count(), 1);
    }
    console.log('Cowgol ran on Nano and kept its source when profiles switched explicitly to Z80 and Scratch stage.');
} finally {
    await browser.close();
}
