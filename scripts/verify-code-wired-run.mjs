// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {openCodeAfterProjectLoad, selectCodeMachine} from './lib-code-actions.mjs';

const url = process.argv[2];
assert.ok(url, 'Pass the assembled Brickwright URL.');
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
const machines = ['stc89c52rc', 'stc12c5a60s2', 'stc15f2k60s2'];
try {
    for (const machine of machines) for (const {action, view} of [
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
            localStorage.setItem('bw-diagnostic-capture', '1');
        });
        await page.goto(url, {waitUntil: 'domcontentloaded'});
        await openCodeAfterProjectLoad(page);
        await selectCodeMachine(page, machine);
        const picker = page.getByTestId('bw-device-select');
        await page.getByTestId('bw-code-examples-trigger').click();
        const examples = page.getByTestId('bw-code-examples-picker');
        await examples.getByTestId('bw-catalog-search').fill('Two-tone siren');
        const siren = examples.getByTestId('bw-catalog-item')
            .filter({has: page.getByText('Two-tone siren', {exact: true})});
        try {
            await siren.click();
            await examples.getByTestId('bw-catalog-variant-machine').selectOption(machine);
            await examples.getByTestId('bw-catalog-variant').and(examples.getByTitle('07-buzzer-siren', {exact: true})).click();
        } catch (error) {
            const catalog = await examples.getByTestId('bw-catalog-panel').evaluate(element => ({
                machine: element.dataset.device,
                catalog: element.dataset.catalog,
                bundledExamples: element.dataset.bundledExamples,
                results: element.querySelector('[data-testid="bw-catalog-results"]')?.innerText
            })).catch(() => null);
            throw new Error(`Could not find the Two-tone siren for ${machine} (${action}, ${view}): ${JSON.stringify({catalog, errors})}`,
                {cause: error});
        }
        await page.getByTestId('bw-code-editor').locator('.cm-content').getByText(`DEVICE ${machine.toUpperCase()}`).waitFor();
        await page.waitForFunction(() => window.__circuit?.board?.getBuzzers().length > 0);
        await page.getByRole('button', {name: view, exact: true}).first().click();
        const debugPanel = page.locator('[data-debug-panel]:visible').first();
        // gate-shapes-allow (EVENT-AS-STATE): synchronisation: the Debugger panel must exist before the run it hosts; the verdict follows.
        if (view === 'Debugger') await debugPanel.waitFor();
        const run = page.getByTestId('bw-code-primary-run');
        const greenFlag = page.locator('[class*="green-flag_green-flag"]:visible').first();
        const trigger = action === 'Code Run' ? run : greenFlag;
        console.log(action, 'toolbar action', await run.getAttribute('title'));
        await trigger.click();
        try {
            if (view === 'Debugger') {
                await debugPanel.locator('xpath=self::*[@data-debug-phase="running"]').waitFor({timeout: 20000});
            }
            await page.waitForFunction(debugging => {
                const board = debugging ? window.__activeBoard : window.__circuit?.board;
                const id = board?.getBuzzers()[0];
                if (!id) return false;
                const tone = board.buzzerTone(id);
                const tones = window.__bwTestSirenTones ||= new Set();
                if (tone.on) tones.add(tone.hz);
                const near = expected => [...tones].some(hz => Math.abs(hz - expected) <= (debugging ? expected * 0.08 : 0));
                return near(440) && near(880);
            }, view === 'Debugger', {timeout: 15000});
        } catch (error) {
            const state = await page.evaluate(() => {
                const board = window.__circuit?.board;
                return {
                    tones: [...(window.__bwTestSirenTones || [])],
                    buzzers: board?.getBuzzers(),
                    title: document.querySelector('[data-testid="bw-code-primary-run"]')?.title
                };
            });
            throw new Error(`${action} did not start the ${machine} siren: ${JSON.stringify({state, errors})}`, {cause: error});
        }
        await page.locator('[class*="stop-all_stop-all"]:visible').first().click();
        if (view === 'Debugger') {
            await debugPanel.locator('xpath=self::*[@data-debug-phase="idle"]').waitFor();
        } else {
            await page.waitForFunction(() => {
                const board = window.__circuit?.board;
                const id = board?.getBuzzers()[0];
                return id && !board.buzzerTone(id).on;
            });
        }
        assert.equal(await picker.inputValue(), machine);
        assert.deepEqual(errors, []);
        console.log(`${action} started the ${machine} siren in ${view}, and Stop ended the run.`);
        await page.close();
    }
} finally {
    await browser.close();
}
