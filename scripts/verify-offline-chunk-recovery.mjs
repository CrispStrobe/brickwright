// SPDX-License-Identifier: BSD-3-Clause
// Run against an integrated build. Exercise the shipped inline recovery
// script and service worker in isolation, without loading the entire IDE.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import path from 'node:path';
import {chromium} from 'playwright';

const root = path.resolve(process.argv[2] || 'packages/scratch-gui/build');
const [documentText, worker] = await Promise.all([
    readFile(path.join(root, 'index.html'), 'utf8'),
    readFile(path.join(root, 'sw.js'))
]);
const recovery = [...documentText.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)]
    .find(match => match[1].includes('bw-chunk-recovery'))?.[1];
assert.ok(recovery, 'Build the editor with its inline recovery code');
const server = createServer((req, res) => {
    if (req.url === '/sw.js') return res.writeHead(200, {'Content-Type': 'text/javascript'}).end(worker);
    if (req.url === '/' || req.url.startsWith('/index.html')) {
        return res.writeHead(200, {'Content-Type': 'text/html'}).end(
            '<!doctype html><script>' + recovery + '</script><p>Offline project</p>');
    }
    return res.writeHead(404).end();
});
const close = () => new Promise(resolve => {
    server.close(resolve);
    server.closeAllConnections();
});
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
try {
    await new Promise((resolve, reject) => server.once('error', reject).listen(0, '127.0.0.1', resolve));
    const page = await browser.newPage();
    await page.goto('http://127.0.0.1:' + server.address().port + '/');
    await page.evaluate(async () => {
        await navigator.serviceWorker.register('/sw.js');
        await navigator.serviceWorker.ready;
    });
    await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
    assert.ok((await page.reload()).fromServiceWorker());
    await page.waitForFunction(async () => Boolean(await caches.match(location.href)));
    await close();

    // Leave Chromium's online hint true. Only the missing origin tells
    // the worker it cannot reach a newer deployment.
    assert.ok((await page.reload()).fromServiceWorker());
    assert.equal(await page.evaluate(() => navigator.onLine), true);
    const result = await page.evaluate(async () => {
        const original = window.fetch.bind(window);
        let probe;
        window.fetch = (...args) => {
            const response = original(...args);
            if (String(args[0]).includes('index.html?fresh=')) probe = response;
            return response;
        };
        const recovering = window.__bwRecoverFromStaleBuild('Loading chunk 63868 failed');
        const checked = Boolean(probe);
        if (probe) await probe.catch(() => {});
        window.fetch = original;
        return {recovering, checked, flag: sessionStorage.getItem('bw-chunk-recovery'),
            cached: Boolean(await caches.match(location.href)),
            registered: Boolean(await navigator.serviceWorker.getRegistration())};
    });
    assert.deepEqual(result, {recovering: false, checked: true, flag: null, cached: true, registered: true});
    await page.context().setOffline(true);
    assert.ok((await page.reload()).fromServiceWorker());
    assert.equal(await page.locator('p').textContent(), 'Offline project');
    console.log('PASS Chromium ' + browser.version() + ' · Unreachable origin, missing chunk and second offline reload');
} finally {
    if (server.listening) await close();
    await browser.close();
}
