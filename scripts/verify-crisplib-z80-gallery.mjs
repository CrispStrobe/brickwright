// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {findCircuitGalleryExample} from './lib/circuit-gallery-example.mjs';

const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
const names = {pascal: 'ACK Pascal', 'ack-basic': 'ACK EM BASIC', crispbasic: 'CrispBASIC', logo: 'CrispLogo', cowgol: 'Cowgol'};
const targets = process.argv.slice(3);
try {
    const page = await browser.newPage({locale: 'en-US', viewport: {width: 1440, height: 980}, serviceWorkers: 'block'});
    page.setDefaultTimeout(45000);
    await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
    await page.goto(process.argv[2] || 'http://127.0.0.1:8617/', {waitUntil: 'domcontentloaded'});
    for (const language of targets.length ? targets : Object.keys(names)) {
        assert.ok(names[language], `Unknown consumer ${language}`);
        const id = `crisplib-z80-spi-sensors-${language}`;
        const title = await findCircuitGalleryExample(page, id, `CrispLib Z80 SPI and I²C · ${names[language]}`);
        const artwork = page.locator(`[data-example-id="${id}"] [data-example-artwork]`);
        await artwork.scrollIntoViewIfNeeded();
        await page.waitForFunction(example => {
            const element = document.querySelector(`[data-example-id="${example}"] [data-example-artwork]`);
            return element?.complete && element.naturalWidth > 0;
        }, id);
        await title.click();
        await page.getByRole('dialog').getByRole('button', {name: 'OK', exact: true}).click();
        await page.waitForFunction(variant => {
            const media = window.__bwPendingMedia?.detail;
            return media?.kind === 'z80' && media.slotId === 'com' && media.name === `${variant}.com` &&
                media.wiredZ80Board === window.__board && window.__bwMachineBoard?.board === window.__board &&
                window.__benchTarget?.state() === 'halted';
        }, language);
        const flag = page.locator('[class*="green-flag_green-flag"]:visible').first();
        await flag.click();
        await page.waitForFunction(() => {
            const board = window.__board;
            const display = board?.getDeviceState('oled');
            const matrix = board?.getDeviceState('matrix');
            return display?.displayOn && display.fb[380] === 24 && display.fb[1023] === 165 &&
                matrix?.digits?.join(',') === '129,66,36,24,24,36,66,129';
        }, undefined, {timeout: 180000});
        await page.locator('[class*="stop-all_stop-all"]:visible').first().click();
        await page.waitForFunction(() => window.__benchTarget?.state() === 'halted');
        console.log(`${names[language]} ran the wired Z80 gallery example and drew both displays.`);
    }
} finally {
    await browser.close();
}
