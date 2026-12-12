// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {closeCodeActions, openPythonProfile, selectCodeLanguage} from './lib-code-actions.mjs';
import {typeIntoEditor} from './lib/type-into-editor.mjs';

const [url] = process.argv.slice(2);
assert.ok(url, 'Pass the assembled Brickwright URL.');
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
const errors = [];
const open = async () => {
    const page = await browser.newPage({viewport: {width: 1600, height: 1000}, locale: 'en-US', serviceWorkers: 'block'});
    page.setDefaultTimeout(20000);
    page.on('dialog', dialog => dialog.accept());
    page.on('pageerror', error => errors.push(error.message));
    await page.addInitScript(() => {
        localStorage.setItem('bw-starter-v1-complete', '1');
        localStorage.setItem('bw-right-pane-hidden', '0');
    });
    await page.goto(url);
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    return page;
};
const selectMachine = async (page, machine) => {
    const picker = page.getByTestId('bw-device-select');
    if (await picker.locator(`option[value="${machine}"]`).evaluate(option => option.disabled)) await picker.selectOption('__all_machines__');
    await picker.selectOption(machine);
    await page.waitForFunction(id => document.querySelector('[data-testid=bw-device-select]')?.value === id, machine);
};
const activeTab = (page, language) => page.locator(`[data-code-language-tab="${language}"][aria-pressed=true]`);

