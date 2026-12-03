// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {chromium} from 'playwright';

const url = process.argv[2];
assert.ok(url, 'Pass the assembled Brickwright URL.');
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
try {
    for (const {action, view} of [
        {action: 'Code Run', view: 'Debugger'}, {action: 'green flag', view: 'Debugger'},
        {action: 'Code Run', view: 'Circuit Designer'}, {action: 'green flag', view: 'Circuit Designer'}
    ]) {
        const page = await browser.newPage({viewport: {width: 1600, height: 980}, locale: 'en-US', serviceWorkers: 'block'});
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        page.on('dialog', dialog => dialog.accept());
        await page.addInitScript(() => {
            localStorage.setItem('bw-starter-v1-complete', '1');
            localStorage.setItem('bw-right-pane-hidden', '0');
        });
        await page.goto(url, {waitUntil: 'domcontentloaded'});
        await page.getByRole('tab', {name: 'Code', exact: true}).click();
        const picker = page.getByTestId('bw-device-select');
        await picker.selectOption('stc89c52rc');
        await page.getByTestId('bw-code-examples-trigger').click();
        await page.getByTestId('bw-code-examples-picker').getByRole('button', {name: 'Two-tone siren', exact: true}).click();
        await page.getByTestId('bw-code-editor').locator('.cm-content').getByText('DEVICE STC89C52RC').waitFor();
        await page.waitForFunction(() => window.__circuit?.board?.getBuzzers().length > 0);
        await page.getByRole('button', {name: view, exact: true}).first().click();
        const debugPanel = page.locator('[data-debug-panel]:visible').first();
        if (view === 'Debugger') await debugPanel.waitFor();
        const run = page.getByTestId('bw-code-primary-run');
        const greenFlag = page.locator('[class*="green-flag_green-flag"]:visible').first();
        const trigger = action === 'Code Run' ? run : greenFlag;
        console.log(action, 'toolbar action', await run.getAttribute('title'));
        await trigger.click();
        try {
            if (view === 'Debugger') {
                await debugPanel.locator('xpath=self::*[@data-debug-phase="running"]').waitFor({timeout: 20000});
            } else await page.waitForFunction(() => {
                const board = window.__circuit?.board;
                const id = board?.getBuzzers()[0];
                if (!id) return false;
                const tone = board.buzzerTone(id);
                if (tone.on) (window.__bwTestSirenTones ||= new Set()).add(tone.hz);
                return window.__bwTestSirenTones?.has(440) && window.__bwTestSirenTones?.has(880);
            }, null, {timeout: 15000});
        } catch (error) {
            const state = await page.evaluate(() => {
                const board = window.__circuit?.board;
                return {
                    tones: [...(window.__bwTestSirenTones || [])],
                    buzzers: board?.getBuzzers(),
                    title: document.querySelector('[data-testid="bw-code-primary-run"]')?.title
                };
            });
            throw new Error(`${action} did not start the STC89 siren: ${JSON.stringify({state, errors})}`, {cause: error});
        }
        assert.equal(await picker.inputValue(), 'stc89c52rc');
        assert.deepEqual(errors, []);
        console.log(`${action} started the STC89 siren in ${view}.`);
        await page.close();
    }
} finally {
    await browser.close();
}
