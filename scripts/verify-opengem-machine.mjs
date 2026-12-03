// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {chromium} from 'playwright';

const [url, media] = process.argv.slice(2);
const auto = media === '--download';
assert.ok(url && media, 'Pass the built app URL and the official FreeDOS 1.4 ZIP or 120m/x86BOOT.img.');
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
const page = await browser.newPage({viewport: {width: 1480, height: 1000}, locale: 'en-US', serviceWorkers: 'block'});
page.setDefaultTimeout(120000);
await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
const errors = [];
page.on('pageerror', error => errors.push(error.message));
page.on('crash', () => errors.push('Chromium page crashed.'));
const manager = page.getByTestId('bw-machine-manager');
const canvas = page.getByTestId('bw-machine-canvas');

function hasDesktop () {
    const canvas = document.querySelector('[data-testid="bw-machine-canvas"]');
    if (canvas?.width !== 640 || canvas.height !== 480) return false;
    const context = canvas.getContext('2d');
    const ink = (x, y, width, height) => {
        const {data} = context.getImageData(x, y, width, height);
        let count = 0;
        for (let offset = 0; offset < data.length; offset += 4) {
            if (data[offset] < 80 && data[offset + 1] < 80 && data[offset + 2] < 80) count++;
        }
        return count;
    };
    // Menu captions and the A: icon distinguish the desktop from startup frames.
    const menuCaptions = ink(10, 0, 172, 16);
    const floppyIcon = ink(552, 26, 79, 33);
    const dropdown = ink(20, 21, 290, 95);
    const diskContents = ink(45, 355, 480, 76);
    return menuCaptions >= 110 && menuCaptions < 1500 && floppyIcon >= 90 && floppyIcon < 900 && diskContents > 350 &&
        dropdown < 50;
}

try {
    await page.goto(url, {waitUntil: 'domcontentloaded'});
    await page.getByTestId('bw-file-menu-trigger').click();
    await page.getByRole('menuitem', {name: 'Machines…', exact: true}).click();
    await manager.getByRole('combobox', {name: 'Machine type'}).selectOption('i80386');
    const row = manager.locator('[data-machine-media="opengem"]');
    const run = row.getByRole('button', {name: 'Run', exact: true});
    assert.ok(await run.isEnabled());
    await row.getByTestId('bw-mm-item-info').click();
    assert.equal(await row.getByRole('link', {name: 'GPL-2.0-or-later'}).count(), 1);
    assert.equal(await row.getByRole('link', {name: 'CuteMouse'}).count(), 1);
    if (!auto) await row.getByTestId('bw-mm-freedos-guest-media').setInputFiles(media);
    const bootDownload = auto && page.waitForResponse(response =>
        response.url().endsWith('/projects/dos-guest-media/freedos-1200.img') && response.ok());
    await run.click();
    if (bootDownload) await bootDownload;
    await manager.waitFor({state: 'hidden'});
    await canvas.waitFor();
    await page.waitForFunction(hasDesktop, false, {polling: 250});
    const startNs = await page.evaluate(() => Number(window.__benchTarget.timeNs()));
    await page.waitForFunction(start => Number(window.__benchTarget.timeNs()) >= start + 7_000_000_000, startNs);
    const liveFrame = await page.evaluate(() => {
        const {width, height, unsupported} = window.__benchTarget?.video?.() || {};
        return {width, height, unsupported};
    });
    assert.deepEqual([liveFrame.width, liveFrame.height], [640, 480], liveFrame.unsupported || 'OpenGEM live VGA frame');
    console.log('OpenGEM booted to its 640 × 480 desktop in Controller.');

    const bounds = await canvas.boundingBox();
    assert.ok(bounds, 'The guest desktop has a visible screen.');
    const x = bounds.x + bounds.width / 2;
    const y = bounds.y + bounds.height / 2;
    const snapshot = () => canvas.evaluate(screen =>
        Array.from(screen.getContext('2d').getImageData(20, 20, 600, 440).data));
    const waitForPointerMotion = before => page.waitForFunction(pixels => {
        const screen = document.querySelector('[data-testid="bw-machine-canvas"]');
        const next = screen.getContext('2d').getImageData(20, 20, 600, 440).data;
        let changed = 0;
        for (let at = 0; at < next.length; at += 4) {
            if (next[at] !== pixels[at] || next[at + 1] !== pixels[at + 1] || next[at + 2] !== pixels[at + 2]) {
                changed++;
            }
        }
        // A pointer changes only a few pixels. A redraw or opening a menu is a different event.
        return changed >= 6 && changed <= 800;
    }, before, {polling: 200, timeout: 15000});

    await page.getByTestId('bw-machine-console').focus();
    await page.mouse.move(x, y);
    const before = await snapshot();
    await page.mouse.move(x + 32, y + 24, {steps: 4});
    await waitForPointerMotion(before);
    const moved = await snapshot();
    await page.mouse.move(x, y, {steps: 4});
    await waitForPointerMotion(moved);
    console.log('The guest desktop redrew its pointer in response to Controller movement in both directions.');

    const fullscreen = page.getByTestId('bw-machine-fullscreen');
    await fullscreen.click();
    await fullscreen.getByText('Exit full screen', {exact: true}).waitFor();
    await fullscreen.click();
    await fullscreen.getByText('Full screen', {exact: true}).waitFor();
    await page.getByTestId('bw-machine-console').getByRole('button', {name: 'Save image', exact: true}).waitFor();
    assert.deepEqual(errors, []);
} catch (error) {
    console.error(errors, await manager.allTextContents());
    if (process.env.OPENGEM_FAILURE_SCREEN && await canvas.isVisible()) {
        await canvas.screenshot({path: process.env.OPENGEM_FAILURE_SCREEN});
    }
    throw error;
} finally {
    await browser.close();
}
