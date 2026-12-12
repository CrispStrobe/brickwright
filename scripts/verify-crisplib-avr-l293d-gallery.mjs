// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {findCircuitGalleryExample} from './lib/circuit-gallery-example.mjs';

const [url = 'http://127.0.0.1:8621/', ...requested] = process.argv.slice(2);
const languages = {
    crispbasic: 'CrispBASIC', logo: 'CrispLogo', cowgol: 'Cowgol',
    'ack-basic': 'ACK EM BASIC', 'ack-pascal': 'ACK Pascal'
};
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
try {
    const page = await browser.newPage({locale: 'en-US', viewport: {width: 1440, height: 980}, serviceWorkers: 'block'});
    page.setDefaultTimeout(45000);
    await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
    await page.goto(url, {waitUntil: 'domcontentloaded'});
    for (const variant of requested.length ? requested : Object.keys(languages)) {
        const name = languages[variant];
        assert.ok(name, `Unknown consumer ${variant}`);
        const id = `crisplib-avr-l293d-${variant}`;
        for (const board of ['uno', 'nano']) {
            const card = await findCircuitGalleryExample(page, id, `CrispLib AVR L293D motor control · ${name}`);
            const artwork = page.locator(`[data-example-id="${id}"] [data-example-artwork]`);
            await artwork.scrollIntoViewIfNeeded();
            await page.waitForFunction(example => {
                const img = document.querySelector(`[data-example-id="${example}"] [data-example-artwork]`);
                return img?.complete && img.naturalWidth > 0;
            }, id);
            await card.click();
            const dialog = page.getByRole('dialog');
            const picker = dialog.getByRole('combobox', {name: 'Chip'});
            assert.deepEqual(await picker.locator('option').evaluateAll(options => options.map(o => o.value)),
                ['arduino-uno', 'arduino-nano']);
            await picker.selectOption(`arduino-${board}`);
            await dialog.getByRole('button', {name: 'OK', exact: true}).click();
            await page.waitForFunction(({language, profile}) => {
                const pending = window.__bwPendingMedia;
                const media = pending?.detail;
                const bench = window.__board;
                return pending?.attached && media?.kind === 'avr8js' && media.firmware.name === `${language}.hex` &&
                    media.firmware.wiredBoard === bench &&
                    bench?.getParts().some(part => part.id === 'avr' && part.kind === `arduino_${profile}`);
            }, {language: variant, profile: board});
            await page.getByRole('radio', {name: 'Sim mode', exact: true}).click();
            for (const phase of [[1, 1, 0, 1], [0, 0, 0, 0], [1, 0, 1, -1], [1, 0, 0, 0], [0, 0, 0, 0]]) {
                await page.waitForFunction(([enable, input1, input2, direction]) => {
                    const circuit = window.__board;
                    return circuit?.readPin('d9') === enable && circuit.readPin('d4') === input1 &&
                        circuit.readPin('d5') === input2 &&
                        (!direction || circuit.getDeviceState('motor')?.velocity * direction > 1);
                }, phase, {timeout: 30000});
            }
            await page.getByRole('radio', {name: 'Build mode', exact: true}).click();
            console.log(`${name} drove the wired Arduino ${board} through all five phases.`);
        }
    }
} finally {
    await browser.close();
}
