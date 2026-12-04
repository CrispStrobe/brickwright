// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {chromium, webkit} from 'playwright';
import {openCodeActions} from './lib-code-actions.mjs';
import {typeIntoEditor} from './lib/type-into-editor.mjs';

const url = process.argv[2];
assert.ok(url, 'Pass the URL of the assembled Brickwright frontend');
const browser = process.env.BW_BROWSER_ENGINE === 'webkit' ?
    await webkit.launch() : await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
const app = async ({hideRightPane = true} = {}) => {
    const page = await browser.newPage({viewport: {width: 1600, height: 1000}, locale: 'en-US', serviceWorkers: 'block'});
    page.on('dialog', dialog => dialog.accept());
    await page.addInitScript(hidden => {
        localStorage.setItem('bw-starter-v1-complete', '1');
        if (hidden) localStorage.setItem('bw-right-pane-hidden', '1');
    }, hideRightPane);
    await page.goto(url, {waitUntil: 'domcontentloaded'});
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    await page.getByTestId('bw-lang-row').waitFor();
    return page;
};

try {
    const arduboy = await app({hideRightPane: false});
    await typeIntoEditor(arduboy, 'DEVICE ARDUBOY\nGLOBAL score = 0\nSTAGE:\nWHEN flag clicked:\n    set score to 42\n');
    await openCodeActions(arduboy);
    const codeMenu = arduboy.getByTestId('bw-code-actions-menu');
    await codeMenu.getByRole('button', {name: /To blocks$/i}).click();
    await arduboy.waitForFunction(() => {
        const runtime = window.__brickwrightStore?.getState().scratchGui.vm.runtime;
        return runtime?.stc?.device === 'arduboy' &&
            Object.values(runtime.getTargetForStage()?.blocks?._blocks || {}).some(block => block.opcode === 'data_setvariableto');
    });
    const machine = arduboy.getByTestId('bw-device-select');
    const runOptions = arduboy.getByTestId('bw-code-primary-run-options');
    assert.equal(await machine.inputValue(), 'arduboy');
    assert.equal(await runOptions.count(), 0, 'Arduboy Pseudocode exposes no machine Run');
    console.log('Arduboy Pseudocode converted to Scratch Blocks and exposed no machine Run.');

    const cp1 = 'kosmos-cp1';
    assert.equal(await machine.locator(`option[value="${cp1}"]`).isDisabled(), false);
    await machine.selectOption(cp1);
    const editor = arduboy.locator('[data-cp1-language-pane] .cm-content');
    const confirmMachine = arduboy.getByRole('button', {name: 'OK', exact: true});
    await Promise.race([editor.waitFor(), confirmMachine.waitFor().then(() => confirmMachine.click())]);
    await editor.waitFor();
    assert.equal(await machine.inputValue(), cp1);
    assert.equal(await runOptions.inputValue(), 'cp1');
    await arduboy.getByTestId('bw-code-examples-trigger').click();
    await arduboy.getByTestId('bw-code-examples-picker').getByRole('button',
        {name: 'Double a number by adding it to itself', exact: true}).click();
    await editor.getByText(/LDA value/).waitFor();
    await arduboy.getByTestId('bw-code-primary-run').click();
    await arduboy.waitForFunction(() => Array.from(document.querySelectorAll('[data-cp1-widget-slot] [data-cp1-digit]'))
        .slice(-2).map(digit => digit.getAttribute('data-segments')).join(',') === '102,91');
    await arduboy.close();
    console.log('The machine selector opened CP1 assembly and blue Run displayed 42 on the Controller keypad.');

    const python = await app();
    // Expose desktop-only controls without launching a NuttX or Renode backend.
    await python.evaluate(() => { window.__TAURI_INTERNALS__ = {}; });
    await python.getByRole('button', {name: '🐍 Py', exact: true}).click();
    await typeIntoEditor(python, 'print("Python still runs inline")');
    const run = python.getByTestId('bw-code-run');
    assert.match(await run.getAttribute('aria-label'), /Run Python/);
    await openCodeActions(python);
    const targets = python.getByTestId('bw-python-run-on');
    assert.match(await targets.locator('summary').innerText(), /Run on/);
    const nuttx = targets.getByRole('button', {name: 'NuttX'});
    const micropython = targets.getByRole('button', {name: 'MicroPython image…'});
    assert.equal(await nuttx.isVisible(), false);
    assert.equal(await micropython.isVisible(), false);
    await targets.locator('summary').click();
    await nuttx.waitFor({state: 'visible'});
    await micropython.waitFor({state: 'visible'});
    assert.equal(await python.getByTestId('bw-code-action-row').getByText(/NuttX|MicroPython image/).count(), 0);
    await python.keyboard.press('Escape');
    await run.click();
    await python.getByText('Python still runs inline', {exact: true}).waitFor();
    console.log('Python ran inline. The desktop targets are available under Run on.');
} finally {
    await browser.close();
}
