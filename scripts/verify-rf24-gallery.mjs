#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {findCircuitGalleryExample} from './lib/circuit-gallery-example.mjs';

const url = process.argv[2] || process.env.PROOF_URL || 'http://localhost:8617/';
const title = 'RF24 packet queue and acknowledgements';
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
try {
    const page = await browser.newPage({locale: 'en-US', viewport: {width: 1600, height: 980}, serviceWorkers: 'block'});
    page.setDefaultTimeout(25000);
    await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
    await page.goto(url, {waitUntil: 'domcontentloaded'});

    const card = await findCircuitGalleryExample(page, 'rf24-arduino-network', title);
    await card.click();
    const chooser = page.getByRole('dialog', {name: `Open “${title}”?`});
    await chooser.getByRole('button', {name: 'OK', exact: true}).click();
    await page.waitForFunction(() => {
        const parts = window.__circuit?.board?.getParts();
        return ['rf24tx-radio', 'rf24rx-radio'].every(id =>
            parts?.some(part => part.id === id && part.kind === 'nrf24l01'));
    });
    await page.locator('[data-circuit-panel="examples"]').waitFor({state: 'hidden'});

    // The program energizes the forward indicator only after checking the
    // mixed ACK/NO_ACK batch, the ACK payload, both pipe numbers and TX status.
    assert.equal(await page.evaluate(() => window.__circuit.board.readPin('rf24rx.d4')), 0);
    await page.locator('[class*="green-flag_green-flag"]:visible').first().click();
    await page.waitForFunction(() => {
        const board = window.__circuit?.board;
        return board?.readPin('rf24rx.d4') === 1 && board.ledBrightness('forward') > 0.01;
    }, undefined, {timeout: 75000});

    await page.locator('[class*="stop-all_stop-all"]:visible').first().click();
    await page.waitForFunction(() => {
        const board = window.__circuit?.board;
        return board?.readPin('rf24rx.d4') === 0;
    });

    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    const editor = page.getByTestId('bw-code-editor').locator('.cm-content');
    await editor.getByText('queue rf24 packet', {exact: false}).first().waitFor();
    console.log('RF24 gallery loaded its Pseudocode, sent the queued packets, and stopped the receiver.');
} finally {
    await browser.close();
}
