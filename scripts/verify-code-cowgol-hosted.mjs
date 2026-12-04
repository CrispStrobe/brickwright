// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {selectCodeLanguage} from './lib-code-actions.mjs';

const [url, ...requested] = process.argv.slice(2);
assert.ok(url, 'Pass the assembled Brickwright URL with hosted Cowgol enabled.');
const machines = new Map([
    ['i8086', 'dos'], ['i80386', 'dos'], ['riscv32', 'riscv32'], ['eater6502', 'eater6502'],
    ['arduino-uno', 'atmega328p'], ['atmega328p', 'atmega328p'],
    ['arduino-nano', 'arduino-nano'], ['atmega168p', 'atmega168p']
]);
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
const errors = [];

async function runLesson (machine, target) {
    const page = await browser.newPage({viewport: {width: 1620, height: 1000}, locale: 'en-US', serviceWorkers: 'block'});
    page.setDefaultTimeout(45000);
    await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
    page.on('dialog', dialog => dialog.accept());
    page.on('pageerror', error => errors.push(error.message));
    try {
        await page.goto(url, {waitUntil: 'domcontentloaded'});
        await page.getByRole('tab', {name: 'Code', exact: true}).click();
        await selectCodeLanguage(page, '🐄 Cowgol');
        const picker = page.getByTestId('bw-device-select');
        await picker.selectOption(machine);
        const profile = page.getByTestId('bw-cowgol-profile');
        await profile.selectOption('bw-cowgol-native-run');
        await page.getByTestId('bw-code-examples-trigger').click();
        const examples = page.getByTestId('bw-code-examples-picker');
        await examples.locator('[data-catalog=ready]').waitFor();
        const row = examples.getByRole('button', {name: 'Choose a response', exact: true});
        assert.equal(await row.getAttribute('aria-expanded'), null);
        await row.click();
        assert.equal(await picker.inputValue(), machine);
        assert.equal(await profile.inputValue(), 'bw-cowgol-native-run');
        const compilerRequest = page.waitForRequest(request => request.method() === 'POST' &&
            /\/compile$/.test(new URL(request.url()).pathname) && request.postDataJSON()?.language === 'cowgol');
        await page.getByTestId('bw-cowgol-native-run').click();
        const request = await compilerRequest;
        assert.equal(request.postDataJSON().target, target);
        const response = await request.response();
        const result = await response.json();
        assert.ok(response.ok() && result.success, `${machine}: ${result.error || response.status()}`);
        const controller = page.locator('[data-bw-stage-dock=controller]');
        // gate-shapes-allow (EVENT-AS-STATE): a fresh page per machine: no earlier output exists to satisfy it.
        await controller.getByText('below limit', {exact: false}).first().waitFor().catch(async error => {
            const status = await page.getByTestId('bw-code-editor').getAttribute('data-code-operation-status');
            throw new Error(`${machine} did not display console output. Code status: ${status || 'idle'}`, {cause: error});
        });
        assert.equal(await picker.inputValue(), machine);
        assert.equal(await profile.inputValue(), 'bw-cowgol-native-run');
        console.log(`${machine} · ${target} ran the gallery example and printed below limit.`);
    } finally {
        await page.close();
    }
}

try {
    for (const id of requested.length ? requested : machines.keys()) {
        assert.ok(machines.has(id), `Unknown hosted test machine: ${id}`);
        await runLesson(id, machines.get(id));
    }
    assert.deepEqual(errors, []);
} finally {
    await browser.close();
}
