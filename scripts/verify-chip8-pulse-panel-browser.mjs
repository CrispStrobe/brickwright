// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {chromium} from 'playwright';

const [url] = process.argv.slice(2);
assert.ok(url, 'Pass the URL of the assembled Brickwright frontend.');
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
const page = await browser.newPage({viewport: {width: 1480, height: 980}, locale: 'en-US', serviceWorkers: 'block'});
page.setDefaultTimeout(45000);
await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
const errors = [];
page.on('pageerror', error => errors.push(error.message));
page.on('crash', () => errors.push('Chromium page crashed.'));
const dialog = page.getByTestId('bw-machine-manager');
const face = page.getByTestId('bw-chip8-face');
const canvas = face.locator('canvas');

const fetches = [];
page.on('response', response => {
    const source = new URL(response.url());
    const asset = /^\/CrispStrobe\/brickwright-media-lab\/([a-f0-9]{40})\/projects\/chip8-octo\/(chip8-runtime[.]wasm|pulse-panel[.]ch8)$/.exec(source.pathname);
    if (source.hostname === 'raw.githubusercontent.com' && asset) {
        fetches.push({revision: asset[1], file: asset[2], ok: response.ok()});
    }
});

const frame = x => page.waitForFunction(markerX => {
    const screen = document.querySelector('[data-testid="bw-chip8-face"] canvas');
    if (screen?.width !== 64 || screen.height !== 32) return false;
    const rgba = screen.getContext('2d').getImageData(0, 0, 64, 32).data;
    const rows = [0x40, 0xE0, 0xA0];
    for (let y = 0; y < 32; y++) {
        for (let x = 0; x < 64; x++) {
            const offset = (y * 64 + x) * 4;
            const lit = y >= 12 && y < 15 && x >= markerX && x < markerX + 8 &&
                (rows[y - 12] & (0x80 >> (x - markerX)));
            if (rgba[offset + 3] !== 255 || (rgba[offset] > 128) !== Boolean(lit)) return false;
        }
    }
    return true;
}, x, {polling: 50});

try {
    await page.goto(url, {waitUntil: 'domcontentloaded'});
    await page.getByTestId('bw-file-menu-trigger').click();
    await page.getByRole('menuitem', {name: 'Machines…', exact: true}).click();
    await dialog.getByRole('searchbox', {name: 'Search firmware'}).fill('Pulse Panel');
    await dialog.getByTestId('bw-mm-chip8-run').click();
    await dialog.waitFor({state: 'hidden'});
    await canvas.waitFor();
    await frame(8);
    assert.deepEqual(fetches.map(({file}) => file).sort(), ['chip8-runtime.wasm', 'pulse-panel.ch8']);
    assert.ok(fetches.every(({revision, ok}) => revision === fetches[0].revision && ok));

    await canvas.click();
    await page.keyboard.press('ArrowRight', {delay: 95});
    await frame(16);
    await face.getByRole('button', {name: '9', exact: true}).click();
    await frame(24);

    const fullScreen = page.getByTestId('bw-machine-fullscreen');
    await fullScreen.click();
    await fullScreen.getByText('Exit full screen', {exact: true}).waitFor();
    await frame(24);
    await fullScreen.click();
    await fullScreen.getByText('Full screen', {exact: true}).waitFor();

    await page.getByTestId('bw-ctl-mode-edit').click();
    await page.getByTestId('bw-ctl-remove-chip8').click();
    await page.getByTestId('bw-ctl-widget-chip8').waitFor({state: 'detached'});
    await page.getByRole('button', {name: '+ Add Widget', exact: true}).click();
    await page.getByRole('button', {name: 'Pulse Panel (CHIP-8)', exact: true}).click();
    await page.getByTestId('bw-ctl-mode-play').click();
    await frame(24);
    await face.getByRole('button', {name: 'Reset', exact: true}).click();
    await frame(8);
    assert.deepEqual(errors, []);
    console.log('The production CHIP-8 launch verified both downloads, full video frames, both inputs, fullscreen, widget replacement and reset.');
} catch (error) {
    console.error(errors, await dialog.getByRole('alert').allTextContents());
    throw error;
} finally {
    await browser.close();
}
