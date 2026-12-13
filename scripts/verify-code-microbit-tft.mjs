// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {selectCodeLanguage} from './lib-code-actions.mjs';
import {clickGreenFlag} from './lib/right-pane-view.mjs';

const [url, endpoint] = process.argv.slice(2);
assert.ok(url && endpoint, 'Pass the Brickwright URL and the micro:bit TFT compiler URL.');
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
        .getByRole('button', {name: 'Draw two colours on the external micro:bit TFT', exact: true}).click();

    const tft = page.getByTestId('bw-ctl-widget-micro:bit External TFT');
    const serial = page.getByTestId('bw-machine-terminal');
    const matrix = serial.getByTestId('bw-microbit-basic-matrix');
    const run = async action => {
        const [response] = await Promise.all([
            page.waitForResponse(item => item.url() === endpoint && item.request().method() === 'POST',
                {timeout: 310_000}),
            action()
        ]);
        assert.equal(response.ok(), true, await response.text());
        assert.equal((await response.json()).target, 'microbit-v2-tft');
    };
    await page.waitForFunction(() =>
        document.querySelector('[data-testid="bw-code-primary-run-options"]')?.value === 'bw-basic-run-microbit-tft');
    await run(() => page.getByTestId('bw-basic-run-microbit-tft').click());
    await serial.filter({hasText: 'TFT READY'}).waitFor({timeout: 120_000});
    await page.waitForFunction(() => {
        const canvas = document.querySelector('[data-testid="bw-ctl-widget-micro:bit External TFT"] canvas');
        if (canvas?.width !== 128 || canvas.height !== 160) return false;
        const {data} = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
        const pixel = (x, y) => data.slice((y * 128 + x) * 4, (y * 128 + x) * 4 + 3).join();
        const led = document.querySelector('[data-testid="bw-microbit-basic-matrix"]');
        return pixel(0, 159) === '255,0,255' && pixel(127, 159) === '255,0,255' &&
            pixel(20, 86) === '0,255,0' && led?.getContext('2d').getImageData(4, 4, 1, 1).data[0] > 170;
    }, undefined, {timeout: 120_000});

    await serial.filter({hasText: 'NUMBER?'}).waitFor();
    const input = serial.getByTestId('bw-serial-input');
    await input.fill('7');
    await input.press('Enter');
    await serial.filter({hasText: /RESULT=\s*8/}).waitFor();
    const press = async (label, marker, column) => {
        const button = serial.getByRole('button', {name: `micro:bit button ${label}`, exact: true});
        await button.hover();
        await page.mouse.down();
        try {
            await serial.filter({hasText: marker}).waitFor();
            await page.waitForFunction(x => {
                const led = document.querySelector('[data-testid="bw-microbit-basic-matrix"]');
                return led?.getContext('2d').getImageData(x, 0, 1, 1).data[0] > 170;
            }, column);
        } finally {
            await page.mouse.up();
        }
    };
    await press('A', 'PRESS B', 0);
    await press('B', 'B PRESSED', 4);
    const stop = page.getByRole('img', {name: 'Stop', exact: true});
    await stop.click();
    await tft.waitFor({state: 'detached'});
    await matrix.waitFor({state: 'detached'});
    await run(() => clickGreenFlag(page));
    await serial.filter({hasText: 'NUMBER?'}).waitFor({timeout: 120_000});
    await tft.waitFor();
    await page.getByTestId('bw-device-select').selectOption('calliopemini');
    await tft.waitFor({state: 'detached'});
    await serial.waitFor({state: 'detached'});
    assert.deepEqual(errors, []);
    console.log('The micro:bit TFT lesson drew both colours and responded to serial INPUT and A/B. Stop and a machine switch removed its widgets.');
} finally {
    await browser.close();
}
