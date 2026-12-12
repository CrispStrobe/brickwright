// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {typeIntoEditor} from './lib/type-into-editor.mjs';
import {clickGreenFlag} from './lib/right-pane-view.mjs';
import {openCodeAfterProjectLoad} from './lib-code-actions.mjs';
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
    await openCodeAfterProjectLoad(page);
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
    const inlineDisplay = '[data-testid="bw-cpcbasic-display"]';
    const faceDisplay = face => `[data-testid="bw-screen-face-${face}"] [data-testid="bw-screen-face-canvas"]`;
    const screen = face => page.locator(`${faceDisplay(face)}:visible, ${inlineDisplay}:visible`).first();
    const painted = face => page.waitForFunction(selectors => {
        const canvas = selectors.map(selector => document.querySelector(selector)).find(node => node?.offsetParent);
        if (!canvas) return false;
        const pixels = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
        return pixels.some((channel, index) => index % 4 === 3 && channel !== 0);
    }, [faceDisplay(face), inlineDisplay]);
    const display = screen('cpc');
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
    await painted('cpc');
    assert.ok(await display.evaluate(canvas => {
        const ctx = canvas.getContext('2d');
        return ctx.getImageData(100, 299, 1, 1).data.toString() !== ctx.getImageData(0, 299, 1, 1).data.toString();
    }));
    const controllerCanvas = page.locator(faceDisplay('cpc'));
    await controllerCanvas.waitFor();
    await controllerCanvas.click();
    for (const key of ['2', '2', 'Backspace', '1']) await page.keyboard.press(key);
    assert.equal(await input.inputValue(), '21');
    await page.keyboard.press('Enter');
    await output.filter({hasText: /42/}).waitFor();
    assert.equal(await page.locator(`${faceDisplay('cpc')}:visible, ${inlineDisplay}:visible`).count(), 1);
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
    await typeIntoEditor(page, '10 INPUT "CODE INPUT";n\n20 PRINT n*2');
    await run.click();
    await input.fill('23');
    await input.press('Enter');
    await output.filter({hasText: /46/}).waitFor();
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
    const metadata = await page.request.get(new URL('brickwright-build.json', url).href);
    assert.ok(metadata.ok(), 'packaged build manifest is present');
    const {distributionPolicy} = await metadata.json();
    for (const [machine, retroProfile, face] of [
        ['c64', 'c64-basic', 'c64'], ['cpc6128', 'crispbasic-cpc', 'cpc']
    ]) {
        await device.selectOption(machine);
        await profile.selectOption(retroProfile);
        await typeIntoEditor(page, '10 PRINT "RETRO DISPLAY"');
        const pane = page.locator('[data-right-pane-toggle][aria-pressed="true"]');
        if (await pane.isVisible()) await pane.click();
        await run.click();
        const canvas = screen(face);
        if (machine === 'c64' && distributionPolicy?.machineImages === 'deny') {
            const refused = await page.waitForFunction(selectors => {
                if (selectors.some(selector => document.querySelector(selector)?.offsetParent)) return 'screen';
                const status = document.querySelector('[data-testid="bw-code-editor"]')?.dataset.codeOperationStatus || '';
                return /machine images are disabled|machine media.*(?:disabled|unavailable)|static\/c64-open\/.*HTTP (?:403|404)/i.test(status) ?
                    status : null;
            }, [faceDisplay(face), inlineDisplay]).then(handle => handle.jsonValue());
            if (refused !== 'screen') {
                console.log(`C64 media unavailable in this distribution: ${refused}`);
                continue;
            }
        }
        await painted(face);
        const stop = page.getByTitle('Stop', {exact: true});
        const activeSource = await editor.innerText();
        await canvas.click();
        await page.keyboard.type('PRINT 42');
        await page.keyboard.press('Enter');
        assert.equal(await editor.innerText(), activeSource);
        await stop.click();
        await canvas.waitFor({state: 'hidden'});
        await clickGreenFlag(page);
        await painted(face);
        await device.selectOption('microbit');
        await canvas.waitFor({state: 'hidden'});
        console.log(`${retroProfile} drew from Code Run and the green flag, and cleared on Stop and machine switch.`);
    }
    assert.deepEqual(errors, []);
} finally {
    await browser.close();
}
