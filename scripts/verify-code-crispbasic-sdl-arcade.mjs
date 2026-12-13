// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {openCodeActions, selectCodeLanguage} from './lib-code-actions.mjs';
import {typeIntoEditor} from './lib/type-into-editor.mjs';
import {captureControllerVdu, waitForControllerVdu} from './lib/controller-vdu-output.mjs';
const arguments_ = process.argv.slice(2);
const compiled = arguments_.includes('--compiled');
const [url, ordinaryUrl] = arguments_.filter(argument => argument !== '--compiled');
assert.ok(url, 'Pass an isolated Brickwright preview URL.');
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH, headless: true});
const interpreterAction = 'bw-basic-run-sdl-arcade';
const arcadeAction = compiled ? 'bw-crispbasic-wasm-arcade' : interpreterAction;
const arcadeLesson = 'Move a pixel with the Arcade controls';
const openBasic = async (page, address) => {
    await page.goto(address, {waitUntil: 'domcontentloaded'});
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    await selectCodeLanguage(page, '📺 BAS');
    await page.getByTestId('bw-device-select').selectOption('');
    await page.getByTestId('bw-basic-profile').selectOption('crispbasic-sdl');
};
const checkMatrix = async (page, available) => {
    await openCodeActions(page);
    await page.getByTestId('bw-matrix-toggle-menu').click();
    const matrix = page.getByTestId('bw-matrix-panel');
    await matrix.getByTestId('bw-matrix-machine-filter').selectOption('stage');
    await matrix.getByTestId('bw-matrix-language-filter').selectOption('basic');
    const basic = matrix.getByTestId('bw-matrix-cell-basic-stage');
    await basic.locator('[data-profile-id="' + arcadeAction + '"][data-profile-available="' + available + '"]').waitFor();
    await openCodeActions(page);
    await page.getByTestId('bw-matrix-toggle-menu').click();
    await matrix.waitFor({state: 'detached'});
};
const checkOrdinaryPreview = async address => {
    const page = await browser.newPage({locale: 'en-US', viewport: {width: 1600, height: 980}, serviceWorkers: 'block'});
    try {
        await captureControllerVdu(page);
        await page.addInitScript(action => {
            localStorage.setItem('bw-starter-v1-complete', '1');
            localStorage.setItem('bw-run:basic:', action);
        }, arcadeAction);
        await openBasic(page, address);
        assert.equal(await page.evaluate(() => crossOriginIsolated), false);
        const runOptions = page.getByTestId('bw-code-primary-run-options');
        assert.equal(await runOptions.inputValue(), 'bw-basic-run');
        assert.equal(await runOptions.locator('option[value="' + arcadeAction + '"]').count(), 0);
        await checkMatrix(page, false);
        await page.getByTestId('bw-code-examples-trigger').click();
        const picker = page.getByTestId('bw-code-examples-picker');
        await picker.locator('input').fill(arcadeLesson);
        await picker.getByText('No examples match that search.').waitFor();
        await page.keyboard.press('Escape');
        await typeIntoEditor(page, 'PRINT "VDU FALLBACK READY"\nEND');
        await page.getByTestId('bw-basic-run').click();
        await waitForControllerVdu(page, 'VDU FALLBACK READY');
        console.log('The ordinary preview ignores a stored Arcade Run choice and keeps the VDU canvas available.');
    } finally { await page.close(); }
};
try {
    const page = await browser.newPage({locale: 'en-US', viewport: {width: 1600, height: 980}, serviceWorkers: 'block'});
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('dialog', dialog => dialog.accept());
    await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete','1'));
    if (ordinaryUrl) await checkOrdinaryPreview(ordinaryUrl);
    await openBasic(page, url);
    assert.equal(await page.evaluate(() => crossOriginIsolated), true);
    await checkMatrix(page, true);
    await page.getByTestId('bw-code-examples-trigger').click();
    const picker = page.getByTestId('bw-code-examples-picker');
    await picker.getByRole('button', {name: arcadeLesson, exact: true}).click();
    await picker.waitFor({state: 'hidden'});
    const runOptions = page.getByTestId('bw-code-primary-run-options');
    assert.equal(await runOptions.inputValue(), interpreterAction);
    // Start near both boundaries to verify wrapping with one press at each edge.
    const program = [
        'VDU 23,22,160;120;8,8,16,128',
        'VDU 19,1,16,255,0,0',
        'VDU 19,2,16,0,255,0',
        'VDU 19,4,16,0,0,255',
        'X%=0:Y%=0:C%=1',
        'REPEAT', 'CLG', 'GCOL 0,C%', 'RECTANGLE FILL 2*X%,2*Y%,6,6', 'K%=GET',
        'IF K%=136 THEN X%=(X%+156) MOD 160',
        'IF K%=137 THEN X%=(X%+4) MOD 160',
        'IF K%=138 THEN Y%=(Y%+116) MOD 120',
        'IF K%=139 THEN Y%=(Y%+4) MOD 120',
        'IF K%=32 THEN C%=2',
        'IF K%=122 THEN C%=4',
        'UNTIL K%=113', 'END'
    ].join('\n');
    await typeIntoEditor(page, program);
    const action = page.getByTestId(arcadeAction);
    await runOptions.selectOption(arcadeAction);
    await action.click();
    const outer = page.frameLocator('[data-testid="bw-controller-code-display"]');
    const nested = compiled ? outer : outer.frameLocator('iframe[title="CrispBASIC SDL display"]');
    await nested.getByRole('button',{name: 'Start', exact: true}).click();
    const canvas = nested.locator('canvas');
    const group = outer.getByRole('group',{name: 'Arcade controls'});
    const pixel = async (x, y, color) => {
        const deadline = Date.now() + 12000;
        let sample;
        do {
            const png = await canvas.screenshot({animations: 'disabled', timeout: 5000});
            sample = await canvas.evaluate(async (surface, {data, x, y}) => {
                const image = new Image();
                image.src = 'data:image/png;base64,' + data;
                await image.decode();
                const width = image.naturalWidth;
                const height = image.naturalHeight;
                const fit = Math.min(width / 160, height / 120);
                const context = new OffscreenCanvas(width, height).getContext('2d');
                context.drawImage(image, 0, 0);
                const column = Math.floor((width - 160 * fit) / 2 + x * fit);
                const row = Math.floor((height - 120 * fit) / 2 + y * fit);
                return {size: [surface.width, surface.height],
                    value: [...context.getImageData(column, row, 1, 1).data]};
            }, {data: png.toString('base64'), x, y});
            if (sample.size.join() === '160,120' && sample.value.join() === color) return;
        } while (Date.now() < deadline);
        assert.fail(JSON.stringify({x, y, color, sample}));
    };
    for (const [label, x, y, color] of [
        [null, 1, 117, '255,0,0,255'], ['Left', 157, 117, '255,0,0,255'], ['Right', 1, 117, '255,0,0,255'],
        ['Down', 1, 2, '255,0,0,255'], ['Up', 1, 117, '255,0,0,255'],
        ['A', 1, 117, '0,255,0,255'], ['B', 1, 117, '0,0,255,255']
    ]) {
        if (label) await group.getByRole('button',{name: label, exact: true}).click();
        await pixel(x, y, color);
    }
    if (compiled) {
        await canvas.press('Space');
        await pixel(1, 117, '0,255,0,255');
        await canvas.press('q');
        await group.waitFor({state: 'detached'});
        await page.waitForFunction(() => document.querySelector('[data-testid="bw-code-editor"]')
            ?.getAttribute('data-code-operation-status') === 'SDL finished (exit 0).');
        await pixel(1, 117, '0,255,0,255');
        await action.click();
        await nested.getByRole('button', {name: 'Start', exact: true}).click();
        await pixel(1, 117, '255,0,0,255');
    }
    await page.getByTestId('bw-code-stop').click();
    await group.waitFor({state: 'detached'});
    assert.deepEqual(errors, []);
    console.log(compiled ?
        'Compiled SDL Arcade verified D-pad, A/B, keyboard, retained frame, rerun and Stop during GET.' :
        'SDL Arcade Controller verified on all four edges, A/B and Stop.');
} finally {
    await browser.close();
}
