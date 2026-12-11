// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {loadAllCatalogRows} from './lib-code-actions.mjs';
import games from '../overlay/scratch-gui/src/lib/sb3-creator-game-examples.js';

const url = process.argv[2];
assert.ok(url, 'Pass the assembled Brickwright URL');
const runCases = [
    ['Code Run', page => page.getByRole('button', {name: 'Run on Scratch stage', exact: true})],
    ['green flag', page => page.locator('[class*="green-flag_green-flag"]:visible').first()]
];
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
try {
    for (const [label, run] of runCases) {
        const page = await browser.newPage({locale: 'en-US', viewport: {width: 1600, height: 1000}, serviceWorkers: 'block'});
        page.setDefaultTimeout(45000);
        await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
        await page.goto(url, {waitUntil: 'domcontentloaded'});
        await page.getByRole('tab', {name: 'Code', exact: true}).click();
        assert.equal(await page.getByTestId('bw-device-select').inputValue(), '');
        await page.getByTestId('bw-code-examples-trigger').click();
        const quick = page.getByTestId('bw-code-examples-picker');
        await quick.locator('[data-catalog=ready]').waitFor();
        // The picker renders rows in batches as it scrolls; reach the end first.
        await loadAllCatalogRows(page, quick);
        const shown = new Set(await quick.getByTestId('bw-catalog-item').evaluateAll(items => items.map(item => item.title)));
        const missing = Object.keys(games).filter(id => !shown.has(id));
        assert.deepEqual(missing, [], 'Every curated Scratch game belongs in the unfiltered quick picker');
        if (label === 'green flag') {
            await page.evaluate(() => {
                const vm = window.__brickwrightStore.getState().scratchGui.vm;
                const loadProject = vm.loadProject;
                vm.loadProject = async function (...args) {
                    vm.loadProject = loadProject;
                    await new Promise(resolve => { window.releaseExampleLoad = resolve; });
                    return loadProject.apply(this, args);
                };
            });
        }
        await quick.getByRole('button', {name: /Triple Bingo/}).click();
        const editor = page.getByTestId('bw-code-editor');
        await editor.locator('.cm-content').getByText(/Triple Bingo/).waitFor();
        if (label === 'green flag') {
            await page.waitForFunction(() => typeof window.releaseExampleLoad === 'function');
            assert.ok(await runCases[0][1](page).isDisabled(), 'The example is still preparing');
        }
        await run(page).click();
        if (label === 'green flag') await page.evaluate(() => window.releaseExampleLoad());
        await page.waitForFunction(() => {
            const runtime = window.__brickwrightStore?.getState().scratchGui.vm.runtime;
            const started = runtime?.getTargetForStage()?.lookupVariableByNameAndType('started', '')?.value;
            return Number(started) === 1 &&
                runtime.targets.some(target => target.getName() === 'Caller' && target.blocks.getScripts().length > 0);
        });
        await page.getByTestId('bw-code-info').click();
        const info = page.getByTestId('bw-code-info-popover');
        await info.getByText('About the Code tab', {exact: true}).waitFor();
        assert.equal(await info.getByTestId('bw-basic-generation-warnings').count(), 0);
        assert.equal(await info.getByText('Blocks loaded.', {exact: true}).count(), 0);
        assert.equal(await info.getByText('Conversion report: Pseudocode → Blocks', {exact: true}).count(), 0);
        console.log(`All ${Object.keys(games).length} games were present and Triple Bingo started with clean Pseudocode notices via ${label}.`);
        await page.close();
    }
} finally {
    await browser.close();
}
