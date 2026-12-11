#!/usr/bin/env node
/**
 * CI browser proof for the Circuit Designer Machine Loader.
 *
 * Open the reseated 8086 circuit through the File menu, show the Debugger,
 * and use Build Machine and the Timer Tick preset. The preset must boot in
 * Controller, and returning to Debugger must show the live ROM's collector.
 *
 * A second, fresh page intercepts that preset's ROM with HTTP 404. It drives
 * the same controls and feeds the observed response through the same verdict
 * used by the green journey. The gate passes only when that mutation makes the
 * success verdict red and names both timerdemo and HTTP 404.
 */
import {createServer} from 'node:http';
import {existsSync} from 'node:fs';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {dirname, extname, join, normalize, resolve} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {selectRightPaneView} from './lib/right-pane-view.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const build = join(root, 'packages/scratch-gui/build');
const fixture = join(root, 'test/fixtures/reseat/e4-reseated-8086.json');
const artifacts = resolve(process.env.MACHINE_LOADER_ARTIFACTS || 'artifacts/machine-loader-rom-control');
const timerRom = 'i8086-timer-demo.bin';
const debuggerPanel = page => page.locator('[data-debugger-solo-pane] [data-debug-panel]:visible');
const mime = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css',
    '.json': 'application/json', '.wasm': 'application/wasm', '.svg': 'image/svg+xml',
    '.png': 'image/png', '.woff': 'font/woff', '.woff2': 'font/woff2'};

export function requireTimerdemoDelivery ({status, event, panelState}) {
    if (status !== 200) throw new Error(`timerdemo preset fetch failed: HTTP ${status}`);
    if (!event) throw new Error('timerdemo preset fetched but bw-machine-media-load was not dispatched');
    if (event.profile !== 'timerdemo' || event.name !== timerRom) {
        throw new Error(`timerdemo dispatched wrong media: ${JSON.stringify(event)}`);
    }
    if (event.kind !== 'i8086' || event.slotId !== 'rom' || !(event.byteLength > 0)) {
        throw new Error(`timerdemo media has wrong machine/slot/bytes: ${JSON.stringify(event)}`);
    }
    if (event.romAt !== 0x100000 - event.byteLength) {
        throw new Error(`timerdemo ROM does not reach the 8086 reset vector: ${JSON.stringify(event)}`);
    }
    if (panelState !== 'empty') {
        const kind = panelState === 'none' || panelState === null ? 'no collector' : `${panelState} refusal rows`;
        throw new Error(`timerdemo media did not reach an empty debugger collector: ${kind}`);
    }
    return true;
}

export function require8086OnBoard (circuit) {
    const kinds = new Set(['i8086', '8086', 'i8088', '8088']);
    if (!(circuit?.parts || []).some(part => kinds.has(part.kind))) {
        throw new Error('no 8086 on the board: Machine Loader cannot render');
    }
    return true;
}

async function serveBuild () {
    if (!existsSync(join(build, 'index.html'))) throw new Error(`Build first: ${build}/index.html is missing`);
    const server = createServer(async (req, res) => {
        try {
            let requestPath = decodeURIComponent(req.url.split('?')[0]);
            if (requestPath.endsWith('/')) requestPath += 'index.html';
            const file = join(build, normalize(requestPath));
            if (!file.startsWith(build)) throw new Error('path escaped build');
            const body = await readFile(file);
            res.writeHead(200, {'content-type': mime[extname(file)] || 'application/octet-stream'});
            res.end(body);
        } catch {
            if (!res.headersSent) res.writeHead(404);
            res.end('not found');
        }
    });
    const first = Number(process.env.BW_PORT || 8198);
    for (let port = first; port < first + 20; port++) {
        const listening = await new Promise((done, fail) => {
            const onError = error => error.code === 'EADDRINUSE' ? done(false) : fail(error);
            server.once('error', onError);
            server.listen(port, () => { server.removeListener('error', onError); done(true); });
        });
        if (listening) return {server, url: `http://localhost:${port}/`};
    }
    throw new Error('no free browser-proof port');
}

