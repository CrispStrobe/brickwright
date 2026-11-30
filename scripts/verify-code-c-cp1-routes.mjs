// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {selectCodeLanguage} from './lib-code-actions.mjs';
import {typeIntoEditor} from './lib/type-into-editor.mjs';

const url = process.argv[2];
assert.ok(url, 'Pass the URL of the assembled Brickwright frontend');
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
const page = await browser.newPage({viewport: {width: 1650, height: 1050}, locale: 'en-US', serviceWorkers: 'block'});
page.setDefaultTimeout(20000);
await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
page.on('dialog', dialog => dialog.accept());
const errors = [];
page.on('pageerror', error => errors.push(error.message));
const source = '#include <stdio.h>\n\nint main(void) {\n    printf("%s\\n", "Hello, Brickwright!");\n    return 0;\n}';
const picker = page.getByTestId('bw-device-select');
const runOptions = page.getByTestId('bw-code-primary-run-options');
const run = async id => {
    await runOptions.selectOption(id);
    await page.getByTestId(id).click();
};
const output = page.locator('[data-bw-stage-dock=controller]').getByText('Hello, Brickwright!', {exact: true});
try {
    await page.goto(url, {waitUntil: 'domcontentloaded'});
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    await selectCodeLanguage(page, '🔧 C');
    await typeIntoEditor(page, source);
    await page.evaluate(() => {
        window.__cStageSpeech = null;
        window.__brickwrightStore.getState().scratchGui.vm.runtime.on('SAY', (target, type, text) => {
            if (text === 'Hello, Brickwright!') window.__cStageSpeech = {isStage: target.isStage, type};
        });
    });
    if (!process.env.BW_TEST_CP1_ONLY) {
        const cViaBlocks = await runOptions.locator('option').filter({hasText: 'C via Blocks'}).getAttribute('value');
        await run(cViaBlocks);
        await page.waitForFunction(() => window.__cStageSpeech?.isStage === false && window.__cStageSpeech.type === 'say');
        console.log('C via Blocks spoke the handwritten printf text on a sprite.');
        await picker.selectOption('z80');
        await run('bw-ack-z80bench-run');
        await output.first().waitFor();
        await page.getByText('Z80 port 0', {exact: true}).waitFor();
        console.log('ACK ROM ran on Z80 bench and displayed the full port-0 output.');
    } else {
        await run('bw-ack-in-app-cpm-run');
        await output.first().waitFor();
    }
    await picker.selectOption('__all_machines__');
    await picker.selectOption('kosmos-cp1');
    const confirm = page.getByRole('button', {name: 'OK', exact: true});
    if (await confirm.count()) await confirm.click();
    const cp1 = page.locator('[data-cp1-language-pane] .cm-content');
    await Promise.race([cp1.waitFor(), confirm.waitFor().then(() => confirm.click())]);
    await cp1.waitFor();
    await page.getByTestId('bw-code-examples-trigger').click();
    await page.getByTestId('bw-code-examples-picker')
        .getByRole('button', {name: 'Double a number by adding it to itself', exact: true}).click();
    await cp1.getByText(/LDA value/).waitFor();
    assert.equal(await runOptions.inputValue(), 'cp1', (await runOptions.locator('option').allTextContents()).join(', '));
    await page.getByTestId('bw-code-primary-run').click();
    await page.waitForFunction(() => Array.from(document.querySelectorAll('[data-cp1-widget-slot] [data-cp1-digit]'))
        .slice(-2).map(digit => digit.getAttribute('data-segments')).join(',') === '102,91');
    assert.equal(await cp1.isVisible(), true);
    assert.equal(await output.count(), 0);
    assert.equal(await picker.inputValue(), 'kosmos-cp1');
    await picker.selectOption('');
    await page.waitForFunction(() => document.querySelector('[data-testid="bw-device-select"]')?.value === '');
    assert.equal(await page.locator('[data-cp1-widget-slot]').count(), 0);
    assert.equal(await output.count(), 0);
    assert.deepEqual(errors, []);
    console.log('CP1 ran from Code with its editor and keypad visible. Switching machines removed the previous console and keypad.');
} finally {
    await browser.close();
}
