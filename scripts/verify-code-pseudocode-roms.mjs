// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {selectCodeLanguage} from './lib-code-actions.mjs';
import {clickGreenFlag} from './lib/right-pane-view.mjs';

const url = process.argv[2];
assert.ok(url, 'Pass the assembled Brickwright URL.');
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
try {
    for (const {machine, title, action} of [
        {machine: 'z80', title: 'Light the first LED', action: 'bw-run-pseudocode-z80'},
        {machine: 'riscv32', title: 'Say hello on RISC-V', action: 'bw-run-pseudocode-riscv'}
    ]) {
        for (const useFlag of [false, true]) {
            const page = await browser.newPage({viewport: {width: 1600, height: 980}, locale: 'en-US', serviceWorkers: 'block'});
            const errors = [];
            page.on('pageerror', error => errors.push(error.message));
            page.on('dialog', dialog => dialog.accept());
            await page.addInitScript(() => {
                localStorage.setItem('bw-starter-v1-complete', '1');
                localStorage.setItem('bw-right-pane-hidden', '0');
                window.addEventListener('bw-debug-phase', event => { window.__bwPseudocodeProofPhase = event.detail.phase; });
            });
            await page.goto(url, {waitUntil: 'domcontentloaded'});
            await page.getByRole('tab', {name: 'Code', exact: true}).click();
            const picker = page.getByTestId('bw-device-select');
            await picker.selectOption(machine);
            await picker.locator(`option[value="${machine}"]:checked`).waitFor({state: 'attached'});
            await selectCodeLanguage(page, '🧩 Pseudo');
            await page.getByTestId('bw-code-examples-trigger').click();
            const catalog = page.getByTestId('bw-code-examples-picker');
            const example = catalog.getByRole('button', {name: title, exact: true});
            await example.waitFor();
            assert.ok(await catalog.getByTestId('bw-catalog-item').count() >= 12);
            await example.click();
            // gate-shapes-allow (EVENT-AS-STATE): the clicked example's own source appearing IS the verdict that it loaded.
            await page.getByTestId('bw-code-editor').locator('.cm-content').getByText(/WHEN flag clicked/i).first().waitFor();
            await page.getByTestId(action).waitFor();
            if (useFlag) await clickGreenFlag(page);
            else await page.getByTestId(action).click();
            if (machine === 'z80') {
                await page.waitForFunction(() => {
                    const board = window.__activeBoard || window.__circuit?.board;
                    return board?.ledBrightnessNow('led0') > 0.02;
                }, null, {timeout: 30000});
            } else {
                await page.locator('[data-bw-stage-dock=controller]').getByText('Hello from RISC-V!', {exact: false})
                    .first().waitFor({timeout: 30000});
            }
            assert.equal(await picker.inputValue(), machine);
            assert.equal(await page.locator('[data-code-language-tab=pseudocode]').getAttribute('aria-pressed'), 'true');
            await page.locator('[class*="stop-all_stop-all"]:visible').first().click();
            await page.waitForFunction(() => window.__bwPseudocodeProofPhase === 'idle');
            assert.deepEqual(errors, []);
            console.log(`${machine} Pseudocode produced machine output using ${useFlag ? 'the green flag' : 'Code Run'} and stopped.`);
            await page.close();
        }
    }
} finally {
    await browser.close();
}
