// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {stageCExamples} from '../overlay/scratch-gui/src/lib/code-example-stage-c.js';
import {selectCodeLanguage} from './lib-code-actions.mjs';

const url = process.argv[2];
assert.ok(url, 'Pass the assembled Brickwright URL.');
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
try {
    const page = await browser.newPage({viewport: {width: 1600, height: 980}, locale: 'en-US', serviceWorkers: 'block'});
    const errors = [];
    const compileRequests = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('dialog', dialog => dialog.accept());
    page.on('request', request => {
        if (request.method() === 'POST' && new URL(request.url()).pathname === '/compile') compileRequests.push(request.url());
    });
    await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
    await page.goto(url, {waitUntil: 'domcontentloaded'});
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    await selectCodeLanguage(page, '🔧 C');
    await page.waitForFunction(() => window.__brickwrightStore?.getState().scratchGui.vm?.runtime);
    await page.evaluate(() => {
        window.bwTestStageMessages = [];
        const {runtime} = window.__brickwrightStore.getState().scratchGui.vm;
        runtime.on('SAY', (_target, kind, message) => {
            if (kind === 'say' && message !== '') window.bwTestStageMessages.push(String(message));
        });
    });
    const profile = page.getByTestId('bw-c-profile');
    const picker = page.getByTestId('bw-code-examples-picker');
    await profile.selectOption('bw-run-direct-c');
    for (const {title, expected} of stageCExamples) {
        await page.getByTestId('bw-code-examples-trigger').click();
        const example = picker.getByRole('button', {name: title.en, exact: true});
        await example.waitFor();
        assert.equal(await picker.getByTestId('bw-catalog-item').count(), 12);
        await example.click();
        await picker.waitFor({state: 'hidden'});
        await page.evaluate(() => { window.bwTestStageMessages.length = 0; });
        await page.getByTestId('bw-run-direct-c').click();
        await page.waitForFunction(text => window.bwTestStageMessages.at(-1) === text, expected);
        assert.equal(await profile.inputValue(), 'bw-run-direct-c');
        assert.equal(await page.getByTestId('bw-device-select').inputValue(), '');
        console.log(`${title.en}: ${expected}`);
    }
    assert.deepEqual(errors, []);
    assert.deepEqual(compileRequests, []);
} finally {
    await browser.close();
}
