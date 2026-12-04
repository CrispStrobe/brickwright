// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {chromium} from 'playwright';

const url = process.argv[2];
assert.ok(url, 'Pass the assembled Brickwright URL');
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
try {
    const page = await browser.newPage({viewport: {width: 1200, height: 900}, locale: 'en-US', serviceWorkers: 'block'});
    page.setDefaultTimeout(30000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('dialog', dialog => dialog.accept());
    await page.addInitScript(() => {
        localStorage.clear();
        localStorage.setItem('bw-starter-v1-complete', '1');
        localStorage.setItem('bw-right-pane-hidden', '1');
    });

    const openCode = async () => {
        await page.goto(url, {waitUntil: 'domcontentloaded'});
        await page.getByRole('tab', {name: 'Code', exact: true}).click();
    };
    const loadExample = async (name, {full = false} = {}) => {
        await page.getByTestId('bw-code-examples-trigger').click();
        const picker = page.getByTestId('bw-code-examples-picker');
        if (full) await picker.getByTestId('bw-open-full-example-library').click();
        const catalog = full ? page.getByRole('dialog', {name: 'Examples library'}) : picker;
        await catalog.getByTestId('bw-catalog-search').fill(name);
        await catalog.getByTestId('bw-catalog-item').filter({hasText: name}).click();
    };
    const dock = page.locator('[data-right-pane] [data-bw-stage-dock=controller]');
    const run = page.getByTestId('bw-code-primary-run-options').locator('..').getByRole('button');
    const flag = page.getByTitle('Go', {exact: true});
    const showCircuit = async () => {
        const picker = page.getByTestId('bw-right-pane-view');
        if (await picker.isVisible()) await picker.selectOption({label: 'Circuit Designer'});
        else await page.getByTitle('Circuit Designer', {exact: true}).click();
        await dock.waitFor({state: 'hidden'});
    };
    await openCode();
    await loadExample('Blinkenrocket animation (controller panel)', {full: true});
    await dock.getByTestId('bw-ctl-button-next').waitFor();
    await showCircuit();
    await run.click();
    await dock.getByTestId('bw-ctl-button-next').waitFor();
    await page.waitForFunction(() => {
        const stage = window.__brickwrightStore.getState().scratchGui.vm.runtime.getTargetForStage();
        return Object.values(stage.variables).some(variable => variable.name === 'screen' && Number(variable.value) > 0);
    });

    await openCode();
    await page.getByTestId('bw-device-select').selectOption('arcade');
    await loadExample('Draw a welcome sign');
    const arcade = dock.getByTestId('bw-arcade-device');
    await arcade.waitFor();
    assert.equal(await page.getByTestId('bw-code-animation-insert-menu').count(), 0);
    await showCircuit();
    await run.click();
    await page.waitForFunction(() => {
        const runtime = window.__brickwrightStore.getState().scratchGui.vm.runtime;
        return new Set(runtime.bwArcadeDeviceState?.sceneFrame?.pixels).size > 1;
    });
    await arcade.waitFor();
    await showCircuit();
    await flag.click();
    await arcade.waitFor();

    await page.getByRole('tab', {name: /^(Costumes|Backdrops)$/}).click();
    const pixelCanvas = page.getByTestId('bw-pixel-canvas');
    if (!await pixelCanvas.isVisible()) await page.getByTestId('bw-pixel-toggle').click();
    await pixelCanvas.waitFor();
    const frames = page.getByTestId('bw-pixel-frames-toggle');
    if (await frames.getAttribute('aria-expanded') !== 'true') await frames.click();
    await page.getByTestId('bw-pixel-animation-name').fill('Controller test timeline');
    await page.getByTestId('bw-pixel-publish-animation').click();
    await page.waitForFunction(() => [
        ...window.__brickwrightStore.getState().scratchGui.vm.runtime.bwArcadeAnimationResources?.values() || []
    ].some(resource => resource.name === 'Controller test timeline'));
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    await page.getByTestId('bw-code-animation-insert-menu').click();
    await page.getByTestId('bw-code-animation-insert-frames').click();
    await page.getByTestId('bw-code-editor').getByText(/arcade animation frames resource/).waitFor();
    assert.deepEqual(errors, []);
    console.log('Controller opens on load and run. The animation menu appears after publishing a Pixel timeline.');
} finally {
    await browser.close();
}
