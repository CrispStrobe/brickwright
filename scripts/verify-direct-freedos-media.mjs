// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {decodeTextPixels, fixedTextGlyphs} from './lib/i80386-vga-text.mjs';

const [url, selection] = process.argv.slice(2);
assert.ok(url && (!selection || ['xt', 'at'].includes(selection)), 'Pass the Brickwright URL and optionally xt or at.');
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
const glyphs = JSON.stringify(fixedTextGlyphs());
const screenText = `(() => {
    const target = window.__benchTarget;
    const frame = target?.video();
    if (frame?.width !== 720 || frame.height !== 400) return '';
    return (${decodeTextPixels})({...frame, mode: 3}, ${glyphs});
})()`;

async function verify (profile) {
    const at = profile === 'at';
    const page = await browser.newPage({viewport: {width: 1480, height: 1000}, locale: 'en-US', serviceWorkers: 'block'});
    page.setDefaultTimeout(90000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('crash', () => errors.push('Chromium page crashed.'));
    await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
    const manager = page.getByTestId('bw-machine-manager');
    const canvas = page.getByTestId('bw-machine-canvas');
    const waitText = pattern => page.waitForFunction(`${pattern}.test(${screenText})`, null, {polling: 350, timeout: 120000});
    const command = async text => {
        for (const key of text) await page.keyboard.press(key, {delay: 65});
        await page.keyboard.press('Enter', {delay: 65});
    };
    try {
        await page.goto(url, {waitUntil: 'domcontentloaded'});
        await page.getByTestId('bw-file-menu-trigger').click();
        await page.getByRole('menuitem', {name: 'Machines…', exact: true}).click();
        await manager.getByRole('combobox', {name: 'Machine type'}).selectOption(at ? 'i80386' : 'i8086');
        const run = at ? manager.getByTestId('bw-mm-free386-run') :
            manager.locator('[data-machine-media="freedos-xt"]').getByRole('button', {name: 'Run', exact: true});
        const imageName = `freedos-${at ? 1200 : 720}.img`;
        const [download] = await Promise.all([
            page.waitForResponse(response => response.url().endsWith(`/dos-guest-media/${imageName}`) && response.ok()),
            run.click()
        ]);
        assert.equal(new URL(download.url()).hostname, 'raw.githubusercontent.com');
        await manager.waitFor({state: 'hidden'});
        await canvas.waitFor();
        await waitText(/A:\\>\s*$/m);
        await canvas.click();
        await command('dir');
        await waitText(/KERNEL\s+SYS/);
        await waitText(/FDAUTO\s+BAT/);
        await command('ver');
        await waitText(/A:\\>ver[\s\S]+FreeCom version/i);
        assert.deepEqual(errors, []);
        console.log(`FreeDOS ${profile.toUpperCase()} downloaded ${imageName}, reached A:\\> and accepted DIR and VER.`);
    } catch (error) {
        console.error(errors, await manager.allTextContents());
        if (await canvas.isVisible()) console.error(await page.evaluate(screenText));
        throw error;
    } finally {
        await page.close();
    }
}

try {
    await Promise.all((selection ? [selection] : ['xt', 'at']).map(verify));
} finally {
    await browser.close();
}
