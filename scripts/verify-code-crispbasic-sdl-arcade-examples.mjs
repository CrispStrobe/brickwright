// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {selectCodeLanguage} from './lib-code-actions.mjs';
import arcadeLessons from '../overlay/scratch-gui/src/lib/code-example-crispbasic-arcade.js';

const arguments_ = process.argv.slice(2);
const compiled = arguments_.includes('--compiled');
const [url, lessonId] = arguments_.filter(argument => argument !== '--compiled');
const action = compiled ? 'bw-crispbasic-wasm-arcade' : 'bw-basic-run-sdl-arcade';
const catalog = [
    {id: 'arcade-pixel', title: {en: 'Move a pixel with the Arcade controls'}},
    ...arcadeLessons
];
const lessons = lessonId ? catalog.filter(lesson => lesson.id === lessonId) : catalog;
assert.ok(lessons.length, 'Pass a valid Arcade lesson ID.');
assert.ok(url, 'Pass an isolated Brickwright preview URL.');
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH, headless: true});
try {
    const page = await browser.newPage({locale: 'en-US', viewport: {width: 1600, height: 980}, serviceWorkers: 'block'});
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('dialog', dialog => dialog.accept());
    await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
    await page.goto(url, {waitUntil: 'domcontentloaded'});
    assert.equal(await page.evaluate(() => crossOriginIsolated), true);
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    await selectCodeLanguage(page, '📺 BAS');
    await page.getByTestId('bw-device-select').selectOption('');
    await page.getByTestId('bw-basic-profile').selectOption('crispbasic-sdl');

    for (const {id, title} of lessons) {
        await page.getByTestId('bw-code-examples-trigger').click();
        const picker = page.getByTestId('bw-code-examples-picker');
        await picker.locator('input').fill(title.en);
        await picker.getByRole('button', {name: title.en, exact: true}).click();
        await picker.waitFor({state: 'hidden'});
        if (compiled) await page.getByTestId('bw-code-primary-run-options').selectOption(action);
        await page.getByTestId(action).click();

        const outer = page.frameLocator('[data-testid="bw-controller-code-display"]');
        const nested = compiled ? outer : outer.frameLocator('iframe[title="CrispBASIC SDL display"]');
        await nested.getByRole('button', {name: 'Start', exact: true}).click();
        const canvas = nested.locator('canvas');
        const controls = outer.getByRole('group', {name: 'Arcade controls'});
        const a = controls.getByRole('button', {name: 'A', exact: true});
        await a.click();

        let litPixels = 0;
        const deadline = Date.now() + 15000;
        do {
            const png = await canvas.screenshot({animations: 'disabled', timeout: 8000});
            litPixels = await canvas.evaluate(async (surface, data) => {
                if (surface.width !== 160 || surface.height !== 120) return 0;
                const image = new Image();
                image.src = 'data:image/png;base64,' + data;
                await image.decode();
                const context = new OffscreenCanvas(image.width, image.height).getContext('2d');
                context.drawImage(image, 0, 0);
                const {data: pixels} = context.getImageData(0, 0, image.width, image.height);
                let count = 0;
                for (let i = 0; i < pixels.length; i += 4) {
                    if (Math.max(pixels[i], pixels[i + 1], pixels[i + 2]) > 75) count++;
                }
                return count;
            }, png.toString('base64'));
        } while (litPixels < 10 && Date.now() < deadline);
        assert.ok(litPixels >= 10, title.en + ' left its display blank.');

        if (id === 'arcade-tile-brush') {
            await controls.getByRole('button', {name: 'Right', exact: true}).click();
            const tileDeadline = Date.now() + 12000;
            let storedTile = false;
            do {
                const png = await canvas.screenshot({animations: 'disabled', timeout: 8000});
                storedTile = await canvas.evaluate(async (surface, data) => {
                    const image = new Image();
                    image.src = 'data:image/png;base64,' + data;
                    await image.decode();
                    const {width, height} = image;
                    const fit = Math.min(width / surface.width, height / surface.height);
                    const context = new OffscreenCanvas(width, height).getContext('2d');
                    context.drawImage(image, 0, 0);
                    const pixel = (x, y) => [...context.getImageData(
                        Math.floor((width - surface.width * fit) / 2 + x * fit),
                        Math.floor((height - surface.height * fit) / 2 + y * fit), 1, 1
                    ).data].join();
                    return pixel(83, 60) === '255,255,0,255' && pixel(88, 63) === '255,255,255,255';
                }, png.toString('base64'));
            } while (!storedTile && Date.now() < tileDeadline);
            assert.ok(storedTile, 'The brush cursor should move without erasing its previous tile.');
        }

        if (id === 'arcade-pixel') {
            await page.getByTestId('bw-code-stop').click();
            await controls.waitFor({state: 'detached'});
            console.log(title.en + ' drew at 160×120 and handled A and Stop.');
            continue;
        }
        if (compiled) await canvas.press('q');
        else await canvas.evaluate(surface => surface.ownerDocument.defaultView.crispbasicSDL.writeInput('q'));
        await controls.waitFor({state: 'detached'});
        if (compiled) {
            await page.waitForFunction(() => document.querySelector('[data-testid="bw-code-editor"]')
                ?.getAttribute('data-code-operation-status') === 'SDL finished (exit 0).');
            console.log(title.en + ' compiled, drew at 160×120 and handled A and Q.');
            continue;
        }
        const result = await canvas.evaluate(surface => {
            const {status, exitCode, errors: guestErrors} = surface.ownerDocument.defaultView.crispbasicSDL;
            return {status, exitCode, guestErrors};
        });
        assert.equal(result.status, 'completed', title.en);
        assert.equal(result.exitCode, 0, title.en);
        // BBCSDL can try to adjust the Emscripten loop after normal shutdown.
        const diagnostics = result.guestErrors.filter(message =>
            !message.startsWith('emscripten_set_main_loop_timing: Cannot set timing mode for main loop'));
        assert.deepEqual(diagnostics, [], title.en);
        console.log(title.en + ' drew at 160×120 and handled A and Q.');
    }
    assert.deepEqual(errors, []);
} finally {
    await browser.close();
}
