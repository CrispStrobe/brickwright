// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {findCircuitGalleryExample} from './lib/circuit-gallery-example.mjs';

const [url, ...requested] = process.argv.slice(2);
assert.ok(url, 'Usage: node scripts/verify-crisplib-avr-spi-sensors-gallery.mjs APP_URL [CONSUMER ...]');
const consumers = {'ack-basic': 'ACK EM BASIC', crispbasic: 'CrispBASIC', logo: 'CrispLogo', cowgol: 'Cowgol',
    'ack-pascal': 'ACK Pascal'};
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
try {
    const page = await browser.newPage({locale: 'en-US', viewport: {width: 1440, height: 980}, serviceWorkers: 'block'});
    page.setDefaultTimeout(60_000);
    await page.route(/.*/, r => new URL(r.request().url()).origin === new URL(url).origin ? r.continue() : r.abort());
    await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
    await page.goto(url, {waitUntil: 'domcontentloaded'});
    for (const language of requested.length ? requested : Object.keys(consumers)) {
        assert.ok(consumers[language], `Unknown consumer ${language}`);
        const id = `crisplib-avr-spi-sensors-${language}`;
        const name = `CrispLib AVR SPI and I²C peripherals · ${consumers[language]}`;
        for (const profile of ['uno', 'nano']) {
            const card = await findCircuitGalleryExample(page, id, name);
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
            await picker.selectOption(`arduino-${profile}`);
            await dialog.getByRole('button', {name: 'OK', exact: true}).click();
            await page.waitForFunction(({language, profile}) => {
                const pending = window.__bwPendingMedia;
                const media = pending?.detail;
                const board = window.__board;
                return pending?.attached && media?.kind === 'avr8js' && media.firmware.name === `${language}.hex` &&
                    media.firmware.wiredBoard === board &&
                    board?.getParts().some(part => part.id === 'avr' && part.kind === `arduino_${profile}`);
            }, {language, profile});
            await page.getByRole('radio', {name: 'Sim mode', exact: true}).click();
            await page.waitForFunction(() => {
                const board = window.__board;
                const matrix = board?.getDeviceState('matrix');
                const oled = board?.getDeviceState('oled');
                return matrix?.digits?.join(',') === '129,66,36,24,24,36,66,129' && !matrix.shutdown &&
                    oled?.displayOn && oled.fb[1023] === 165 && board.readPin('d9') === 1 && board.readPin('d10') === 1;
            });
            await page.getByRole('radio', {name: 'Build mode', exact: true}).click();
            console.log(`${name} drew both displays on Arduino ${profile}.`);
        }
    }
} finally {
    await browser.close();
}
