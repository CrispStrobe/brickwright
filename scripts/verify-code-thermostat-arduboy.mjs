// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {selectCodeLanguage} from './lib-code-actions.mjs';

const url = process.argv[2];
assert.ok(url, 'Pass the URL of the assembled Brickwright frontend');
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
const page = await browser.newPage({locale: 'en-US', viewport: {width: 1650, height: 1050}, serviceWorkers: 'block'});
page.setDefaultTimeout(30000);
await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
page.on('dialog', dialog => dialog.accept());

try {
    await page.goto(url, {waitUntil: 'domcontentloaded'});
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    const picker = page.getByTestId('bw-device-select');
    const selectMachine = async id => {
        if (await picker.locator(`option[value="${id}"]`).isDisabled()) await picker.selectOption('__all_machines__');
        await picker.selectOption(id);
        await page.waitForFunction(value => document.querySelector('[data-testid="bw-device-select"]')?.value === value, id);
    };
    await selectMachine('cardiac');
    await page.locator('[data-cardiac-widget-slot]').waitFor();
    await page.evaluate(() => {
        const panel = window.__brickwrightStore.getState().scratchGui.vm.runtime.controllerPanel;
        panel.addWidget('User control', 'button', {toggle: true}, {x: 400, y: 30});
    });
    await selectMachine('attiny88');
    await page.locator('[data-cardiac-widget-slot]').waitFor({state: 'detached'});
    // The learner's widget survives the switch. CARDIAC's own face stays in
    // the panel model but is not shown outside CARDIAC (controller-panel-view
    // render filter, isCardiacFace; its slot is detached above).
    assert.deepEqual(await page.evaluate(() =>
        window.__brickwrightStore.getState().scratchGui.vm.runtime.controllerPanel.getWidgets()
            .filter(widget => !(widget.type === 'machine' && widget.config?.face === 'cardiac'))
            .map(widget => widget.name)), ['User control']);

    const examples = page.getByTestId('bw-code-examples-picker');
    await page.getByTestId('bw-code-examples-trigger').click();
    await examples.getByTestId('bw-open-full-example-library').click();
    const gallery = page.getByRole('dialog', {name: 'Examples library'});
    await gallery.getByTestId('bw-catalog-machine-filter').selectOption('attiny88');
    await gallery.getByTestId('bw-catalog-language-filter').selectOption('pseudocode');
    await gallery.getByTestId('bw-catalog-search').fill('Thermostat with hysteresis');
    await gallery.getByRole('button', {name: /^Thermostat with hysteresis/}).first().click();
    await page.locator('.cm-content').getByText(/temp < 520/).waitFor();
    const designer = page.getByRole('radio', {name: 'Build mode', exact: true}).first();
    if (!await designer.isVisible()) await page.getByRole('tab', {name: 'Circuit', exact: true}).click();
    await page.waitForFunction(() => window.__circuit?.board?.getParts()?.some(part => part.id === 'R_heater'));
    const simulation = page.getByRole('radio', {name: 'Sim mode', exact: true}).first();
    await simulation.click();
    await page.waitForFunction(() => {
        const board = window.__circuit?.board;
        return board?.getPinState('PB0')?.driveHigh && board.ledBrightnessNow('LED_heater') > 0;
    });
    await page.waitForFunction(() => {
        const board = window.__circuit?.board;
        return board?.getPinState('PB0')?.driveHigh === false && board.partTemperature('NTC_thermistor') > 26;
    });
    // Cooling follows the circuit clock, which can run slower than wall time in a loaded browser.
    const heaterOffAt = await page.evaluate(() => Number(window.__circuit.board.timeNs));
    const restart = await page.waitForFunction(at => {
        const board = window.__circuit.board;
        if (Number(board.timeNs) - at > 10e9) return 'cooling deadline';
        return board.getPinState('PB0')?.driveHigh === true;
    }, heaterOffAt, {timeout: 120000});
    assert.equal(await restart.jsonValue(), true, 'Heater restarted within ten simulated seconds');
    await designer.click();
    await page.waitForFunction(() => {
        const board = window.__circuit?.board;
        // Build is the power switch's off position (bw-circuit-ui, owner 2026-12-08).
        return board?.getPinState('PB0')?.mode === 'input' && board.powered === false && board.ledBrightnessNow('LED_heater') === 0;
    });
    assert.equal(await designer.getAttribute('aria-checked'), 'true');
    console.log('CARDIAC face hidden; thermostat heated, cooled, restarted, and released PB0 on Build.');

    const code = page.getByRole('tab', {name: 'Code', exact: true});
    if (await code.getAttribute('aria-selected') !== 'true') await code.click();
    await selectCodeLanguage(page, '🔧 C');
    await selectMachine('arduboy');
    await page.getByTestId('bw-code-examples-trigger').click();
    await examples.getByRole('button', {name: /^Show a greeting/}).waitFor();
    assert.ok(await examples.getByTestId('bw-catalog-item').count() >= 12, 'Arduboy offers at least twelve C sketches');
    await examples.getByRole('button', {name: /^Show a greeting/}).click();
    await page.locator('.cm-content').getByText(/Hello, Arduboy/).waitFor();
    await page.getByTestId('bw-run-arduino-sketch').click();
    await page.getByTestId('bw-arduboy-pane').waitFor();
    await page.waitForFunction(() => {
        const canvas = document.querySelector('[data-testid="bw-arduboy-screen"]');
        if (!canvas) return false;
        const pixels = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
        const reds = new Set();
        for (let i = 0; i < pixels.length; i += 4) reds.add(pixels[i]);
        return reds.size > 1;
    });
    console.log('Arduboy offered at least twelve C sketches and ran its greeting on the console.');
} finally {
    await browser.close();
}
