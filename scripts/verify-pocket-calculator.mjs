// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {findCircuitGalleryExample} from './lib/circuit-gallery-example.mjs';

const [url] = process.argv.slice(2);
assert.ok(url, 'Pass the assembled Brickwright URL.');
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
const errors = [];

try {
    const gallery = await browser.newPage({viewport: {width: 1272, height: 770}, locale: 'en-US', serviceWorkers: 'block'});
    gallery.setDefaultTimeout(25000);
    gallery.on('pageerror', error => errors.push(error.message));
    gallery.on('dialog', dialog => dialog.accept());
    await gallery.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
    await gallery.goto(url, {waitUntil: 'domcontentloaded'});
    const calculator = await findCircuitGalleryExample(gallery, '70-calculator', 'Pocket Calculator');
    await calculator.click();
    const chooser = gallery.getByRole('dialog', {name: /^Open “Pocket Calculator”\?$/});
    await chooser.getByLabel('Chip', {exact: true}).selectOption('pico');
    await chooser.getByRole('button', {name: 'OK', exact: true}).click();
    await gallery.locator('[data-bw-stage-dock=controller]').waitFor();
    const key1 = gallery.getByTestId('bw-ctl-button-key1');
    await key1.waitFor();
    assert.equal(await gallery.getByTestId('bw-ctl-title-key1').count(), 0);
    for (const name of ['key1', 'key2', 'key3', 'keyAdd', 'keyAC']) {
        const key = gallery.getByTestId(`bw-ctl-button-${name}`);
        // Trial clicks fail if a neighbouring widget obscures the key.
        await key.click({trial: true});
        const box = await key.boundingBox();
        const slot = await gallery.getByTestId(`bw-ctl-widget-${name}`).boundingBox();
        assert.ok(box.width <= slot.width + 1 && box.height <= slot.height + 1, `${name} fits its slot`);
        assert.ok(Math.abs(box.width - box.height) <= 1, `${name} stays round`);
    }
    await gallery.waitForFunction(() => window.__brickwrightStore.getState().scratchGui.vm.runtime
        .circuitBoard?.getDeviceState('oled1')?.fb);
    const readDisplay = expectedDigit => {
        const runtime = window.__brickwrightStore.getState().scratchGui.vm.runtime;
        const board = runtime.bwRunBoard || runtime.circuitBoard;
        const oled = board?.getDeviceState('oled1');
        const mirror = runtime.controllerPanel.getWidget('screen')?.state.fb;
        // SSD1306 page 5 ends with the right-aligned 8-column FUNSCII digit.
        const digitOffset = 5 * 128 + 15 * 8;
        return oled?.displayOn && expectedDigit.every((byte, index) => oled.fb[digitOffset + index] === byte) &&
            mirror?.length === oled.fb.length &&
            mirror.every((pixel, index) => pixel === oled.fb[index]);
    };
    await gallery.waitForFunction(readDisplay, [0, 62, 127, 73, 69, 127, 62, 0]);
    const boardOled = gallery.locator('[data-part-face=ssd1306]');
    await boardOled.locator('svg[data-oled-pixels] path[d^="M"]').waitFor();
    assert.equal(await boardOled.locator('foreignObject, canvas').count(), 0);
    await gallery.setViewportSize({width: 1720, height: 900});
    const switcher = gallery.locator('[data-circuit-view-toggle]');
    await switcher.waitFor();
    const views = switcher.getByRole('radio');
    assert.equal(await views.count(), 3);
    const switcherBox = await switcher.boundingBox();
    const boardViewBox = await views.last().boundingBox();
    assert.ok(switcherBox.x + switcherBox.width - boardViewBox.x - boardViewBox.width <= 2,
        'the switcher ends at the last visible view');

    const tap = async (name, variable, value) => {
        await gallery.getByTestId(`bw-ctl-button-${name}`).hover();
        await gallery.mouse.down();
        try {
            await gallery.waitForFunction(({variable, value}) => {
                const stage = window.__brickwrightStore.getState().scratchGui.vm.runtime.getTargetForStage();
                return Number(stage?.lookupVariableByNameAndType(variable, '')?.value) === value;
            }, {variable, value});
        } finally {
            await gallery.mouse.up();
        }
        await gallery.waitForFunction(() => {
            const stage = window.__brickwrightStore.getState().scratchGui.vm.runtime.getTargetForStage();
            return Number(stage?.lookupVariableByNameAndType('held', '')?.value) === 0;
        });
    };
    await tap('key1', 'entry', 1);
    await tap('keyAdd', 'op', 1);
    await tap('key2', 'entry', 2);
    await tap('keyExe', 'acc', 3);
    await gallery.waitForFunction(() => Number(window.__brickwrightStore.getState().scratchGui.vm.runtime
        .getTargetForStage().lookupVariableByNameAndType('entry', '')?.value) === 3);
    await gallery.waitForFunction(readDisplay, [0, 34, 99, 73, 73, 127, 54, 0]);
    await tap('keyAC', 'entry', 0);
    await gallery.waitForFunction(readDisplay, [0, 62, 127, 73, 69, 127, 62, 0]);
    await gallery.getByTestId('bw-ctl-mode-edit').click();
    await gallery.getByTestId('bw-ctl-widget-key1').focus();
    const hideLabel = gallery.getByTestId('bw-ctl-insp-hideLabel');
    await hideLabel.uncheck();
    await gallery.getByTestId('bw-ctl-title-key1').waitFor();
    await hideLabel.check();
    await gallery.getByTestId('bw-ctl-title-key1').waitFor({state: 'detached'});
    await gallery.close();
    console.log('Pocket Calculator keys fit their slots and drive 1 + 2 = 3 through the circuit and its mirrored OLED.');
    assert.deepEqual(errors, []);
} finally {
    await browser.close();
}
