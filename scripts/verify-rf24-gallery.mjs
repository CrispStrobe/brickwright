#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {findCircuitGalleryExample} from './lib/circuit-gallery-example.mjs';

const url = process.argv[2] || process.env.PROOF_URL || 'http://localhost:8617/';
const device = process.argv[3] || 'arduino-uno';
const benches = {
    'arduino-uno': {kind: 'arduino_uno', enable: 'rf24rx.d4'},
    pico: {kind: 'pi_pico', enable: 'rf24rx.gp4'},
    esp32: {kind: 'mcu', enable: 'rf24rx.gpio25'}
};
assert.ok(Object.hasOwn(benches, device), `Unknown RF24 bench ${device}`);
const {kind, enable} = benches[device];
const id = 'rf24-arduino-network';
const title = 'RF24 packet queue and acknowledgements';
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
try {
    const page = await browser.newPage({locale: 'en-US', viewport: {width: 1600, height: 980}, serviceWorkers: 'block'});
    page.setDefaultTimeout(25000);
    page.on('dialog', dialog => dialog.accept());
    await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
    await page.goto(url, {waitUntil: 'domcontentloaded'});

    const cardTitle = await findCircuitGalleryExample(page, id, title);
    const card = page.locator(`[data-example-id=${JSON.stringify(id)}]:visible`);
    await card.getByTestId('bw-example-intro-toggle').click();
    const intro = page.getByRole('dialog', {name: title, exact: true});
    await intro.getByText(/opens receive pipes 1 and 2/).waitFor();
    await intro.getByRole('button', {name: 'Close', exact: true}).click();
    await cardTitle.click();
    const chooser = page.getByRole('dialog', {name: `Open “${title}”?`});
    await chooser.getByLabel('Chip', {exact: true}).selectOption(device);
    await chooser.getByRole('button', {name: 'OK', exact: true}).click();
    await page.waitForFunction(({kind, device}) => {
        const parts = window.__circuit?.board?.getParts();
        return ['rf24tx', 'rf24rx'].every(role =>
            parts?.some(part => part.id === role && part.kind === kind &&
                (kind !== 'mcu' || part.params?.device === device)) &&
            parts?.some(part => part.id === `${role}-radio` && part.kind === 'nrf24l01'));
    }, {kind, device});
    await page.locator('[data-circuit-panel="examples"]').waitFor({state: 'hidden'});

    // The program energizes the forward indicator only after checking the
    // mixed ACK/NO_ACK batch, the ACK payload, both pipe numbers and TX status.
    assert.equal(await page.evaluate(pin => window.__circuit.board.readPin(pin), enable), 0);
    await page.getByRole('tab', {name: 'Blocks', exact: true}).click();
    const showStage = page.getByRole('button', {name: 'Show right panel', exact: true});
    if (await showStage.isVisible()) await showStage.click();
    await page.locator('img[title="Go"]:visible').click();
    await page.waitForFunction(pin => {
        const board = window.__circuit?.board;
        return board?.readPin(pin) === 1 && board.ledBrightness('forward') > 0.01;
    }, enable, {timeout: 75000});

    await page.locator('img[title="Stop"]:visible').click();
    await page.waitForFunction(pin => window.__circuit?.board?.readPin(pin) === 0, enable);

    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    const editor = page.getByTestId('bw-code-editor').locator('.cm-content');
    await editor.getByText('queue rf24 packet', {exact: false}).first().waitFor();
    console.log(`RF24 gallery loaded its Pseudocode on ${device}, exchanged packets, and stopped the receiver.`);
} finally {
    await browser.close();
}
