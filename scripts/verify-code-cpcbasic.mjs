// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {typeIntoEditor} from './lib/type-into-editor.mjs';
import {clickGreenFlag} from './lib/right-pane-view.mjs';
import examples from '../overlay/scratch-gui/src/lib/code-example-stage.js';

const url = process.argv[2];
assert.ok(url, 'Pass the URL of a Brickwright production build');
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
try {
    const page = await browser.newPage({viewport: {width: 1650, height: 1050}, locale: 'en-US', serviceWorkers: 'block'});
    page.setDefaultTimeout(15000);
    await page.route('**/*', route =>
        new URL(route.request().url()).origin === new URL(url).origin ? route.continue() : route.abort());
    await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(url, {waitUntil: 'domcontentloaded'});
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    const row = page.getByTestId('bw-lang-row');
    const basic = row.locator('[data-code-language-tab="basic"]');
    if (await basic.isVisible()) await basic.click();
    else {
        await row.getByTestId('bw-lang-more').click();
        await page.getByTestId('bw-lang-more-menu').getByRole('menuitem', {name: '📺 BAS', exact: true}).click();
    }

    const profile = page.getByTestId('bw-basic-profile');
    const device = page.getByTestId('bw-device-select');
    const run = page.getByTestId('bw-basic-run');
    const display = page.getByTestId('bw-cpcbasic-display');
    const output = page.getByTestId('bw-basic-output');
    const editor = page.locator('.cm-content').first();
    assert.equal(await device.inputValue(), '');
    // CPCBasic belongs to the Amstrad CPC 6128: on the Scratch stage it is an
    // other-machine choice, and choosing the machine makes it the default.
    await profile.locator('optgroup[label="Other machines"] option[value="cpcbasic"]:disabled').waitFor({state: 'attached'});
    await device.selectOption('cpc6128');
    await page.waitForFunction(() => document.querySelector('[data-testid="bw-basic-profile"]').value === 'cpcbasic');
    const source = '10 MODE 1\n20 PLOT 100,100,2\n30 INPUT "NUMBER";n\n40 PRINT n*2\n50 END';
    await typeIntoEditor(page, source);
    await run.click();
    const input = page.locator('#bw-code-input-answer');
    await input.waitFor();
    assert.ok(await display.evaluate(canvas => {
        const ctx = canvas.getContext('2d');
        return ctx.getImageData(100, 299, 1, 1).data.toString() !== ctx.getImageData(0, 299, 1, 1).data.toString();
    }));
    await input.fill('21');
    await input.press('Enter');
    await output.filter({hasText: /42/}).waitFor();
    assert.equal(await display.count(), 1);
    assert.equal(await device.inputValue(), 'cpc6128');

    await profile.selectOption('crispbasic-cpc');
    assert.doesNotMatch(await editor.innerText(), /PLOT 100/);
    await profile.selectOption('cpcbasic');
    assert.match(await editor.innerText(), /PLOT 100/);
    await typeIntoEditor(page, '10 INPUT "STOP ME";n\n20 PRINT n');
    await run.click();
    await input.waitFor();
    await page.getByTestId('bw-code-input').getByRole('button', {name: 'Stop', exact: true}).click();
    await input.waitFor({state: 'detached'});
    await run.waitFor();
    await typeIntoEditor(page, '10 PRINT "STOP AND RERUN OK"');
    await run.click();
    await output.filter({hasText: 'STOP AND RERUN OK'}).waitFor();
    await run.waitFor();
    await device.selectOption('microbit');
    const otherProfile = profile.locator('optgroup[label="Other machines"] option[value="cpcbasic"]:disabled');
    await otherProfile.waitFor({state: 'attached'});
    assert.equal(await device.inputValue(), 'microbit');
    await profile.selectOption('__all_profiles__');
    await profile.selectOption('cpcbasic');
    await page.waitForFunction(() => document.querySelector('[data-testid="bw-device-select"]').value === 'cpc6128');
    await editor.filter({hasText: 'STOP AND RERUN OK'}).waitFor();
    assert.equal(await profile.inputValue(), 'cpcbasic');
    await run.click();
    await output.filter({hasText: 'STOP AND RERUN OK'}).waitFor();
    await run.waitFor();
    const answers = {'running-average': ['11', '15', '19'], 'personal-greeting': ['Ada, Grace'],
        'pick-colour': ['3']};
    const cpcExamples = examples.filter(example => example.profile === 'cpcbasic');
    for (const example of cpcExamples) {
        const id = example.id.replace('basic-cpcbasic-', '');
        const picker = page.getByTestId('bw-code-examples-picker');
        await page.getByTestId('bw-code-examples-trigger').click();
        await picker.getByRole('searchbox').fill(example.title.en);
        await picker.getByRole('button', {name: example.title.en, exact: true}).click();
        await picker.waitFor({state: 'hidden'});
        assert.equal(await profile.inputValue(), 'cpcbasic');
        await run.click();
        for (const answer of answers[id] || []) {
            await input.fill(answer);
            await input.press('Enter');
        }
        await page.locator('[data-testid="bw-basic-run"]:enabled').waitFor();
        await display.waitFor();
        assert.doesNotMatch(await output.innerText(), /Error:|time limit/i, example.id);
    }
    console.log(`CPCBasic ran without remote requests, drew before INPUT, retained its draft, and ran all ${cpcExamples.length} catalog examples.`);
    const retroWidget = page.locator('[data-bw-stage-dock="controller"]').getByTestId('bw-controller-wasm-canvas');
    for (const retroProfile of ['c64-basic', 'crispbasic-cpc']) {
        await device.selectOption('');
        await profile.selectOption(retroProfile);
        await typeIntoEditor(page, '10 PRINT "RETRO DISPLAY"');
        const pane = page.locator('[data-right-pane-toggle][aria-pressed="true"]');
        if (await pane.isVisible()) await pane.click();
        await run.click();
        const canvas = retroWidget.locator(`[data-retro-screen="${retroProfile}"]`);
        await canvas.waitFor();
        await page.waitForFunction(id => {
            const screen = document.querySelector(`[data-retro-screen="${id}"]`);
            return screen?.getContext('2d').getImageData(0, 0, screen.width, screen.height).data.some(Boolean);
        }, retroProfile);
        const stop = page.locator('[class*="stop-all_stop-all"]:visible').first();
        const activeSource = await editor.innerText();
        await canvas.focus();
        await page.keyboard.type('PRINT 42');
        await page.keyboard.press('Enter');
        assert.equal(await editor.innerText(), activeSource);
        await page.keyboard.press('Tab');
        assert.equal(await canvas.evaluate(screen => document.activeElement === screen), false);
        await stop.click();
        await run.waitFor();
        await canvas.waitFor();
        await clickGreenFlag(page);
        await canvas.waitFor();
        await stop.click();
        await device.selectOption('microbit');
        await canvas.waitFor({state: 'detached'});
        console.log(`${retroProfile} opened in Controller from Code Run and the green flag, retained its screen on Stop, and cleared on machine switch.`);
    }
    assert.deepEqual(errors, []);
} finally {
    await browser.close();
}
