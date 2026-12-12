// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {findCircuitGalleryExample, verifyCircuitGalleryMotorPhases} from './lib/circuit-gallery-example.mjs';

const [url = 'http://127.0.0.1:8620/', ...requested] = process.argv.slice(2);
const languages = {pascal: 'ACK Pascal', 'ack-basic': 'ACK EM BASIC', crispbasic: 'CrispBASIC',
    logo: 'CrispLogo', cowgol: 'Cowgol'};
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
try {
    const page = await browser.newPage({locale: 'en-US', viewport: {width: 1440, height: 980}, serviceWorkers: 'block'});
    page.setDefaultTimeout(45000);
    await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
    await page.goto(url, {waitUntil: 'domcontentloaded'});
    for (const variant of requested.length ? requested : Object.keys(languages)) {
        const name = languages[variant];
        assert.ok(name, `Unknown consumer ${variant}`);
        const id = `crisplib-via-l293d-${variant}`;
        const card = await findCircuitGalleryExample(page, id, `CrispLib 65C02 L293D motor control · ${name}`);
        const artwork = page.locator(`[data-example-id="${id}"] [data-example-artwork]`);
        await artwork.scrollIntoViewIfNeeded();
        await page.waitForFunction(example => {
            const img = document.querySelector(`[data-example-id="${example}"] [data-example-artwork]`);
            return img?.complete && img.naturalWidth > 0;
        }, id);
        await card.click();
        await page.getByRole('dialog').getByRole('button', {name: 'OK', exact: true}).click();
        await page.waitForFunction(language => {
            const media = window.__bwPendingMedia?.detail;
            return media?.kind === 'eater6502' && media.name === `${language}.bin` &&
                media.wired6502Board === window.__board && window.__bwMachineBoard?.board === window.__board &&
                window.__benchTarget?.state() === 'halted';
        }, variant);
        await verifyCircuitGalleryMotorPhases(page, ['via1.pb2', 'via1.pb1', 'via1.pb0']);
        await page.getByRole('radio', {name: 'Build mode', exact: true}).click();
        await page.waitForFunction(() => window.__benchTarget?.state() === 'halted');
        console.log(`${name} drove the wired 65C02 gallery motor through all five phases.`);
    }
} finally {
    await browser.close();
}
