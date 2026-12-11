#!/usr/bin/env node
/**
 * Acceptance for the debugger dock and the serial console's input line.
 *
 * Two owner-reported gaps, pinned so they cannot come back quietly:
 *
 *  1. Settings → Workspace → Debugger → **Right** rendered a BLANK pane. The
 *     right dock lives inside the designer's own tree, and the only calls that
 *     ever requested the designer chunk while coding were for docks 'top' and
 *     'solo' — so 'right' (and 'off') showed the portal host, empty and white,
 *     over the stage column. Masked whenever the user had opened the Circuit
 *     tab first, which is why it survived earlier probes.
 *  2. The serial console was display-only: BBC BASIC printed its banner and a
 *     '>' prompt with no way to answer it.
 *
 * Checks run against a production build (npm run build:gui). With no PROOF_URL
 * this serves packages/scratch-gui/build itself; with one it drives whatever is
 * already there, which is how the CI gates are wired.
 *   node scripts/verify-debug-dock.mjs
 *   PROOF_URL=http://localhost:8617/ node scripts/verify-debug-dock.mjs
 */
import {createServer} from 'node:http';
import {openCodeActions} from './lib-code-actions.mjs';
import {readFile} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {extname, join, normalize, resolve, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {chromium} from 'playwright';
import {typeIntoEditor} from './lib/type-into-editor.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const build = join(root, 'packages', 'scratch-gui', 'build');
const types = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json', '.wasm': 'application/wasm'};

let server = null;
let url = process.env.PROOF_URL || process.env.BW_URL || null;
if (!url) {
    if (!existsSync(join(build, 'index.html'))) throw new Error('Build first: packages/scratch-gui/build/index.html is missing');
    server = createServer(async (req, res) => {
        try {
            let path = decodeURIComponent(req.url.split('?')[0]);
            if (path.endsWith('/')) path += 'index.html';
            const file = join(build, normalize(path));
            if (!file.startsWith(build)) throw new Error('escape');
            // Read BEFORE the head goes out. Writing 200 and then failing to
            // read leaves the catch unable to send a 404 — writeHead throws
            // once headers are sent, and that throw escapes the handler and
            // kills the gate. A missing asset is one 404 line, not a crash.
            const body = await readFile(file);
            res.writeHead(200, {'content-type': types[extname(file)] || 'application/octet-stream'});
            res.end(body);
        } catch {
            console.log(`404 ${req.url}`);
            if (!res.headersSent) res.writeHead(404);
            res.end('not found');
        }
    });
    // Concurrent sessions run these probes side by side; take the first free
    // port rather than dying on EADDRINUSE and losing the whole run.
    const first = Number(process.env.BW_PORT || 8131);
    let port = null;
    for (let p = first; p < first + 20 && port === null; p++) {
        try {
            await new Promise((done, fail) => {
                server.once('error', fail);
                server.listen(p, () => { server.removeListener('error', fail); done(); });
            });
            port = p;
        } catch (e) { if (e.code !== 'EADDRINUSE') throw e; }
    }
    if (port === null) throw new Error('no free port');
    url = `http://localhost:${port}/`;
}

const failures = [];
const check = (name, ok, detail = '') => {
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}${detail ? ` — ${detail}` : ''}`);
    if (!ok) failures.push(name);
};
const browser = await chromium.launch();

/** Poll instead of sleeping a guessed interval: a CI runner boots a Z80 and a
 *  ROM image a good deal slower than this laptop, and a fixed wait is either
 *  flaky there or wasted here. Returns the last value either way, so a failing
 *  check reports what it actually saw. */
const waitFor = async (read, ok, timeoutMs, stepMs = 500) => {
    const until = Date.now() + timeoutMs;
    let value = await read();
    while (!ok(value) && Date.now() < until) {
        await new Promise(done => setTimeout(done, stepMs));
        value = await read();
    }
    return value;
};

/** What the stage-column portal host is showing right now. */
const hostState = page => page.evaluate(() => {
    const host = document.querySelector('[data-bw-circuit-stage-host]');
    if (!host) return {exists: false};
    const text = host.innerText || '';
    return {
        exists: true,
        shown: getComputedStyle(host).display !== 'none',
        children: host.children.length,
        // The full DebugPanel, not the compact status strip: run control and
        // the speed dial are what "the debugger is here" means.
        // The toolbar is icons (▶ named "Run" by aria-label, Speed a named
        // select), so read the accessible names as well as the text.
        hasDebugger: (/Speed|Tempo/.test(text) || !!host.querySelector('select[aria-label="Speed"], select[aria-label="Tempo"]')) &&
            (/Run|Start/.test(text) || !!host.querySelector('button[aria-label="Run"], button[aria-label="Start"]')),
        // STRUCTURAL identity, not text: the squeezed-designer regression
        // passed the text check because the designer's instruments column
        // contains the panel's words. While coding, a debugger dock must
        // portal the PANEL (data-debugger-solo-pane), and must not be the
        // designer (its toolbar carries the SELECT mode chip).
        soloPane: !!host.querySelector('[data-debugger-solo-pane]'),
        looksLikeDesigner: /SELECT/.test(text),
        noCodeHint: !!host.querySelector('[data-no-code-indicator]'),
        hasSerial: !!host.querySelector('[data-testid="bw-serial-console"]'),
        hasSerialInput: !!host.querySelector('[data-testid="bw-serial-input"]'),
        text: text.slice(0, 120).replace(/\s+/g, ' ')
    };
});

const debugIdentity = page => page.evaluate(() => {
    const host = document.querySelector('[data-bw-debug-host]');
    const panel = host && host.querySelector('[data-debug-panel]');
    if (host && !host.dataset.discoveryIdentity) host.dataset.discoveryIdentity = 'code-entry-host';
    if (panel && !panel.dataset.discoveryIdentity) panel.dataset.discoveryIdentity = 'code-entry-panel';
    return {
        hosts: document.querySelectorAll('[data-bw-debug-host]').length,
        panels: host ? host.querySelectorAll('[data-debug-panel]').length : 0,
        hostIdentity: host && host.dataset.discoveryIdentity,
        panelIdentity: panel && panel.dataset.discoveryIdentity
    };
});

const setDock = (page, value) => page.evaluate(v => {
    // Exactly what Settings → Workspace → Debugger dispatches.
    window.dispatchEvent(new CustomEvent('bw-settings-change', {detail: {key: 'bw-debug-dock', value: v}}));
}, value);

try {
    // ── 1 + 2: mcu-class. The Circuit tab is never opened, which is the
    // condition that used to leave the pane blank. ────────────────────────
    const page = await browser.newPage({viewport: {width: 1600, height: 1000}});
    page.on('dialog', d => d.accept());
    await page.addInitScript(() => {
        localStorage.clear();
        localStorage.setItem('bw-starter-v1-complete', '1');
        sessionStorage.clear();
    });
    await page.goto(url, {waitUntil: 'networkidle', timeout: 90000});
    await page.waitForSelector('[role="tab"]', {timeout: 60000});
    await page.waitForTimeout(4000);

    // A displayed-but-empty host is an opaque white box over the stage.
    const fresh = await hostState(page);
    check('fresh load: the stage column is never a blank white overlay',
        !fresh.exists || !fresh.shown || fresh.children > 0,
        `shown=${fresh.shown} children=${fresh.children}`);

    // THE OWNER'S CASE (2026-08-17): a fresh project — no pins, no machine —
    // dock 'right' while coding. This must be the debugger shell saying WHY
    // it is empty, never a squeezed designer and never a blank strip.
    await page.locator('[role="tab"]', {hasText: 'Code'}).first().click();
    await openCodeActions(page);
    const codeEntry = page.getByTestId('bw-code-actions-menu').getByTestId('bw-open-circuit-debugger-menu');
    check('Code actions has one debugger entry point', await codeEntry.count() === 1);
    await codeEntry.click();
    // The solo pane mounts before its panel paints: wait for content, not the shell.
    const freshRight = await waitFor(() => hostState(page), s => s.soloPane && (s.noCodeHint || s.hasDebugger), 15000);
    check('Code entry reopens the hidden right pane',
        await page.evaluate(() => localStorage.getItem('bw-right-pane-hidden')) === '0');
    check('Code entry selects the existing right-docked debugger',
        await page.evaluate(() => localStorage.getItem('bw-debug-dock')) === 'right' &&
        await page.evaluate(() => localStorage.getItem('bw-stage-circuit')) === '1');
    check('no-pins Code entry portals the panel shell, not the designer',
        freshRight.soloPane && !freshRight.looksLikeDesigner,
        `soloPane=${freshRight.soloPane} designer=${freshRight.looksLikeDesigner} text="${freshRight.text}"`);
    check('no-pins coding: the shell says why it is empty', freshRight.noCodeHint || freshRight.hasDebugger,
        `noCodeHint=${freshRight.noCodeHint} hasDebugger=${freshRight.hasDebugger}`);
    await setDock(page, 'top');
    await typeIntoEditor(page, 'DEVICE STC12C5A60S2\nCLOCK 11059200\nPIN led1 = P1.0 OUTPUT ACTIVE LOW\n\nWHEN flag clicked:\n  FOREVER:\n    toggle led1\n    wait 0.15 seconds\n');
    await page.getByRole('button', {name: /To blocks|Zu Blöcken/i}).first().click({force: true});
    await page.waitForTimeout(1500);
    const liveControlWaits = await page.evaluate(() => {
        const store = window.__brickwrightStore;
        const vm = store?.getState?.()?.scratchGui?.vm;
        if (!vm?.toJSON) return null;
        const project = JSON.parse(vm.toJSON());
        return project.targets.reduce((count, target) => count + Object.values(target.blocks || {})
            .filter(block => block.opcode === 'control_wait').length, 0);
    });
    check('To blocks preserves the authored wait in the live VM', liveControlWaits === 1,
        `control_wait count=${liveControlWaits}`);
    await page.locator('[role="tab"]', {hasText: 'Blocks'}).first().click();
    await page.waitForTimeout(2500);

    await setDock(page, 'right');
    const mcuRight = await waitFor(() => hostState(page), s => s.hasDebugger, 20000);
    check('mcu bench: dock "right" renders the full debugger', mcuRight.hasDebugger,
        `children=${mcuRight.children} text="${mcuRight.text}"`);
    check('mcu bench: while coding, dock "right" is the PANEL, not a squeezed designer',
        mcuRight.soloPane && !mcuRight.looksLikeDesigner,
        `soloPane=${mcuRight.soloPane} designer=${mcuRight.looksLikeDesigner}`);
    const compileEvidence = [];
    let compileRequest = null;
    page.on('request', request => {
        if (!request.url().endsWith('/compile') || request.method() !== 'POST') return;
        const body = request.postDataJSON();
        const code = String(body?.code || '');
        const yieldLines = code.split('\n').filter(line => line.includes('@bw yield '));
        compileRequest = {url: request.url(), body};
        compileEvidence.push({
            request: {
                codeSha256: createHash('sha256').update(code).digest('hex'),
                codeBytes: Buffer.byteLength(code),
                taskStorageLines: code.split('\n')
                    .filter(line => /bw_task0_(?:state|until)/.test(line))
                    .slice(0, 16).map(line => line.trim().slice(0, 300)),
                yieldCount: yieldLines.length,
                yieldKinds: yieldLines.slice(0, 16)
                    .map(line => line.trim().split(/\s+/).at(-1)),
                target: body?.target || null,
                format: body?.format || null,
                symbols: body?.symbols ?? null,
                options: Array.isArray(body?.options) ? body.options.slice(0, 20) : null
            },
            response: null
        });
    });
    page.on('response', async response => {
        if (!response.url().endsWith('/compile') || response.request().method() !== 'POST') return;
        const row = [...compileEvidence].reverse().find(item => item.response === null);
        if (!row) return;
        let body = null;
        try { body = await response.json(); } catch { /* the status and headers still diagnose it */ }
        const headers = await response.allHeaders();
        row.response = {
            status: response.status(),
            headers: Object.fromEntries(['x-vercel-id', 'x-vercel-cache', 'server', 'date']
                .filter(name => headers[name]).map(name => [name, headers[name]])),
            success: body?.success ?? null,
            symbolsPresent: !!body?.symbols,
            symbolsError: body?.symbols_error || null,
            error: body?.error || null
        };
    });
    await page.locator('[data-debug-panel] [data-debug-run]:visible').click();
    let startWaitError = null;
    try {
        await page.waitForFunction(() => {
            const phase = document.querySelector('[data-debug-panel]')?.dataset.debugPhase;
            return phase === 'running' || phase === 'error';
        }, null, {timeout: 60000});
    } catch (error) {
        startWaitError = error?.message || String(error);
    }
    const startState = await page.evaluate(() => {
        const panel = document.querySelector('[data-debug-panel]');
        return {
            phase: panel?.dataset.debugPhase || null,
            panelTextTail: panel?.innerText?.trim().slice(-4000) || null,
            runDisabled: panel?.querySelector('[data-debug-run]')?.disabled ?? null
        };
    });
    await waitFor(async () => compileEvidence[0]?.response || null, value => value !== null, 5000);
    let serviceComparison = null;
    if (startState.phase !== 'running' && compileRequest) {
        serviceComparison = await page.evaluate(async ({url: compileUrl, body}) => {
            const summarize = async response => {
                let payload = null;
                try { payload = await response.json(); } catch { /* status and headers remain useful */ }
                return {
                    status: response.status,
                    route: response.headers.get('x-vercel-id'),
                    cache: response.headers.get('x-vercel-cache'),
                    success: payload?.success ?? null,
                    symbolsPresent: !!payload?.symbols,
                    symbolsError: payload?.symbols_error || null,
                    error: payload?.error || null,
                    version: payload?.version || null,
                    sdcc: payload?.sdcc || null
                };
            };
            let retry;
            try {
                const response = await fetch(compileUrl, {
                    method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body)
                });
                retry = await summarize(response);
            } catch (error) {
                retry = {fetchError: error?.message || String(error)};
            }
            let health;
            try {
                health = await summarize(await fetch(new URL('/health', compileUrl)));
            } catch (error) {
                health = {fetchError: error?.message || String(error)};
            }
            return {retry, health};
        }, compileRequest);
    }
    check('Code entry builds and reaches the running phase', startState.phase === 'running',
        JSON.stringify({...startState, waitError: startWaitError, compileEvidence, serviceComparison}));
    const identityBefore = await debugIdentity(page);
    check('Code entry has exactly one debugger host and panel',
        identityBefore.hosts === 1 && identityBefore.panels === 1,
        JSON.stringify(identityBefore));

    // Round trip: the other docks still work, and coming back to 'right'
    // (designer now loaded) is the path that always worked.
    await setDock(page, 'top');
    check('mcu bench: dock "top" still renders the debugger',
        (await waitFor(() => hostState(page), s => s.hasDebugger, 15000)).hasDebugger);
    await setDock(page, 'right');
    check('mcu bench: back to "right" holds',
        (await waitFor(() => hostState(page), s => s.hasDebugger, 15000)).hasDebugger);
    const identityAfter = await debugIdentity(page);
    check('dock round trip preserves the one host and panel identity',
        identityAfter.hosts === 1 && identityAfter.panels === 1 &&
        identityAfter.hostIdentity === 'code-entry-host' &&
        identityAfter.panelIdentity === 'code-entry-panel', JSON.stringify(identityAfter));
    check('dock round trip preserves the running debugger session',
        await page.locator('[data-debug-panel]').getAttribute('data-debug-phase') === 'running');
    await page.close();

    // ── 3 + 4: machine-class. Z80 bench, BBC BASIC, dock right, then talk
    // to the machine through the console's input line. ────────────────────
    const bench = await browser.newPage({viewport: {width: 1600, height: 1000}});
    bench.on('dialog', d => d.accept());
    await bench.addInitScript(() => {
        localStorage.clear();
        localStorage.setItem('bw-starter-v1-complete', '1');
        sessionStorage.clear();
    });
    await bench.goto(url, {waitUntil: 'networkidle', timeout: 90000});
    await bench.waitForSelector('[role="tab"]', {timeout: 60000});
    await bench.locator('[role="tab"]', {hasText: 'Circuit'}).first().click();
    // The Circuit catalogue opens from its Examples panel (2f0df808d), not with the tab.
    await bench.getByTestId('bw-circuit-panel-examples').first().click({timeout: 30000});
    await bench.waitForTimeout(2500);
    try {
        await bench.locator('input[placeholder*="earch"], input[type="search"]').first()
            .fill('Z80', {timeout: 4000});
        await bench.waitForTimeout(800);
    } catch { /* the example list may not be searchable in this build */ }
    await bench.locator('text=Z80 Breadboard Computer').first().click();
    await bench.waitForTimeout(600);
    // The example row now opens cui's confirm dialog (device chooser,
    // bbd2fc2) instead of a native confirm — accept it when it appears.
    const okBtn = bench.locator('button:visible', {hasText: /^OK$/}).first();
    await okBtn.waitFor({timeout: 5000});
    await okBtn.click();
    await bench.waitForTimeout(3000);
    // Build Machine lives in the Instruments column, which opens collapsed.
    const expandInstruments = bench.getByRole('button', {name: 'Expand instruments panel'}).first();
    if (await expandInstruments.isVisible()) await expandInstruments.click();
    await bench.locator('button:visible', {hasText: 'Build Machine'}).first().click({timeout: 15000});
    await bench.waitForTimeout(2500);
    await bench.locator('[data-build-machine] button:visible', {hasText: 'BBC BASIC'}).first().click({timeout: 15000});

    const serialText = page => page.evaluate(() => {
        const el = document.querySelector('[data-testid="bw-serial-console"]');
        return el ? el.textContent : '';
    });
    const banner = await waitFor(() => serialText(bench),
        t => /BBC BASIC/.test(t) && t.includes('>'), 45000);
    check('z80 bench: BBC BASIC boots to a prompt', /BBC BASIC/.test(banner) && banner.includes('>'),
        banner.slice(0, 80).replace(/\s+/g, ' '));

    // The dock switch AFTER a boot: the machine's config and program are
    // replayed from the window stash, so the remounted panel comes back with
    // the same machine rather than an empty one.
    await bench.locator('[role="tab"]', {hasText: 'Blocks'}).first().click();
    await bench.waitForTimeout(2500);
    await setDock(bench, 'right');
    // The booted machine's display took the right pane's Controller view; the
    // learner brings the debugger back with the pane's own Debugger view.
    await bench.locator('[class*="toggle-buttons_row"]').getByRole('button', {name: 'Debugger', exact: true}).click();
    const machineRight = await waitFor(() => hostState(bench), s => s.hasDebugger, 45000);
    check('machine bench: dock "right" renders the full debugger', machineRight.hasDebugger,
        `children=${machineRight.children} text="${machineRight.text}"`);
    // The machine's serial terminal is the Controller view's, beside the
    // debugger view in the same pane: switch to it as the learner does.
    await bench.locator('[class*="toggle-buttons_row"]').getByRole('button', {name: 'Controller', exact: true}).click();
    const terminal = await waitFor(() => bench.evaluate(() => {
        const visible = id => [...document.querySelectorAll(`[data-testid="${id}"]`)].some(el => el.offsetParent);
        return {hasSerial: visible('bw-serial-console'), hasSerialInput: visible('bw-serial-input')};
    }), t => t.hasSerial && t.hasSerialInput, 45000);
    check('machine bench: the serial console survives the dock move', terminal.hasSerial);
    check('machine bench: the console offers an input line', terminal.hasSerialInput);

    // Talk to it. BBC BASIC echoes, so the line itself coming back is the
    // proof the bytes arrived; '4' is the proof it ran them.
    //
    // The dock move remounted the panel, which reboots the machine from the
    // stashed config + image — so the console starts over, and the baseline
    // for "what the machine said in reply" is what is on screen NOW, not the
    // banner captured before the move.
    const beforeTyping = await waitFor(() => serialText(bench),
        t => /BBC BASIC/.test(t) && t.includes('>'), 45000);
    const input = bench.locator('[data-testid="bw-serial-input"]:visible').first();
    await input.click();
    await input.fill('PRINT 2+2');
    await input.press('Enter');
    const after = await waitFor(() => serialText(bench),
        t => /(^|\n)\s*4\s*(\n|$)/.test(t.slice(beforeTyping.length)), 25000);
    const tail = after.slice(beforeTyping.length);
    check('serial input: BBC BASIC echoes the typed line', /PRINT\s*2\+2/.test(tail),
        tail.slice(0, 80).replace(/\s+/g, ' '));
    check('serial input: PRINT 2+2 answers 4', /(^|\n)\s*4\s*(\n|$)/.test(tail),
        tail.slice(0, 120).replace(/\s+/g, ' '));
    await bench.close();
} finally {
    await browser.close();
    if (server) server.close();
}

if (failures.length) {
    console.error(`\n${failures.length} check(s) failed: ${failures.join(', ')}`);
    process.exit(1);
}
console.log('\nOK — the debugger docks everywhere it is asked to, and the console talks back.');
