#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
// Real Chromium, worker, SDL threads, keyboard, WebGL canvas and Web Audio.
// The observer reads the worker's output. It never sends a graphics reply.
import {checkFullIntro} from './lib/electron-full-intro-journey.mjs';
import {chooseLesson} from './lib/electron-gallery-journey.mjs';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {resolve, relative, extname, isAbsolute} from 'node:path';
import {chromium} from 'playwright';
import {monitorAudio} from '../packages/crisp-basic/tests/helpers/electron-starter-browser.mjs';
import {starterEditions} from './probe-electron-profiles.mjs';
import {z80Book} from '../overlay/scratch-gui/src/lib/bw-basic/z80-work.js';
import {openCodeAfterProjectLoad, selectCodeLanguage} from './lib-code-actions.mjs';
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
    window.proof = {keys: 0, pitches: [], text: '', workers: 0, active: 0, maxActive: 0, peak: 0};
    const decoder = new TextDecoder('windows-1252');
    window.Worker = class extends Worker {
        constructor(url, options) {
            super(url, options);
            if (!String(url).endsWith('/compiled-wasm-worker.mjs')) return;
            this.tracked = true;
            proof.workers++;
            proof.maxActive = Math.max(proof.maxActive, ++proof.active);
            proof.keys = 0;
            proof.text = '';
            this.addEventListener('message', ({data}) => {
                if (data.type === 'output' && data.fd === 1) proof.text += decoder.decode(data.bytes);
                if (data.type !== 'graphics') return;
                if (data.operation === 3 || data.operation === 4) proof.keys++;
                if (data.operation === 7) proof.pitches.push(data.args[2]);
            });
        }
        terminate() {
            if (this.tracked) proof.active--;
            this.tracked = false;
            return super.terminate();
        }
    };
}

const pageOptions = {serviceWorkers: 'block', viewport: {width: 1900, height: 1050}, locale: 'en-US'};

const startMeter = frame => frame.evaluate(() => {
    window.meterId = setInterval(() => { proof.peak = Math.max(proof.peak, window.peak()); }, 15);
});
async function hear(frame, pitch) {
    await frame.waitForFunction(note => proof.pitches.includes(note) && proof.peak > 0.0001, pitch);
    await frame.evaluate(() => clearInterval(window.meterId));
}

// Follow the actual keyboard prompts in a single Controller. Each transition
// gets a fresh worker. Never satisfy a prompt with a previous screen's text.
async function tour(frame, press, stop, expected, painted) {
    const step = async (keys, text, next) => {
        if (next) expected.push(next + '.wasm.bin');
        const offset = next ? 0 : await frame.evaluate(() => proof.text.length);
        await press(keys);
        const target = {worker: expected.length, offset, text};
        await frame.waitForFunction(({worker, offset, text}) =>
            proof.workers === worker && proof.keys > 0 && proof.text.slice(offset).includes(text), target);
    };
    if (stop) {
        // A new page and new Controller must restore the previous two notes.
        await step(' ', 'PROGRAMM WÄHLEN');
        await step('3\r', '2/96', 'piano-de');
        await step('B', '3/96');
        return;
    }
    await step('G', 'CASSETTE TOUR');
    await step('T', 'SET THE COLLECTION CLOCK');
    await step('17\r', 'Minutes');
    await step('10\r', 'Seconds');
    await step('00\r', 'Clock running.');
    await step(' ', '1 of 14');
    await step('N', '2 of 14');
    await step('N', 'Play C V B N M.');
    await step('L', 'Spiel C V B N M.', 'intro-de');
    await step('\r', 'Electron     Tab Wechsel', 'piano-de');
    await painted();
    await startMeter(frame);
    await step('C', 'Ton C4   Tonhöhe 53');
    await step('V', '2/96');
    await hear(frame, 61);
    await step('Q', 'R wiederholt PIANO', 'intro-de');
    assert.ok(await frame.evaluate(() => proof.text.includes('4 von 14')));
    await step('Q', 'besucht');
    await step('1\r', '17:10:', 'clock-de');
    await step('Q', 'PROGRAMM WÄHLEN', 'intro-de');
}

