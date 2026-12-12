// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {extname, isAbsolute, relative, resolve, sep} from 'node:path';
import {parseArgs} from 'node:util';
import {chromium} from 'playwright';
import {openCodeActions, selectCodeLanguage} from './lib-code-actions.mjs';

const {positionals, values} = parseArgs({
    allowPositionals: true,
    options: {built: {type: 'boolean'}, 'handled-error': {type: 'string'}}
});
const [address, loopingBasic, completedBasic, cowgol, mode, dimError, dataError] =
    values.built ? ['--built', ...positionals] : positionals;
assert.ok(address && loopingBasic && completedBasic && cowgol,
    'Pass a Brickwright URL or --built, looping and finite CrispBASIC Wasm files, and the Cowgol WASI greeting.');
assert.ok(mode === undefined || mode === 'vdu', 'Use vdu for the non-isolated host.');
assert.ok(dimError ? mode === 'vdu' && dataError : !dataError,
    'Pass both diagnostic fixtures with the vdu host.');
const isolated = mode !== 'vdu';
const mediaTypes = {
    '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm',
    '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png',
    '.woff2': 'font/woff2'
};
const isolationHeaders = isolated ? {
    'Cross-Origin-Opener-Policy': 'same-origin',
    'Cross-Origin-Embedder-Policy': 'require-corp',
    'Cross-Origin-Resource-Policy': 'same-origin'
} : {};
let browser, server;
try {
    let url = address;
    if (address === '--built') {
        const build = resolve('packages/scratch-gui/build');
        server = createServer(async (request, response) => {
            try {
                const asset = decodeURIComponent(new URL(request.url, 'http://localhost').pathname).slice(1);
                const filename = resolve(build, asset || 'index.html');
                const path = relative(build, filename);
                if (path === '..' || path.startsWith(`..${sep}`) || isAbsolute(path)) {
                    response.writeHead(403).end();
                    return;
                }
                const bytes = await readFile(filename);
                response.writeHead(200, {...isolationHeaders,
                    'Content-Type': mediaTypes[extname(filename)] || 'application/octet-stream'}).end(bytes);
            } catch {
                response.writeHead(404).end();
            }
        });
        await new Promise((ready, fail) => {
            server.once('error', fail);
            server.listen(0, '127.0.0.1', ready);
        });
        url = `http://127.0.0.1:${server.address().port}/`;
    }
    browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
    const page = await browser.newPage({locale: 'en-US', viewport: {width: 2000, height: 1100}, serviceWorkers: 'block'});
    page.setDefaultTimeout(25000);
    await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
    await page.goto(url, {waitUntil: 'domcontentloaded'});
    assert.equal(await page.evaluate(() => crossOriginIsolated), isolated);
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
    const canvas = isolated ? frame.locator('canvas') : display.locator('canvas');
    const startDisplay = async () => {
        if (!isolated) return;
        // Use the native MODE 8 viewport for the same reference
        // positions as the supplier. The picker probe separately uses
        // responsive Controller sizes on the packaged activities.
        await canvas.evaluate(surface => Object.assign(surface.style, {
            width: '640px', height: '512px', flex: 'none', maxWidth: 'none'
        }));
        await frame.getByRole('button', {name: 'Start'}).click();
    };
    const awaitStatus = status => page.waitForFunction(expected => document.querySelector('[data-testid="bw-code-editor"]')
        ?.getAttribute('data-code-operation-status') === expected, status);
    const pixels = async (expected = '255,0,0,255') => {
        if (!isolated) return rawPixels(expected);
        // Match the SDL supplier's presentation test. Chromium composites
        // the WebGL surface into a CSS object-fit:contain box in the iframe.
        // Read the actual visible pixel, accounting for the letterbox bars.
        const until = Date.now() + 12000;
        let sample;
        do {
            const png = await canvas.screenshot({animations: 'disabled', timeout: 5000});
            sample = await canvas.evaluate(async (surface, data) => {
                const image = new Image();
                image.src = 'data:image/png;base64,' + data;
                await image.decode();
                const w = image.naturalWidth;
                const h = image.naturalHeight;
                const fit = Math.min(w / 640, h / 512);
                const dx = 640 * fit;
                const dy = 512 * fit;
                const ctx = new OffscreenCanvas(w, h).getContext('2d');
                ctx.drawImage(image, 0, 0);
                const at = (x, y) => Array.from(ctx.getImageData(
                    Math.floor((w - dx) / 2 + x * dx / 640),
                    Math.floor((h - dy) / 2 + y * dy / 512), 1, 1).data).join(',');
                return {pixel: at(80, 470), green: at(300, 421), blue: at(450, 421),
                    size: [w, h], buffer: [surface.width, surface.height]};
            }, png.toString('base64'));
            if (sample.pixel === expected && (expected !== '255,0,0,255' ||
                (sample.green === '0,255,0,255' && sample.blue === '0,0,255,255'))) return;
            await page.waitForTimeout(75);
        } while (Date.now() < until);
        assert.fail('The displayed Controller pixel should be ' + expected + ', saw ' + JSON.stringify(sample));
    };
    const rawPixels = color => canvas.evaluate((surface, color) => new Promise((resolve, reject) => {
        const context = new OffscreenCanvas(640, 512).getContext('2d', {willReadFrequently: true});
        const until = performance.now() + 12000;
        const check = () => {
            context.drawImage(surface, 0, 0, 640, 512);
            const pixel = context.getImageData(80, 470, 1, 1).data;
            if (pixel.join(',') === color) resolve();
            else if (performance.now() > until) reject(new Error(`The Controller pixel was ${pixel.join(',')}, expected ${color}.`));
            else requestAnimationFrame(check);
        };
        check();
    }), color);

    await selectCodeLanguage(page, '📺 BAS');
    await page.getByTestId('bw-basic-profile').selectOption('crispbasic-sdl');
    await load(loopingBasic);
    await startDisplay();
    await awaitStatus('Running compiled application.');
    await pixels();
    assert.equal(await page.getByTestId('bw-code-editor').getAttribute('data-code-operation-status'), 'Running compiled application.');
    await page.getByTestId('bw-code-stop').click();
    if (isolated) {
        await frame.getByText('SDL stopped.', {exact: true}).waitFor();
        assert.equal(await canvas.count(), 0);
    } else await awaitStatus('Wasm application stopped.');

    const oldDisplay = isolated ? await display.getAttribute('src') : null;
    console.log('Checking final graphics in', completedBasic, isolated ? 'SDL' : 'VDU');
    await load(completedBasic);
    await startDisplay();
    await awaitStatus(isolated ? 'SDL finished (exit 0).' : 'Wasm application finished (exit 0).');
    if (isolated) assert.notEqual(await display.getAttribute('src'), oldDisplay);
    await pixels();
    if (dimError) {
        for (const [file, message] of [
            [dimError, 'BASIC line 2: type mismatch: number required'],
            [dataError, 'BASIC line 5: Missing )']
        ]) {
            await load(file);
            await awaitStatus(message);
            await canvas.waitFor();
        }
        console.log('Compiled BASIC retained its array and DATA diagnostics in Code.');
    }
    if (values['handled-error']) {
        await load(values['handled-error']);
        await startDisplay();
        await pixels('255,0,255,255');
        await awaitStatus(isolated ? 'SDL finished (exit 0).' : 'Wasm application finished (exit 0).');
        console.log('Compiled BASIC caught the error and drew its recovery screen in Controller.');
    }

    await selectCodeLanguage(page, '🐄 Cowgol');
    await load(cowgol);
    const output = page.getByTestId('bw-controller-wasm-console');
    await output.filter({hasText: 'Cowgol embedded console'}).waitFor();
    await awaitStatus('Wasm application finished (exit 0).');
    assert.match(await output.textContent(), /-2147483648\r?\n2147483647/);
    assert.equal(await page.getByTestId('bw-device-select').inputValue(), '');
    const cowgolCanvas = page.getByTestId('bw-controller-wasm-canvas').locator('canvas');
    await load('test/fixtures/cowgol-brickwright/canvas-turtle.wasm');
    await awaitStatus('Wasm application finished (exit 0).');
    const cowgolPixels = await cowgolCanvas.evaluate(surface => {
        const context = surface.getContext('2d');
        return [[30, 30], [85, 24], [240, 180]].map(([x, y]) => Array.from(context.getImageData(x, y, 1, 1).data));
    });
    assert.deepEqual(cowgolPixels, [[255, 0, 0, 255], [0, 0, 255, 255], [0, 255, 0, 255]]);
    // The operation status and the frame-coalesced display paint separately.
    await page.waitForFunction(() => /20\r?\nCowgol canvas ready/.test(
        document.querySelector('[data-testid="bw-controller-wasm-console"]')?.textContent || ''));
    assert.match(await output.textContent(), /20\r?\nCowgol canvas ready/);
    await load('test/fixtures/cowgol-brickwright/canvas-circuit.wasm');
    await awaitStatus('This Cowgol file requires a Circuit or timing callback. Choose a canvas-only Wasm application.');
    await cowgolCanvas.waitFor({state: 'detached'});
    assert.equal(await output.textContent(), '');
    console.log('Compiled BASIC painted live, stopped and reran. Cowgol console and canvas passed, and the Circuit-only imports were refused.');
} finally {
    try {
        await browser?.close();
    } finally {
        if (server?.listening) await new Promise((done, fail) => server.close(error => error ? fail(error) : done()));
    }
}
