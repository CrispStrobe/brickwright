// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {findCircuitGalleryExample, verifyCircuitGalleryMotorPhases} from './lib/circuit-gallery-example.mjs';

const [url] = process.argv.slice(2);
assert.ok(url, 'Usage: node scripts/verify-crisplib-stc89-gallery.mjs APP_URL');
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
try {
    const page = await browser.newPage({locale: 'en-US', viewport: {width: 1440, height: 980}, serviceWorkers: 'block'});
    await page.route(/.*/, route => new URL(route.request().url()).origin === new URL(url).origin ?
        route.continue() : route.abort());
    await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
    await page.goto(url, {waitUntil: 'domcontentloaded'});
    for (const [part, label] of [['button-led', 'button and LED'], ['l293d', 'L293D motor control']]) {
        const id = `crisplib-stc89-${part}-pascal`;
        const card = await findCircuitGalleryExample(page, id, `CrispLib STC89 ${label} · ACK Pascal`);
        const artwork = page.locator(`[data-example-id="${id}"] [data-example-artwork]`);
        await artwork.scrollIntoViewIfNeeded();
        await page.waitForFunction(example => {
            const img = document.querySelector(`[data-example-id="${example}"] [data-example-artwork]`);
            return img?.complete && img.naturalWidth > 0;
        }, id);
        await card.click();
        await page.getByRole('dialog').getByRole('button', {name: 'OK', exact: true}).click();
        await page.waitForFunction(expected => {
            const pending = window.__bwPendingMedia;
            const firmware = pending?.detail?.firmware;
            return pending?.attached && pending.detail.kind === 'emulator' &&
                firmware?.fCpu === 22118400 && firmware.device === 'stc89c52rc' &&
                firmware.wiredBoard === window.__board && window.__board.getParts().some(part => part.id === expected);
        }, part === 'button-led' ? 'button' : 'motor');
        if (part === 'l293d') {
            await verifyCircuitGalleryMotorPhases(page, ['P1.6', 'P1.4', 'P1.5']);
        } else {
            await page.getByRole('radio', {name: 'Sim mode', exact: true}).click();
            await page.waitForFunction(() => window.__board?.getTime() >= 10_000_000n);
            const button = page.locator('wokwi-pushbutton:visible').first();
            await button.scrollIntoViewIfNeeded();
            const bounds = await button.boundingBox();
            assert.ok(bounds);
            await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
            await page.mouse.down();
            await page.waitForFunction(() => window.__board.readPin('P1.0') === 0 &&
                window.__board.ledBrightnessNow('led') > 0.1);
            await page.mouse.up();
            await page.waitForFunction(() => window.__board.readPin('P1.0') === 1 &&
                window.__board.ledBrightnessNow('led') === 0);
        }
        await page.getByRole('radio', {name: 'Build mode', exact: true}).click();
        if (part === 'l293d') await page.waitForFunction(() => window.__board?.readPin('P1.6') === 0);
        console.log(`ACK Pascal ran the wired STC89 ${label} gallery card.`);
    }
} finally {
    await browser.close();
}
