// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
import {openCodeActions, selectCodeLanguage} from './lib-code-actions.mjs';
import pybadgeLessons from '../overlay/scratch-gui/src/lib/code-example-pybadge-basic.js';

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
    const loadExample = async (name, {full = false, machine} = {}) => {
        await page.getByTestId('bw-code-examples-trigger').click();
        const picker = page.getByTestId('bw-code-examples-picker');
        if (full) await picker.getByTestId('bw-open-full-example-library').click();
        const catalog = full ? page.getByRole('dialog', {name: 'Examples library'}) : picker;
        if (machine) await catalog.getByTestId('bw-catalog-machine-filter').selectOption(machine);
        await catalog.getByTestId('bw-catalog-search').fill(name);
        await catalog.getByTestId('bw-catalog-item').filter({hasText: name}).click();
    };
    const dock = page.locator('[data-right-pane] [data-bw-stage-dock=controller]');
    const run = page.getByTestId('bw-code-primary-run-options').locator('..').getByRole('button');
    const flag = page.getByTitle('Go', {exact: true});
    const compactControllerSelected = async () => {
        await page.setViewportSize({width: 950, height: 800});
        await page.waitForFunction(() =>
            document.querySelector('[data-testid="bw-right-pane-view"] option:checked')?.textContent === 'Controller');
        await page.setViewportSize({width: 1200, height: 900});
    };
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
    await showCircuit();
    await flag.click();
    await dock.getByTestId('bw-ctl-button-next').waitFor();
    await compactControllerSelected();

    await loadExample('Draw a checkerboard', {full: true, machine: 'arcade'});
    const arcade = dock.getByTestId('bw-arcade-device');
    await arcade.waitFor();
    await compactControllerSelected();
    assert.equal(await page.getByTestId('bw-device-select').inputValue(), 'arcade');
    assert.equal(await dock.getByTestId('bw-ctl-button-next').isVisible(), false);
    await page.waitForFunction(() => {
        const panel = window.__brickwrightStore.getState().scratchGui.vm.runtime.controllerPanel;
        return panel && !panel.getWidget('next');
    });
    assert.equal(await page.getByTestId('bw-code-animation-insert-menu').count(), 0);
    const checkerboardDisplayed = () => page.waitForFunction(() => {
        const canvas = document.querySelector('[data-testid="bw-arcade-display"]');
        const context = canvas?.getContext('2d');
        const pixel = (x, y) => Array.from(context.getImageData(x, y, 1, 1).data).slice(0, 3).join(',');
        return context && pixel(30, 34) === '135,242,255' && pixel(50, 34) !== pixel(30, 34) &&
            pixel(50, 54) === pixel(30, 34);
    });
    await showCircuit();
    await run.click();
    await checkerboardDisplayed();
    await arcade.waitFor();
    await showCircuit();
    await flag.click();
    await checkerboardDisplayed();
    await arcade.waitFor();

    await page.setViewportSize({width: 950, height: 800});
    const light = arcade.getByRole('slider', {name: 'Light sensor'});
    await light.waitFor({state: 'hidden'});
    const settings = arcade.getByTestId('bw-arcade-settings');
    await settings.click();
    await light.fill('27');
    await page.waitForFunction(() => window.__brickwrightStore.getState().scratchGui.vm.runtime.bwArcadeDeviceState.light === 27);
    await arcade.getByRole('slider', {name: 'Tilt X'}).waitFor();
    await arcade.getByRole('slider', {name: 'Tilt Y'}).waitFor();
    await settings.click();
    await light.waitFor({state: 'hidden'});
    await arcade.evaluate(element => {
        const bounds = element.getBoundingClientRect();
        const controls = ['up', 'down', 'left', 'right', 'a', 'b', 'select', 'start'].map(button =>
            element.querySelector(`[data-testid="bw-arcade-${button}"]`).getBoundingClientRect());
        for (const [index, control] of controls.entries()) {
            if (control.width <= 0 || control.height <= 0 || control.left < bounds.left || control.right > bounds.right ||
                control.top < bounds.top || control.bottom > bounds.bottom) throw new Error('Arcade control is outside the visible pane');
            if (controls.slice(index + 1).some(other => control.left < other.right && control.right > other.left &&
                control.top < other.bottom && control.bottom > other.top)) throw new Error('Arcade controls overlap');
        }
        const pixels = Array.from({length: 5}, (_, i) =>
            element.querySelector(`[data-testid="bw-arcade-pixel-${i}"]`).getBoundingClientRect());
        const select = controls[6];
        if (pixels.some(pixel => !pixel.width || pixel.right > select.left ||
            pixel.top < select.top || pixel.bottom > select.bottom)) throw new Error('NeoPixels must sit beside Select');
        const screen = element.querySelector('[data-testid="bw-arcade-display"]').getBoundingClientRect();
        if (screen.width < bounds.width * 0.85) throw new Error('Arcade display should use the available width');
    });
    await page.evaluate(() => {
        const runtime = window.__brickwrightStore.getState().scratchGui.vm.runtime;
        runtime.once('PROJECT_START', () => { window.__bwArcadeWidgetRan = true; });
    });
    await arcade.getByTestId('bw-arcade-run').click();
    await page.waitForFunction(() => window.__bwArcadeWidgetRan);
    await checkerboardDisplayed();
    await page.setViewportSize({width: 1200, height: 900});

    await page.getByTestId('bw-device-select').selectOption('pybadge');
    await selectCodeLanguage(page, '📺 BAS');
    const pybadgeProfile = page.getByTestId('bw-basic-profile');
    assert.equal(await pybadgeProfile.inputValue(), 'source:pybadge');
    assert.equal(await pybadgeProfile.locator('optgroup[label="Other machines"] option[value="crispbasic"]').evaluate(option => option.disabled), true);
    await page.getByTestId('bw-code-examples-trigger').click();
    const badgeExamples = page.getByTestId('bw-code-examples-picker');
    // Exactly the shipped PyBadge lessons, whatever their number: none missing, none of another profile.
    const badgeTitles = pybadgeLessons.map(lesson => lesson.title.en).sort();
    const shownTitles = async catalog => (await catalog.getByTestId('bw-catalog-item')
        .evaluateAll(items => items.map(item => item.firstElementChild.textContent.trim()))).sort();
    await badgeExamples.getByText('Send a greeting over USB serial', {exact: true}).waitFor();
    assert.deepEqual(await shownTitles(badgeExamples), badgeTitles);
    await badgeExamples.getByTestId('bw-open-full-example-library').click();
    const gallery = page.getByRole('dialog', {name: 'Examples library'});
    await gallery.getByTestId('bw-catalog-machine-filter').selectOption('pybadge');
    await gallery.getByTestId('bw-catalog-language-filter').selectOption('basic');
    const badgeGreeting = gallery.getByText('Send a greeting over USB serial', {exact: true});
    await badgeGreeting.waitFor();
    assert.deepEqual(await shownTitles(gallery), badgeTitles);
    await badgeGreeting.click();
    assert.equal(await pybadgeProfile.inputValue(), 'source:pybadge');
    assert.equal(await page.getByTestId('bw-basic-run').count(), 0);
    await openCodeActions(page);
    const [download] = await Promise.all([
        page.waitForEvent('download'),
        page.getByTestId('bw-basic-compile-menu').filter({hasText: 'Download C source for Adafruit PyBadge'}).click()
    ]);
    assert.equal(download.suggestedFilename(), 'pybadge-basic.c');
    assert.match(await readFile(await download.path(), 'utf8'), /^\/\* CrispBASIC C99 target: pybadge \*\//);
    assert.equal(await page.getByTestId('bw-device-select').inputValue(), 'pybadge');
    assert.match(await page.getByTestId('bw-code-editor').innerText(), /HELLO, PYBADGE!/);
    await pybadgeProfile.selectOption('__all_profiles__');
    await pybadgeProfile.selectOption('crispbasic');
    await page.waitForFunction(() => document.querySelector('[data-testid="bw-basic-profile"]')?.value === 'crispbasic');
    assert.equal(await page.getByTestId('bw-device-select').inputValue(), '');
    await page.getByTestId('bw-code-examples-trigger').click();
    const hostExamples = page.getByTestId('bw-code-examples-picker');
    await hostExamples.getByTestId('bw-catalog-search').fill('A first message');
    // 563ca2860b: a typed quick search spans every machine and language, so the
    // greeting is one card holding each language's variant. Its CrispBASIC
    // (in app) variant is the one this host profile runs, and choosing it keeps
    // the host profile and the stage target.
    const greeting = hostExamples.getByTestId('bw-catalog-card')
        .filter({has: page.getByText('A first message', {exact: true})});
    await greeting.getByTestId('bw-catalog-item').click();
    await greeting.getByTestId('bw-catalog-variant').and(hostExamples.getByTitle('basic-bbc-greeting', {exact: true})).click();
    await page.waitForFunction(() => /PRINT/i.test(document.querySelector('[data-testid="bw-code-editor"]')?.innerText || ''));
    assert.equal(await page.getByTestId('bw-basic-profile').inputValue(), 'crispbasic');
    assert.equal(await page.getByTestId('bw-device-select').inputValue(), '');
    await loadExample('Draw a checkerboard', {full: true, machine: 'arcade'});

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
    const versions = await page.request.get(new URL('static/makecode/VERSIONS.json', url).href);
    assert.ok(versions.ok(), 'Sync the pinned MakeCode runtime for the direct Arcade test');
    assert.ok((await versions.json()).arcade);
    await openCodeActions(page);
    const input = page.locator('input[type="file"][accept*=".hex"][accept*=".mkcd"]');
    await input.setInputFiles(fileURLToPath(new URL('../test/fixtures/makecode/arcade-assets.hex', import.meta.url)));
    await page.getByTestId('bw-code-editor').getByText(/GLOBAL mySprite/).waitFor();
    await openCodeActions(page);
    const simulation = page.waitForEvent('framenavigated', {
        predicate: frame => frame.url().includes('/makecode/arcade/sim/simulator.html')
    });
    await page.getByTestId('bw-makecode-run').click();
    await dock.getByTestId('bw-makecode-frame').waitFor();
    await compactControllerSelected();
    const frame = await simulation;
    await frame.waitForFunction(() => {
        const canvas = document.querySelector('canvas');
        if (!canvas?.width || !canvas.height) return false;
        const pixels = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
        const background = pixels.slice(0, 3);
        for (let i = 4; i < pixels.length; i += 4) {
            if (pixels[i] !== background[0] || pixels[i + 1] !== background[1] ||
                pixels[i + 2] !== background[2]) return true;
        }
        return false;
    });
    for (const machine of ['pybadge', 'pybadge-lc', 'samd51']) {
        await loadExample('Draw a welcome sign', {full: true, machine});
        await arcade.waitFor();
        await run.click();
        await page.waitForFunction(expected => {
            const runtime = window.__brickwrightStore.getState().scratchGui.vm.runtime;
            return runtime.bwDeviceId === expected && new Set(runtime.bwArcadeDeviceState?.sceneFrame?.pixels).size > 1;
        }, machine);
        await arcade.waitFor();
        assert.equal(await page.getByTestId('bw-device-select').inputValue(), machine);
    }
    assert.deepEqual(errors, []);
    console.log('Controller opens for widget layouts and both Arcade engines, including all four Arcade machine profiles.');
    console.log('Switching examples clears widgets, and Pixel publishing enables Insert.');
} finally {
    await browser.close();
}
