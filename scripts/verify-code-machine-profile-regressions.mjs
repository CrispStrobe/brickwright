// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {openCodeAfterProjectLoad, openCodeDebugger, selectCodeLanguage, selectCodeMachine} from './lib-code-actions.mjs';
import {clickPauseUnlessPaused} from './lib/debug-browser-controls.mjs';
import {typeIntoEditor} from './lib/type-into-editor.mjs';

const [url] = process.argv.slice(2);
assert.ok(url, 'Pass the assembled Brickwright URL.');
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
const compilerUrl = 'https://stc-compiler.vercel.app/compile';
const errors = [];
const open = async () => {
    const page = await browser.newPage({viewport: {width: 1440, height: 900}, locale: 'en-US', serviceWorkers: 'block'});
    page.setDefaultTimeout(20000);
    page.on('dialog', dialog => dialog.accept());
    page.on('pageerror', error => errors.push(error.message));
    await page.addInitScript(() => {
        localStorage.setItem('bw-starter-v1-complete', '1');
        localStorage.setItem('bw-diagnostic-capture', '1');
    });
    await page.goto(url);
    await openCodeAfterProjectLoad(page);
    return page;
};
const examples = async page => {
    await page.getByTestId('bw-code-examples-trigger').click();
    const menu = page.getByTestId('bw-code-examples-picker');
    await menu.locator('[data-catalog=ready]').waitFor();
    return menu;
};
const selectMachine = async (page, machine) => {
    const picker = page.getByTestId('bw-device-select');
    if (await picker.locator(`option[value="${machine}"]`).isDisabled()) await picker.selectOption('__all_machines__');
    await selectCodeMachine(page, machine);
};
const runDirectC = async page => {
    const choices = page.getByTestId('bw-code-primary-run-options');
    if (await choices.count()) await choices.selectOption('bw-run-direct-c');
    await page.getByTestId('bw-run-direct-c').click();
};

// Both compiler calls can take up to a minute. Check the actual build before
// looking for its firmware, so a compiler failure doesn't look like a missing panel.
const compile = async (page, target, run) => {
    const [response] = await Promise.all([
        page.waitForResponse(res => res.url() === compilerUrl &&
            res.request().method() === 'POST', {timeout: 65000}),
        run()
    ]);
    assert.equal(response.request().postDataJSON().target, target);
    assert.ok(response.ok(), `${target} compiler HTTP ${response.status()}`);
    const result = await response.json();
    assert.equal(result.success, true, result.error);
};
const waitForFirmware = async page => {
    const panel = page.locator('[data-debug-panel]:visible').first();
    await panel.locator('xpath=self::*[@data-debug-phase="running" or @data-debug-phase="paused" or @data-debug-phase="error"]')
        .waitFor({timeout: 60000});
    assert.ok(['running', 'paused'].includes(await panel.getAttribute('data-debug-phase')), await panel.innerText());
    await panel.locator('[data-firmware-chip]').waitFor();
    return panel;
};

