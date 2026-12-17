// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {findCircuitGalleryExample, setCircuitGalleryMode} from './lib/circuit-gallery-example.mjs';

const [url] = process.argv.slice(2);
assert.ok(url, 'Usage: node scripts/verify-max7219-scrolling-gallery.mjs APP_URL');
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
    ...(process.platform === 'linux' ? {args: ['--use-angle=swiftshader', '--in-process-gpu', '--enable-unsafe-swiftshader']} : {})});
try {
    const page = await browser.newPage({locale: 'en-US', viewport: {width: 1600, height: 980}, serviceWorkers: 'block'});
    page.setDefaultTimeout(45000);
    page.on('dialog', dialog => dialog.accept());
    await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
    await page.goto(url, {waitUntil: 'domcontentloaded'});
    const title = 'MAX7219 8×8 matrix: scrolling rows';
    const choose = async (chip, language) => {
        await (await findCircuitGalleryExample(page, 'disp-led-matrix', title)).click();
        const dialog = page.getByRole('dialog', {name: 'Open “' + title + '”?'});
        await dialog.getByLabel('Chip', {exact: true}).selectOption(chip);
        const picker = dialog.getByLabel('Language');
        assert.deepEqual(await picker.locator('option').allTextContents(),
            ['Pseudocode', 'CrispBASIC', 'ACK EM BASIC', 'CrispLogo', 'Cowgol', 'ACK Pascal']);
        await picker.selectOption({label: language});
        await dialog.getByRole('button', {name: 'OK', exact: true}).click();
    };
    const seenRows = async label => {
        await page.evaluate(id => {
            window.__matrixRows = new Set();
            window.__matrixWatch?.disconnect();
            const check = () => {
                const pixels = [...document.querySelectorAll('svg text')]
                    .filter(text => text.textContent === id)
                    .map(text => [...text.parentElement.querySelectorAll(':scope > circle')])
                    .find(circles => circles.length === 64);
                if (!pixels) return;
                const lit = pixels.flatMap((pixel, index) => pixel.getAttribute('fill')?.startsWith('rgba(255,') ? [index] : []);
                if (lit.length === 8 && lit.every((pixel, index) => pixel === lit[0] + index)) window.__matrixRows.add(lit[0] / 8);
            };
            window.__matrixWatch = new MutationObserver(check);
            window.__matrixWatch.observe(document.body, {subtree: true, childList: true, attributes: true, attributeFilter: ['fill']});
            check();
        }, label);
    };
    await choose('pico', 'Pseudocode');
    await page.waitForFunction(() => window.__circuit?.board?.getParts().some(part => part.id === 'mx1'));
    await seenRows('mx1');
    await setCircuitGalleryMode(page, 'sim');
    await page.waitForFunction(() => window.__matrixRows?.size >= 2);
    console.log('Pico Pseudocode rendered moving rows in Circuit');
    await setCircuitGalleryMode(page, 'build');

    await choose('pico', 'CrispBASIC');
    await page.waitForFunction(() => window.__circuit?.board?.getParts().some(part => part.id === 'matrix') &&
        window.__circuit.board.getParts().some(part => part.id === 'uno' && part.kind === 'pi_pico'));
    await seenRows('matrix');
    await setCircuitGalleryMode(page, 'sim');
    await page.waitForFunction(() => window.__matrixRows?.size >= 2);
    console.log('Pico CrispBASIC rendered moving rows in Circuit');
    await setCircuitGalleryMode(page, 'build');
} finally {
    await browser.close();
}
