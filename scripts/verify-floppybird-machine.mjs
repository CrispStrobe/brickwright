// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {chromium} from 'playwright';

const [url] = process.argv.slice(2);
assert.ok(url, 'Pass the URL of the assembled Brickwright frontend.');
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
const page = await browser.newPage({viewport: {width: 1480, height: 980}, locale: 'en-US', serviceWorkers: 'block'});
page.setDefaultTimeout(90000);
await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
const dialog = page.getByTestId('bw-machine-manager');
const controller = page.getByTestId('bw-machine-console');
const canvas = controller.getByTestId('bw-machine-canvas');
const errors = [];
page.on('pageerror', error => errors.push(error.message));
page.on('crash', () => errors.push('Chromium page crashed.'));

function displayState () {
    const screen = document.querySelector('[data-testid="bw-machine-canvas"]');
    if (screen?.width !== 320 || screen.height !== 200) return null;
    const rgba = screen.getContext('2d').getImageData(0, 0, 320, 200).data;
    const colors = new Set();
    for (let pixel = 0; pixel < rgba.length; pixel += 4) {
        colors.add((rgba[pixel] << 16) | (rgba[pixel + 1] << 8) | rgba[pixel + 2]);
    }
    const offset = (50 * 320 + 7) * 4;
    return {colors: colors.size, background: Array.from(rgba.subarray(offset, offset + 3)).join(',')};
}

const frame = async (colors, previous = null) => {
    const result = await page.waitForFunction(
        `(() => {
            const state = (${displayState})();
            return state?.colors === ${colors} && state.background !== ${JSON.stringify(previous)} && state;
        })()`, null, {polling: 200, timeout: 90000});
    return result.jsonValue();
};

try {
    await page.goto(url, {waitUntil: 'domcontentloaded'});
    await page.getByTestId('bw-file-menu-trigger').click();
    await page.getByRole('menuitem', {name: 'Machines…', exact: true}).click();
    await dialog.getByRole('searchbox', {name: 'Search firmware'}).fill('Floppy Bird');
    const run = dialog.locator('[data-machine-media="floppybird"]').getByRole('button', {name: 'Run', exact: true});
    await run.waitFor();
    assert.ok(await run.isEnabled(), 'Floppy Bird is ready without a local image.');
    const [download] = await Promise.all([
        page.waitForResponse(response => {
            const source = new URL(response.url());
            return source.hostname === 'raw.githubusercontent.com' &&
                /^\/icebreaker\/floppybird\/[a-f0-9]{40}\/build\/iso\/floppybird[.]img$/.test(source.pathname);
        }),
        run.click()
    ]);
    assert.ok(download.ok(), 'The publisher floppy was downloaded.');
    await dialog.waitFor({state: 'hidden'});
    await canvas.waitFor();
    const title = await frame(18);

    const fullScreen = page.getByTestId('bw-machine-fullscreen');
    await fullScreen.click();
    await fullScreen.getByText('Exit full screen', {exact: true}).waitFor();
    await canvas.click();
    await page.keyboard.press('Backspace', {delay: 95});
    const recolored = await frame(18, title.background);
    assert.notEqual(recolored.background, title.background);
    await page.keyboard.press('Space', {delay: 95});
    await frame(27);
    await fullScreen.click();
    await fullScreen.getByText('Full screen', {exact: true}).waitFor();
    assert.deepEqual(errors, []);
    console.log('The pinned 386 floppy booted into the title screen, changed palettes, and entered gameplay.');
} catch (error) {
    if (process.env.FLOPPYBIRD_FAILURE_SCREEN && await canvas.isVisible()) {
        await canvas.screenshot({path: process.env.FLOPPYBIRD_FAILURE_SCREEN}).catch(() => {});
    }
    console.error(errors, await dialog.getByRole('alert').allTextContents());
    throw error;
} finally {
    await browser.close();
}