try {
    const editor = await open();
    await selectCodeLanguage(editor, '📺 BAS');
    await typeIntoEditor(editor, 'PRINT "host BASIC"');
    await selectMachine(editor, 'arduino-nano');
    await activeTab(editor, 'basic').waitFor();
    assert.equal(await editor.getByTestId('bw-basic-profile').inputValue(), 'source:arduino-nano');
    assert.equal(await editor.getByTestId('bw-basic-profile').locator('option[value=crispbasic]')
        .evaluate(option => option.disabled), true);
    assert.doesNotMatch(await editor.locator('.cm-content').innerText(), /host BASIC/);
    await typeIntoEditor(editor, 'PRINT 42\nEND');
    const downloads = editor.getByTestId('bw-code-primary-download-options');
    if (await downloads.count()) await downloads.selectOption('bw-basic-compile');
    const [download] = await Promise.all([
        editor.waitForEvent('download'),
        editor.getByRole('button', {name: 'Download C source for Arduino Nano', exact: true}).click()
    ]);
    assert.equal(download.suggestedFilename(), 'arduino-nano-basic.c');
    const generated = await readFile(await download.path(), 'utf8');
    assert.match(generated, /^\/\* CrispBASIC C99 target: arduino-nano \*\//);
    assert.equal(await editor.getByTestId('bw-basic-profile').inputValue(), 'source:arduino-nano');
    await selectMachine(editor, 'attiny85');
    await activeTab(editor, 'pseudocode').waitFor();
    assert.equal(await editor.locator('[data-code-language-tab=basic]').count(), 0);
    assert.equal(await editor.locator('[data-code-language-tab=python]').count(), 0);
    assert.equal((await editor.locator('.cm-content').innerText()).trim(), 'DEVICE ATTINY85');
    await editor.getByTestId('bw-global-undo').click();
    await activeTab(editor, 'basic').waitFor();
    assert.equal(await editor.getByTestId('bw-device-select').inputValue(), 'arduino-nano');
    await editor.getByTestId('bw-global-redo').click();
    await activeTab(editor, 'pseudocode').waitFor();
    await selectCodeLanguage(editor, '🔧 C');
    await editor.getByTestId('bw-code-examples-trigger').click();
    await editor.getByRole('button', {name: 'Count in binary with three LEDs', exact: true}).click();
    const designer = editor.locator('[data-bw-circuit-stage-slot]');
    await designer.waitFor();
    const leds = ['LED_red', 'LED_yellow', 'LED_green'];
    await editor.waitForFunction(ids => {
        const board = window.__circuit?.board;
        return ids.every(id => board?.getLeds().includes(id));
    }, leds);
    await editor.getByTestId('bw-run-arduino-sketch').click();
    await editor.waitForFunction(ids => {
        const board = window.__activeBoard;
        if (!board) return false;
        const mask = ids.reduce((bits, id, index) => bits | (board.ledBrightnessNow(id) > 0.02 ? 1 << index : 0), 0);
        const states = window.bwTestCounterStates ||= new Set();
        states.add(mask);
        return [1, 2, 4, 7].every(state => states.has(state));
    }, leds, {timeout: 75000});
    assert.equal(await designer.isVisible(), true);
    assert.equal(await editor.getByText(/^void setup\(void\);$/).count(), 0);
    await editor.close();
    console.log('The machine switch filtered the tabs and reset the BASIC profile. ATtiny85 painted the binary count through the three wired LEDs.');

    const pico = await open();
    await selectMachine(pico, 'pico');
    await selectCodeLanguage(pico, '🐍 Py');
    const profile = await openPythonProfile(pico);
    if (await profile.inputValue() !== 'pico-simulator') await profile.selectOption('pico-simulator');
    assert.equal(await profile.inputValue(), 'pico-simulator');
    await closeCodeActions(pico);
    await typeIntoEditor(pico, 'print("Pico serial widget")');
    await pico.getByTestId('bw-code-run').click();
    const widget = pico.getByTestId('bw-ctl-widget-serial');
    await widget.getByText('Pico serial widget', {exact: false}).first().waitFor({timeout: 90000});
    await pico.getByTestId('bw-ctl-mode-edit').click();
    await widget.click({position: {x: 24, y: 12}});
    const resize = pico.getByTestId('bw-ctl-resize-serial');
    const before = await widget.boundingBox();
    await resize.scrollIntoViewIfNeeded();
    const bounds = await resize.boundingBox();
    const x = bounds.x + bounds.width / 2;
    const y = bounds.y + bounds.height / 2;
    await pico.mouse.move(x, y);
    await pico.mouse.down();
    await pico.mouse.move(x - 64, y - 64, {steps: 4});
    await pico.mouse.up();
    const after = await widget.boundingBox();
    assert.ok(after.width < before.width && after.height < before.height, JSON.stringify({before, after}));
    await pico.getByTestId('bw-ctl-mode-play').click();
    await widget.getByText('Pico serial widget', {exact: false}).first().waitFor();
    assert.equal((await widget.boundingBox()).width, after.width);
    await widget.getByRole('button', {name: 'Full screen', exact: true}).click();
    await pico.waitForFunction(() => document.querySelector('[data-testid=bw-ctl-widget-serial]').offsetWidth > innerWidth * 0.9);
    await widget.getByRole('button', {name: 'Exit full screen', exact: true}).click();
    assert.equal((await widget.boundingBox()).width, after.width);
    await pico.close();
    console.log('Pico output appeared in a Controller widget whose edited dimensions remained in Play mode.');

    const raw = await open();
    await raw.evaluate(() => {
        window.bwTestSerialKeys = [];
        window.bwTestSerialRelease = window.bwMirrorMachineTerminal({
            title: 'Serial terminal',
            raw: {id: 'serial-widget-test', kind: 'xv6', cols: 40, rows: 8,
                subscribe: listener => {
                    listener(new TextEncoder().encode('Serial ready\r\n'));
                    return () => {};
                },
                send: bytes => window.bwTestSerialKeys.push(...bytes)}
        }, true);
    });
    const rawWidget = raw.getByTestId('bw-ctl-widget-serial');
    const terminal = rawWidget.getByTestId('bw-linux-terminal');
    await terminal.locator('.xterm-rows').getByText('Serial ready', {exact: true}).waitFor();
    await terminal.locator('.xterm-helper-textarea').press('x');
    assert.deepEqual(await raw.evaluate(() => window.bwTestSerialKeys), [120]);
    await raw.evaluate(() => window.bwTestSerialRelease());
    await rawWidget.waitFor({state: 'hidden'});
    await raw.close();
    console.log('The byte-oriented serial terminal rendered as a widget and forwarded keystrokes.');
    assert.deepEqual(errors, []);
} finally {
    await browser.close();
}
