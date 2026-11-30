#!/usr/bin/env node
// Check the live Code help and every language/device cell of the matrix.
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {extname, join, normalize, resolve, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
import {openCodeActions} from './lib-code-actions.mjs';
import {DEVICES, LANGUAGES, cell, explain, summarize}
    from '../overlay/scratch-gui/src/lib/bw-matrix/capabilities.js';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const build = join(root, 'packages', 'scratch-gui', 'build');
const types = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml',
    '.png': 'image/png', '.json': 'application/json', '.wasm': 'application/wasm'};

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
            const body = await readFile(file);
            res.writeHead(200, {'content-type': types[extname(file)] || 'application/octet-stream'});
            res.end(body);
        } catch {
            if (!res.headersSent) res.writeHead(404);
            res.end();
        }
    });
    let port = null;
    for (let p = 8640; p < 8660 && port === null; p++) {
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

const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
try {
    const page = await browser.newPage({viewport: {width: 1600, height: 1000}});
    page.on('dialog', d => d.accept());
    const pageErrors = [];
    page.on('pageerror', e => pageErrors.push(String(e && e.message || e)));
    await page.addInitScript(() => {
        localStorage.clear();
        localStorage.setItem('bw-starter-v1-complete', '1');
        sessionStorage.clear();
    });
    await page.goto(url, {waitUntil: 'domcontentloaded', timeout: 90000});
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    const device = page.getByTestId('bw-device-select');
    await device.waitFor({state: 'visible', timeout: 60000});

    const info = page.getByTestId('bw-code-info');
    const capabilities = page.getByTestId('bw-code-device-capabilities');
    const popover = page.getByTestId('bw-code-info-popover');
    await info.click();
    check('Code help does not invent a device', (await capabilities.count()) === 0);
    await info.click();
    await device.selectOption('pico');
    check('capabilities are not exposed in a second toolbar button', (await page.getByTestId('bw-matrix-badge').count()) === 0);
    check('Code help stays closed until asked', (await popover.count()) === 0);
    await info.click();
    const capabilityText = (await capabilities.textContent()) || '';
    check('Code help shows the device summary and sentence',
        /lowered via/.test(capabilityText) && /Pseudocode on Raspberry Pi Pico:/.test(capabilityText), capabilityText);
    await info.click();
    await popover.waitFor({state: 'detached', timeout: 5000});

    const toggleMatrix = async () => {
        await openCodeActions(page);
        await page.getByTestId('bw-matrix-toggle-menu').click();
    };
    await toggleMatrix();
    const panel = page.getByTestId('bw-matrix-panel');
    await panel.waitFor({state: 'visible', timeout: 15000});
    const pickerDeviceSet = [...new Set(await device.locator('option').evaluateAll(options =>
        options.filter(option => option.value && !option.hasAttribute('data-machine-launch'))
            .map(option => option.value)))].sort();
    const panelDeviceSet = [...new Set(((await panel.getAttribute('data-device-ids')) || '')
        .split(' ').filter(Boolean))].sort();
    check('picker and panel expose the same device set',
        JSON.stringify(pickerDeviceSet) === JSON.stringify(panelDeviceSet));
    const programmable = DEVICES.filter(chip => chip.programmable !== false);
    const seen = new Set();
    for (const chip of programmable) {
        if (!await panel.getByTestId(`bw-matrix-cell-${LANGUAGES[0].id}-${chip.id}`).count()) {
            const choice = device.locator(`option[value="${chip.id}"]`);
            if (await choice.evaluate(option => option.disabled)) await device.selectOption('__all_machines__');
            await device.selectOption(chip.id);
        }
        const expected = LANGUAGES.map(language => ({
            id: `bw-matrix-cell-${language.id}-${chip.id}`,
            kind: cell(language.id, chip.id)?.kind || 'none',
            title: explain(language.id, chip.id, 'en'),
            label: summarize(language.id, chip.id, 'en')
        }));
        await panel.getByTestId(expected[0].id).waitFor({state: 'attached', timeout: 15000});
        const observed = await panel.evaluate((host, rows) => rows.map(({id}) => {
            const entry = host.querySelector(`[data-testid="${id}"]`);
            return {id, kind: entry?.dataset.kind, title: entry?.title, label: entry?.textContent};
        }), expected);
        check(`every language cell matches the matrix for ${chip.id}`,
            JSON.stringify(observed) === JSON.stringify(expected));
        observed.filter(entry => entry.kind).forEach(entry => seen.add(entry.id));
    }
    check('every programmable device × language cell was rendered', seen.size === programmable.length * LANGUAGES.length,
        `${seen.size} cells`);

    await toggleMatrix();
    let gone = true;
    await panel.waitFor({state: 'detached', timeout: 5000}).catch(() => { gone = false; });
    check('toggling again removes the panel', gone);
    await device.selectOption('');
    await info.click();
    await popover.waitFor();
    check('clearing the device removes its capabilities from Code help', (await capabilities.count()) === 0);

    check('no page errors', pageErrors.length === 0, pageErrors.join(' | ').slice(0, 200));
} finally {
    await browser.close();
    if (server) server.close();
}
if (failures.length) {
    console.log(`\n${failures.length} check(s) failed: ${failures.join(', ')}`);
    process.exit(1);
}
console.log('\nverify-matrix-ui: all checks passed');
