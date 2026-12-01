// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {extname, resolve, sep} from 'node:path';
import {chromium} from 'playwright';
import {typeIntoEditor} from './lib/type-into-editor.mjs';
import {selectCodeLanguage} from './lib-code-actions.mjs';
import {serveBundle} from '../packages/crisp-basic/src/serve-bundle.mjs';

assert.ok(process.argv[2], 'Pass the directory of a built Brickwright frontend');
const root = resolve(process.argv[2]);
const mime = {'.html': 'text/html', '.js': 'application/javascript', '.mjs': 'application/javascript',
    '.json': 'application/json', '.wasm': 'application/wasm', '.png': 'image/png', '.css': 'text/css',
    '.svg': 'image/svg+xml'};
const server = createServer(async (req, res) => {
    const request = new URL(req.url, 'http://localhost');
    const path = request.pathname;
    const filename = resolve(root, '.' + (path === '/' ? '/index.html' : path));
    if (!filename.startsWith(root + sep)) return res.writeHead(404).end();
    try {
        const headers = {'Content-Type': mime[extname(filename)] || 'application/octet-stream'};
        if (path.startsWith('/static/crispbasic-sdl/') ||
            (['/', '/index.html'].includes(path) && !request.searchParams.has('portable'))) {
            headers['Cross-Origin-Opener-Policy'] = 'same-origin';
            headers['Cross-Origin-Embedder-Policy'] = 'require-corp';
            headers['Cross-Origin-Resource-Policy'] = 'same-origin';
        }
        res.writeHead(200, headers).end(await readFile(filename));
    } catch { res.destroy(); }
});
const compiler = process.env.BW_SDL_TEST_COMPILER;
const cowgolCompiler = process.env.BW_SDL_TEST_COWGOL_COMPILER;
await new Promise(resolve => server.listen(Number(process.env.BW_SDL_TEST_PORT || 0), '127.0.0.1', resolve));
const origin = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
try {
    const context = await browser.newContext({viewport: {width: 1650, height: 1050}, locale: 'en-US', serviceWorkers: 'block'});
    await context.route('**/*', route => {
        const url = route.request().url();
        return new URL(url).origin === origin || url === compiler || url === cowgolCompiler ? route.continue() : route.abort();
    });
    await context.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
    const page = await context.newPage();
    await page.goto(origin);
    assert.equal(await page.evaluate(() => crossOriginIsolated), true);
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    const row = page.getByTestId('bw-lang-row');
    const basic = row.locator('[data-code-language-tab="basic"]');
    if (await basic.isVisible()) await basic.click();
    else {
        await row.getByTestId('bw-lang-more').click();
        await page.getByTestId('bw-lang-more-menu').getByRole('menuitem', {name: '📺 BAS', exact: true}).click();
    }
    await page.getByTestId('bw-basic-profile').selectOption('crispbasic-sdl');
    await page.getByTestId('bw-code-examples-trigger').click();
    await page.getByTestId('bw-code-examples-picker').getByRole('button', {name: 'Draw a fan with SDL', exact: true}).click();
    const run = page.getByTestId('bw-basic-run');
    const openViewer = async () => {
        await run.click();
        const widget = page.getByTestId('bw-controller-canvas').getByTestId('bw-controller-code-display');
        await widget.waitFor();
        const viewer = widget.contentFrame();
        const frame = viewer.frameLocator('iframe');
        assert.equal(context.pages().length, 1);
        await frame.getByRole('button', {name: 'Start', exact: true}).click();
        return {viewer, frame};
    };
    const {viewer, frame} = await openViewer();
    await frame.getByRole('status').getByText(/Finished \(exit 0\)/).waitFor();
    await expectPalette(frame.locator('canvas'));
    await page.locator('[data-testid="bw-basic-run"]:enabled').waitFor();
    await page.getByTestId('bw-code-primary-download-options').selectOption('bw-crispbasic-sdl-export');
    const [download] = await Promise.all([page.waitForEvent('download'), page.getByTestId('bw-code-primary-download').click()]);
    assert.equal(download.suggestedFilename(), 'crispbasic-sdl.html');
    const standalone = await serveBundle(await download.path(), {port: 0});
    try {
        const exported = await browser.newPage({serviceWorkers: 'block'});
        await exported.goto(standalone.url);
        await exported.route(/^https?:\/\//, route => route.abort());
        await exported.getByRole('button', {name: 'Start', exact: true}).click();
        await exported.getByRole('status').getByText(/Finished \(exit 0\)/).waitFor();
        await expectPalette(exported.locator('canvas'));
        await exported.close();
    } finally { await standalone.close(); }
    await typeIntoEditor(page, '10 MODE 1\n20 REPEAT\n30 GCOL 0,1\n40 PLOT 69,320,200\n50 UNTIL FALSE');
    const looping = await openViewer();
    await looping.frame.getByRole('button', {name: 'Stop', exact: true}).waitFor();
    await page.getByTestId('bw-code-stop').click();
    await looping.viewer.getByText('SDL stopped.', {exact: true}).waitFor();
    await page.locator('[data-testid="bw-basic-run"]:enabled').waitFor();
    console.log('Code SDL mounted in Controller Widgets, rendered the expected palette, downloaded working HTML, and stopped a running program.');
    if (process.argv[3]) {
        await page.getByTestId('bw-code-primary-run-options').selectOption('bw-crispbasic-sdl-compiled');
        for (const abi of ['wasm32-wasi', 'wasm32-brickwright']) {
            await page.getByTestId('bw-crispbasic-sdl-compiled').click();
            const compiled = page.getByTestId('bw-controller-code-display').contentFrame();
            await compiled.locator('input[type="file"]').setInputFiles(resolve(process.argv[3], `${abi}-graphics.wasm`));
            await compiled.getByRole('button', {name: 'Run Wasm'}).click();
            await compiled.getByRole('status').getByText(/Finished \(exit 0\)/i).waitFor({timeout: 18000}).catch(async error => {
                throw new Error(`${abi}: ${await compiled.getByRole('status').innerText()}`, {cause: error});
            });
            await expectPalette(compiled.locator('canvas'), ['255,0,0', '0,255,0', '0,0,255']);
            await page.locator('[data-testid="bw-crispbasic-sdl-compiled"]:enabled').waitFor();
            console.log(`Rendered ${abi} application bytes through the SDL stream.`);
        }
    }

    if (compiler) {
        const source = await readFile(new URL('../packages/crisp-basic/examples/compiler/live-graphics.bas', import.meta.url), 'utf8');
        await typeIntoEditor(page, source);
        let requests = 0;
        page.on('request', request => {
            if (request.url() === compiler && request.method() === 'POST') requests++;
        });
        await page.getByTestId('bw-code-primary-run-options').selectOption('bw-crispbasic-wasm-build-run');
        const oldViewer = await page.getByTestId('bw-controller-code-display').getAttribute('src');
        const [response] = await Promise.all([
            page.waitForResponse(item => item.url() === compiler && item.request().method() === 'POST'),
            page.getByTestId('bw-crispbasic-wasm-build-run').click()
        ]);
        if (!response.ok()) throw new Error(await response.text().catch(() => response.statusText()));
        const artifact = await response.body();
        await page.waitForFunction(previous => {
            const src = document.querySelector('[data-testid="bw-controller-code-display"]')?.getAttribute('src');
            return src && src !== previous;
        }, oldViewer);
        const compiled = page.getByTestId('bw-controller-code-display').contentFrame();
        await compiled.getByRole('status').getByText(/Finished \(exit 0\)/i).waitFor({timeout: 20000});
        await expectPalette(compiled.locator('canvas'), ['255,0,0', '0,255,0', '0,0,255']);
        await page.getByTestId('bw-code-primary-download-options').selectOption('bw-crispbasic-build-wasm32-wasi');
        const [wasm] = await Promise.all([page.waitForEvent('download'),
            page.getByTestId('bw-code-primary-download').click()]);
        assert.equal(wasm.suggestedFilename(), 'crispbasic-wasm32-wasi.wasm');
        assert.deepEqual(await readFile(await wasm.path()), artifact);
        assert.equal(requests, 1);
        assert.equal(context.pages().length, 1);

        await typeIntoEditor(page, 'PROCpinMode(2,"output")\nPROCdigitalWrite(2,1)\nEND');
        await page.getByTestId('bw-code-primary-download-options').selectOption('bw-crispbasic-build-wasm32-brickwright');
        const [gpio] = await Promise.all([page.waitForEvent('download'),
            page.getByTestId('bw-code-primary-download').click()]);
        const module = await WebAssembly.compile(await readFile(await gpio.path()));
        assert.ok(WebAssembly.Module.imports(module).some(item => item.module === 'crispbasic'));
        assert.equal(requests, 2);
        console.log('Edited BASIC built into WASI, rendered in the Controller widget and downloaded byte-for-byte; GPIO export declares the CrispBASIC ABI.');

        const bench = JSON.parse(await readFile(new URL('../overlay/scratch-gui/examples/05-counter/circuit-flat.arduino-uno.json',
            import.meta.url), 'utf8'));
        const circuitTab = page.getByRole('tab', {name: 'Circuit', exact: true});
        await circuitTab.click();
        await page.waitForFunction(() => Boolean(window.__circuit?.board));
        await page.evaluate(data => new Promise((resolve, reject) => {
            window.dispatchEvent(new CustomEvent('bw-load-firmware-circuit', {detail: {data, onLoaded: resolve, onError: reject}}));
        }), bench);
        await page.getByRole('tab', {name: 'Code', exact: true}).click();
        await page.getByTestId('bw-code-examples-trigger').click();
        page.once('dialog', dialog => dialog.accept());
        await page.getByTestId('bw-code-examples-picker').getByRole('button',
            {name: 'Light an LED with an Uno button', exact: true}).click();
        await page.waitForFunction(() => document.querySelector('.cm-content')?.textContent.includes('FNdigitalRead(2)'));
        await page.getByTestId('bw-code-primary-run-options').selectOption('bw-crispbasic-wasm-circuit');
        const start = () => page.getByTestId('bw-crispbasic-wasm-circuit').click();
        const driving = () => page.waitForFunction(() =>
            window.__circuit?.board?.getPinStates().some(pin => pin.mode === 'pushpull'));
        const released = () => page.waitForFunction(() =>
            window.__circuit?.board?.getPinStates().every(pin => pin.mode === 'input'));
        await start();
        await driving();
        await page.evaluate(() => window.__circuit.board.setControl('BTN_button', 1));
        await page.waitForFunction(() => window.__circuit.board.ledBrightness('LED_led1') > 0.02);
        await page.evaluate(() => window.__circuit.board.setControl('BTN_button', 0));
        await page.waitForFunction(() => window.__circuit.board.ledBrightness('LED_led1') < 0.01);
        await page.getByTestId('bw-code-stop').click();
        await released();
        await start();
        await driving();
        await page.evaluate(() => { window.__compiledBasicPriorBoard = window.__circuit.board; });
        const machine = page.getByTestId('bw-device-select');
        const confirmations = [];
        const acceptMachineSwitch = dialog => {
            confirmations.push(dialog.message());
            return dialog.accept();
        };
        page.on('dialog', acceptMachineSwitch);
        await machine.selectOption('__all_machines__');
        await machine.selectOption('pico');
        assert.ok(confirmations.some(message => message.includes('removes the old controller')));
        await page.waitForFunction(() => document.querySelector('[data-testid="bw-device-select"]')?.value === 'pico');
        await page.waitForFunction(() =>
            window.__compiledBasicPriorBoard.getPinStates().every(pin => pin.mode === 'input'));
        const circuitWorkers = () => page.workers().filter(worker => worker.url().endsWith('circuit-worker.mjs'));
        const deadline = Date.now() + 3000;
        while (circuitWorkers().length && Date.now() < deadline) {
            await new Promise(resolve => setTimeout(resolve, 20));
        }
        assert.equal(circuitWorkers().length, 0);
        if (await machine.locator('option[value=""]:disabled').count()) await machine.selectOption('__all_machines__');
        await machine.selectOption('');
        await page.waitForFunction(() => document.querySelector('[data-testid="bw-device-select"]')?.value === '');
        page.off('dialog', acceptMachineSwitch);
        console.log('Compiled BASIC read a real Uno button, drove the LED, and released pins on Stop and a machine switch.');

    }

    if (cowgolCompiler) {
        await selectCodeLanguage(page, '🐄 Cowgol');
        const prefix = 'include "cowgol.coh";\ninclude "brickwright.coh";\n';
        for (const [target, route, message] of [
            ['wasm32-wasi', 'bw-cowgol-build-wasm-run', 'WASI from the Code editor'],
            ['wasm32-brickwright', 'bw-cowgol-build-wasm-brickwright-run', 'Brickwright ABI from the Code editor']
        ]) {
            await typeIntoEditor(page, prefix + `bw_print_text("${message}");\nbw_print_number(2147483647);`);
            await page.getByTestId('bw-code-primary-run-options').selectOption(route);
            const [response] = await Promise.all([
                page.waitForResponse(item => item.url() === cowgolCompiler && item.request().method() === 'POST'),
                page.getByTestId(route).click()
            ]);
            if (!response.ok()) throw new Error(await response.text().catch(() => response.statusText()));
            const artifact = await response.body();
            const output = page.getByTestId('bw-code-output');
            await output.getByText(message, {exact: false}).waitFor();
            assert.match(await output.innerText(), /2147483647/);
            await page.getByTestId('bw-code-primary-download-options').selectOption(`bw-cowgol-build-${target}`);
            const [wasm] = await Promise.all([page.waitForEvent('download'),
                page.getByTestId('bw-code-primary-download').click()]);
            assert.equal(wasm.suggestedFilename(), `cowgol-${target}.wasm`);
            assert.deepEqual(await readFile(await wasm.path()), artifact);
            assert.equal(await page.getByTestId('bw-device-select').inputValue(), '');
        }
        console.log('Both direct Cowgol Wasm ABIs ran edited source in app and downloaded matching binaries.');
    }

    await selectCodeLanguage(page, '🧩 Pseudo');
    const drawing = `SPRITE Artist:
  WHEN flag clicked:
    clear
    go to x: -40 y: -40
    pen down
    REPEAT 4:
      move 80 steps
      turn right 90 degrees
    pen up`;
    await typeIntoEditor(page, drawing);
    await page.getByTestId('bw-code-primary-download-options').selectOption('bw-export-sdl-pen');
    const [penDownload] = await Promise.all([page.waitForEvent('download'),
        page.getByTestId('bw-code-primary-download').click()]);
    const pen = await serveBundle(await penDownload.path(), {port: 0});
    try {
        const exported = await browser.newPage({serviceWorkers: 'block'});
        await exported.goto(pen.url);
        await exported.route(/^https?:\/\//, route => route.abort());
        await exported.getByRole('button', {name: 'Start', exact: true}).click();
        await exported.getByRole('status').getByText(/Finished \(exit 0\)/).waitFor();
        await expectPalette(exported.locator('canvas'), ['0,96,255']);
        await exported.close();
    } finally { await pen.close(); }
    assert.match(await page.locator('.cm-content').innerText(), /REPEAT 4/);
    console.log('The Pseudocode pen drawing exported without replacing the editor and rendered offline in SDL.');
    const portable = await context.newPage();
    await portable.goto(origin + '/?portable=1');
    assert.equal(await portable.evaluate(() => crossOriginIsolated), false);
    await portable.getByRole('tab', {name: 'Code', exact: true}).click();
    await selectCodeLanguage(portable, '📺 BAS');
    await portable.getByTestId('bw-basic-profile').selectOption('crispbasic-sdl');
    await typeIntoEditor(portable, 'MODE 0\nGCOL 0,1\nMOVE 0,0\nDRAW 640,512\nEND');
    await portable.getByTestId('bw-basic-run').click();
    const preview = portable.getByTestId('bw-controller-canvas').getByTestId('bw-controller-code-display');
    await preview.getByText('CrispBASIC · VDU preview').waitFor();
    await portable.waitForFunction(() => {
        const canvas = document.querySelector('[data-testid="bw-controller-code-display"] canvas');
        if (!canvas) return false;
        const pixels = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
        return pixels.some((channel, index) => index % 4 === 0 && channel === 255 &&
            pixels[index + 1] === 0 && pixels[index + 2] === 0);
    }, null, {timeout: 10000}).catch(async error => {
        throw new Error(await portable.locator('body').innerText(), {cause: error});
    });
    assert.equal(context.pages().length, 2);
    if (compiler) {
        await typeIntoEditor(portable, 'MODE 1\nGCOL 0,4\nMOVE 0,0\nDRAW 640,512\nEND');
        const runOptions = portable.getByTestId('bw-code-primary-run-options');
        await runOptions.selectOption('bw-crispbasic-wasm-build-run');
        const wasm = portable.getByTestId('bw-crispbasic-wasm-build-run');
        assert.equal((await runOptions.locator('option[value="bw-crispbasic-wasm-build-run"]').textContent()).trim(),
            'Build Wasm and show VDU output');
        const [response] = await Promise.all([
            portable.waitForResponse(item => item.url() === compiler && item.request().method() === 'POST'),
            wasm.click()
        ]);
        if (!response.ok()) throw new Error(await response.text().catch(() => response.statusText()));
        await portable.waitForFunction(() => {
            const canvas = document.querySelector('[data-testid="bw-controller-code-display"] canvas');
            if (!canvas) return false;
            const pixels = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
            return pixels.some((channel, index) => index % 4 === 2 && channel === 255 &&
                pixels[index - 1] === 0 && pixels[index - 2] === 0);
        });
        await portable.locator('[data-testid="bw-crispbasic-wasm-build-run"]:enabled').waitFor();
        assert.equal(await runOptions.locator('option[value="bw-crispbasic-wasm-circuit"]').count(), 0);
        console.log('The non-isolated host built real Wasm and replayed its VDU bytes in Controller Widgets.');
    }
    await portable.getByTestId('bw-basic-profile').selectOption('cpcbasic');
    await preview.waitFor({state: 'detached'});
    console.log('The non-isolated host rendered BBC BASIC VDU graphics in Controller Widgets.');

} finally {
    await browser.close();
    await new Promise(resolve => server.close(resolve));
}

async function expectPalette (canvas, expected = ['206,0,206', '0,206,0', '206,206,206']) {
    // Read the displayed pixels because SDL may discard the WebGL backbuffer.
    await canvas.evaluate(node => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const sample = async () => canvas.evaluate(async (node, base64) => {
        const bitmap = new Image();
        bitmap.src = 'data:image/png;base64,' + base64;
        await bitmap.decode();
        const sample = document.createElement('canvas');
        sample.width = bitmap.width;
        sample.height = bitmap.height;
        const ctx = sample.getContext('2d');
        ctx.drawImage(bitmap, 0, 0);
        const pixels = ctx.getImageData(0, 0, sample.width, sample.height).data;
        const colours = new Set();
        for (let i = 0; i < pixels.length; i += 4) {
            colours.add([pixels[i], pixels[i + 1], pixels[i + 2]].join(','));
        }
        return [...colours];
    }, (await canvas.screenshot()).toString('base64'));
    const deadline = Date.now() + 3000;
    let palette;
    do {
        palette = await sample();
        if (expected.every(colour => palette.includes(colour))) return;
    } while (Date.now() < deadline);
    assert.fail('Expected colours ' + expected.join(' ') + ', observed ' + palette.join(' '));
}
