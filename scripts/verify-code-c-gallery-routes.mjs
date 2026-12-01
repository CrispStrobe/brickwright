// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {selectCodeLanguage} from './lib-code-actions.mjs';

const url = process.argv[2];
assert.ok(url, 'Pass the assembled Brickwright URL');
const origin = new URL(url).origin;
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
const routes = [
    {machine: '', title: 'Say a message from C via Blocks', action: 'bw-run-direct-c',
        sourceMarker: 'A message from C via Blocks!'},
    {machine: 'i8086', title: 'Sum a range with Smaller C', action: 'bw-run-c-8086',
        sourceMarker: 'bw_print_num(sum);', output: /(?:^|\n)21(?:\n|$)/},
    {machine: 'riscv32', title: 'Sum an array with shecc', action: 'bw-run-c-riscv',
        sourceMarker: 'Array total:', output: /Array total: 42/}
];

try {
    for (const {machine, title, action, sourceMarker, output} of routes) {
        const page = await browser.newPage({viewport: {width: 1650, height: 1050}, locale: 'en-US', serviceWorkers: 'block'});
        page.setDefaultTimeout(45000);
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        page.on('dialog', dialog => dialog.accept());
        await page.route('**/*', route =>
            new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
        await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
        await page.goto(url, {waitUntil: 'domcontentloaded'});
        await page.getByRole('tab', {name: 'Code', exact: true}).click();
        const picker = page.getByTestId('bw-device-select');
        await selectCodeLanguage(page, '🔧 C');
        if (machine) await picker.selectOption(machine);
        await page.getByTestId('bw-code-examples-trigger').click();
        const gallery = page.getByTestId('bw-code-examples-picker');
        await gallery.getByRole('searchbox').fill(title);
        await gallery.getByRole('button', {name: title, exact: true}).click();
        await gallery.waitFor({state: 'hidden'});
        await page.locator('.cm-content').getByText(sourceMarker, {exact: false}).first().waitFor();
        assert.equal(await picker.inputValue(), machine);
        assert.equal(await page.getByTestId('bw-code-primary-run-options').inputValue(), action);
        if (!output) {
            await page.evaluate(expected => {
                const {vm} = window.__brickwrightStore.getState().scratchGui;
                vm.runtime.on('SAY', (target, type, text) => {
                    if (text === expected) window.__gallerySpeech = {isStage: target.isStage, type};
                });
            }, sourceMarker);
        }
        await page.getByTestId(action).click();
        if (output) {
            await page.waitForFunction(pattern => new RegExp(pattern).test(
                document.querySelector('[data-bw-stage-dock=controller]')?.innerText || ''), output.source);
        } else {
            await page.waitForFunction(() => window.__gallerySpeech?.isStage === false &&
                window.__gallerySpeech?.type === 'say');
        }
        assert.deepEqual(errors, []);
        await page.close();
        console.log(`${title} loaded and ran through the selected in-app C route.`);
    }
} finally {
    await browser.close();
}
