// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {selectCodeLanguage} from './lib-code-actions.mjs';
import {typeIntoEditor} from './lib/type-into-editor.mjs';

const url = process.argv[2];
assert.ok(url, 'Pass the URL of the assembled Brickwright frontend');
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
try {
    const page = await browser.newPage({viewport: {width: 1560, height: 960}, locale: 'en-US', serviceWorkers: 'block'});
    await page.addInitScript(() => {
        localStorage.setItem('bw-starter-v1-complete', '1');
        localStorage.setItem('bw-right-pane-hidden', '0');
    });
    page.on('dialog', dialog => dialog.accept());
    await page.goto(url, {waitUntil: 'domcontentloaded'});
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    const machine = page.getByTestId('bw-device-select');
    await machine.selectOption('riscv32');
    await selectCodeLanguage(page, '📺 BAS');
    const profile = page.getByTestId('bw-basic-profile');
    await page.waitForFunction(() => document.querySelector('[data-testid="bw-basic-profile"]')?.value === 'crispbasic-riscv32');
    assert.equal(await profile.locator('option[value="crispbasic"]').evaluate(option => option.disabled), true);
    const isRiscvCompile = request => request.method() === 'POST' &&
        new URL(request.url()).pathname.endsWith('/compile') && request.postDataJSON()?.target === 'riscv32-gcc';
    const submitted = [];
    page.on('request', request => { if (isRiscvCompile(request)) submitted.push(request.postDataJSON().code); });
    const basicRun = page.getByTestId('bw-basic-run-riscv');
    await typeIntoEditor(page, 'PRINT "unterminated');
    await basicRun.click();
    await page.waitForFunction(() => /unterminated string/i.test(
        document.querySelector('[data-testid="bw-code-editor"]')?.dataset.codeOperationStatus || ''));
    assert.deepEqual(submitted, [], 'invalid BASIC must fail locally before a hosted C request');

    await page.getByTestId('bw-code-examples-trigger').click();
    const examples = page.getByTestId('bw-code-examples-picker');
    const clockLesson = examples.getByRole('button', {name: 'Measure simulated time on RISC-V', exact: true});
    await clockLesson.waitFor();
    assert.equal(await examples.getByTestId('bw-catalog-item').count(), 12);
    assert.equal(await examples.getByText('A first message', {exact: true}).count(), 0);
    await clockLesson.click();
    assert.equal(await machine.inputValue(), 'riscv32');
    assert.equal(await profile.inputValue(), 'crispbasic-riscv32');
    const [compiled] = await Promise.all([
        page.waitForResponse(response => isRiscvCompile(response.request())), basicRun.click()
    ]);
    assert.equal(compiled.ok(), true);
    assert.equal(submitted.length, 1);
    assert.match(submitted[0], /^\/\* CrispBASIC C99 target: riscv32 \*\//);
    const serial = page.getByTestId('bw-serial-console');
    await serial.getByText('SIMULATED MS=500', {exact: false}).waitFor();
    await typeIntoEditor(page, 'PRINT "RV32 BASIC GREEN FLAG"\nEND');
    const [flagCompiled] = await Promise.all([
        page.waitForResponse(response => isRiscvCompile(response.request())), page.getByTitle('Go', {exact: true}).click()
    ]);
    assert.equal(flagCompiled.ok(), true);
    assert.equal(submitted.length, 2);
    assert.ok(submitted[1] !== submitted[0], 'the green flag must compile the edited program');
    await serial.getByText('RV32 BASIC GREEN FLAG', {exact: false}).waitFor();
    console.log('RISC-V BASIC example filtering, local diagnostics, and RV32 serial output from Run and Green Flag passed.');
} finally {
    await browser.close();
}
