// SPDX-License-Identifier: BSD-3-Clause
// Usage: node scripts/lib/electron-cpc-page.check.mjs /path/to/trial.html
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {chromium} from 'playwright';

const url = pathToFileURL(process.argv[2]).href;
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
try {
    const page = await browser.newPage({viewport: {width: 1120, height: 850}, offline: true});
    const errors = [], remote = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('request', request => { if (/^https?:/.test(request.url())) remote.push(request.url()); });
    page.on('console', entry => { if (entry.type() === 'error') errors.push(entry.text().slice(0, 200)); });
    await page.addInitScript(() => {
        window.played = [];
        const start = AudioBufferSourceNode.prototype.start;
        AudioBufferSourceNode.prototype.start = function (...args) {
            const samples = this.buffer.getChannelData(0);
            window.played.push(Math.max(...samples) - Math.min(...samples));
            return start.apply(this, args);
        };
    });
    const screen = page.locator('#screen');
    const see = name => page.locator('#screen[data-program="' + name + '"]').waitFor({timeout: 15000});
    const settled = async () => {
        // Drawing the welcome graphic and instrument in BASIC takes
        // multiple CPC frames after CHAIN has loaded their files.
        await page.waitForTimeout(1500);
        const colors = await screen.evaluate(el => {
            const image = el.getContext('2d').getImageData(0, 0, el.width, el.height);
            return new Set(new Uint32Array(image.data.buffer)).size;
        });
        assert.ok(colors >= 3, 'expected rendered CPC graphics');
    };
    await page.goto(url);
    try {
        await see('ENINTRO');
        await settled();
        if (process.env.CPC_PREVIEW) await page.screenshot({path: process.env.CPC_PREVIEW});
        await screen.press('Space');
        await page.waitForTimeout(1200);
        await screen.press('3');
        await screen.press('Enter');
        await see('ENPIANO');
        await settled();
        assert.equal(await page.evaluate(() => window.played.length), 0);
        await page.click('#sound');
        await screen.press('a');
        await page.waitForFunction(() => window.played.some(span => span > 0.01), null, {timeout: 15000});
        await page.click('#fast');
        await screen.press('q');
        await see('ENINTRO');
        await page.click('#de');
        await see('DEINTRO');
        await settled();
        assert.equal(await page.locator('html').getAttribute('lang'), 'de');
        await page.setViewportSize({width: 365, height: 780});
        assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        await page.click('#stop');
        assert.equal(await screen.getAttribute('data-program'), null);
        assert.equal(await page.locator('#status').textContent(), 'Angehalten');
        assert.deepEqual(remote, []);
        assert.deepEqual(errors, []);
        console.log('Offline CPC · EN INTRO → PIANO → audio → INTRO · DE INTRO · narrow layout · Stop');
    } catch (error) {
        console.error(errors, await page.locator('#status').textContent());
        if (process.env.CPC_PREVIEW) await page.screenshot({path: process.env.CPC_PREVIEW + '.error.png'});
        throw error;
    }
} finally {
    await browser.close();
}