try {
    const cpc = await open();
    await selectCodeLanguage(cpc, '📺 BAS');
    await selectMachine(cpc, 'cpc6128');
    await cpc.getByTestId('bw-basic-profile').selectOption('cpcbasic');
    await typeIntoEditor(cpc, '10 MODE 1\n20 PLOT 100,100,2\n30 LINE INPUT "NAME";n$\n40 PRINT "["+n$+"]"\n50 END');
    const cpcRun = cpc.locator('[data-code-split-action]')
        .filter({has: cpc.getByTestId('bw-code-primary-run-options')}).getByRole('button');
    await cpcRun.click();
    const cpcFace = cpc.getByTestId('bw-screen-face-cpc');
    await cpc.getByTestId('bw-code-input').waitFor();
    await cpcFace.getByTestId('bw-screen-face-screen').click();
    await cpc.keyboard.type('Ada, Gracx');
    await cpc.keyboard.press('Backspace');
    await cpc.keyboard.type('e');
    await cpc.keyboard.press('Enter');
    await cpc.getByTestId('bw-basic-output').filter({hasText: '[Ada, Grace]'}).waitFor();
    await cpcRun.and(cpc.locator(':enabled')).waitFor();
    await cpcFace.getByTestId('bw-screen-face-canvas').waitFor();
    assert.equal(await cpc.getByTestId('bw-cpcbasic-display').count(), 0);
    await selectMachine(cpc, 'microbit');
    await cpcFace.waitFor({state: 'detached'});
    await cpc.close();
    console.log('CPCBasic accepts LINE INPUT in Controller, retains the final frame, and clears it on a machine switch.');

    const basic = await open();
    await selectCodeLanguage(basic, '🔩 ASM');
    await typeIntoEditor(basic, 'nop');
    await selectCodeLanguage(basic, '📺 BAS');
    const profile = basic.getByTestId('bw-basic-profile');
    assert.equal(await profile.locator('option[value=bbc]').evaluate(option => option.disabled), true);
    await selectMachine(basic, 'arduino-uno');
    assert.equal(await profile.inputValue(), 'bbc-c99');
    assert.equal(await basic.getByTestId('bw-basic-engine').count(), 0);
    const compiled = await examples(basic);
    assert.ok(await compiled.getByTestId('bw-catalog-item').count() >= 12);
    assert.doesNotMatch(await compiled.innerText(), /Blink PB0/);
    await basic.getByTestId('bw-code-examples-trigger').click();
    await profile.selectOption('__all_profiles__');
    await profile.selectOption('crispbasic');
    await basic.waitForFunction(() => document.querySelector('[data-testid=bw-device-select]')?.value === '');
    const inApp = await examples(basic);
    assert.ok(await inApp.getByTestId('bw-catalog-item').count() > 0);
    assert.doesNotMatch(await inApp.innerText(), /Blink PB0/);
    await basic.close();
    console.log('Uno machine switch stays in BAS and its Examples follow the selected profile.');

    const stc = await open();
    await selectCodeLanguage(stc, '🔧 C');
    await selectMachine(stc, 'stc89c52rc');
    await typeIntoEditor(stc, '#include <stdio.h>\nvoid main(void) {}');
    let letCompilerFinish;
    const held = new Promise(resolve => { letCompilerFinish = resolve; });
    await stc.route(compilerUrl, async route => {
        await held;
        await route.fulfill({json: {success: false, error: 'Test failure from old run'}}).catch(() => {});
    });
    const requested = stc.waitForRequest(request => request.url() === compilerUrl);
    try {
        await runDirectC(stc);
        await requested;
        await selectCodeLanguage(stc, '📺 BAS');
        await stc.getByTestId('bw-basic-profile').waitFor();
        assert.equal(await stc.getByTestId('bw-device-select').inputValue(), 'stc89c52rc');
    } finally { letCompilerFinish(); }
    assert.equal(await stc.locator('[data-code-operation-status*="Test failure from old run"]').count(), 0);
    await stc.close();
    console.log('STC89 C compilation can be left immediately while the hosted response is pending.');

    const microbit = await open();
    await selectMachine(microbit, 'microbit');
    const microbitExamples = await examples(microbit);
    const example = microbitExamples.getByTestId('bw-catalog-item').first();
    await example.click();
    await microbit.evaluate(() => window.dispatchEvent(new CustomEvent('bw-settings-change', {
        detail: {key: 'bw-debug-dock', value: 'right'}
    })));
    await microbit.getByTestId('bw-microbit-pseudocode-run').click();
    const board = microbit.getByTestId('bw-controller-canvas').getByTestId('bw-controller-microbit-widget');
    await board.getByTestId('bw-microbit-iframe').waitFor();
    await board.getByTestId('bw-microbit-stop').waitFor();
    await microbit.close();
    console.log('The micro:bit Pseudocode example starts in a Controller widget from the Debugger dock.');

    const tiny = await open();
    await selectCodeLanguage(tiny, '🔧 C');
    await selectMachine(tiny, 'attiny85');
    const tinyExamples = await examples(tiny);
    const tinyCount = await tinyExamples.getByTestId('bw-catalog-item').count();
    assert.ok(tinyCount >= 12);
    await tinyExamples.getByRole('button', {name: 'Blink an LED on PB0', exact: true}).click();
    await tiny.locator('.cm-content').getByText(/void setup/).first().waitFor();
    await tiny.getByTestId('bw-run-arduino-sketch').click();
    // A visual sketch example runs live on its Circuit board (9009fdab3); the
    // debugger dock stays off and the board owns the run.
    await tiny.waitForFunction(() => Boolean(window.__brickwrightStore?.getState().scratchGui.vm.runtime.bwRunBoard));
    await tiny.getByText('LIVE — emulator driving pins', {exact: false}).first().waitFor();
    await tiny.close();
    console.log(`ATtiny85 C exposes ${tinyCount} scoped examples and runs Blink an LED on PB0 from a fresh workspace.`);

    const stm = await open();
    await selectCodeLanguage(stm, '🔧 C');
    await selectMachine(stm, 'stm32f030');
    const stmExamples = await examples(stm);
    const pa5 = stmExamples.getByRole('button', {name: 'Turn on STM32 PA5 from C', exact: true});
    await pa5.waitFor();
    assert.equal(await stmExamples.getByTestId('bw-catalog-item').count(), 12);
    await pa5.click();
    await compile(stm, 'stm32f030', () => runDirectC(stm));
    const panel = await waitForFirmware(stm);
    const transport = panel.locator('[data-debug-transport]');
    assert.equal(await transport.evaluate(node => getComputedStyle(node).position), 'sticky');
    assert.equal(await transport.getByRole('button').count(), 6);
    await transport.getByRole('button', {name: 'Pause', exact: true}).evaluate(clickPauseUnlessPaused);
    await panel.locator('xpath=self::*[@data-debug-phase="paused"]').waitFor();
    await panel.getByRole('button', {name: /Under the hood/}).click();
    assert.equal(await panel.locator('[data-debug-detail=memory]').evaluate(node => node.open), false);
    await panel.locator('[data-debug-detail=memory] > summary').click();
    assert.equal(await panel.locator('[data-debug-detail=memory]').evaluate(node => node.open), true);
    await panel.getByText('Registers', {exact: true}).waitFor();
    await stm.close();
    console.log('STM32 C example ran in the Debugger, with sticky transport and collapsible inspection.');
    assert.deepEqual(errors, []);
} finally {
    await browser.close();
}
