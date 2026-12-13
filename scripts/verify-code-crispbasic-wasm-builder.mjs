// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {selectCodeLanguage} from './lib-code-actions.mjs';
import {captureControllerVdu, waitForControllerVdu} from './lib/controller-vdu-output.mjs';
import {typeIntoEditor} from './lib/type-into-editor.mjs';

const [isolatedURL, ordinaryURL, endpoint] = process.argv.slice(2);
assert.ok(isolatedURL && ordinaryURL && endpoint, 'Pass isolated and ordinary Brickwright URLs and the compiler URL.');

const listing = [
    'MODE 8', 'VDU 19,1,16,255,0,0', 'VDU 19,2,16,0,255,0',
    'GCOL 0,1', 'MOVE 120,60', 'PLOT 101,360,240',
    'GCOL 0,2', 'MOVE 540,120', 'PLOT 101,760,300', 'END'
].join('\n');
const runWasi = 'bw-crispbasic-wasm-build-run';
const runCircuit = 'bw-crispbasic-wasm-circuit';
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
try {
    for (const [url, isolated] of [[ordinaryURL, false], [isolatedURL, true]]) {
        const page = await browser.newPage({locale: 'en-US', viewport: {width: 2000, height: 1100}, serviceWorkers: 'block'});
        page.setDefaultTimeout(25000);
        const requests = [];
        page.on('request', request => {
            if (request.url() === endpoint && request.method() === 'POST') requests.push(request);
        });
        await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
        await captureControllerVdu(page);
        await page.goto(url, {waitUntil: 'domcontentloaded'});
        assert.equal(await page.evaluate(() => crossOriginIsolated), isolated);
        await page.getByRole('tab', {name: 'Code', exact: true}).click();
        await selectCodeLanguage(page, '📺 BAS');
        await page.getByTestId('bw-basic-profile').selectOption('crispbasic-sdl');
        await typeIntoEditor(page, listing);

        const runOptions = page.getByTestId('bw-code-primary-run-options');
        assert.equal(await runOptions.inputValue(), 'bw-basic-run');
        assert.equal(await runOptions.locator('option[value="' + runCircuit + '"]').count(), Number(isolated));
        await runOptions.selectOption(runWasi);
        const [response] = await Promise.all([
            page.waitForResponse(item => item.url() === endpoint && item.request().method() === 'POST'),
            page.getByTestId(runWasi).click()
        ]);
        assert.ok(response.ok(), await response.text().catch(() => response.statusText()));
        const built = await response.body();
        assert.ok(WebAssembly.validate(built));
        const display = page.getByTestId('bw-controller-code-display');
        const frame = page.frameLocator('[data-testid="bw-controller-code-display"]');
        const canvas = isolated ? frame.locator('canvas') : display.locator('canvas');
        if (isolated) {
            await canvas.evaluate(surface => Object.assign(surface.style, {
                width: '640px', height: '512px', flex: 'none', maxWidth: 'none'
            }));
            await frame.getByRole('button', {name: 'Start'}).click();
        }
        await page.waitForFunction(status => document.querySelector('[data-testid="bw-code-editor"]')
            ?.getAttribute('data-code-operation-status') === status,
        isolated ? 'SDL finished (exit 0).' : 'Wasm application finished (exit 0).', {timeout: 30000});

        const painted = async () => {
            const png = await canvas.screenshot({animations: 'disabled'});
            return canvas.evaluate(async (surface, base64) => {
                const image = new Image();
                image.src = 'data:image/png;base64,' + base64;
                await image.decode();
                const context = new OffscreenCanvas(160, 128).getContext('2d');
                context.imageSmoothingEnabled = false;
                context.drawImage(image, 0, 0, 160, 128);
                const rgba = context.getImageData(0, 0, 160, 128).data;
                let red = 0;
                let green = 0;
                for (let offset = 0; offset < rgba.length; offset += 4) {
                    if (rgba[offset] > 220 && rgba[offset + 1] < 30 && rgba[offset + 2] < 30) red++;
                    if (rgba[offset] < 30 && rgba[offset + 1] > 220 && rgba[offset + 2] < 30) green++;
                }
                return red > 20 && green > 20;
            }, png.toString('base64'));
        };
        const deadline = Date.now() + 15000;
        let hasBothColors;
        do {
            hasBothColors = await painted();
        } while (!hasBothColors && Date.now() < deadline);
        assert.ok(hasBothColors, 'Controller should display both colors.');

        const downloadOptions = page.getByTestId('bw-code-primary-download-options');
        const download = async target => {
            await downloadOptions.selectOption('bw-crispbasic-build-' + target);
            const [file] = await Promise.all([
                page.waitForEvent('download'),
                page.getByTestId('bw-code-primary-download').click()
            ]);
            assert.equal(file.suggestedFilename(), 'crispbasic-' + target + '.wasm');
            return readFile(await file.path());
        };
        assert.deepEqual(await download('wasm32-wasi'), built);
        assert.equal(requests.length, 1, 'The same listing and target should reuse the validated build.');
        const io = await download('wasm32-brickwright');
        assert.ok(WebAssembly.validate(io));
        assert.equal(requests.length, 2);
        console.log(isolated ? 'Isolated SDL' : 'Ordinary VDU', 'painted both colors and downloaded both Wasm targets.');

        if (isolated) {
            const circuitListing = [
                'PROCpinMode(13,"output")', 'PROCdigitalWrite(13,1)', 'PROCdelay(100)',
                'PROCdigitalWrite(13,0)', 'PRINT "UNO GPIO PASSED"', 'END'
            ].join('\n');
            await typeIntoEditor(page, circuitListing);
            await runOptions.selectOption(runCircuit);
            await page.getByTestId(runCircuit).click();
            await page.waitForFunction(() => document.querySelector('[data-testid="bw-code-editor"]')
                ?.getAttribute('data-code-operation-status')?.includes('Load a circuit with one Arduino Uno'));
            assert.equal(requests.length, 2, 'The missing circuit should be detected before sending source.');

            const fixture = JSON.parse(await readFile(new URL(
                '../overlay/scratch-gui/examples/01-blink/circuit.arduino-uno.json', import.meta.url), 'utf8'));
            await page.evaluate(data => new Promise((resolve, reject) => {
                window.dispatchEvent(new CustomEvent('bw-load-firmware-circuit', {detail: {
                    data, machineSwitch: true, syncTrainer: false, onLoaded: resolve, onError: reject
                }}));
            }), fixture);
            await page.evaluate(() => {
                const board = window.__brickwrightStore.getState().scratchGui.vm.runtime.circuitBoard;
                window.__compiledBasicCircuit = {board, samples: []};
                board.onChange(() => {
                    window.__compiledBasicCircuit.samples.push(board.ledBrightnessNow('LED_led1') > 0.02);
                });
            });
            await runOptions.selectOption(runCircuit);
            await page.getByTestId(runCircuit).click();
            await waitForControllerVdu(page, 'UNO GPIO PASSED');
            await page.waitForFunction(() => document.querySelector('[data-testid="bw-code-editor"]')
                ?.getAttribute('data-code-operation-status') === 'Completed.');
            const lamp = await page.evaluate(() => {
                const {board, samples} = window.__compiledBasicCircuit;
                return samples.includes(true) && samples.lastIndexOf(false) > samples.indexOf(true) &&
                    window.__brickwrightStore.getState().scratchGui.vm.runtime.circuitBoard === board;
            });
            assert.ok(lamp, 'The original Circuit LED should turn on and then off.');
            assert.equal(requests.length, 3);
            console.log('Compiled Brickwright I/O switched the loaded Arduino Uno LED and printed in Controller.');
        }
        await page.close();
    }
} finally {
    await browser.close();
}
