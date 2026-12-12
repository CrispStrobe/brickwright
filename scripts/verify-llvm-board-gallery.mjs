// SPDX-License-Identifier: BSD-3-Clause
// Pass the URL of a packaged Brickwright build. This installs the two pinned
// packs in a temporary Chromium profile and boots the pinned MikeOS floppy.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {openCodeActions, selectCodeLanguage} from './lib-code-actions.mjs';
import {examplesForCode} from '../overlay/scratch-gui/src/lib/code-example-library.js';

const url = process.argv[2];
assert.ok(url, 'Pass a packaged Brickwright URL.');
const results = {
    'tile-floor': 42, 'after-shopping': 33, 'share-equally': 12, 'square-border': 36,
    'distance-walk': 39, 'average-three': 24, 'largest-reading': 54, 'running-total': 15,
    'grow-by-doubling': 32, 'extra-boxes': 5, 'swap-readings': 25, 'map-scale': 60
};
const routes = [
    ['', 'stm32', 'serial'], ['arduino-uno', 'avr', 'serial'], ['arduino-nano', 'avr', 'serial'],
    ['atmega328p', 'avr', 'serial'], ['eater6502', 'mos', 'serial'],
    ['', 'wasm', 'return'], ['', 'cxx', 'console'], ['', 'libcxx', 'console'], ['i80386', 'mikeos', 'vga']
];

const browser = await chromium.launch({headless: true, executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
const page = await browser.newPage({viewport: {width: 2000, height: 1100}, locale: 'en-US', serviceWorkers: 'block'});
page.setDefaultTimeout(45000);
page.on('dialog', dialog => dialog.accept());
await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
const machineSelect = page.getByTestId('bw-device-select');
const editor = page.locator('.cm-content').first();
const picker = page.getByTestId('bw-code-examples-picker');
const waitForStatus = (text, timeout = 120000) => page.waitForFunction(value =>
    document.querySelector('[data-testid=bw-code-editor]')?.dataset.codeOperationStatus?.includes(value), text, {timeout});

async function selectMachine (machine) {
    if (await machineSelect.inputValue() === machine) return;
    if (await machineSelect.locator(`option[value="${machine}"]`).isDisabled()) {
        await machineSelect.selectOption('__all_machines__');
    }
    await machineSelect.selectOption(machine);
}

async function download (id) {
    const options = page.getByTestId('bw-code-primary-download-options');
    if (await options.locator(`option[value="${id}"]`).count() && await options.isVisible()) {
        await options.selectOption(id);
        await page.getByTestId('bw-code-primary-download').click();
    } else {
        await openCodeActions(page);
        await page.getByTestId(`bw-code-download-menu-${id}`).click();
    }
    await waitForStatus('installed and verified', 600000);
}

async function load (id) {
    const example = examplesForCode.find(item => item.id === id);
    assert.ok(example, id);
    await page.getByTestId('bw-code-examples-trigger').click();
    await picker.getByTestId('bw-catalog-search').fill(id);
    await picker.locator(`[data-testid=bw-catalog-item][title="${id}"]`).click();
    await picker.waitFor({state: 'hidden'});
    await page.waitForFunction(source => document.querySelector('.cm-content')?.cmTile?.root?.view.state.doc.toString() === source,
        example.source);
    assert.equal(await editor.evaluate(node => node.cmTile.root.view.state.doc.toString()), example.source);
}

async function waitForSerial (line) {
    const terminal = page.getByTestId('bw-serial-console').filter({hasText: line}).first();
    const open = page.getByRole('button', {name: 'Controller terminal', exact: true});
    const surface = page.locator('[data-bw-stage-dock=controller]').getByRole('combobox', {name: 'Controller surface'});
    const deadline = Date.now() + 180000;
    while (Date.now() < deadline) {
        if (await terminal.isVisible()) return;
        if (await open.isVisible()) await open.click();
        if (await surface.isVisible() && await surface.inputValue() !== 'widgets') await surface.selectOption('widgets');
        await page.waitForTimeout(500);
    }
    throw new Error(`The Controller terminal never showed ${line}`);
}

try {
    await page.goto(url, {waitUntil: 'domcontentloaded'});
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    await selectCodeLanguage(page, '🔧 C');
    const profile = page.getByTestId('bw-c-profile');
    await profile.selectOption('bw-run-c-llvm');
    await load('c-llvm-wasm-tile-floor');
    await page.getByTestId('bw-run-c-llvm').click();
    await waitForStatus('not installed');
    await download('bw-install-llvm-pack');
    console.log('Installed the pinned CrispLLVM pack');

    for (const [machine, route, output] of routes) {
        if (process.env.BW_GALLERY_ROUTES && !process.env.BW_GALLERY_ROUTES.split(',').includes(route)) continue;
        const basic = output === 'vga';
        const run = basic ? 'bw-basic-run' : `bw-run-c-llvm${route === 'wasm' ? '' : '-' + route}`;
        if (basic) {
            await editor.click();
            await page.keyboard.press('ControlOrMeta+A');
            await page.keyboard.press('Backspace');
            await selectCodeLanguage(page, '📺 BAS');
        }
        await selectMachine(machine);
        if (!basic) await profile.selectOption(run);
        if (route === 'mos') {
            await download('bw-install-llvm-mos');
            console.log('Installed the pinned LLVM-MOS pack');
        }
        for (const [lesson, result] of Object.entries(results)) {
            const id = (basic ? 'basic-mikeos-basic' : ['c', machine, 'llvm-' + route].filter(Boolean).join('-')) + '-' + lesson;
            console.log('RUN ' + id);
            await load(id);
            if (basic) assert.equal(await page.getByTestId('bw-basic-profile').inputValue(), 'mikeos-basic');
            else assert.equal(await profile.inputValue(), run);
            await page.getByTestId(run).click();
            const line = `Result: ${result}`;
            if (output === 'return') {
                await waitForStatus(`main() returned ${result}`);
            } else if (output === 'console') {
                await waitForStatus('exited with code 0');
                assert.equal((await page.getByTestId('bw-code-output').innerText()).split('\n', 1)[0].trim(), line, id);
            } else if (output === 'serial') {
                await waitForSerial(line);
            } else {
                await page.waitForFunction(text => {
                    const bytes = window.__benchTarget?.readMem('mem', 0xb8000, 4000);
                    return bytes && String.fromCharCode(...bytes.filter((_, index) => index % 2 === 0)).includes(text);
                }, line, {timeout: 120000});
            }
            console.log('PASS ' + id);
            if (output === 'serial' || output === 'vga') {
                // Release the running simulator before compiling or opening the next listing.
                await page.locator('img[title="Stop"]:visible').click();
            }
        }
    }
} catch (error) {
    const status = await page.getByTestId('bw-code-editor').getAttribute('data-code-operation-status').catch(() => '');
    console.error('Code status:', status);
    console.error('Serial:', (await page.getByTestId('bw-serial-console').allTextContents()).join(' ').slice(-1200));
    throw error;
} finally {
    await browser.close();
}
