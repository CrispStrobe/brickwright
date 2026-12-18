// EX-03: real-browser acceptance for the live Controller audio/status widgets.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { chromium } from 'playwright';
import { existsSync } from 'node:fs';
import path from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const packageGui = path.join(root, 'packages', 'scratch-gui');

// The overlay carries only changed files; fall back to the packaged GUI when
// an overlay-relative import names a file that only exists upstream.
const isBare = source => !/^(\.{1,2}\/|\/|[a-zA-Z]:[\\/]|file:|node:|data:|#|\0)/.test(source);
const overlayFallback = {
    name: 'bw-overlay-fallback',
    async resolveId(source, importer) {
        if (isBare(source)) {
            // Match the GUI's dependency scope (React 16 and friends) rather than
            // whatever happens to sit in the root node_modules.
            return await this.resolve(source, path.join(packageGui, 'src', 'index.js'), { skipSelf: true });
        }
        if (!importer || !source.startsWith('.') || !importer.startsWith(path.join(root, 'overlay'))) return null;
        const resolved = path.resolve(path.dirname(importer), source);
        if (existsSync(resolved)) return null;
        const relative = path.relative(path.join(root, 'overlay', 'scratch-gui'), resolved);
        if (relative.startsWith('..')) return null;
        const candidate = path.join(packageGui, relative);
        return existsSync(candidate) ? candidate : null;
    },
};
// Styles are cosmetic for this acceptance test; webpack imports plain .css as
// a class-name map, so hand Vite the same default export instead of raw CSS.
const cssAsClassMap = {
    name: 'bw-css-class-map',
    enforce: 'pre',
    async resolveId(source, importer) {
        if (!source.endsWith('.css') || source.includes('?')) return null;
        const resolved = await this.resolve(source, importer, { skipSelf: true });
        return resolved ? '\0bw-css:' + resolved.id + '.bwcss' : null;
    },
    load(id) {
        if (!id.startsWith('\0bw-css:')) return null;
        return 'export default new Proxy({}, {get: (_, key) => typeof key === "string" ? key : ""});';
    },
};

test('live Controller audio/status widgets update in a real browser and render German chrome', async () => {
    const server = await createServer({
        root,
        plugins: [overlayFallback, cssAsClassMap],
        esbuild: { jsx: 'automatic' },
        logLevel: 'silent',
        server: { host: '127.0.0.1', port: 0, watch: null },
    });
    await server.listen();
    const address = server.httpServer.address();
    const origin = `http://127.0.0.1:${address.port}`;
    const browser = await chromium.launch();
    try {
        const page = await browser.newPage({ viewport: { width: 800, height: 600 } });
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        await page.goto(`${origin}/test/controller-widgets.html`, { waitUntil: 'networkidle' });
        await page.waitForFunction(() => window.__controllerReady === true, { timeout: 15000 });
        await page.waitForSelector('[data-testid="bw-ctl-audio-AY Audio"]', { timeout: 10000 });
        assert.deepEqual(errors, []);

        const audio = page.locator('[data-testid="bw-ctl-audio-AY Audio"]');
        assert.match(await audio.textContent(), /AY-3-8912.*machine audio/);
        assert.match(await audio.textContent(), /A\s*0 Hz\s*OFF/);

        await page.evaluate(() => {
            window.__panel.setAudioState('AY Audio', {
                voices: [
                    { hz: 440, on: true, vol: 15 },
                    { hz: 220, on: false, vol: 0 },
                    { hz: 110, on: false, vol: 0 }
                ],
                viaB: 0x10,
                registers: [71, 0, 0, 0, 0, 0, 0, 62, 15, 0, 0, 0, 0, 0, 0, 0]
            });
            window.__panel.setStatusState('Machine Status', {
                title: 'Z80 bench',
                lines: ['CRTC 40×25 · 8px', 'frame 7 · cursor 0 · start 0', 'cells: A K', 'PS/2 byte: $32']
            });
            window.__panel.setStatusState('VIA Status', {
                title: 'VIA keys / port B',
                lines: ['VIA A keys = $FE · DDR A = $00', 'VIA B = $10 · DDR B = $FF']
            });
        });

        await page.waitForFunction(() => {
            const a = document.querySelector('[data-testid="bw-ctl-audio-AY Audio"]');
            const s = document.querySelector('[data-testid="bw-ctl-status-Machine Status"]');
            const v = document.querySelector('[data-testid="bw-ctl-status-VIA Status"]');
            return a?.textContent?.includes('440') && a?.textContent?.includes('VIA B = $10') &&
                a?.textContent?.includes('R0 47') && s?.textContent?.includes('CRTC 40×25') &&
                s?.textContent?.includes('PS/2 byte: $32') && v?.textContent?.includes('VIA A keys = $FE');
        }, { timeout: 5000 });
        const audioText = await audio.textContent();
        assert.match(audioText, /440 Hz.*ON.*vol 15/);
        assert.match(audioText, /VIA B = \$10/);
        assert.match(audioText, /R0 47 R1 00 R2 00 R3 00 R4 00 R5 00 R6 00/);
        assert.match(audioText, /R7 3E R8 0F/);
        const status = await page.locator('[data-testid="bw-ctl-status-Machine Status"]').textContent();
        assert.match(status, /frames* 7/);
        assert.match(status, /cells: A K/);
        const via = await page.locator('[data-testid="bw-ctl-status-VIA Status"]').textContent();
        assert.match(via, /VIA B = \$10/);
        assert.deepEqual(errors, [], 'no page errors while updating live widgets');
        await page.close();

        const de = await browser.newPage({ viewport: { width: 800, height: 600 }, locale: 'de-DE' });
        await de.goto(`${origin}/test/controller-widgets.html?lang=de`, { waitUntil: 'networkidle' });
        await de.waitForFunction(() => window.__controllerReady === true, { timeout: 15000 });
        await de.waitForSelector('[data-testid="bw-ctl-audio-AY Audio"]', { timeout: 10000 });
        const deErrors = [];
        de.on('pageerror', error => deErrors.push(error.message));
        assert.equal(await de.locator('[data-testid="bw-ctl-mode-edit"]').getAttribute('aria-label'), 'Bearbeiten');
        assert.equal(await de.locator('[data-testid="bw-ctl-mode-play"]').getAttribute('aria-label'), 'Spielen');
        await de.locator('[data-testid="bw-ctl-mode-edit"]').click();
        // gate-shapes-allow (EVENT-AS-STATE): the German edit-mode label appearing IS the localisation verdict; an English or missing label times out and throws.
        await de.getByRole('button', { name: '+ Widget hinzufügen' }).waitFor({ state: 'visible', timeout: 5000 });
        assert.deepEqual(deErrors, []);
        await de.close();
    } finally {
        await browser.close();
        await server.close();
    }
});
