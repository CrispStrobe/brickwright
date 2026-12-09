// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {openCodeDebugger, selectCodeLanguage} from './lib-code-actions.mjs';
import {isSpectrumBasicCompileResponse} from './lib/spectrum-basic-response.mjs';
import {clickGreenFlag} from './lib/right-pane-view.mjs';
import {FUNSCII} from 'bw-board/funscii-font.js';

const url = process.argv[2];
assert.ok(url, 'Pass the assembled Brickwright URL.');
const browser = await chromium.launch({
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
    headless: process.env.BW_BROWSER_HEADED !== '1',
    ...(process.platform === 'linux' ? {args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']} : {})
});
const greeting = 'HELLO, SPECTRUM!';
const restarted = 'RUN AGAIN';
const waitForScreenText = (page, message) => page.waitForFunction(expected => {
    const frame = window.__bwSpectrumBasicFrame?.();
    if (frame?.width !== 288 || frame.height !== 224) return false;
    return expected.every((glyph, column) => glyph.every((bits, row) => {
        for (let bit = 0; bit < 8; bit++) {
            const offset = ((16 + row) * frame.width + 16 + column * 8 + bit) * 4;
            if ((frame.rgba[offset] === 255) !== Boolean(bits & (1 << bit))) return false;
        }
        return true;
    }));
}, Array.from(message, char => [...FUNSCII.slice(char.charCodeAt(0) * 8, (char.charCodeAt(0) + 1) * 8)]));
try {
    for (const machine of ['zx48', 'zx128']) {
        const page = await browser.newPage({viewport: {width: 1600, height: 980}, locale: 'en-US', serviceWorkers: 'block'});
        page.setDefaultTimeout(30_000);
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        page.on('dialog', dialog => dialog.accept());
        await page.addInitScript(() => {
            localStorage.setItem('bw-starter-v1-complete', '1');
            localStorage.setItem('bw-right-pane-hidden', '0');
        });
        await page.goto(url, {waitUntil: 'domcontentloaded'});
        await page.getByRole('tab', {name: 'Code', exact: true}).click();
        await selectCodeLanguage(page, '📺 BAS');
        const picker = page.getByTestId('bw-device-select');
        await picker.selectOption(machine);
        await page.waitForFunction(expected =>
            document.querySelector('[data-testid="bw-basic-profile"]')?.value === expected,
        `crispbasic-spectrum-rom:${machine}`);
        await page.getByTestId('bw-code-examples-trigger').click();
        const examples = page.getByTestId('bw-code-examples-picker');
        const lesson = examples.getByRole('button', {name: 'Send a Spectrum screen greeting', exact: true});
        await lesson.waitFor({state: 'visible'});
        assert.equal(await examples.getByTestId('bw-catalog-item').count(), 12);
        await lesson.click();
        const editor = page.getByTestId('bw-code-editor').locator('.cm-content');
        await editor.getByText(/HELLO, SPECTRUM!/).waitFor();
        await page.waitForFunction(() => typeof window.bwMirrorMachineVideo === 'function');
        await page.evaluate(() => {
            const mirror = window.bwMirrorMachineVideo;
            window.bwMirrorMachineVideo = options => {
                if (options.widget?.config?.width === 288) window.__bwSpectrumBasicFrame = options.videoFn;
                return mirror(options);
            };
        });
        const run = machine === 'zx48' ? () => page.getByTestId('bw-basic-run-spectrum').click() :
            () => clickGreenFlag(page);
        const [response] = await Promise.all([
            page.waitForResponse(isSpectrumBasicCompileResponse),
            run()
        ]).catch(async error => {
            const status = await page.getByTestId('bw-code-editor').getAttribute('data-code-operation-status')
                .catch(() => null);
            throw new Error(`${machine} BASIC Run did not return a compiler response. ${status || ''}`, {cause: error});
        });
        if (!response.ok()) assert.fail(`Spectrum SDCC returned HTTP ${response.status()}: ${await response.text()}`);
        const result = await response.json();
        assert.equal(result.success, true, result.error || 'SDCC compiled the BASIC ROM');
        await waitForScreenText(page, greeting);
        await page.getByText('Controller', {exact: true}).filter({visible: true}).first().waitFor();
        await page.getByTestId('bw-code-primary-download-options').selectOption('bw-basic-spectrum-rom');
        const [download] = await Promise.all([
            page.waitForEvent('download'), page.getByRole('button', {name: 'Download Spectrum ROM', exact: true}).click()
        ]).catch(async error => {
            const info = page.getByTestId('bw-code-info');
            await info.click();
            const notices = await page.getByTestId('bw-code-info-popover').innerText().catch(() => '');
            throw new Error('Spectrum ROM download failed. ' + notices, {cause: error});
        });
        const bytes = await readFile(await download.path());
        assert.equal(download.suggestedFilename(), `${machine}-basic.bin`);
        assert.equal(bytes.length, 0x4000);
        assert.equal(bytes[0], 0xc3);
        await openCodeDebugger(page);
        const debugPanel = page.locator('[data-debug-panel]:visible');
        await debugPanel.waitFor();
        const running = page.locator('[data-debug-panel][data-debug-phase="running"]');
        await running.waitFor({state: 'attached'});
        await page.getByRole('img', {name: 'Stop', exact: true}).click();
        await running.waitFor({state: 'detached'});
        await editor.fill(`PRINT "${restarted}"`);
        await run.click();
        await waitForScreenText(page, restarted);
        await page.getByText('Controller', {exact: true}).filter({visible: true}).first().waitFor();
        assert.equal(await picker.inputValue(), machine);
        assert.deepEqual(errors, []);
        console.log(`${machine}: checked Controller output, ROM download, Stop and rerun with edited source.`);
        await page.close();
    }
} finally {
    await browser.close();
}
