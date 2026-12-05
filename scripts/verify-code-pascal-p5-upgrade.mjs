// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile, readdir} from 'node:fs/promises';
import {createServer} from 'node:http';
import path from 'node:path';
import {chromium} from 'playwright';
import {selectCodeLanguage} from './lib-code-actions.mjs';
import {typeIntoEditor} from './lib/type-into-editor.mjs';

const builds = process.argv.slice(2).map(dir => path.resolve(dir));
assert.equal(builds.length, 2, 'Pass the previous and next assembled Brickwright build directories.');
const ids = await Promise.all(builds.map(async (dir, index) => {
    const entries = await readdir(path.join(dir, 'static/pascal-p5'));
    if (index === 0 && entries.includes('worker.mjs')) return '';
    assert.equal(entries.length, 1, 'A fingerprinted build emits exactly one P5 package.');
    const [id] = entries;
    assert.match(id, /^[0-9a-f]{64}$/);
    return id;
}));
assert.notEqual(ids[0], ids[1], 'The two sites must contain different P5 packages.');
const asset = (id, file) => `/static/pascal-p5/${id ? id + '/' : ''}${file}`;
let site = builds[0];
const types = {'.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript',
    '.json': 'application/json', '.wasm': 'application/wasm', '.css': 'text/css', '.svg': 'image/svg+xml'};
// Keep one origin and replace its entire deployment. Disabling the HTTP cache
// leaves the production service worker in control of the warmed editor's bytes.
const server = createServer(async (req, res) => {
    try {
        const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
        const file = path.resolve(site, '.' + (pathname === '/' ? '/index.html' : pathname));
        if (!file.startsWith(site + path.sep)) return res.writeHead(404).end();
        const bytes = await readFile(file);
        res.writeHead(200, {'Content-Type': types[path.extname(file)] || 'application/octet-stream',
            'Cache-Control': 'no-store'}).end(bytes);
    } catch (error) {
        res.writeHead(error.code === 'ENOENT' || error.code === 'EISDIR' ? 404 : 400).end();
    }
});
await new Promise((resolve, reject) => server.once('error', reject).listen(0, '127.0.0.1', resolve));
const origin = `http://127.0.0.1:${server.address().port}/`;
const compilerRequests = [];
let browser;

async function openEditor (page) {
    await page.goto(origin);
    await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    await selectCodeLanguage(page, 'Pascal');
    await page.getByTestId('bw-pascal-engine').selectOption('pascal-p5');
}

async function freshEditor () {
    const page = await browser.newPage({locale: 'en-US', viewport: {width: 1650, height: 1050}});
    page.setDefaultTimeout(60000);
    await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
    page.on('dialog', dialog => dialog.accept());
    page.context().on('request', req => {
        if (req.method() === 'POST' && /\/compile\/?$/.test(new URL(req.url()).pathname)) {
            compilerRequests.push(req.url());
        }
    });
    await openEditor(page);
    return page;
}

async function run (page, number, id) {
    const workers = [];
    const observe = worker => {
        const pathname = new URL(worker.url()).pathname;
        if (pathname.endsWith('/em-worker.mjs')) workers.push(pathname);
    };
    page.on('worker', observe);
    try {
        await typeIntoEditor(page, `program edit(output); begin writeln(${number}:1) end.`);
        await page.getByTestId('bw-pascal-p5-run').click();
        const out = page.locator('[data-bw-stage-dock=controller]').getByTestId('bw-controller-wasm-console');
        await out.filter({hasText: new RegExp(`^\\s*${number}\\s*$`)}).waitFor();
        await page.getByTestId('bw-code-stop').waitFor({state: 'detached'});
        const worker = asset(id, 'ack/em-worker.mjs');
        assert.deepEqual(workers, [worker, worker], 'compiler and interpreter both use the editor’s package');
    } finally {
        page.off('worker', observe);
    }
}

try {
    browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
    const warmed = await freshEditor();
    await run(warmed, 42, ids[0]);
    site = builds[1];
    const previous = await fetch(new URL(asset(ids[0], 'worker.mjs'), origin));
    assert.equal(previous.status, 404, 'the new origin no longer serves the previous runtime');
    await warmed.context().setOffline(true);
    await run(warmed, 48, ids[0]);
    await warmed.context().setOffline(false);
    await run(warmed, 49, ids[0]);
    await openEditor(warmed);
    await run(warmed, 50, ids[1]);
    const fresh = await freshEditor();
    await run(fresh, 51, ids[1]);
    await fresh.context().setOffline(true);
    await run(fresh, 52, ids[1]);
    assert.deepEqual(compilerRequests, []);
    console.log(JSON.stringify({chromium: browser.version(), previous: ids[0] || 'flat', next: ids[1],
        warmed: [42, 48, 49], afterNavigation: 50, fresh: [51, 52], compilerRequests: 0}));
} finally {
    await browser?.close();
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
}