async function play(browser, entry, {input, anchor}, {stop, slot = '1', context, restored} = {}) {
    const page = context ? await context.newPage() : await browser.newPage(pageOptions);
    page.setDefaultTimeout(built ? 25000 : 12000);
    const base = 'http://127.0.0.1:' + server.address().port + '/';
    const moduleUrl = name => base + 'static/electron-wasm/' + name;
    const expected = [entry.module];
    const press = async keys => {
        for (const key of keys) await page.keyboard.press(key === '\r' ? 'Enter' :
            key === '\b' ? 'Backspace' : key === ' ' ? 'Space' : key, {delay: 25});
    };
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
        await page.goto(base, {waitUntil: 'domcontentloaded'});
        assert.equal(await page.evaluate(() => crossOriginIsolated), true);
        if (built) {
            await openCodeAfterProjectLoad(page);
            await selectCodeLanguage(page, '📺 BAS');
            if (restored) {
                // On a warm start the document restores its verified edition before
                // another lesson is picked. No player may start on its own.
                await page.getByTestId('bw-electron-execution').filter({hasText: 'Offline Wasm'}).waitFor();
                assert.equal(await page.locator('iframe[src*="crispbasic-sdl/viewer.html"]').count(), 0);
                assert.deepEqual(loads, [moduleUrl(restored.module)]);
                loads.length = 0;
            }
            await page.getByTestId('bw-basic-profile').selectOption('crispbasic-sdl');
            await chooseLesson(page, 'wasm-' + entry.language + '-' + entry.id);
            await page.getByTestId('bw-electron-execution').filter({hasText: 'Offline Wasm'}).waitFor();
            assert.match(await runLabel(), /Run Wasm/);
            if (entry.id === 'intro' || entry.id === 'piano') {
                await page.getByTestId('bw-electron-learner').selectOption(slot);
                if (entry.id === 'intro') assert.equal(await page.getByTestId('bw-electron-visitors').isChecked(), false);
            }
            await page.getByTestId('bw-basic-run').click();
        } else {
            await page.evaluate(async ({catalogue, filename, slot}) => {
                const {loadElectronWasm} = await import('/src/lib/bw-basic/electron-wasm.js');
                const {mountCrispBasicSdl} = await import('/src/lib/crispbasic-sdl-session.js');
                const {createElectronSession} = await import('/src/lib/bw-basic/electron-wasm-session.js');
                const {z80Book} = await import('/src/lib/bw-basic/z80-work.js');
                const {progressBook} = await import('/static/crispbasic/examples/electron-starter/web/learning.mjs');
                const book = z80Book(() => localStorage, progressBook(() => localStorage));
                const edition = catalogue.editions.find(e => e.source === filename);
                const electron = createElectronSession({catalogue, entry: edition, book, slot, rememberVisitors: false});
                const {application} = await loadElectronWasm(edition);
                const report = message => { window.lastStatus = message; };
                window.session = mountCrispBasicSdl(application, edition.module, {
                    electron, onStatus: report, onFinish: report,
                    mount({url}) {
                        const viewer = document.createElement('iframe');
                        viewer.src = url;
                        viewer.width = 720;
                        viewer.height = 600;
                        document.body.append(viewer);
                        return {close: () => viewer.remove()};
                    }
                });
            }, {catalogue, filename: entry.source, slot});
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
            if (screen.width !== 640 || screen.height !== 512 || rect.width <= 0 || rect.height <= 0 ||
                Math.abs(rect.width - rect.height * 1.25) > 2) return false;
            if (Math.abs(rect.width - Math.min(innerWidth, innerHeight * 1.25)) > 2) return false;
            const ctx = new OffscreenCanvas(160, 128).getContext('2d');
            ctx.drawImage(screen, 0, 0, 160, 128);
            const pixels = new Uint32Array(ctx.getImageData(0, 0, 160, 128).data.buffer);
            return pixels.some(pixel => pixel !== pixels[0]);
        });
        await painted();
        if (built && ['intro', 'piano'].includes(entry.id)) {
            assert.equal(await page.getByTestId('bw-electron-learner').isDisabled(), true);
        }
        const evidence = () => frame.evaluate(() => ({...window.proof, text: window.proof.text.length}));
        let pending;
        if (stop === 'download') {
            // Delay the next real asset until after Stop. The previous worker
            // must already have stopped and no replacement may ever start.
            await press(' ');
            await frame.waitForFunction(() => proof.text.includes('CHOOSE AN ACTIVITY'));
            const download = Promise.withResolvers();
            await page.route('**/piano-en.wasm.bin', download.resolve, {times: 1});
            const requested = page.waitForRequest('**/piano-en.wasm.bin');
            await press('3\r');
            await requested;
            pending = await download.promise;
        } else if (entry.id === 'intro') {
            await tour(frame, press, stop, expected, painted);
            if (!stop) await painted();
        }
        let observed;
        if (stop) {
            const cancelled = pending &&
                page.waitForEvent('requestfailed', request => request.url().endsWith('/piano-en.wasm.bin'));
            if (built) await page.getByTestId('bw-code-stop').click();
            else await page.evaluate(() => session.stop());
            await frame.getByText('SDL stopped.', {exact: true}).waitFor();
            if (cancelled) {
                await pending.continue();
                await cancelled;
            }
            await frame.waitForFunction(() => proof.active === 0);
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
                if (entry.id === 'intro') {
                    await page.getByTestId('bw-electron-paused').waitFor({state: 'attached'});
                    assert.equal(await page.getByTestId('bw-electron-learner').count(), 0);
                }
                assert.doesNotMatch(await runLabel(), /Run Wasm/);
                await display.waitFor({state: 'detached'});
            }
        } else {
            if (entry.id === 'piano') await startMeter(frame);
            // Wait for the result of the action before sending the quit key.
            const quit = ['turtle', 'intro'].includes(entry.id) ? 'Q\r' : 'Q';
            if (entry.id !== 'intro') {
                assert.ok(input.endsWith(quit));
                await press(input.slice(0, -quit.length));
                await frame.waitForFunction(text => proof.text.includes(text), anchor);
            }
            if (entry.id === 'piano') await hear(frame, 53);
            await press(quit);
            await page.waitForFunction(() => (window.lastStatus ||
                document.querySelector('[data-testid="bw-code-editor"]')?.getAttribute('data-code-operation-status'))
                === 'SDL finished (exit 0).');
            assert.equal(await frame.locator('canvas').count(), 1);
            if (built && entry.id === 'intro') {
                assert.match(await page.getByTestId('bw-electron-results').textContent(), /1 activit/);
                assert.equal(await page.getByTestId('bw-electron-learner').inputValue(), slot);
            }
            // PIANO exits without clearing the score. Read pixels again after
            // presentation, when a transient WebGL buffer would be empty.
            if (entry.id === 'piano') {
                await frame.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
                await painted();
                // Leaving the final score visible must survive a pane resize
                // even with no live worker to redraw the WebGL buffer.
                if (built) {
                    const before = await frame.evaluate(() => innerWidth);
                    await page.setViewportSize({width: 1380, height: 860});
                    await frame.waitForFunction(width => innerWidth !== width, before);
                    await painted();
                }
            }
            observed = await evidence();
        }
        assert.deepEqual(errors, []);
        const assets = pending ? [...expected, 'piano-en.wasm.bin'] : expected;
        assert.deepEqual(loads, assets.map(moduleUrl));
        assert.equal(observed.workers, expected.length);
        assert.equal(observed.maxActive, 1);
        assert.equal(observed.active, 0);
        console.log(entry.source, await status(), JSON.stringify(observed));
    } catch (error) {
        if (built) console.error('Editor state', await page.evaluate(() => ({
            project: window.__brickwrightStore?.getState()?.scratchGui?.projectState?.loadingState,
            tab: document.querySelector('[role="tab"][aria-selected="true"]')?.getAttribute('aria-label'),
            compact: document.body.classList.contains('bw-compact-chrome'),
            row: Boolean(document.querySelector('[data-testid="bw-lang-row"]')),
            alert: document.querySelector('[role="alert"]')?.textContent?.slice(0, 300)
        })).catch(() => 'Page unavailable'));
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
    if (process.argv.includes('--full-intro')) {
        if (!built) throw Error('--full-intro requires --built');
        await checkFullIntro(browser, 'http://127.0.0.1:' + server.address().port + '/', pageOptions, journeys);
    } else await checkCompiled(journeys);
} finally {
    await browser?.close();
    server.close();
}

