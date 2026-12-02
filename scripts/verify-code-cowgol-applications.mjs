// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {openCodeActions, selectCodeLanguage} from './lib-code-actions.mjs';
import {typeIntoEditor} from './lib/type-into-editor.mjs';

const [url, endpoint] = process.argv.slice(2);
assert.ok(url && endpoint, 'Pass the assembled Brickwright URL and its Cowgol compile endpoint.');
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
try {
    const page = await browser.newPage({viewport: {width: 1700, height: 1000}, locale: 'en-US', serviceWorkers: 'block'});
    page.setDefaultTimeout(45000);
    await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('dialog', dialog => dialog.accept());
    await page.goto(url, {waitUntil: 'domcontentloaded'});
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    await selectCodeLanguage(page, '🐄 Cowgol');
    const machine = page.getByTestId('bw-device-select');
    const profile = page.getByTestId('bw-cowgol-profile');
    const menu = page.getByTestId('bw-code-examples-picker');
    const consoleOutput = page.getByTestId('bw-controller-wasm-console');
    const canvas = page.getByTestId('bw-controller-wasm-canvas').locator('canvas');
    const downloads = page.getByTestId('bw-code-primary-download-options');
    const awaitStatus = expected => page.waitForFunction(status => document.querySelector('[data-testid=bw-code-editor]')
        ?.getAttribute('data-code-operation-status') === status, expected);
    const check = async (target, output) => {
        await consoleOutput.filter({hasText: output}).waitFor();
        await awaitStatus('Wasm application finished (exit 0).');
        if (target === 'wasm32-brickwright') {
            assert.deepEqual(await canvas.evaluate(surface => [[30, 30], [85, 24]].map(([x, y]) =>
                [...surface.getContext('2d').getImageData(x, y, 1, 1).data])),
            [[255, 0, 0, 255], [0, 0, 255, 255]]);
        } else {
            assert.equal(await canvas.count(), 0);
        }
        assert.equal(await machine.inputValue(), '');
        assert.equal(await profile.inputValue(), `bw-cowgol-in-app-${target}`);
    };
    for (const [target, title, output] of [
        ['wasm32-wasi', 'Print from a WASI application', 'Cowgol WASI is running!'],
        ['wasm32-brickwright', 'Draw a rectangle and a pixel', 'Cowgol canvas is ready!']
    ]) {
        await profile.selectOption(`bw-cowgol-in-app-${target}`);
        await page.getByTestId('bw-code-examples-trigger').click();
        await menu.getByRole('button', {name: title, exact: true}).waitFor();
        assert.equal(await menu.getByTestId('bw-catalog-item').count(), 1);
        await menu.getByRole('button', {name: title, exact: true}).click();
        const responseReady = page.waitForResponse(response => response.url() === endpoint && response.request().method() === 'POST');
        await page.getByTestId(`bw-cowgol-in-app-${target}`).click();
        const response = await responseReady;
        assert.equal(response.request().postDataJSON().target, target);
        const artifact = await response.json();
        assert.equal(artifact.success, true, artifact.error);
        assert.equal(artifact.compiler_commit.length, 40);
        await check(target, output);

        await downloads.selectOption(`cowgol-in-app-${target}-download`);
        const [download] = await Promise.all([
            page.waitForEvent('download'), downloads.locator('..').getByRole('button').click()
        ]);
        assert.match(download.suggestedFilename(), /\.wasm$/);
        const bytes = await readFile(await download.path());
        assert.deepEqual(bytes, Buffer.from(artifact.base64, 'base64'));
        await profile.selectOption('bw-cowgol-in-app-z80-cpm');
        await consoleOutput.waitFor({state: 'detached'});
        await profile.selectOption(`bw-cowgol-in-app-${target}`);
        await openCodeActions(page);
        const [filePicker] = await Promise.all([
            page.waitForEvent('filechooser'), page.getByTestId('bw-open-compiled-wasm-menu').click()
        ]);
        await filePicker.setFiles({name: download.suggestedFilename(), mimeType: 'application/wasm', buffer: bytes});
        await check(target, output);
        console.log(`${target} compiled, ran in Controller, downloaded byte-identical Wasm and reopened.`);
    }

    await selectCodeLanguage(page, '🐍 Py');
    await page.locator('[data-code-language-tab="python"][aria-pressed="true"]').waitFor();
    await consoleOutput.waitFor({state: 'detached'});
    await typeIntoEditor(page, 'print("Python draft")');
    await selectCodeLanguage(page, '🐄 Cowgol');
    await page.locator('.cm-content').getByText(/bw_canvas_rect/).first().waitFor();
    await selectCodeLanguage(page, '🐍 Py');
    await page.locator('.cm-content').getByText(/Python draft/).first().waitFor();
    await selectCodeLanguage(page, '🐄 Cowgol');
    await profile.selectOption('bw-cowgol-in-app-wasm32-brickwright');

    await typeIntoEditor(page, 'include "cowgol.coh";\nvar missing: int32 := ;');
    await page.getByTestId('bw-cowgol-in-app-wasm32-brickwright').click();
    await page.waitForFunction(() => /main\.cow/.test(document.querySelector('[data-testid=bw-code-editor]')
        ?.getAttribute('data-code-operation-status') || ''));
    assert.equal(await consoleOutput.count(), 0);

    const intercepted = Promise.withResolvers();
    const release = Promise.withResolvers();
    await page.route(endpoint, async route => {
        intercepted.resolve();
        await release.promise;
        await route.abort().catch(() => {});
    });
    try {
        await page.getByTestId('bw-cowgol-in-app-wasm32-brickwright').click();
        await intercepted.promise;
        await page.getByTestId('bw-code-stop').click();
        await page.getByTestId('bw-code-stop').waitFor({state: 'detached'});
        assert.equal(await consoleOutput.count(), 0);
    } finally {
        release.resolve();
    }
    assert.deepEqual(errors, []);
} finally {
    await browser.close();
}
