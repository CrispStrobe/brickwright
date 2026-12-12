// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {findCircuitGalleryExample} from './lib/circuit-gallery-example.mjs';

const [url] = process.argv.slice(2);
assert.ok(url, 'Pass the URL of the built Brickwright app.');

const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
try {
    const page = await browser.newPage({locale: 'en-US', viewport: {width: 1440, height: 960}, serviceWorkers: 'block'});
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('dialog', dialog => dialog.accept());
    await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
    await page.goto(url, {waitUntil: 'domcontentloaded'});

    const response = await page.request.get(new URL('examples/index.json', url).href);
    assert.ok(response.ok());
    const index = await response.json();
    const open = async id => {
        const {title} = index.find(example => example.id === id);
        await (await findCircuitGalleryExample(page, id, title.en)).click();
        await page.getByRole('dialog', {name: `Open “${title.en}”?`}).getByRole('button', {name: 'OK'}).click();
        await page.locator('[data-circuit-panel="examples"]').waitFor({state: 'hidden'});
    };
    const collapse = page.getByRole('button', {name: 'Collapse instruments panel', exact: true});
    const expand = page.getByRole('button', {name: 'Expand instruments panel', exact: true});

    await open('50-rc-scope');
    await page.waitForFunction(() => window.__circuit?.getPart('fg1'));
    await collapse.waitFor();
    await open('pc09-direct-led');
    await page.waitForFunction(() => window.__circuit && !window.__circuit.getPart('fg1'));
    await expand.waitFor();
    await open('50-rc-scope');
    await collapse.click();
    await expand.waitFor();
    assert.deepEqual(errors, []);
    console.log('The RC scope lesson opens Instruments, a normal lesson collapses it, and manual collapse still works.');
} finally {
    await browser.close();
}
