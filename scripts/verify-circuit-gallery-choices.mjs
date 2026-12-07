// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {chromium} from 'playwright';
import {crispLibCircuitExamples} from '../overlay/scratch-gui/src/lib/code-example-stage.js';
import {findCircuitGalleryExample} from './lib/circuit-gallery-example.mjs';

const url = process.argv[2] || 'http://localhost:8617/';
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
try {
    const page = await browser.newPage({locale: 'en-US', viewport: {width: 1600, height: 980}, serviceWorkers: 'block'});
    page.setDefaultTimeout(25000);
    page.on('dialog', dialog => dialog.accept());
    await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
    await page.goto(url, {waitUntil: 'domcontentloaded'});

    const examples = crispLibCircuitExamples();
    const first = examples.find(example => example.id === 'crisplib-pwm');
    const card = await findCircuitGalleryExample(page, first.id, first.title.en);
    await card.waitFor();
    const header = page.getByTestId('bw-circuit-panel-header');
    assert.doesNotMatch(await header.innerText(), /Opening an example replaces|CrispLib Code Examples/);
    const info = page.getByRole('button', {name: 'Example info', exact: true});
    await info.click();
    await page.locator('[data-example-info]').getByText(/Browse the examples/).waitFor();
    await info.click();
    await page.locator('[data-example-info]').waitFor({state: 'hidden'});

    for (const [id, language, marker] of [
        ['crisplib-pwm', 'CrispBASIC', 'LED PWM'],
        ['crisplib-tcs34725', 'ACK EM BASIC', 'TCS34725 color sensor'],
        ['crisplib-ina219', 'CrispLogo', 'INA219 shunt and bus voltage'],
        ['crisplib-mpu6050', 'Cowgol', 'MPU6050 motion sample'],
        ['crisplib-veml7700', 'ACK Pascal', 'VEML7700 light sensor'],
        ['crisplib-sgp30', 'CrispBASIC', 'SGP30 raw gas readings']
    ]) {
        const {title, variants} = examples.find(example => example.id === id);
        const {codeExample} = variants.find(variant => variant.label === language);
        await (await findCircuitGalleryExample(page, id, title.en)).click();
        const chooser = page.getByRole('dialog', {name: `Open “${title.en}”?`});
        await chooser.getByText('Chip · Uno', {exact: true}).waitFor();
        await chooser.getByLabel('Language').selectOption({label: language});
        await chooser.getByRole('button', {name: 'OK'}).click();

        const fixture = JSON.parse(readFileSync(new URL(
            `../overlay/scratch-gui/static/code-examples/${codeExample.circuitPath}`, import.meta.url)));
        await page.waitForFunction(ids => {
            const parts = window.__circuit?.board?.getParts()?.map(part => part.id);
            return ids.every(id => parts?.includes(id));
        }, fixture.parts.map(part => part.id));
        await page.locator('[data-circuit-panel="examples"]').waitFor({state: 'hidden'});
        await page.getByRole('tab', {name: 'Code', exact: true}).click();
        assert.equal(await page.getByTestId('bw-device-select').inputValue(), 'arduino-uno');
        const editor = page.getByTestId('bw-code-editor').locator('.cm-content');
        await editor.getByText(marker, {exact: false}).first().waitFor();
        assert.equal(await page.getByRole('dialog', {name: 'Examples library'}).count(), 0);
        if (id === 'crisplib-pwm') {
            const led = page.locator('wokwi-led:visible').first();
            await led.waitFor();
            const run = page.getByTestId('bw-crisplib-circuit-run');
            if (!(await run.isVisible())) {
                await page.getByTestId('bw-code-actions-trigger').click();
                await page.getByTestId('bw-crisplib-circuit-run-menu').click();
            } else {
                await run.click();
            }
            const ledIs = on => page.waitForFunction(expected => [...document.querySelectorAll('wokwi-led')]
                .some(element => element.getClientRects().length && Boolean(element.value) === expected), on);
            await ledIs(true);
            await ledIs(false);
        }
    }

    const {default: index} = await import('../overlay/scratch-gui/examples/index.json', {with: {type: 'json'}});
    const ordinary = index.find(example => example.id === '79-a2-sampler');
    await (await findCircuitGalleryExample(page, ordinary.id, ordinary.title.en)).click();
    const chooser = page.getByRole('dialog', {name: `Open “${ordinary.title.en}”?`});
    const chip = chooser.getByLabel('Chip', {exact: true});
    assert.deepEqual(await chip.locator('option:not(:disabled)').evaluateAll(options => options.map(option => option.value)),
        ['stc89c52rc', 'stc12c5a60s2', 'stc15f2k60s2']);
    await chip.selectOption('stc15f2k60s2');
    await chooser.getByRole('button', {name: 'OK'}).click();
    await page.locator('[data-circuit-panel="examples"]').waitFor({state: 'hidden'});
    await page.waitForFunction(() => window.__circuit?.board?.getParts()?.some(part => part.kind === 'stc15_mcu'));
    console.log('The Circuit gallery opened five CrispLib sensor cards across all five languages and ran the Uno PWM example and selected an alternate 8051 bench.');
} finally {
    await browser.close();
}
