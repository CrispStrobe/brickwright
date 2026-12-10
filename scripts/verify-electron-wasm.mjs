#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
// Real Chromium, worker, SDL threads, keyboard, WebGL canvas and Web Audio.
// The observer reads the worker's output. It never sends a graphics reply.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {resolve, relative, extname, isAbsolute} from 'node:path';
import {chromium} from 'playwright';
import {monitorAudio} from '../packages/crisp-basic/tests/helpers/electron-starter-browser.mjs';
import {starterEditions} from './probe-electron-profiles.mjs';
import {selectCodeLanguage} from './lib-code-actions.mjs';
import catalogue from '../overlay/scratch-gui/src/lib/bw-basic/electron-wasm.json' with {type: 'json'};

const built = process.argv.includes('--built');
const root = resolve(built ? 'packages/scratch-gui/build' : 'overlay/scratch-gui');
const mime = {'.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html', '.json': 'application/json',
    '.svg': 'image/svg+xml', '.wasm': 'application/wasm', '.css': 'text/css', '.png': 'image/png'};
const server = createServer(async (request, response) => {
    try {
        const path = decodeURIComponent(new URL(request.url, 'http://localhost').pathname).slice(1);
        const runtime = !built && path.startsWith('static/crispbasic/');
        const base = runtime ? resolve('packages/crisp-basic') : root;
        const file = resolve(base, runtime ? path.slice('static/crispbasic/'.length) : path || 'index.html');
        const local = relative(base, file);
        if (isAbsolute(local) || local.startsWith('..')) throw Error('Invalid path');
        const bytes = !path && !built ? '<!doctype html><body>' : await readFile(file);
        response.writeHead(200, {'Content-Type': mime[extname(file)] || 'application/octet-stream',
            'Cross-Origin-Opener-Policy': 'same-origin', 'Cross-Origin-Embedder-Policy': 'require-corp'}).end(bytes);
    } catch {
        response.writeHead(404).end();
    }
});

function observe() {
    localStorage.setItem('bw-starter-v1-complete', '1');
    window.proof = {keys: 0, pitches: [], text: '', workers: 0, peak: 0};
    const decoder = new TextDecoder('windows-1252');
    window.Worker = class extends Worker {
        constructor(url, options) {
            super(url, options);
            if (!String(url).endsWith('/compiled-wasm-worker.mjs')) return;
            proof.workers++;
            this.addEventListener('message', ({data}) => {
                if (data.type === 'output' && data.fd === 1) proof.text += decoder.decode(data.bytes);
                if (data.type !== 'graphics') return;
                if (data.operation === 3 || data.operation === 4) proof.keys++;
                if (data.operation === 7) proof.pitches.push(data.args[2]);
            });
        }
    };
}

