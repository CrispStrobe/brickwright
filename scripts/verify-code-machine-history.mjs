// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {typeIntoEditor} from './lib/type-into-editor.mjs';
import {chromium} from 'playwright';

const url = process.argv[2];
assert.ok(url, 'Pass the URL of the assembled Brickwright frontend');
const browser = await chromium.launch({headless: true, executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
const page = await browser.newPage({viewport: {width: 1650, height: 1050}, locale: 'en-US', serviceWorkers: 'block'});
page.setDefaultTimeout(30000);
await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
const picker = page.getByTestId('bw-device-select');
const choice = page.getByTestId('bw-global-history');
const undo = page.getByTestId('bw-global-undo');
const redo = page.getByTestId('bw-global-redo');
const hasCp1 = present => page.waitForFunction(expected =>
    (window.__circuit?.toJSON().parts.some(part => part.kind === 'kosmos-cp1') ?? false) === expected, present);
const selected = value => page.waitForFunction(expected =>
    document.querySelector('[data-testid="bw-device-select"]')?.value === expected, value);
const dialogs = [];
let rejectCircuit = false;
page.on('dialog', dialog => {
    dialogs.push(dialog.message());
    if (rejectCircuit && dialog.message().includes('removes the old controller')) return dialog.dismiss();
    return dialog.accept();
});
page.on('pageerror', error => console.error('Page error:', error.message));

try {
    await page.goto(url, {waitUntil: 'domcontentloaded'});
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    await picker.selectOption('kosmos-cp1');
    await selected('kosmos-cp1');
    await hasCp1(true);
    const original = await page.evaluate(() => window.__circuit.toJSON());
    rejectCircuit = true;
    await picker.selectOption('');
    await selected('kosmos-cp1');
    assert.ok(dialogs.some(message => message.includes('removes the old controller')));
    assert.deepEqual(await page.evaluate(() => window.__circuit.toJSON()), original);

    rejectCircuit = false;
    await picker.selectOption('');
    await selected('');
    await hasCp1(false);
    await choice.click();
    await page.getByTestId('bw-history-list').getByText(/Code: Switch machine to/).first().waitFor();
    await page.getByTestId('bw-history-close').click();
    await undo.click();
    await selected('kosmos-cp1');
    await hasCp1(true);
    const restored = await page.evaluate(() => window.__circuit.toJSON());
    assert.deepEqual(restored.parts, original.parts);
    assert.deepEqual(restored.wires, original.wires);
    await redo.click();
    await selected('');
    await hasCp1(false);
    const stage = JSON.parse(readFileSync(new URL('../overlay/scratch-gui/examples/01-blink/circuit.stc12c5a60s2.json',
        import.meta.url)));
    await typeIntoEditor(page, 'DEVICE STC12C5A60S2\nPIN led1 = P1.0 OUTPUT ACTIVE LOW\nWHEN flag clicked:\n  turn on led1');
    await selected('stc12c5a60s2');
    await page.evaluate(data => new Promise((resolve, reject) => {
        window.dispatchEvent(new CustomEvent('bw-load-firmware-circuit', {detail: {
            data, onLoaded: resolve, onError: reject
        }}));
    }), stage);
    await picker.selectOption('arduino-uno');
    const update = page.getByTestId('bw-code-target-dialog');
    await update.getByRole('combobox').selectOption('rewire');
    await update.getByRole('button', {name: 'Continue'}).click();
    await selected('arduino-uno');
    const waitBoard = kind => page.waitForFunction(expected =>
        window.__circuit?.toJSON().parts.find(part => part.id === 'MCU')?.kind === expected, kind);
    await waitBoard('arduino_uno');
    await undo.click();
    await selected('stc12c5a60s2');
    await waitBoard('mcu');
    await redo.click();
    await selected('arduino-uno');
    await waitBoard('arduino_uno');
    console.log('Machine consent, project History, undo and redo kept Code and Circuit Designer in sync for removal and rewiring.');
} finally {
    await browser.close();
}