async function checkCompiled (journeys) {
    const find = name => catalogue.editions.find(e => e.source === name + '.bas');
    const journey = entry => journeys.find(e => e.id === entry.id && e.language === entry.language);
    assert.equal(catalogue.editions.length, 38);
    if (!process.argv.includes('--intro')) {
        for (const entry of catalogue.editions) {
            if (entry.id === 'intro' || (built && entry.source !== 'piano-de.bas')) continue;
            await play(browser, entry, journey(entry));
        }
        await play(browser, find('clock-en'), {}, {stop: 'worker'});
    }
    const context = await browser.newContext(pageOptions);
    try {
        await play(browser, find('intro-en'), {}, {context, slot: '2'});
        await play(browser, find('piano-en'), journey(find('piano-en')), {context, slot: '1', restored: find('intro-en')});
        await play(browser, find('intro-de'), {}, {context, slot: '2', stop: 'worker', restored: find('piano-en')});
        await play(browser, find('intro-en'), {}, {context, slot: '3', stop: 'download', restored: find('intro-de')});
        // Read the persisted data through the Z80 project validator, outside
        // the Controller. Stop must not commit the third, unfinished note.
        const {origins} = await context.storageState();
        const local = origins.find(item => item.origin === 'http://127.0.0.1:' + server.address().port).localStorage;
        const book = z80Book(() => ({getItem: key => local.find(item => item.name === key)?.value}));
        const scores = ['1', '2', '3'].map(slot => book.read('piano', slot)?.['pianoScore%']);
        // Eighth notes at octave four. A on the studio keyboard is middle C,
        // C and V on the Electron layout are middle C and D.
        assert.deepEqual(scores, [[321], [321, 323], undefined]);
        console.log('INTRO tour, language, clock, isolated learners, score restore and chained Stop passed.');
    } finally {
        await context.close();
    }
}
