// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {chromium} from 'playwright';
import {crispLibCircuitExamples} from '../overlay/scratch-gui/src/lib/code-example-stage.js';
import {findCircuitGalleryExample, openNativeCrispLibExample} from './lib/circuit-gallery-example.mjs';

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

    for (const [id, language, marker, device, partKind] of [
        ['crisplib-pwm', 'CrispBASIC', 'LED PWM', 'arduino-nano', 'arduino_nano'],
        ['crisplib-tcs34725', 'ACK EM BASIC', 'TCS34725 color sensor', 'pico', 'pi_pico'],
        ['crisplib-ina219', 'CrispLogo', 'INA219 shunt and bus voltage', 'microbit', 'microbit_breakout'],
        ['crisplib-mpu6050', 'Cowgol', 'MPU6050 motion sample', 'stm32f030', 'stm32f030'],
        ['crisplib-veml7700', 'ACK Pascal', 'VEML7700 light sensor', 'pico', 'pi_pico'],
        ['crisplib-sgp30', 'CrispBASIC', 'SGP30 raw gas readings', 'arduino-uno', 'arduino_uno'],
        ['crisplib-pwm-stop', 'CrispBASIC', 'LED PWM', 'arduino-nano', 'arduino_nano'],
        ['crisplib-hd44780', 'ACK EM BASIC', 'TEXT$="CRISP"', 'arduino-nano', 'arduino_nano'],
        ['crisplib-hd44780', 'CrispBASIC', 'FNCircuitLcd16Text("CRISP")', 'pico', 'pi_pico']
    ]) {
        const {title, variants} = examples.find(example => example.id === id);
        const {codeExample} = variants.find(variant => variant.label === language);
        const cardTitle = await findCircuitGalleryExample(page, id, title.en);
        const card = page.locator(`[data-example-id=${JSON.stringify(id)}]:visible`);
        const artwork = card.locator('[data-example-artwork]');
        await artwork.scrollIntoViewIfNeeded();
        await page.waitForFunction(exampleId => {
            const element = document.querySelector(`[data-example-id="${exampleId}"] [data-example-artwork]`);
            return element?.complete && element.naturalWidth > 0;
        }, id);
        await cardTitle.click();
        const chooser = page.getByRole('dialog', {name: `Open “${title.en}”?`});
        await chooser.getByLabel('Chip', {exact: true}).selectOption(device);
        await chooser.getByLabel('Language').selectOption({label: language});
        await chooser.getByRole('button', {name: 'OK'}).click();

        console.log(`Checking ${id} on ${device} with ${language}`);
        const fixture = JSON.parse(readFileSync(new URL(
            `../overlay/scratch-gui/static/code-examples/${codeExample.circuitPath}`, import.meta.url)));
        const expectedParts = {
            // The netlist resolves breadboard contacts into nets before building the simulator board.
            ids: fixture.parts.filter(({id, kind}) => kind !== 'breadboard' &&
                (id !== 'unoSupply' || !['pico', 'microbit', 'stm32f030'].includes(device))).map(part => part.id),
            kind: partKind
        };
        try {
            await page.waitForFunction(({ids, kind}) => {
                const parts = window.__circuit?.board?.getParts();
                return parts?.some(part => part.id === 'uno' && part.kind === kind) &&
                    ids.every(id => parts.some(part => part.id === id));
            }, expectedParts);
        } catch (error) {
            const observedParts = await page.evaluate(() => ({
                circuit: window.__circuit?.board?.getParts().map(({id, kind}) => ({id, kind})),
                active: window.__board?.getParts().map(({id, kind}) => ({id, kind}))
            }));
            throw new Error(`${id} on ${device} (${language}) expected ${JSON.stringify(expectedParts)}; ` +
                `observed ${JSON.stringify(observedParts)}`, {cause: error});
        }
        await page.locator('[data-circuit-panel="examples"]').waitFor({state: 'hidden'});
        if (id === 'crisplib-pwm' || id === 'crisplib-pwm-stop') {
            const led = page.locator('wokwi-led:visible').first();
            await led.waitFor();
            await page.locator('[class*="green-flag_green-flag"]:visible').first().click();
            const ledIs = on => page.waitForFunction(expected => [...document.querySelectorAll('wokwi-led')]
                .some(element => element.getClientRects().length && Boolean(element.value) === expected), on);
            await ledIs(true).catch(error => { throw new Error(`${id} did not light its LED`, {cause: error}); });
            if (id === 'crisplib-pwm-stop')
                await page.locator('[class*="stop-all_stop-all"]:visible').first().click();
            await ledIs(false);
        }
        if (id === 'crisplib-hd44780') {
            await page.evaluate(() => {
                window.__galleryLcdText = false;
                const board = window.__circuit.board;
                const observe = () => {
                    const lcd = board.getDeviceState('lcd');
                    if (lcd?.displayOn && String.fromCharCode(...lcd.ddram.slice(0, 5)) === 'CRISP' &&
                        String.fromCharCode(...lcd.ddram.slice(42, 44)) === 'OK') {
                        window.__galleryLcdText = true;
                        board.offChange(observe);
                    }
                };
                board.onChange(observe);
            });
            const started = Date.now();
            await page.locator('[class*="green-flag_green-flag"]:visible').first().click();
            try {
                // The level-shifted Pico I²C bench takes longer than the UI action timeout.
                await page.waitForFunction(() => window.__galleryLcdText, undefined, {timeout: 75000});
                console.log(`${language} wrote both LCD rows on ${device} in ${Date.now() - started} ms`);
            } catch (error) {
                const state = await page.evaluate(() => {
                    const lcd = window.__board?.getDeviceState('lcd');
                    return {
                        displayOn: lcd?.displayOn,
                        rows: lcd?.text,
                        ddram: Array.from(lcd?.ddram || []).slice(0, 64),
                        serial: [...document.querySelectorAll('[data-testid="bw-serial-console"]')]
                            .map(element => element.textContent.trim()).filter(Boolean)
                    };
                });
                throw new Error(`${language} did not write the LCD on ${device}: ${JSON.stringify(state)}`, {cause: error});
            }
        }
        await page.getByRole('tab', {name: 'Code', exact: true}).click();
        assert.equal(await page.getByTestId('bw-device-select').inputValue(), device);
        const editor = page.getByTestId('bw-code-editor').locator('.cm-content');
        await editor.getByText(marker, {exact: false}).first().waitFor();
        assert.equal(await page.getByRole('dialog', {name: 'Examples library'}).count(), 0);
        if (id === 'crisplib-hd44780') {
            await page.getByTestId('bw-code-actions-trigger').click();
            const actions = page.getByTestId('bw-code-actions-menu');
            assert.equal(await actions.getByRole('button', {name: /(?:To|From) blocks/i}).count(), 0);
            await page.keyboard.press('Escape');
        }
    }

    await page.getByTestId('bw-code-examples-trigger').click();
    await page.getByTestId('bw-open-full-example-library').click();
    const library = page.getByRole('dialog', {name: 'Examples library'});
    await library.getByText('Targets', {exact: true}).click();
    const stage = library.getByRole('group', {name: 'Targets'}).getByText('Scratch stage', {exact: true});
    await stage.waitFor();
    assert.equal(await stage.evaluate(element => {
        const range = document.createRange();
        range.selectNodeContents(element);
        return range.getClientRects().length;
    }), 1);
    await library.getByTestId('bw-catalog-search').fill('CrispLib LED PWM');
    const codeCard = library.getByTestId('bw-catalog-card').filter({hasText: 'CrispLib LED PWM'}).first();
    await codeCard.getByTestId('bw-catalog-item').click();
    assert.equal(await codeCard.getByTestId('bw-catalog-variant').count(), 5);
    await library.getByRole('button', {name: 'Close', exact: true}).click();

    for (const [id, device, image, kind, expectedPart] of [
        ['crisplib-stc89-tcs34725-cowgol', 'stc89c52rc', 'cowgol.ihx', 'emulator', 'color'],
        ['crisplib-stm32-tcs34725-pascal', 'stm32f030', 'pascal.bin', 'stm32f0', 'color'],
        ['crisplib-avr-l293d-logo', 'arduino-nano', 'logo.hex', 'avr8js', 'avr']
    ]) {
        await openNativeCrispLibExample(page, id, device);
        await page.waitForFunction(({image, kind, device, expectedPart}) => {
            const pending = window.__bwPendingMedia;
            const firmware = pending?.detail?.firmware;
            return pending?.attached && pending.detail.kind === kind && firmware?.name === image &&
                firmware.device === device && firmware.wiredBoard === window.__board &&
                window.__board.getParts().some(part => part.id === expectedPart);
        }, {image, kind, device, expectedPart});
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
    console.log('Circuit gallery artwork, chip and language choices, PWM Run and Stop, LCD source, Code actions, and alternate 8051 bench passed.');
} finally {
    await browser.close();
}
