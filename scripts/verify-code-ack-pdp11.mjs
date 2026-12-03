// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {readFileSync} from 'node:fs';
import {selectCodeLanguage} from './lib-code-actions.mjs';
import {typeIntoEditor} from './lib/type-into-editor.mjs';

const PDP11_KIT_URL = readFileSync(new URL('../overlay/scratch-gui/src/lib/bw-lang/ack-pdp11.js', import.meta.url), 'utf8')
    .match(/export const PDP11_KIT_URL = '([^']+)'/)[1];

const [url, disk] = process.argv.slice(2);
assert.ok(url && disk, 'Pass the assembled Brickwright URL and original unix_v7_rl.dsk');
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
try {
    const page = await browser.newPage({viewport: {width: 1650, height: 1050}, locale: 'en-US', serviceWorkers: 'block'});
    page.setDefaultTimeout(150000);
    page.on('dialog', dialog => dialog.accept());
    const origin = new URL(url).origin;
    const external = [];
    let kitDownloads = 0;
    await page.route('**/*', route => {
        if (route.request().url() === PDP11_KIT_URL) {
            kitDownloads++;
            return route.continue();
        }
        if (new URL(route.request().url()).origin === origin) return route.continue();
        external.push(route.request().url());
        return route.abort();
    });
    await page.addInitScript(() => {
        localStorage.setItem('bw-starter-v1-complete', '1');
        localStorage.setItem('bw-debug-dock', 'controller');
        localStorage.setItem('bw-right-pane-hidden', '0');
        localStorage.setItem('bw-ctl-widgets', JSON.stringify({
            version: 1,
            mode: 'play',
            widgets: [{name: 'cardiac', type: 'machine', config: {face: 'cardiac'},
                layout: {x: 8, y: 8, h: 416, label: 'CARDIAC'}}]
        }));
    });
    let pickerOpenCount = 0;
    page.on('filechooser', () => { pickerOpenCount++; });
    const posts = [];
    page.on('request', request => { if (request.method() === 'POST') posts.push(request.url()); });
    const picker = page.getByTestId('bw-device-select');
    const serial = page.getByTestId('bw-serial-console').and(page.getByLabel('PDP-11 UNIX V7', {exact: true}));
    const run = page.getByTestId('bw-ack-run');
    const awaitEnabled = async () => page.locator('[data-testid="bw-ack-run"]:enabled').waitFor();
    await page.goto(url);
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    const controller = page.getByTestId('bw-controller-canvas');
    const cardiac = page.getByTestId('bw-ctl-machine-header-cardiac');
    if (!await controller.isVisible()) {
        const view = page.getByTestId('bw-right-pane-view');
        if (await view.isVisible()) await view.selectOption('controller');
        else await page.getByTitle('Controller', {exact: true}).click();
    }
    await controller.waitFor();
    await controller.getByText('No widgets yet.', {exact: false}).waitFor();
    assert.equal(await cardiac.count(), 0);
    await selectCodeLanguage(page, '🔧 C');
    await picker.selectOption('cardiac');
    await cardiac.waitFor();
    if (await picker.locator('option[value="pdp11-v7"]').isDisabled()) {
        await picker.selectOption('__all_machines__');
    }
    await picker.selectOption('pdp11-v7');
    await cardiac.waitFor({state: 'detached'});
    for (const [index, language] of ['🔧 C', 'Pascal', 'Modula-2', 'ACK BAS'].entries()) {
        await selectCodeLanguage(page, language);
        await page.getByTestId('bw-code-examples-trigger').click();
        const examples = page.getByTestId('bw-code-examples-picker');
        await examples.getByRole('button', {name: 'Print 42 on UNIX V7', exact: true}).click();
        await examples.waitFor({state: 'hidden'});
        if (await page.getByTestId('bw-code-primary-run-options').count()) {
            await page.getByTestId('bw-code-primary-run-options').selectOption('bw-ack-run');
        }
        if (index === 0) {
            await run.click();
            await page.locator('[data-code-operation-status*="Load unix_v7_rl.dsk"]').waitFor();
            assert.equal(pickerOpenCount, 0);
            const diskButton = page.getByTestId('bw-pdp11-load-disk');
            const dialog = page.getByTestId('bw-pdp11-disk-dialog');
            const chooseDisk = async () => {
                await diskButton.click();
                return Promise.all([page.waitForEvent('filechooser'), dialog.getByTestId('bw-pdp11-import-disk').click()]);
            };
            await diskButton.click();
            await dialog.waitFor();
            const fetchKit = dialog.getByTestId('bw-pdp11-download-disk');
            await fetchKit.click();
            assert.equal(kitDownloads, 0, 'consent gates the Media Lab request');
            await dialog.getByRole('button', {name: 'Cancel', exact: true}).click();
            assert.equal(pickerOpenCount, 0);

            const [invalid] = await chooseDisk();
            await invalid.setFiles({name: 'wrong.dsk', mimeType: 'application/octet-stream',
                buffer: Buffer.alloc(32)});
            await page.getByTestId('bw-code-info').click();
            await page.getByText(/Choose the original UNIX V7 RL02 image/).waitFor();
            await page.getByTestId('bw-code-info').click();
            const [choose] = await chooseDisk();
            await choose.setFiles(disk);
            await page.getByTestId('bw-pdp11-disk-loaded').waitFor();
            await diskButton.click();
            await dialog.getByRole('checkbox').check();
            await fetchKit.click();
            await page.waitForFunction(() => document.querySelector('[data-testid="bw-pdp11-load-disk"]')
                ?.textContent.includes('Change UNIX V7 disk'));
            assert.equal(kitDownloads, 1);
            assert.equal(await serial.count(), 0);
        }
        await run.click();
        await serial.getByText('UNIX V7 42', {exact: true}).waitFor();
        await awaitEnabled();
        assert.equal(await picker.inputValue(), 'pdp11-v7');
        const downloads = page.getByTestId('bw-code-primary-download-options');
        if (await downloads.count()) await downloads.selectOption('bw-ack-download');
        const [download] = await Promise.all([page.waitForEvent('download'), page.getByTestId('bw-code-primary-download').click()]);
        assert.equal(download.suggestedFilename(), 'ack-pdpv7.out');
        assert.deepEqual((await readFile(await download.path())).subarray(0, 2), Buffer.of(7, 1));
        await awaitEnabled();
        console.log(`${language}: Code example executed on V7 and downloaded a 0407 executable.`);
    }

    await selectCodeLanguage(page, '🔧 C');
    await typeIntoEditor(page, '#include <stdio.h>\nint main(void) { puts("Exiting V7"); return 7; }');
    await run.click();
    await serial.getByText('Exiting V7', {exact: true}).waitFor();
    await awaitEnabled();
    await page.getByTestId('bw-code-info').click();
    await page.getByText(/PDP-11 UNIX V7 exited with status 7/).waitFor();
    await page.getByTestId('bw-code-info').click();
    await typeIntoEditor(page, 'int main(void) { volatile unsigned x=0; while (1) x++; }');
    const isPdp11 = worker => worker.url().endsWith('/pdp11/v7-worker.mjs');
    const start = () => Promise.all([page.waitForEvent('worker', isPdp11), run.click()]);
    const awaitTerminate = async () => {
        const deadline = Date.now() + 5000;
        while (page.workers().some(isPdp11) && Date.now() < deadline) {
            await new Promise(resolve => setTimeout(resolve, 20));
        }
        assert.ok(!page.workers().some(isPdp11));
    };
    await start();
    await page.getByTestId('bw-code-stop').click();
    await awaitEnabled();
    await awaitTerminate();
    await start();
    await picker.selectOption('');
    await serial.waitFor({state: 'detached'});
    await awaitTerminate();
    assert.deepEqual(posts, []);
    assert.deepEqual(external.filter(request => request.includes('/pdp11/') || request.includes('ack')), []);
    console.log('Startup hid the saved CARDIAC face. Run opened no picker. Invalid disk was rejected. Stop and machine replacement released the worker. ACK and V7 used local assets.');
} finally {
    await browser.close();
}
