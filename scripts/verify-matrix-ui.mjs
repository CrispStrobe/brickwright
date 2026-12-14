#!/usr/bin/env node
// Check the live Code help and every language/device cell of the matrix.
import {createServer} from 'node:http';
import {readFile, writeFile} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {extname, join, normalize, resolve, dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
import {openCodeActions} from './lib-code-actions.mjs';
import {ACK_BASIC_PROFILE, CRISPBASIC_CIRCUIT_PROFILE, codeProfileMatrixMachines, codeProfileLanguages}
    from '../overlay/scratch-gui/src/lib/bw-matrix/code-languages.js';
import {MICROBIT_BASIC_SOURCE_PROFILE, MICROBIT_BASIC_RUN_ACTION, MICROBIT_BASIC_FIRMWARE_ACTION,
    MICROBIT_TFT_RUN_ACTION, MICROBIT_TFT_WIRED_RUN_ACTION}
    from '../overlay/scratch-gui/src/lib/bw-debug/microbit-basic-firmware.js';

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
    await page.waitForFunction(() => document.querySelector('[data-testid=bw-device-select]')?.value === 'pico');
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
    const machineFilter = panel.getByTestId('bw-matrix-machine-filter');
    const languageFilter = panel.getByTestId('bw-matrix-language-filter');
    const statusFilter = panel.getByTestId('bw-matrix-status-filter');
    const search = panel.getByTestId('bw-matrix-search');
    check('matrix focuses search on open', await search.evaluate(node => node === document.activeElement));
    const machines = codeProfileMatrixMachines();
    const languages = codeProfileLanguages.filter(language => language.id !== ACK_BASIC_PROFILE);
    check('matrix opens on the project machine', await machineFilter.inputValue() === 'pico');
    const expectedMachines = ['', ...machines.map(machine => machine.id || 'stage')];
    check('registry machines appear in the matrix', JSON.stringify(await machineFilter.locator('option')
        .evaluateAll(options => options.map(option => option.value))) === JSON.stringify(expectedMachines));
    check('registry languages appear in the matrix', JSON.stringify(await languageFilter.locator('option')
        .evaluateAll(options => options.map(option => option.value))) === JSON.stringify(['', ...languages.map(language => language.id)]));

    await machineFilter.selectOption('stage');
    await languageFilter.selectOption('basic');
    check('ACK BASIC is a profile under BASIC',
        await panel.getByTestId('bw-matrix-cell-basic-stage').locator('[data-profile-id="ack:cpm"]').count() === 1);
    await machineFilter.selectOption('microbit');
    await languageFilter.selectOption('basic');
    const basic = panel.getByTestId('bw-matrix-cell-basic-microbit');
    const boardBasic = await basic.locator('[data-profile-id]').evaluateAll(profiles => profiles.map(profile =>
        [profile.dataset.profileId, profile.dataset.profileKind]));
    check('micro:bit BASIC renders source export, circuit simulation, firmware and TFT runs, and HEX build',
        JSON.stringify(boardBasic) === JSON.stringify([[MICROBIT_BASIC_SOURCE_PROFILE, 'export'],
            [CRISPBASIC_CIRCUIT_PROFILE, 'simulator'], [MICROBIT_BASIC_RUN_ACTION, 'simulator'],
            [MICROBIT_TFT_RUN_ACTION, 'simulator'], [MICROBIT_TFT_WIRED_RUN_ACTION, 'simulator'],
            [MICROBIT_BASIC_FIRMWARE_ACTION, 'build']]), JSON.stringify(boardBasic));
    await languageFilter.selectOption('python');
    const python = panel.getByTestId('bw-matrix-cell-python-microbit');
    check('micro:bit Python is a simulator route',
        await python.locator('[data-profile-id="microbit-simulator"]').getAttribute('data-profile-kind') === 'simulator');
    check('matrix filtering keeps the project machine', await device.inputValue() === 'pico');

    await machineFilter.selectOption('');
    await languageFilter.selectOption('');
    await statusFilter.selectOption('all');
    const expected = machines.flatMap(machine => languages.map(language =>
        `bw-matrix-cell-${language.id}-${machine.id || 'stage'}`));
    const rendered = await panel.locator('[data-testid^="bw-matrix-cell-"]').evaluateAll(rows => rows.map(row => row.dataset.testid));
    check('every registry machine × language pair was rendered', JSON.stringify(rendered) === JSON.stringify(expected),
        `${rendered.length} pairs`);
    const profiles = await panel.locator('[data-testid^="bw-matrix-cell-"]').evaluateAll((rows, keys) =>
        rows.flatMap(row => [...row.querySelectorAll('[data-profile-id]')].map(profile => ({
            ...keys[row.dataset.testid], profile: profile.dataset.profileId, kind: profile.dataset.profileKind,
            available: profile.dataset.profileAvailable === 'true',
            runnable: profile.dataset.profileRunnable !== 'false' &&
                ['browser', 'simulator', 'guest', 'conversion'].includes(profile.dataset.profileKind)
        }))), Object.fromEntries(machines.flatMap(machine => languages.map(language =>
        [`bw-matrix-cell-${language.id}-${machine.id || 'stage'}`, {machine: machine.id || 'stage', language: language.id}]))));
    check('each rendered profile has one machine and language', profiles.every(route => route.machine && route.language));
    check('registry profiles are unique per machine and language',
        new Set(profiles.map(route => JSON.stringify([route.machine, route.language, route.profile]))).size === profiles.length);
    if (process.env.BW_CODE_PROFILE_INVENTORY) {
        const response = await page.request.get(new URL('brickwright-build.json', url).href);
        const build = response.ok() ? await response.json() : null;
        await writeFile(process.env.BW_CODE_PROFILE_INVENTORY, JSON.stringify({build, profiles}, null, 2) + '\n');
    }
    await machineFilter.selectOption('stage');
    await languageFilter.selectOption('basic');
    await statusFilter.selectOption('output');
    await search.fill('Wasm graphics');
    const stageBasic = panel.getByTestId('bw-matrix-cell-basic-stage');
    const wasmFiles = stageBasic.locator('[data-profile-id="crispbasic-wasm-file"]');
    check('search and output filter isolate the Wasm application file',
        (await stageBasic.locator('[data-profile-id]').count()) === 1 &&
        (await wasmFiles.getAttribute('data-profile-runnable')) === 'false');
    const downloading = page.waitForEvent('download');
    await panel.getByTestId('bw-matrix-export').click();
    const download = await downloading;
    const exported = JSON.parse(await readFile(await download.path(), 'utf8'));
    check('download contains the displayed profile and selected filters', exported.schema === 1 &&
        exported.filters.machine === 'stage' && exported.pairs.length === 1 &&
        exported.pairs[0].profiles.length === 1 && exported.pairs[0].profiles[0].id === 'crispbasic-wasm-file');
    await search.fill('definitely no matrix match');
    check('zero results show a useful message and disable download', (await panel.getByTestId('bw-matrix-count').textContent())
        .includes('No matching profiles') && await panel.getByTestId('bw-matrix-export').isDisabled());
    await search.fill('');
    await statusFilter.selectOption('run');
    check('run filter removes application files and keeps in-app profiles',
        (await wasmFiles.count()) === 0 && (await stageBasic.locator('[data-profile-kind="browser"]').count()) > 0);
    const library = page.getByRole('dialog', {name: 'Examples library'});
    await stageBasic.getByTestId('bw-matrix-examples').click();
    await library.getByTestId('bw-catalog-search').fill('ack-basic-ack-in-app-cpm');
    await library.getByTestId('bw-catalog-item').first().waitFor();
    check('the BASIC matrix row also discovers ACK BASIC lessons', (await library.getByTestId('bw-catalog-item').count()) > 0);
    await library.getByRole('button', {name: 'Close', exact: true}).click();
    await library.waitFor({state: 'hidden'});
    await machineFilter.selectOption('microbit');
    await statusFilter.selectOption('profiles');
    await basic.getByTestId('bw-matrix-examples').click();
    await library.waitFor();
    check('matrix opens Examples scoped to the selected pair',
        await library.getByTestId('bw-catalog-machine-filter').inputValue() === 'microbit' &&
        await library.getByTestId('bw-catalog-language-filter').inputValue() === 'basic');
    await library.getByRole('button', {name: 'Close', exact: true}).click();
    await library.waitFor({state: 'hidden'});
    check('opening Examples leaves the editor machine alone', await device.inputValue() === 'pico');
    await panel.getByTestId('bw-matrix-current').click();
    check('follow-current immediately restores the project machine filter', await machineFilter.inputValue() === 'pico');

    await page.getByTestId('bw-editor-maximize').click();
    check('matrix remains visible when the editor is maximized', await panel.isVisible());
    await search.focus();
    await page.keyboard.press('Escape');
    await panel.waitFor({state: 'detached'});
    check('Escape closes the matrix and returns focus to Code actions',
        await page.getByTestId('bw-code-actions-trigger').evaluate(node => node === document.activeElement));
    await toggleMatrix();
    await panel.waitFor();
    check('the matrix can reopen in the maximized editor with the previous language filter',
        await panel.isVisible() && await languageFilter.inputValue() === 'basic');
    await page.getByTestId('bw-editor-maximize').click();
    await toggleMatrix();
    let gone = true;
    await panel.waitFor({state: 'detached', timeout: 5000}).catch(() => { gone = false; });
    check('toggling again removes the panel', gone);
    await device.selectOption('');
    await page.waitForFunction(() => document.querySelector('[data-testid=bw-device-select]')?.value === '');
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
