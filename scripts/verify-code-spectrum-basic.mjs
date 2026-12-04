// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {selectCodeLanguage} from './lib-code-actions.mjs';
import {FUNSCII} from '../packages/scratch-gui/node_modules/bw-board/src/funscii-font.js';

const url = process.argv[2];
assert.ok(url, 'Pass the assembled Brickwright URL.');
const browser = await chromium.launch({
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
    headless: process.env.BW_BROWSER_HEADED !== '1'
});
const greeting = 'HELLO, SPECTRUM!';
const glyphRows = Array.from(greeting, char => [...FUNSCII.slice(char.charCodeAt(0) * 8, (char.charCodeAt(0) + 1) * 8)]);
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
        assert.equal(await page.getByTestId('bw-basic-profile').inputValue(), `crispbasic-spectrum-rom:${machine}`);
        await page.getByTestId('bw-code-examples-trigger').click();
        const examples = page.getByTestId('bw-code-examples-picker');
        const lesson = examples.getByRole('button', {name: 'Send a Spectrum screen greeting', exact: true});
        await lesson.waitFor({state: 'visible'});
        assert.equal(await examples.getByTestId('bw-catalog-item').count(), 12);
        await lesson.click();
        await page.waitForFunction(() => typeof window.bwMirrorMachineVideo === 'function');
        await page.evaluate(() => {
            const mirror = window.bwMirrorMachineVideo;
            window.bwMirrorMachineVideo = options => {
                if (options.widget?.config?.width === 288) window.__bwSpectrumBasicFrame = options.videoFn;
                return mirror(options);
            };
        });
        const run = machine === 'zx48' ? page.getByTestId('bw-basic-run-spectrum') :
            page.getByTitle('Go', {exact: true});
        const [response] = await Promise.all([
            page.waitForResponse(reply => reply.url() === 'https://stc-compiler.vercel.app/compile' &&
                reply.request().postDataJSON()?.code?.startsWith('/* CrispBASIC C89 target: zx-spectrum-rom */')),
            run.click()
        ]);
        assert.equal(response.ok(), true, 'hosted SDCC response');
        assert.equal((await response.json()).success, true, 'SDCC compiled the BASIC ROM');
        await page.waitForFunction(expected => {
            const frame = window.__bwSpectrumBasicFrame?.();
            if (frame?.width !== 288 || frame.height !== 224) return false;
            return expected.every((glyph, column) => glyph.every((bits, row) => {
                for (let bit = 0; bit < 8; bit++) {
                    const offset = ((16 + row) * frame.width + 16 + column * 8 + bit) * 4;
                    if ((frame.rgba[offset] === 255) !== Boolean(bits & (1 << bit))) return false;
                }
                return true;
            }));
        }, glyphRows);
        await page.getByText('Controller', {exact: true}).filter({visible: true}).first().waitFor();
        const [download] = await Promise.all([
            page.waitForEvent('download'), page.getByTestId('bw-basic-spectrum-rom').click()
        ]);
        const bytes = await readFile(await download.path());
        assert.equal(download.suggestedFilename(), `${machine}-basic.bin`);
        assert.equal(bytes.length, 0x4000);
        assert.equal(bytes[0], 0xc3);
        assert.equal(await picker.inputValue(), machine);
        assert.deepEqual(errors, []);
        console.log(`${machine}: compiled BASIC, verified the Controller greeting, and downloaded the standalone ROM.`);
        await page.close();
    }
} finally {
    await browser.close();
}
