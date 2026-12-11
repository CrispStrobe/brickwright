// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
const [url] = process.argv.slice(2);
assert.ok(url, 'Pass the assembled Brickwright URL.');
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
const errors = [];
try {
    for (const fail of [true, false]) {
        const page = await browser.newPage({viewport: {width: 1600, height: 1000}, locale: 'en-US', serviceWorkers: 'block'});
        page.setDefaultTimeout(25000);
        page.on('pageerror', e => errors.push(e.message));
        page.on('dialog', dialog => dialog.accept());
        await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
        await page.goto(url, {waitUntil: 'domcontentloaded'});
        await page.getByRole('tab', {name: 'Code', exact: true}).click();
        const picker = page.getByTestId('bw-device-select');
        await picker.selectOption('stc12c5a60s2');
        const code = page.getByTestId('bw-code-editor').locator('.cm-content');
        await page.waitForFunction(() => document.querySelector('.cm-content')?.textContent?.includes('STC12'));
        const before = await code.textContent();
        let release;
        let attempted;
        const held = new Promise(resolve => { release = resolve; });
        const requested = new Promise(resolve => { attempted = resolve; });
        await page.route('**/03-night-light/circuit.stc12c5a60s2.json', async route => {
            attempted();
            await held;
            if (fail) await route.fulfill({status: 404, body: 'missing'});
            else await route.continue();
        });
        await page.getByTestId('bw-code-examples-trigger').click();
        const quick = page.getByTestId('bw-code-examples-picker');
        const benchRequest = page.waitForRequest('**/03-night-light/circuit.stc12c5a60s2.json');
        await quick.locator('[data-catalog=ready]').waitFor();
        await quick.getByRole('button', {name: 'Automatic night light', exact: true}).click();
        const confirm = page.getByRole('button', {name: 'OK', exact: true});
        await Promise.race([benchRequest, confirm.waitFor().then(() => confirm.click())]);
        await benchRequest;
        await requested;
        try {
            assert.equal(await code.textContent(), before);
            assert.equal(await page.evaluate(() => Boolean(window.__bwExampleBench)), false);
        } finally { release(); }
        if (fail) {
            await page.locator('[data-code-operation-status*="Circuit HTTP 404"]').waitFor();
            assert.equal(await code.textContent(), before);
            assert.equal(await page.evaluate(() => Boolean(window.__bwExampleBench)), false);
            console.log('404 bench keeps the existing Code source and reports the missing circuit.');
        } else {
            await page.waitForFunction(() => window.__bwExampleBench?.exampleId === '03-night-light');
            const board = await page.evaluate(() => {
                const runtime = window.__brickwrightStore.getState().scratchGui.vm.runtime;
                return {ready: runtime.circuitModel?.board === runtime.circuitBoard,
                    kinds: runtime.circuitModel?.parts.map(p => p.kind),
                    netlistError: runtime.circuitModel?.netlistError};
            });
            assert.equal(board.ready, true);
            assert.equal(board.netlistError, null);
            assert.ok(board.kinds.includes('led'));
            assert.match(await code.textContent(), /LDR|ldr/);
            console.log('Code waits for Automatic night light’s actual bench, then the live runner and Circuit share that board.');
        }
        await page.close();
    }
    assert.deepEqual(errors, []);
} finally {
    await browser.close();
}
