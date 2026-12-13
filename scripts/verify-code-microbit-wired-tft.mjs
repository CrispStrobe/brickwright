// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {selectCodeLanguage} from './lib-code-actions.mjs';
import {selectRightPaneView} from './lib/right-pane-view.mjs';

const [url, endpoint] = process.argv.slice(2);
assert.ok(url && endpoint, 'Pass the Brickwright URL and the wired micro:bit TFT compiler URL.');
const browser = await chromium.launch({
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
    headless: true
});
try {
    const page = await browser.newPage({viewport: {width: 1600, height: 980}, locale: 'en-US', serviceWorkers: 'block'});
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('dialog', dialog => dialog.accept());
    await page.addInitScript(() => {
        localStorage.setItem('bw-starter-v1-complete', '1');
        localStorage.setItem('bw-right-pane-hidden', '0');
    });
    await page.goto(url, {waitUntil: 'domcontentloaded'});
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    await selectCodeLanguage(page, '📺 BAS');
    await page.getByTestId('bw-device-select').selectOption('microbit');
    await page.getByTestId('bw-code-examples-trigger').click();
    await page.getByTestId('bw-code-examples-picker')
        .getByRole('button', {name: 'Draw two colours on a wired micro:bit TFT', exact: true}).click();
    await page.waitForFunction(() => window.__board?.getParts?.().some(part => part.id === 'tft' && part.kind === 'st7735r'));
    const action = page.getByTestId('bw-basic-run-microbit-tft-wired');
    await page.waitForFunction(() =>
        document.querySelector('[data-testid="bw-code-primary-run-options"]')?.value === 'bw-basic-run-microbit-tft-wired');
    const [response] = await Promise.all([
        page.waitForResponse(item => item.url() === endpoint && item.request().method() === 'POST', {timeout: 310_000}),
        action.click()
    ]);
    assert.equal(response.ok(), true, await response.text());
    assert.equal((await response.json()).target, 'microbit-v2-tft-wired');
    await page.waitForFunction(() => {
        const board = window.__board;
        const state = board?.getDeviceState('tft');
        const firmware = window.__bwPendingMedia?.detail?.firmware;
        return firmware?.wiredBoard === board && !state?.sleeping && state?.displayOn &&
            state.gram[159 * 128] === 0xf81f && state.gram[160 * 128 - 1] === 0xf81f &&
            state.gram[86 * 128 + 20] === 0x07e0;
    }, undefined, {timeout: 180_000});
    await page.waitForFunction(() => {
        const canvas = document.querySelector('[data-st7735r-display="tft"] canvas');
        if (canvas?.width !== 128 || canvas.height !== 160) return false;
        const pixels = canvas.getContext('2d');
        return [...pixels.getImageData(127, 159, 1, 1).data].join() === '255,0,255,255' &&
            [...pixels.getImageData(20, 86, 1, 1).data].join() === '0,255,0,255';
    });
    const closedPane = page.locator('[data-right-pane-toggle][aria-pressed="false"]');
    if (await closedPane.isVisible()) await closedPane.click();
    await selectRightPaneView(page, 'Controller');
    const serial = page.getByTestId('bw-serial-console').filter({hasText: 'TFT READY'});
    await serial.waitFor();
    const mirror = page.getByTestId('bw-ctl-widget-micro:bit External TFT');
    await mirror.waitFor();
    await page.waitForFunction(() => {
        const canvas = document.querySelector('[data-testid="bw-ctl-widget-micro:bit External TFT"] canvas');
        return canvas?.width === 128 && canvas.height === 160 &&
            [...canvas.getContext('2d').getImageData(127, 159, 1, 1).data].join() === '255,0,255,255';
    });
    await page.getByRole('img', {name: 'Stop', exact: true}).click();
    await mirror.waitFor({state: 'detached'});
    assert.deepEqual(errors, []);
    console.log('Code Run drew the wired TFT in Circuit Editor and Controller. Stop removed its Controller widget.');
} finally {
    await browser.close();
}
