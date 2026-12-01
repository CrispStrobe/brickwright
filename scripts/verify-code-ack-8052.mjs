// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {selectCodeLanguage} from './lib-code-actions.mjs';
import {typeIntoEditor} from './lib/type-into-editor.mjs';
import {validate8051Hex} from '../overlay/scratch-gui/src/lib/bw-asm/stc-image.js';

const url = process.argv[2];
assert.ok(url, 'Pass the assembled Brickwright URL');
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
try {
    const page = await browser.newPage({viewport: {width: 1650, height: 1050}, locale: 'en-US', serviceWorkers: 'block'});
    const origin = new URL(url).origin;
    await page.route('**/*', route =>
        new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
    await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
    const requests = [];
    page.on('request', request => { if (request.method() === 'POST') requests.push(request.url()); });
    const picker = page.getByTestId('bw-device-select');
    const serial = page.locator('[data-testid="bw-serial-console"][aria-label="Generic 8052 · UART"]');
    const run = page.getByTestId('bw-ack-run');
    const awaitEnabled = async () => page.locator('[data-testid="bw-ack-run"]:enabled').waitFor();
    await page.goto(url);
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    await selectCodeLanguage(page, '🔧 C');
    await picker.selectOption('generic-8052');
    await page.waitForFunction(() => document.querySelector('[data-testid="bw-device-select"]')?.value === 'generic-8052');
    for (const language of ['🔧 C', 'Pascal', 'Modula-2', 'ACK BAS']) {
        await selectCodeLanguage(page, language);
        await page.getByTestId('bw-code-examples-trigger').click();
        const examples = page.getByTestId('bw-code-examples-picker');
        await examples.getByRole('button', {name: 'Send 42 over the 8052 UART', exact: true}).click();
        await examples.waitFor({state: 'hidden'});
        if (await page.getByTestId('bw-code-primary-run-options').count()) {
            await page.getByTestId('bw-code-primary-run-options').selectOption('bw-ack-run');
        }
        await run.click();
        await serial.getByText('8052 UART 42', {exact: true}).waitFor();
        await awaitEnabled();
        assert.equal(await picker.inputValue(), 'generic-8052');
        const downloads = page.getByTestId('bw-code-primary-download-options');
        if (await downloads.count()) await downloads.selectOption('bw-ack-download');
        const [download] = await Promise.all([page.waitForEvent('download'), page.getByTestId('bw-code-primary-download').click()]);
        assert.equal(download.suggestedFilename(), 'ack-mcs51.ihx');
        assert.ok(validate8051Hex(await readFile(await download.path(), 'utf8')));
        await awaitEnabled();
        console.log(`${language}: Code example executed on the 8052 and downloaded Intel HEX.`);
    }

    await selectCodeLanguage(page, '🔧 C');
    const source = '#include <stdio.h>\nint main(void) { volatile unsigned int x=0; puts("8052 running"); fflush(stdout); while(1) x++; }';
    await typeIntoEditor(page, source);
    const is8052 = worker => worker.url().endsWith('/emu8052/worker.mjs');
    const start = () => Promise.all([page.waitForEvent('worker', is8052), run.click()]);
    const awaitTerminate = async () => {
        const deadline = Date.now() + 5000;
        while (page.workers().some(is8052) && Date.now() < deadline) {
            await new Promise(resolve => setTimeout(resolve, 20));
        }
        assert.ok(!page.workers().some(is8052));
    };
    await start();
    await serial.getByText('8052 running', {exact: true}).waitFor();
    await page.getByTestId('bw-code-stop').click();
    await awaitEnabled();
    await awaitTerminate();
    await start();
    await serial.getByText('8052 running', {exact: true}).waitFor();
    await picker.selectOption('');
    await serial.waitFor({state: 'detached'});
    await awaitTerminate();
    assert.deepEqual(requests, []);
    assert.equal(await page.getByTestId('bw-code-primary-run-options').locator('option[value="bw-ack-in-app-mcs51-run"]').count(), 0);
    console.log('Stop and machine replacement terminated the 8052 worker and cleared the old controller surface on replacement.');
} finally {
    await browser.close();
}
