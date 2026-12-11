// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {chromium} from 'playwright';

const [url] = process.argv.slice(2);
assert.ok(url, 'Pass the assembled Brickwright URL.');
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
const errors = [];
const open = async () => {
    const page = await browser.newPage({viewport: {width: 1600, height: 1000}, locale: 'en-US', serviceWorkers: 'block'});
    page.setDefaultTimeout(25000);
    page.on('pageerror', error => errors.push(error.message));
    page.on('dialog', dialog => dialog.accept());
    await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
    await page.goto(url, {waitUntil: 'domcontentloaded'});
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    return page;
};

try {
    const artwork = await open();
    await artwork.getByTestId('bw-code-actions-trigger').click();
    await artwork.getByRole('button', {name: 'Custom sprite art', exact: true}).click();
    await artwork.locator('input[accept=".svg,image/svg+xml"]').setInputFiles([
        {name: 'first.svg', mimeType: 'image/svg+xml',
            buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><rect width="8" height="8"/></svg>')},
        {name: 'broken.svg', mimeType: 'image/svg+xml', buffer: Buffer.from('<svg><rect></svg>')},
        {name: 'second.svg', mimeType: 'image/svg+xml',
            buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><circle r="8"/></svg>')}
    ]);
    await artwork.getByRole('cell', {name: 'second.svg', exact: true}).waitFor();
    assert.deepEqual(await artwork.locator('td').filter({hasText: /^(first|second)[.]svg$/}).allTextContents(),
        ['first.svg', 'second.svg']);
    assert.equal(await artwork.getByRole('cell', {name: 'broken.svg', exact: true}).count(), 0);
    await artwork.locator('[data-code-operation-status*="broken.svg: Invalid SVG"]').waitFor();
    await artwork.close();
    console.log('The real Code file chooser keeps SVG order and reports malformed XML by filename.');

    const controller = await open();
    const machine = controller.getByTestId('bw-device-select');
    await machine.selectOption('pico');
    await controller.waitForFunction(() => document.querySelector('.cm-content')?.textContent?.includes('DEVICE PICO'));
    await controller.route('**/70-calculator/controller.json', async route => {
        const response = await route.fetch();
        const layout = await response.json();
        layout.widgets.push({name: 'Unavailable test display', type: 'unavailable'});
        await route.fulfill({response, json: layout});
    });
    const loadExample = async title => {
        await controller.getByTestId('bw-code-examples-trigger').click();
        const quick = controller.getByTestId('bw-code-examples-picker');
        await quick.locator('[data-catalog=ready]').waitFor();
        await quick.getByRole('button', {name: title, exact: true}).click();
    };
    await loadExample('Pocket Calculator');
    await controller.locator('[data-code-operation-status*="Unavailable test display"]').waitFor();
    const names = await controller.evaluate(() => {
        const runtime = window.__brickwrightStore.getState().scratchGui.vm.runtime;
        return {live: runtime.controllerPanel.getWidgetNames(), serialized: runtime.stc.controller.widgets.map(w => w.name),
            mode: runtime.controllerPanel.mode};
    });
    assert.ok(names.live.length >= 10);
    assert.deepEqual(names.live, names.serialized);
    assert.equal(names.mode, 'play');
    assert.ok(!names.live.includes('Unavailable test display'));
    await controller.locator('[data-bw-stage-dock=controller]').waitFor();
    await controller.evaluate(() => {
        const panel = window.__brickwrightStore.getState().scratchGui.vm.runtime.controllerPanel;
        panel.addWidget('My scope', 'simplevga');
    });
    await loadExample('Automatic night light');
    await controller.waitForFunction(() => window.__bwExampleBench?.exampleId === '03-night-light');
    const remaining = await controller.evaluate(() => {
        const panel = window.__brickwrightStore.getState().scratchGui.vm.runtime.controllerPanel;
        return {names: panel.getWidgetNames(), mode: panel.mode};
    });
    assert.deepEqual(remaining, {names: ['My scope'], mode: 'play'});
    await controller.close();
    console.log('Pocket Calculator opens in Controller with valid widgets. The next example keeps the user’s added display.');
    assert.deepEqual(errors, []);
} finally {
    await browser.close();
}
