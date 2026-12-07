// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {selectCodeLanguage} from './lib-code-actions.mjs';
import {typeIntoEditor} from './lib/type-into-editor.mjs';

const url = process.argv[2];
assert.ok(url, 'Pass the URL of the assembled Brickwright frontend');
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
const page = await browser.newPage({viewport: {width: 1650, height: 1050}, locale: 'en-US', serviceWorkers: 'block'});
page.setDefaultTimeout(20000);
await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
const confirmations = [];
page.on('dialog', dialog => {
    confirmations.push(dialog.message());
    return dialog.accept();
});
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
        if (process.env.BW_TEST_CP1_ONLY === 'stc') {
            await picker.selectOption('stc89c52rc');
            await page.waitForFunction(() => document.querySelector('[data-testid="bw-device-select"]')?.value === 'stc89c52rc');
        }
    }
    await picker.selectOption('__all_machines__');
    await picker.selectOption('kosmos-cp1');
    const confirm = page.getByRole('button', {name: 'OK', exact: true});
    if (await confirm.count()) await confirm.click();
    const cp1 = page.locator('[data-cp1-language-pane] .cm-content');
    await Promise.race([cp1.waitFor(), confirm.waitFor().then(() => confirm.click())]);
    await cp1.waitFor();
    const pickExample = async title => {
        await page.getByTestId('bw-code-examples-trigger').click();
        await page.getByTestId('bw-code-examples-picker').getByRole('button', {name: title, exact: true}).click();
    };
    const part = await page.evaluate(() => window.__bwMachineExtracted.config.partId);
    await pickExample('Subtract from the accumulator');
    await cp1.getByText('SUB value').waitFor();
    await page.getByTestId('bw-code-primary-run').click();
    await page.waitForFunction(() => Array.from(document.querySelectorAll('[data-cp1-widget-slot] [data-cp1-digit]'))
        .slice(-2).map(digit => digit.getAttribute('data-segments')).join(',') === '125,79');
    await pickExample('Double a number by adding it to itself');
    await cp1.getByText(/LDA value/).waitFor();
    assert.equal(confirmations.some(message => /and switch from/.test(message)), false);
    assert.equal(await page.evaluate(() => window.__bwMachineExtracted.config.partId), part);
    assert.equal(await runOptions.inputValue(), 'cp1', (await runOptions.locator('option').allTextContents()).join(', '));
    await page.getByTestId('bw-code-primary-run').click();
    await page.waitForFunction(() => Array.from(document.querySelectorAll('[data-cp1-widget-slot] [data-cp1-digit]'))
        .slice(-2).map(digit => digit.getAttribute('data-segments')).join(',') === '102,91');
    const face = page.getByTestId('bw-ctl-widget-cp1');
    const faceDigits = face.locator('[data-cp1-digit]');
    assert.equal(await faceDigits.count(), 6);
    await page.getByTestId('bw-ctl-mode-edit').click();
    const addWidget = page.getByRole('button', {name: '+ Add Widget', exact: true});
    await addWidget.click();
    await page.getByRole('button', {name: 'Button', exact: true}).click();
    const ordinary = page.getByTestId('bw-ctl-widget-btn1');
    await ordinary.waitFor();
    await page.getByTestId('bw-ctl-remove-cp1').click();
    await face.waitFor({state: 'detached'});
    assert.equal(await page.evaluate(() => window.__bwMachineExtracted.config.partId), part);
    await addWidget.click();
    await page.getByRole('button', {name: 'Kosmos CP1', exact: true}).click();
    await page.getByTestId('bw-ctl-mode-play').click();
    await faceDigits.last().waitFor();
    assert.deepEqual(await faceDigits.evaluateAll(digits => digits.slice(-2).map(digit => digit.dataset.segments)),
        ['102', '91'], 're-adding the keypad must reconnect to the same display state');
    await ordinary.waitFor();
    assert.equal(await cp1.isVisible(), true);
    assert.equal(await output.count(), 0);
    assert.equal(await picker.inputValue(), 'kosmos-cp1');
    assert.equal(await page.locator('[data-cp1-language-pane] [data-cp1-program-tools]').count(), 0);
    const [listing] = await Promise.all([
        page.waitForEvent('download'), page.getByTestId('bw-code-primary-download').click()
    ]);
    assert.equal(listing.suggestedFilename(), 'kosmos-cp1.cp1');
    const menuButton = page.getByTestId('bw-code-actions-trigger');
    const openMenu = async () => {
        if (await menuButton.getAttribute('aria-expanded') === 'false') await menuButton.click();
    };
    await openMenu();
    await page.getByTestId('bw-cp1-load-cells').waitFor();
    const [chooser] = await Promise.all([page.waitForEvent('filechooser'), page.getByTestId('bw-cp1-open-source').click()]);
    await chooser.setFiles({name: 'sample.cp1', mimeType: 'text/plain', buffer: Buffer.from('AKO 7\nANZ\nHLT\n')});
    await cp1.getByText('AKO 7').waitFor();
    await openMenu();
    const [download] = await Promise.all([
        page.waitForEvent('download'), page.getByTestId('bw-cp1-save-project').click()
    ]);
    assert.equal(download.suggestedFilename(), 'kosmos-cp1.cp1.json');
    const project = JSON.parse(await readFile(await download.path(), 'utf8'));
    assert.equal(project.source, 'AKO 7\nANZ\nHLT\n');
    assert.equal(project.target, 'kosmos-cp1');
    await page.getByTestId('bw-code-info').click();
    await page.getByTestId('bw-code-notices').getByText('CP1 project prepared.', {exact: true}).waitFor();
    assert.equal(await page.locator('[data-cp1-language-pane]').getByText('CP1 project prepared.', {exact: true}).count(), 0);
    await page.keyboard.press('Escape');
    await openMenu();
    await page.getByTestId('bw-reset-code').click();
    if (await confirm.count()) await confirm.click();
    await page.waitForFunction(() => document.querySelector('[data-testid="bw-device-select"]')?.value === '' &&
        !window.__circuit.toJSON().parts.some(part => part.kind === 'kosmos-cp1'));
    assert.equal(await page.evaluate(() => localStorage.getItem('bw-cp1-workspace')), null);
    await page.getByTestId('bw-global-undo').click();
    await cp1.getByText('AKO 7').waitFor();
    assert.equal(await page.evaluate(() => window.__bwMachineExtracted.config.partId), part);
    await picker.selectOption('');
    await page.waitForFunction(() => document.querySelector('[data-testid="bw-device-select"]')?.value === '');
    assert.equal(await page.locator('[data-cp1-widget-slot]').count(), 0);
    assert.equal(await output.count(), 0);
    await picker.selectOption('cardiac');
    await page.locator('[data-cardiac-editor]').first().waitFor();
    assert.equal(await picker.inputValue(), 'cardiac');
    assert.deepEqual(errors, []);
    console.log('CP1 ran from Code with its editor and keypad visible. Switching machines removed the previous console and keypad.');
} finally {
    await browser.close();
}
