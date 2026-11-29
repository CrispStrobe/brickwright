// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {chromium} from 'playwright';

const [url, floppy, archive, editedBook] = process.argv.slice(2);
assert.ok(url && floppy && archive && editedBook, 'Pass the app URL, FreeDOS boot media, original reader ZIP, and rebuilt AMB.');
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
const page = await browser.newPage({viewport: {width: 1550, height: 980}, locale: 'en-US', serviceWorkers: 'block'});
page.setDefaultTimeout(90000);
const errors = [];
page.on('pageerror', error => errors.push(error.message));
page.on('crash', () => errors.push('Chromium page crashed.'));
await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
const dialog = page.getByTestId('bw-machine-manager');
const controller = page.getByTestId('bw-machine-console');
const canvas = controller.getByTestId('bw-machine-canvas');
const launch = async book => {
    await page.getByTestId('bw-file-menu-trigger').click();
    await page.getByRole('menuitem', {name: 'Machines…', exact: true}).click();
    await dialog.getByRole('searchbox', {name: 'Search firmware'}).fill('AMB Reader');
    const row = dialog.locator('[data-machine-media="amb-reader"]');
    const run = row.getByRole('button', {name: 'Run', exact: true});
    await row.getByTestId('bw-mm-freedos-guest-media').setInputFiles(floppy);
    assert.equal(await run.isDisabled(), true);
    await row.getByTestId('bw-mm-freedos-guest-package').setInputFiles(archive);
    if (book) await row.getByTestId('bw-mm-freedos-guest-book').setInputFiles(book);
    await page.evaluate(() => { window.__ambPriorTarget = window.__benchTarget; });
    await run.click();
    await dialog.waitFor({state: 'hidden'});
    await page.waitForFunction(() => window.__benchTarget && window.__benchTarget !== window.__ambPriorTarget);
    await canvas.waitFor();
};
const videoText = () => {
    const bytes = window.__benchTarget?.readMem('mem', 0xb8000, 4000);
    return bytes && String.fromCharCode(...bytes.filter((_, index) => index % 2 === 0));
};
const waitText = (text, absent = '') => page.waitForFunction(
    `(() => { const screen = (${videoText})(); return screen?.includes(${JSON.stringify(text)}) &&
        (!${JSON.stringify(absent)} || !screen.includes(${JSON.stringify(absent)})); })()`, null, {polling: 250}
);
try {
    await page.goto(url, {waitUntil: 'domcontentloaded'});
    await launch();
    await waitText('Disks and saved work');
    await canvas.click();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    await waitText('Floppy Workshop');
    await page.keyboard.press('Escape');
    await waitText('Disks and saved work', 'Floppy Workshop');
    await page.getByTestId('bw-machine-fullscreen').click();
    await page.getByRole('button', {name: 'Exit full screen', exact: true}).click();

    await launch(editedBook);
    await waitText('Disks and saved work');
    await canvas.click();
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    await waitText('Floppy Workshop Revised');
    assert.deepEqual(errors, []);
    console.log('AMB Reader followed a link, returned to the index, and displayed the revised article from a locally rebuilt AMB.');
} catch (error) {
    console.error(errors, await dialog.getByTestId('bw-mm-status').allTextContents(), await page.evaluate(videoText));
    throw error;
} finally {
    await browser.close();
}
