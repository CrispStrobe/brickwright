// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import path from 'node:path';
import {chromium} from 'playwright';

const [url, mediaDirectory, only] = process.argv.slice(2);
const web = mediaDirectory === '--web';
assert.ok(url && mediaDirectory, 'Pass the app URL and --web, or a directory of verified native fixture archives.');

const fixtures = web ? {
    'sqlite-dos': ['freedos-1200.img', 'sqlite-dos.zip', 'cwsdpmi.zip', 'emu387.zip'],
    'tpasm-dos': ['freedos-1200.img', 'tpasm-dos.zip', 'emu387.zip'],
    'grafx2-dos': ['freedos-1200.img', 'grafx2.zip', 'cwsdpmi.zip', 'emu387.zip', 'cutemouse.zip']
} : {'dojs-dos': ['freedos14', 'dojs', 'djgpp205']};
assert.ok(!only || fixtures[only], `Unknown test profile: ${only}`);

const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
try {
    for (const [profile, expected] of Object.entries(fixtures)) {
        if (only && profile !== only) continue;
        const page = await browser.newPage({viewport: {width: 1550, height: 980}, locale: 'en-US', serviceWorkers: 'block'});
        const requested = [];
        const errors = [];
        page.on('pageerror', error => errors.push(error.stack || error.message));
        await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
        if (web) {
            page.on('response', response => {
                const parsed = new URL(response.url());
                if (response.ok() && parsed.hostname === 'raw.githubusercontent.com' &&
                    parsed.pathname.includes('/projects/dos-guest-media/')) requested.push(parsed.pathname.split('/').pop());
            });
        } else {
            // Replace only native IPC transport. The actual app verifies and boots these bytes.
            await page.route('**/__machine_test_archive__/*', async route => {
                const id = new URL(route.request().url()).pathname.split('/').pop();
                requested.push(id);
                assert.ok(expected.includes(id), id);
                await route.fulfill({path: path.join(mediaDirectory, `${id}.zip`), contentType: 'application/zip'});
            });
            await page.addInitScript(() => {
                window.__TAURI__ = {core: {invoke: async (command, args) => {
                    if (command === 'is_mobile') return false;
                    if (command === 'recent_projects') return [];
                    if (command === 'download_machine_media') {
                        const response = await fetch(`/__machine_test_archive__/${args.artifactId}`);
                        return response.arrayBuffer();
                    }
                    return null;
                }}};
            });
        }
        try {
            await page.goto(url, {waitUntil: 'domcontentloaded'});
            await page.getByTestId('bw-file-menu-trigger').click();
            await page.getByRole('menuitem', {name: 'Machines…', exact: true}).click();
            const dialog = page.getByTestId('bw-machine-manager');
            await dialog.getByRole('combobox', {name: 'Machine type'}).selectOption('i80386');
            const row = dialog.locator(`[data-machine-media="${profile}"]`);
            await row.getByRole('button', {name: 'Run', exact: true}).waitFor();
            assert.equal(await row.locator('input[type="file"]').count(), 0);
            await row.getByTestId('bw-mm-item-info').click();
            assert.ok(await row.locator('input[type="file"]').count() >= 3);
            await row.getByTestId('bw-mm-item-info').click();
            await row.getByRole('button', {name: 'Run', exact: true}).click();
            await dialog.waitFor({state: 'hidden', timeout: 90000});
            assert.deepEqual(requested, expected);
            await page.waitForFunction(id => {
                const screen = document.querySelector('[data-testid="bw-machine-canvas"]');
                if (!screen) return false;
                if (id === 'grafx2-dos' || id === 'dojs-dos') {
                    const graphics = screen.getContext('2d');
                    if (screen.width !== 320) return false;
                    if (id === 'dojs-dos') {
                        if (screen.height !== 240) return false;
                        const green = graphics.getImageData(40, 46, 1, 1).data;
                        return green[0] === 0 && green[1] === 255 && green[2] === 0;
                    }
                    if (screen.height !== 200) return false;
                    const cross = graphics.getImageData(11, 11, 1, 1).data;
                    const palette = graphics.getImageData(257, 164, 1, 1).data;
                    return cross[0] > 80 && cross[0] < 165 && cross[0] === cross[1] && palette[2] > 160;
                }
                const bytes = window.__benchTarget?.readMem('mem', 0xb8000, 4000);
                if (!bytes) return false;
                const lines = Array.from({length: 25}, (_, row) => String.fromCharCode(
                    ...Array.from({length: 80}, (_, col) => bytes[(row * 80 + col) * 2] || 32)).trimEnd()).join('\n');
                return id === 'sqlite-dos' ? /heat\|19\nlight\|54[\s\S]+sqlite>/.test(lines) : /PROG\.HEX ready/.test(lines);
            }, profile, {timeout: 360000, polling: 400});
            assert.deepEqual(errors, []);
            console.log(`${profile}: Run requested ${requested.length} archives and reached its expected Controller output.`);
        } catch (error) {
            console.error(profile, errors, await page.getByTestId('bw-machine-manager').allTextContents());
            throw error;
        } finally {
            await page.close();
        }
    }
} finally {
    await browser.close();
}