async function open8086Machine (page, url) {
    await page.addInitScript(() => {
        localStorage.clear();
        sessionStorage.clear();
        localStorage.setItem('bw-starter-v1-complete', '1');
        localStorage.setItem('bw-right-pane-hidden', '0');
        localStorage.setItem('bw-debug-dock', 'right');
        window.__p6aMediaEvents = [];
        window.addEventListener('bw-machine-media-load', event => {
            const detail = event.detail || {};
            window.__p6aMediaEvents.push({
                slotId: detail.slotId,
                kind: detail.kind,
                profile: detail.profile,
                name: detail.name,
                byteLength: detail.bytes && detail.bytes.length,
                romAt: detail.romAt
            });
        });
    });
    await page.goto(url, {waitUntil: 'domcontentloaded', timeout: 90000});
    await page.getByRole('tab', {name: /Circuit/}).click();
    await page.getByText('File', {exact: true}).click();
    const chooserPromise = page.waitForEvent('filechooser', {timeout: 30000});
    await page.getByText(/Open circuit/, {exact: false}).click();
    await (await chooserPromise).setFiles(fixture);
    // The Machine Loader sits in the instruments panel, which starts collapsed.
    await page.getByRole('button', {name: 'Expand instruments panel'}).click({timeout: 30000});
    await page.waitForFunction(() =>
        document.querySelector('[data-build-machine]') && !window.__bwMachineExtracted,
    null, {timeout: 30000});
    await selectRightPaneView(page, 'Debugger');
    const panel = debuggerPanel(page);
    const beforeBuild = await page.evaluate(() => window.__bwMachineExtracted ? 'bench' : 'no-bench');
    if (beforeBuild !== 'no-bench') throw new Error(`expected no bench before Build Machine, got ${beforeBuild}`);
    const loader = page.locator('[data-build-machine]');
    await loader.getByRole('button', {name: /Build Machine/}).click();
    await page.waitForFunction(() => window.__bwMachineExtracted?.kind === 'i8086', null, {timeout: 30000});
    const presets = loader.locator('details').filter({has: page.getByText('Presets and files', {exact: true})});
    if (!(await presets.evaluate(element => element.open))) {
        await presets.getByText('Presets and files', {exact: true}).click();
    }
    await loader.getByTestId('bw-machine-preset-timerdemo').waitFor({timeout: 30000});
    await panel.and(page.locator('[data-debug-chip-refusal-state="none"]')).waitFor({timeout: 30000});
    const beforeMedia = await panel.getAttribute('data-debug-chip-refusal-state');
    return {beforeBuild, beforeMedia};
}

async function driveTimerdemo (browser, url, {missing = false} = {}) {
    // A new context keeps the mutation independent of the successful page's
    // HTTP cache. Blocking service workers is required for the 404 route to be
    // the request owner; Playwright page routes cannot intercept a request a
    // service worker answers first.
    const context = await browser.newContext({viewport: {width: 1600, height: 1100}, locale: 'en-US', serviceWorkers: 'block'});
    const page = await context.newPage();
    const diagnostics = [];
    let mutationIntercepts = 0;
    page.on('pageerror', error => diagnostics.push(`pageerror: ${error.stack || error.message}`));
    page.on('console', message => {
        if (message.type() === 'error') diagnostics.push(`console.error: ${message.text()}`);
    });
    if (missing) {
        await page.route(requestUrl => {
            try { return new URL(requestUrl).pathname.endsWith(`/static/roms/${timerRom}`); }
            catch { return false; }
        }, route => {
            mutationIntercepts++;
            return route.fulfill({status: 404, body: 'missing by P6a mutation'});
        });
    }
    try {
        const states = await open8086Machine(page, url);
        const responsePromise = page.waitForResponse(response =>
            new URL(response.url()).pathname.endsWith(`/static/roms/${timerRom}`), {timeout: 30000});
        await page.getByTestId('bw-machine-preset-timerdemo').click();
        const response = await responsePromise;
        const panel = debuggerPanel(page);
        if (response.status() === 200) {
            await page.locator('[data-bw-stage-dock="controller"]').getByTestId('bw-machine-canvas')
                .waitFor({timeout: 40000});
            await selectRightPaneView(page, 'Debugger');
            await panel.and(page.locator('[data-debug-chip-refusal-state]:not([data-debug-chip-refusal-state="none"])'))
                .waitFor({timeout: 40000});
        } else {
            await page.locator('[data-build-machine] [data-loader-note]')
                .filter({hasText: `✗ ${timerRom}: HTTP 404`}).waitFor({timeout: 15000});
        }
        const event = await page.evaluate(() =>
            window.__p6aMediaEvents?.find(item => item.profile === 'timerdemo') || null);
        const observed = {event, panelState: await panel.getAttribute('data-debug-chip-refusal-state')};
        return {status: response.status(), ...observed, states, diagnostics,
            mutationIntercepts, context, page};
    } catch (error) {
        error.page = page;
        error.diagnostics = diagnostics;
        throw error;
    }
}

