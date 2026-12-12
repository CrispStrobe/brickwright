// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {findCircuitGalleryExample, verifyCircuitGalleryMotorPhases} from './lib/circuit-gallery-example.mjs';

const [url, ...requested] = process.argv.slice(2);
assert.ok(url, 'Usage: node scripts/verify-crisplib-microbit-v2-gallery.mjs APP_URL [CONSUMER ...]');
const consumers = {'ack-basic': 'ACK EM BASIC', crispbasic: 'CrispBASIC', logo: 'CrispLogo', cowgol: 'Cowgol', pascal: 'ACK Pascal'};
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
try {
    const page = await browser.newPage({locale: 'en-US', viewport: {width: 1440, height: 980}, serviceWorkers: 'block'});
    page.setDefaultTimeout(60_000);
    await page.route(/.*/, r => new URL(r.request().url()).origin === new URL(url).origin ? r.continue() : r.abort());
    await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
    await page.goto(url, {waitUntil: 'domcontentloaded'});
    for (const language of requested.length ? requested : Object.keys(consumers)) {
        assert.ok(consumers[language], `Unknown consumer ${language}`);
        for (const [part, label] of [['button-led', 'button and LED'], ['l293d', 'L293D motor control']]) {
            const id = `crisplib-microbit-v2-${part}-${language}`;
            const name = `CrispLib micro:bit V2 ${label} · ${consumers[language]}`;
            const card = await findCircuitGalleryExample(page, id, name);
            const artwork = page.locator(`[data-example-id="${id}"] [data-example-artwork]`);
            await artwork.scrollIntoViewIfNeeded();
            await page.waitForFunction(example => {
                const img = document.querySelector(`[data-example-id="${example}"] [data-example-artwork]`);
                return img?.complete && img.naturalWidth > 0;
            }, id);
            await card.click();
            const dialog = page.getByRole('dialog');
            const ok = dialog.getByRole('button', {name: 'OK', exact: true});
            if (await ok.count()) await ok.click();
            await page.waitForFunction(({language, part}) => {
                const pending = window.__bwPendingMedia;
                const firmware = pending?.detail?.firmware;
                return pending?.attached && pending.detail.kind === 'labwired' && firmware?.device === 'microbit' &&
                    firmware.name === `${language}.hex` && firmware.wiredBoard === window.__board &&
                    window.__board.getParts().some(item => item.kind === 'microbit_breakout') &&
                    window.__board.getParts().some(item => item.id === part);
            }, {language, part: part === 'button-led' ? 'button' : 'motor'});
            if (part === 'l293d') {
                await verifyCircuitGalleryMotorPhases(page, ['p8', 'p12', 'p16']);
            } else {
                await page.getByRole('radio', {name: 'Sim mode', exact: true}).click();
                await page.waitForFunction(() => window.__board?.readPin('p0') === 1);
                const button = page.locator('wokwi-pushbutton:visible').first();
                await button.scrollIntoViewIfNeeded();
                const bounds = await button.boundingBox();
                assert.ok(bounds);
                await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
                await page.mouse.down();
                await page.waitForFunction(() => window.__board.readPin('p0') === 0 && window.__board.ledBrightnessNow('led') > 0.1);
                await page.mouse.up();
                await page.waitForFunction(() => window.__board.readPin('p0') === 1 && window.__board.ledBrightnessNow('led') === 0);
            }
            await page.getByRole('radio', {name: 'Build mode', exact: true}).click();
            if (part === 'l293d') await page.waitForFunction(() => window.__board?.readPin('p8') === 0);
            console.log(name);
        }
    }
} finally {
    await browser.close();
}