async function play(browser, entry, {input, anchor}, stop = false) {
    const page = await browser.newPage({serviceWorkers: 'block', viewport: {width: 1900, height: 1050}, locale: 'en-US'});
    page.setDefaultTimeout(12000);
    const loads = [];
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('request', request => {
        if (request.url().endsWith('.wasm.bin') || request.method() === 'POST') loads.push(request.url());
    });
    page.on('dialog', dialog => dialog.accept());
    await page.addInitScript(monitorAudio);
    await page.addInitScript(observe);
    const runLabel = () => page.getByTestId('bw-basic-run').evaluate(button =>
        button.getAttribute('aria-label') || button.textContent);
    const status = () => page.evaluate(() => window.lastStatus ||
        document.querySelector('[data-testid="bw-code-editor"]')?.getAttribute('data-code-operation-status'));
    let frame;
    try {
        await page.goto('http://127.0.0.1:' + server.address().port + '/', {waitUntil: 'domcontentloaded'});
        assert.equal(await page.evaluate(() => crossOriginIsolated), true);
        if (built) {
            await page.getByRole('tab', {name: 'Code', exact: true}).click();
            await selectCodeLanguage(page, '📺 BAS');
            await page.getByTestId('bw-basic-profile').selectOption('crispbasic-sdl');
            const picker = page.getByTestId('bw-crispbasic-electron');
            assert.equal(await picker.locator('option[value^="wasm-"]:enabled').count(), 36);
            await picker.selectOption('wasm-' + entry.language + '-' + entry.id);
            await page.getByTestId('bw-electron-execution').filter({hasText: 'Offline Wasm'}).waitFor();
            assert.match(await runLabel(), /Run Wasm/);
            await page.getByTestId('bw-basic-run').click();
        } else {
            await page.evaluate(async edition => {
                const {loadElectronWasm} = await import('/src/lib/bw-basic/electron-wasm.js');
                const {mountCrispBasicSdl} = await import('/src/lib/crispbasic-sdl-session.js');
                const {application} = await loadElectronWasm(edition);
                const report = message => { window.lastStatus = message; };
                window.session = mountCrispBasicSdl(application, edition.module, {
                    starter: true, onStatus: report, onFinish: report,
                    mount({url}) {
                        const viewer = document.createElement('iframe');
                        viewer.src = url;
                        viewer.width = 720;
                        viewer.height = 600;
                        document.body.append(viewer);
                        return {close: () => viewer.remove()};
                    }
                });
            }, entry);
        }
        const display = page.locator('iframe[src*="crispbasic-sdl/viewer.html"]');
        await display.waitFor();
        frame = await (await display.elementHandle()).contentFrame();
        await frame.getByRole('button', {name: 'Start'}).click();
        await frame.waitForFunction(() => proof.keys > 0 || !document.querySelector('canvas'));
        assert.equal(await frame.evaluate(() => proof.keys > 0), true, await status());
        const painted = () => frame.waitForFunction(() => {
            const screen = document.querySelector('canvas');
            const rect = screen.getBoundingClientRect();
            if (rect.width <= 0 || Math.abs(rect.width - rect.height * 1.25) > 2) return false;
            const ctx = new OffscreenCanvas(160, 128).getContext('2d');
            ctx.drawImage(screen, 0, 0, 160, 128);
            const pixels = new Uint32Array(ctx.getImageData(0, 0, 160, 128).data.buffer);
            return pixels.some(pixel => pixel !== pixels[0]);
        });
        await painted();
        const evidence = () => frame.evaluate(() => ({...window.proof, text: window.proof.text.length}));
        let observed;
        if (stop) {
            if (built) await page.getByTestId('bw-code-stop').click();
            else await page.evaluate(() => session.stop());
            await frame.getByText('SDL stopped.', {exact: true}).waitFor();
            assert.equal(await frame.locator('canvas').count(), 0);
            // Editing invalidates the stopped session and detaches the viewer.
            // Record its observations while that frame still belongs to Code.
            observed = await evidence();
            if (built) {
                const editor = page.getByTestId('bw-code-editor').locator('.cm-content');
                await editor.click();
                await page.keyboard.press('Home');
                await page.keyboard.type('REM ');
                await page.getByTestId('bw-electron-execution').filter({hasText: 'Edited'}).waitFor();
                assert.doesNotMatch(await runLabel(), /Run Wasm/);
                await display.waitFor({state: 'detached'});
            }
        } else {
            if (entry.id === 'piano') await frame.evaluate(() => {
                window.meterId = setInterval(() => { proof.peak = Math.max(proof.peak, window.peak()); }, 15);
            });
            // Wait for the result of the action before sending the quit key.
            const quit = entry.id === 'turtle' ? 'Q\r' : 'Q';
            assert.ok(input.endsWith(quit));
            const press = async keys => {
                for (const key of keys) await page.keyboard.press(key === '\r' ? 'Enter' :
                    key === '\b' ? 'Backspace' : key === ' ' ? 'Space' : key, {delay: 25});
            };
            await press(input.slice(0, -quit.length));
            await frame.waitForFunction(text => proof.text.includes(text), anchor);
            if (entry.id === 'piano') {
                await frame.waitForFunction(() => proof.pitches.includes(53) && proof.peak > 0.0001);
                await frame.evaluate(() => clearInterval(window.meterId));
            }
            await press(quit);
            await page.waitForFunction(() => (window.lastStatus ||
                document.querySelector('[data-testid="bw-code-editor"]')?.getAttribute('data-code-operation-status'))
                === 'SDL finished (exit 0).');
            assert.equal(await frame.locator('canvas').count(), 1);
            // PIANO exits without clearing the score. Read pixels again after
            // presentation, when a transient WebGL buffer would be empty.
            if (entry.id === 'piano') {
                await frame.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
                await painted();
            }
            observed = await evidence();
        }
        assert.deepEqual(errors, []);
        assert.equal(loads.length, 1);
        assert.ok(loads[0].endsWith('/' + entry.module));
        assert.equal(observed.workers, 1);
        console.log(entry.source, await status(), JSON.stringify(observed));
    } catch (error) {
        console.error(entry.source, await status().catch(() => ''), errors,
            await frame?.evaluate(() => ({...window.proof, text: window.proof.text.slice(-180)})).catch(() => null));
        throw error;
    } finally {
        await page.close();
    }
}

let browser;
try {
    await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
    browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
        args: ['--enable-unsafe-swiftshader']});
    const journeys = await starterEditions();
    const entries = catalogue.editions.filter(e => !built || (e.id === 'piano' && e.language === 'de'));
    for (const entry of entries) {
        const journey = journeys.find(e => e.id === entry.id && e.language === entry.language);
        await play(browser, entry, journey);
    }
    await play(browser, catalogue.editions.find(e => e.id === 'clock' && e.language === 'en'), {}, true);
} finally {
    await browser?.close();
    server.close();
}
