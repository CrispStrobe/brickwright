// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {selectCodeLanguage} from './lib-code-actions.mjs';

const [url, artifact] = process.argv.slice(2);
assert.ok(url && artifact, 'Pass a built Brickwright URL and the supplier Cowgol console fixture');
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
try {
    const page = await browser.newPage({viewport: {width: 1650, height: 1050}, locale: 'en-US', serviceWorkers: 'block'});
    await page.route('**/*', route =>
        new URL(route.request().url()).origin === new URL(url).origin ? route.continue() : route.abort());
    await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
    await page.goto(url);
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    await selectCodeLanguage(page, '🐄 Cowgol');
    const run = page.getByTestId('bw-cowgol-wasm-application');
    await page.getByTestId('bw-code-primary-run-options').selectOption('bw-cowgol-wasm-application');
    const file = page.getByTestId('bw-cowgol-wasm-file');
    await run.click();
    await file.setInputFiles({name: 'invalid.wasm', mimeType: 'application/wasm', buffer: Buffer.from('not wasm')});
    const output = page.getByTestId('bw-code-output');
    await output.getByText(/Choose a WebAssembly application file/).waitFor();
    await run.click();
    await file.setInputFiles(artifact);
    await output.getByText(/Cowgol embedded console/).waitFor();
    assert.match(await output.innerText(), /2147483647/);
    assert.equal(await page.getByTestId('bw-device-select').inputValue(), '');
    console.log('Code rejected an invalid Wasm file and executed a Cowgol Wasm application offline.');
} finally {
    await browser.close();
}
