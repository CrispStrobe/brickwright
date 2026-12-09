#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
// Browser leg of the BASIC example sweep: "CrispBASIC · SDL (Controller)".
// Serves the committed SDL web runtime (overlay/scratch-gui/static/crispbasic-sdl)
// with the isolation headers the Code tab's viewer needs, builds each program's
// page with the viewer's own makeStandaloneSdl(), runs it in the shared
// Chromium, types the sweep's key story, and records status, errors and a
// screenshot. No GUI build is needed.
//
//   node scripts/basic-example-sweep-sdl.mjs <dir-with-.bas> [--out dir] [--only a,b]
import {createServer} from 'node:http';
import {mkdir, readdir, readFile, writeFile} from 'node:fs/promises';
import {basename, extname, join, normalize, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright-core';
import {storyFor} from './lib/basic-example-sweep.mjs';

const args = process.argv.slice(2);
const option = name => { const i = args.indexOf(name); return i < 0 ? null : args.splice(i, 2)[1]; };
const out = resolve(option('--out') || '.basic-example-sweep-sdl');
const only = option('--only')?.split(',');
const dir = resolve(args[0] || '.');
const STATIC = fileURLToPath(new URL('../overlay/scratch-gui/static/', import.meta.url));
const TYPES = {'.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.json': 'application/json',
    '.wasm': 'application/wasm'};

const server = createServer(async (request, response) => {
    const headers = {'Cross-Origin-Opener-Policy': 'same-origin', 'Cross-Origin-Embedder-Policy': 'require-corp',
        'Cross-Origin-Resource-Policy': 'same-origin'};
    const path = decodeURIComponent(new URL(request.url, 'http://x').pathname);
    if (path === '/sweep.html') {
        response.writeHead(200, {...headers, 'Content-Type': 'text/html'});
        response.end('<!doctype html><meta charset="utf-8"><title>sweep</title><body style="margin:0"></body>');
        return;
    }
    const file = normalize(join(STATIC, path.replace(/^\/static\//, '')));
    if (!path.startsWith('/static/') || !file.startsWith(STATIC)) { response.writeHead(404, headers); response.end(); return; }
    try {
        const body = await readFile(file);
        response.writeHead(200, {...headers, 'Content-Type': TYPES[extname(file)] || 'application/octet-stream'});
        response.end(body);
    } catch {
        response.writeHead(404, headers); response.end();
    }
});
await new Promise(done => server.listen(0, '127.0.0.1', done));
const origin = `http://127.0.0.1:${server.address().port}`;
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;
if (!executablePath) throw new Error('Set PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH to the shared Chromium.');
const browser = await chromium.launch({executablePath, args: ['--autoplay-policy=no-user-gesture-required']});
await mkdir(out, {recursive: true});
const results = {};
try {
    for (const file of (await readdir(dir)).filter(name => name.endsWith('.bas')).sort()) {
        const id = basename(file, '.bas');
        if (only && !only.includes(id)) continue;
        const source = await readFile(join(dir, file), 'latin1');
        const page = await browser.newPage({viewport: {width: 1000, height: 900}});
        const consoleErrors = [];
        page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text().slice(0, 200)); });
        page.on('response', response => { if (response.status() >= 400) consoleErrors.push(`HTTP ${response.status()} ${response.url()}`); });
        page.on('pageerror', error => consoleErrors.push(String(error).slice(0, 200)));
        let result;
        try {
            await page.goto(`${origin}/sweep.html`);
            await page.evaluate(async program => {
                const {makeStandaloneSdl} = await import('/static/crispbasic-sdl/program.mjs');
                const html = await makeStandaloneSdl(program, 'sweep');
                const frame = document.createElement('iframe');
                frame.style.cssText = 'width:1000px;height:900px;border:0';
                frame.srcdoc = html;
                await new Promise(done => { frame.onload = done; document.body.append(frame); });
                frame.contentWindow.crispbasicSDL.run({capture: true});
            }, source);
            const frame = page.frames().find(candidate => candidate !== page.mainFrame());
            const state = () => frame.evaluate(() => ({status: crispbasicSDL.status, errors: crispbasicSDL.errors,
                exitCode: crispbasicSDL.exitCode}));
            await page.waitForTimeout(2500);
            let fed = 0;
            for (const chunk of storyFor(id)) {
                if (!['running', 'starting'].includes((await state()).status)) break;
                await frame.evaluate(text => crispbasicSDL.writeInput(text), chunk).catch(() => {});
                fed++;
                await page.waitForTimeout(chunk === 'q' || chunk === 'Q' ? 300 : 900);
                if (fed === 2) await frame.locator('canvas').screenshot({path: join(out, `${id}.png`)}).catch(() => {});
            }
            for (let wait = 0; wait < 20 && ['running', 'starting'].includes((await state()).status); wait++) {
                await page.waitForTimeout(250);
            }
            const final = await state();
            const output = await frame.evaluate(() => Array.from(crispbasicSDL.output.slice(-4000),
                value => value >= 32 && value < 127 ? String.fromCharCode(value) : value === 10 ? '\n' : '').join(''));
            // errors also collects runtime warnings; they matter only when the run failed.
            const error = /^(.+? at line \d+)$/m.exec(output)?.[1] ||
                (final.status === 'failed' ? final.errors.join(' / ') : null);
            result = {status: final.status === 'completed' ? (error ? 'error' : fed >= storyFor(id).length ? 'ok' : 'ok-early') :
                final.status === 'running' ? 'no exit (timeout)' : final.status,
            exitCode: final.exitCode, error, keysFed: fed, console: consoleErrors.slice(0, 5),
            output: output.replace(/\n{2,}/g, '\n').trim().slice(-300)};
        } catch (error) {
            result = {status: 'crash', error: String(error).slice(0, 300), console: consoleErrors.slice(0, 5)};
        }
        await page.close();
        results[id] = result;
        process.stderr.write(`${id}: ${result.status}${result.error ? ` — ${result.error.slice(0, 140)}` : ''}\n`);
    }
} finally {
    await browser.close();
    server.close();
}
await writeFile(join(out, 'results.json'), `${JSON.stringify(results, null, 2)}\n`);
