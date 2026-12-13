// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {selectCodeLanguage} from './lib-code-actions.mjs';
import {typeIntoEditor} from './lib/type-into-editor.mjs';

const [url, ...options] = process.argv.slice(2);
assert.ok(url, 'Pass a configured Brickwright preview URL.');
const boards = options.filter(option => !option.startsWith('--'));
const sdl = options.includes('--sdl');
const recoverSdl = options.includes('--recover-sdl');
assert.ok(!recoverSdl || sdl, 'Use --recover-sdl with --sdl.');
const targets = {microbit: ['source:microbit-v2', 'bw-basic-run-microbit'],
    pybadge: ['source:pybadge', 'bw-basic-run-pybadge']};
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
const source = `MODE 1
VDU 19,1,16,255,0,0
VDU 19,2,16,0,255,0
GCOL 0,1
MOVE 100,200
PLOT 101,1100,280
GCOL 0,2
MOVE 100,600
PLOT 101,1100,680
PRINT "FIRMWARE VDU READY"
REPEAT
PROCdelay(50)
UNTIL FALSE
`;

async function colors (canvas) {
    // BBCSDL uses WebGL. Sample the composed surface, including its palette.
    const png = await canvas.screenshot({animations: 'disabled', timeout: 5000});
    return canvas.evaluate(async (element, bytes) => {
        const image = new Image();
        image.src = 'data:image/png;base64,' + bytes;
        await image.decode();
        const raster = new OffscreenCanvas(image.width, image.height).getContext('2d');
        raster.drawImage(image, 0, 0);
        const {data} = raster.getImageData(0, 0, image.width, image.height);
        let red = 0, green = 0;
        for (let i = 0; i < data.length; i += 4) {
            if (data[i] > 115 && data[i + 1] < 60 && data[i + 2] < 60) red++;
            if (data[i] < 60 && data[i + 1] > 115 && data[i + 2] < 60) green++;
        }
        return {red, green};
    }, png.toString('base64'));
}

try {
    for (const board of boards.length ? boards : Object.keys(targets)) {
        const [profile, action] = targets[board];
        const page = await browser.newPage({locale: 'en-US', viewport: {width: 1560, height: 980}, serviceWorkers: 'block'});
        page.setDefaultTimeout(30_000);
        const errors = [];
        const diagnostics = [];
        page.on('response', response => {
            if (response.request().method() === 'POST' && !response.ok()) {
                void response.text().then(text => diagnostics.push(text.slice(0, 1000)), () => {});
            }
        });
        page.on('requestfailed', request => {
            if (request.method() === 'POST') diagnostics.push(request.failure()?.errorText);
        });
        page.on('pageerror', error => errors.push(error.message));
        await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
        try {
            await page.goto(url, {waitUntil: 'domcontentloaded'});
            assert.equal(await page.evaluate(() => crossOriginIsolated), sdl);
            await page.getByRole('tab', {name: 'Code', exact: true}).click();
            await selectCodeLanguage(page, '📺 BAS');
            const machine = page.getByTestId('bw-device-select');
            await machine.selectOption(board);
            await page.waitForFunction(value =>
                document.querySelector('[data-testid="bw-basic-profile"]')?.value === value, profile);
            await typeIntoEditor(page, source);
            if (board === 'pybadge') await page.getByTestId('bw-code-primary-run-options').selectOption(action);
            await page.getByTestId(action).click();
            const terminal = page.getByTestId('bw-machine-terminal');
            await terminal.getByTestId('bw-serial-console').filter({hasText: 'FIRMWARE VDU READY'}).waitFor({timeout: 150_000});
            const rendererModule = '**/static/crispbasic/src/sdl-stream.mjs';
            if (recoverSdl) await page.route(rendererModule, route => route.abort());
            await terminal.getByTestId('bw-firmware-vdu-toggle').click();
            const display = terminal.getByTestId('bw-firmware-vdu');
            if (recoverSdl) {
                await display.getByText('SDL graphics are unavailable. Showing the canvas preview.').waitFor();
                await display.locator('canvas').waitFor();
                assert.match(await terminal.getByTestId('bw-serial-console').innerText(), /FIRMWARE VDU READY/);
                await page.unroute(rendererModule);
                await display.getByRole('button', {name: 'Try SDL graphics'}).click();
            }
            const frame = display.frameLocator('iframe');
            if (sdl) await frame.getByRole('button', {name: 'Start graphics'}).click();
            const canvas = sdl ? frame.locator('canvas') : display.locator('canvas');
            let sample;
            const until = Date.now() + 15000;
            do {
                sample = await colors(canvas);
                if (sample.red > 10 && sample.green > 10) break;
            } while (Date.now() < until);
            assert.ok(sample.red > 10 && sample.green > 10, JSON.stringify(sample));
            if (recoverSdl) {
                await display.getByRole('button', {name: 'Use canvas preview'}).click();
                const preview = await colors(display.locator('canvas'));
                assert.ok(preview.red > 10 && preview.green > 10, JSON.stringify(preview));
                assert.equal(await display.locator('iframe').count(), 0);
            }
            assert.match(await terminal.getByTestId('bw-serial-console').innerText(), /FIRMWARE VDU READY/);
            await page.getByRole('img', {name: 'Stop', exact: true}).click();
            await display.waitFor({state: 'detached'});
            await machine.selectOption('');
            assert.equal(await page.getByTestId('bw-firmware-vdu-toggle').count(), 0);
            assert.deepEqual(errors, []);
            console.log(`${board} firmware drew in the ${sdl ? 'SDL' : 'canvas'} Controller view, with serial and Stop working.`);
        } catch (error) {
            const editor = await page.getByTestId('bw-code-editor').textContent().catch(() => '');
            const screen = await page.getByTestId('bw-machine-terminal').allTextContents().catch(() => []);
            console.error(JSON.stringify({board, sdl, diagnostics, errors, editor: editor?.slice(-2000), screen}));
            throw error;
        } finally {
            await page.close();
        }
    }
} finally {
    await browser.close();
}
