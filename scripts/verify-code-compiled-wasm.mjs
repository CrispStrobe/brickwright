// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {openCodeActions, selectCodeLanguage} from './lib-code-actions.mjs';

const [url, loopingBasic, completedBasic, cowgol] = process.argv.slice(2);
assert.ok(url && loopingBasic && completedBasic && cowgol,
    'Pass an isolated Brickwright URL, looping and finite CrispBASIC WASI files, and the Cowgol WASI greeting.');
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
try {
    const page = await browser.newPage({locale: 'en-US', viewport: {width: 2000, height: 1100}, serviceWorkers: 'block'});
    page.setDefaultTimeout(25000);
    await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
    await page.goto(url, {waitUntil: 'domcontentloaded'});
    assert.equal(await page.evaluate(() => crossOriginIsolated), true);
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    const load = async path => {
        await openCodeActions(page);
        const [picker] = await Promise.all([
            page.waitForEvent('filechooser'),
            page.getByTestId('bw-open-compiled-wasm-menu').click()
        ]);
        await picker.setFiles(path);
    };
    const display = page.getByTestId('bw-controller-code-display');
    const frame = page.frameLocator('[data-testid="bw-controller-code-display"]');
    const canvas = frame.locator('canvas');
    const awaitStatus = status => page.waitForFunction(expected => document.querySelector('[data-testid="bw-code-editor"]')
        ?.getAttribute('data-code-operation-status') === expected, status);
    const pixels = () => canvas.evaluate(surface => new Promise((resolve, reject) => {
        const context = new OffscreenCanvas(640, 512).getContext('2d', {willReadFrequently: true});
        const until = performance.now() + 12000;
        const check = () => {
            context.drawImage(surface, 0, 0, 640, 512);
            const pixel = context.getImageData(80, 470, 1, 1).data;
            if (pixel.join(',') === '255,0,0,255') resolve();
            else if (performance.now() > until) reject(new Error(`The Controller pixel was ${pixel.join(',')}.`));
            else requestAnimationFrame(check);
        };
        check();
    }));

    await selectCodeLanguage(page, '📺 BAS');
    await page.getByTestId('bw-basic-profile').selectOption('crispbasic-sdl');
    await load(loopingBasic);
    await frame.getByRole('button', {name: 'Start'}).click();
    await awaitStatus('Running compiled application.');
    await pixels();
    assert.equal(await page.getByTestId('bw-code-editor').getAttribute('data-code-operation-status'), 'Running compiled application.');
    await page.getByTestId('bw-code-stop').click();
    await frame.getByText('SDL stopped.', {exact: true}).waitFor();
    assert.equal(await canvas.count(), 0);

    const oldDisplay = await display.getAttribute('src');
    await load(completedBasic);
    await frame.getByRole('button', {name: 'Start'}).click();
    await awaitStatus('SDL finished (exit 0).');
    assert.notEqual(await display.getAttribute('src'), oldDisplay);
    await pixels();

    await selectCodeLanguage(page, '🐄 Cowgol');
    await load(cowgol);
    const output = page.getByTestId('bw-controller-wasm-console');
    await output.filter({hasText: 'Cowgol embedded console'}).waitFor();
    await awaitStatus('Wasm application finished (exit 0).');
    assert.match(await output.textContent(), /-2147483648/);
    assert.equal(await page.getByTestId('bw-device-select').inputValue(), '');
    console.log('Compiled CrispBASIC painted in Controller before completion, stopped, and reran. The Cowgol WASI application ran in the in-app console.');
} finally {
    await browser.close();
}