async function main () {
    if (!process.env.CI && process.env.BW_ALLOW_LOCAL_BROWSER_PROOF !== '1') {
        throw new Error(
            'This resource-intensive browser proof is CI-only; set BW_ALLOW_LOCAL_BROWSER_PROOF=1 explicitly');
    }
    await mkdir(artifacts, {recursive: true});
    let server;
    let browser;
    let lastPage;
    const receipt = {};
    try {
        let url = process.env.PROOF_URL || process.env.BW_URL;
        if (!url) ({server, url} = await serveBuild());
        const {chromium} = await import('playwright');
        browser = await chromium.launch({headless: true});

        const circuit = JSON.parse(await readFile(fixture, 'utf8'));
        require8086OnBoard(circuit);
        const withoutCpu = structuredClone(circuit);
        withoutCpu.parts = withoutCpu.parts.filter(part =>
            !new Set(['i8086', '8086', 'i8088', '8088']).has(part.kind));
        let noCpuError = null;
        try { require8086OnBoard(withoutCpu); } catch (error) { noCpuError = error; }
        if (!noCpuError || !/no 8086 on the board/.test(noCpuError.message)) {
            throw new Error(`CPU-removal mutation stayed green: ${noCpuError?.message || 'no error'}`);
        }
        receipt.cpuMutation = {red: noCpuError.message};
        console.log(`PASS: mutation fired — ${noCpuError.message}`);

        const green = await driveTimerdemo(browser, url);
        lastPage = green.page;
        requireTimerdemoDelivery(green);
        receipt.green = {
            status: green.status,
            states: {...green.states, afterMedia: green.panelState},
            event: green.event
        };
        console.log(`PASS: timerdemo reached the debugger — ${JSON.stringify(receipt.green)}`);
        await green.page.screenshot({path: join(artifacts, 'timerdemo-loaded.png'), fullPage: true});
        await green.context.close();

        const mutation = await driveTimerdemo(browser, url, {missing: true});
        lastPage = mutation.page;
        let mutationError = null;
        try { requireTimerdemoDelivery(mutation); } catch (error) { mutationError = error; }
        if (!mutationError || !/timerdemo preset fetch failed: HTTP 404/.test(mutationError.message)) {
            throw new Error('missing-ROM mutation did not redden the gate by preset/status: '
                + (mutationError?.message || 'gate stayed green'));
        }
        if (mutation.event !== null) {
            throw new Error(`404 timerdemo dispatched media: ${JSON.stringify(mutation.event)}`);
        }
        if (mutation.panelState !== 'none') {
            throw new Error(`404 timerdemo changed the debugger collector to ${mutation.panelState}`);
        }
        if (mutation.mutationIntercepts !== 1) {
            throw new Error(`timerdemo 404 control intercepted ${mutation.mutationIntercepts} requests, expected 1`);
        }
        receipt.mutation = {status: mutation.status, event: mutation.event,
            intercepts: mutation.mutationIntercepts, red: mutationError.message};
        console.log(`PASS: mutation fired — ${mutationError.message}`);
        await mutation.page.screenshot({path: join(artifacts, 'timerdemo-404.png'), fullPage: true});
        await mutation.context.close();

        await writeFile(join(artifacts, 'receipt.json'), JSON.stringify(receipt, null, 2));
    } catch (error) {
        const failedPage = error.page || lastPage;
        if (failedPage) await failedPage.screenshot({path: join(artifacts, 'failure.png'), fullPage: true}).catch(() => {});
        await writeFile(join(artifacts, 'failure.json'), JSON.stringify({
            error: error.stack || String(error),
            receipt
        }, null, 2)).catch(() => {});
        throw error;
    } finally {
        if (browser) await browser.close();
        if (server) await new Promise(done => server.close(done));
    }
}

const invoked = process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href;
if (invoked) await main();
