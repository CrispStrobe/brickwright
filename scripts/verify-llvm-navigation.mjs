// SPDX-License-Identifier: BSD-3-Clause
// Install from the reviewed main build or the independently checked public mirror.
// Only the test server sees the alternative inventory. No workspace files change.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {resolve, sep} from 'node:path';
import {parseArgs} from 'node:util';
import {chromium} from 'playwright-core';
import {renderInventoryModule} from './generate-runtime-package-inventory.mjs';
import {navigationPack} from './lib/llvm-navigation-pack.mjs';
import {verifyLlvmNavigation} from './lib/llvm-navigation.mjs';

const {values: {candidate, published}} = parseArgs({options: {candidate: {type: 'string'}, published: {type: 'boolean'}}});
assert.ok((candidate !== undefined) !== Boolean(published), 'pass --candidate DIR or --published');
const record = await navigationPack(candidate);
const app = resolve('overlay/scratch-gui/src/lib');
const server = createServer(async (req, res) => {
    const send = (type, bytes) => res.writeHead(200, {'Content-Type': type, 'Cache-Control': 'no-store'}).end(bytes);
    try {
        const path = new URL(req.url, 'http://127.0.0.1').pathname;
        if (path === '/') return send('text/html', '<title>Brickwright navigation</title><link rel="icon" href="data:,">');
        if (path === '/app/runtime-package-inventory.mjs') {
            return send('text/javascript', renderInventoryModule(JSON.stringify({packages: [record]})));
        }
        if (path.startsWith('/app/') && /\.m?js$/.test(path)) {
            const file = resolve(app, path.slice('/app/'.length));
            if (file.startsWith(app + sep)) return send('text/javascript', await readFile(file));
        }
        const member = decodeURIComponent(path.slice('/pack/'.length));
        if (candidate && path.startsWith('/pack/') && record.files.includes(member)) {
            return send('application/octet-stream', await readFile(resolve(candidate, member)));
        }
        res.writeHead(404).end();
    } catch { res.writeHead(404).end(); }
});
await new Promise((ok, fail) => server.once('error', fail).listen(0, '127.0.0.1', ok));
let browser;
try {
    const host = 'http://127.0.0.1:' + server.address().port;
    if (candidate) record.origin = host + '/pack/';
    browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
    const context = await browser.newContext({serviceWorkers: 'block'});
    const setup = await context.newPage();
    const downloads = new Set();
    context.on('request', req => {
        if (req.url().startsWith(record.origin)) downloads.add(decodeURIComponent(req.url().slice(record.origin.length)));
    });
    await setup.goto(host);
    const installed = await setup.evaluate(async () => {
        const pack = await import('/app/llvm-wasm/llvm-pack.js');
        return pack.installLlvmPack();
    });
    assert.equal(installed.manifestSha256, record.integrity.manifest.sha256);
    assert.equal(installed.version, record.version);
    assert.equal(installed.files, record.files.length - 1);
    assert.equal(installed.storage, 'indexeddb');
    assert.deepEqual(downloads, new Set(record.files));
    const late = [];
    let offline = false;
    context.on('request', req => {
        if (req.url().startsWith(record.origin) || (offline && /^https?:/.test(req.url()))) late.push(req.url());
    });
    await setup.close();
    const page = await context.newPage();
    await page.goto(host);
    // Preload only editor modules. The adapter and Worker must come from IndexedDB.
    await page.evaluate(async () => {
        await Promise.all([import('/app/code-language-service.js'), import('/app/code-language-services/crispllvm-c.js')]);
    });
    await new Promise(ok => server.close(ok));
    offline = true;
    await context.setOffline(true);
    assert.equal(await page.evaluate(() => navigator.onLine), false);
    await verifyLlvmNavigation(page, record);
    assert.deepEqual(late, []);
    console.log(JSON.stringify({source: candidate ? 'main-build' : 'pages-and-release',
        revision: record.integrity.sourceRevision, browser: browser.version(), installed, offlineRequests: late.length}));
} finally {
    await browser?.close();
    if (server.listening) server.close();
}
