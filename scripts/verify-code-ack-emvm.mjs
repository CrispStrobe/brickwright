// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {selectCodeLanguage} from './lib-code-actions.mjs';
import {typeIntoEditor} from './lib/type-into-editor.mjs';
import {validateEmvmImage} from '../overlay/scratch-gui/static/ack-emvm/runtime.mjs';

const url = process.argv[2];
assert.ok(url, 'Pass the assembled Brickwright URL.');
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
try {
    const page = await browser.newPage({viewport: {width: 1650, height: 1050}, locale: 'en-US', serviceWorkers: 'block'});
    page.setDefaultTimeout(45000);
    const origin = new URL(url).origin;
    await page.route('**/*', route =>
        new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
    await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
    const posts = [];
    page.on('request', request => { if (request.method() === 'POST') posts.push(request.url()); });
    const picker = page.getByTestId('bw-device-select');
    const serial = page.getByTestId('bw-serial-console').and(page.getByLabel('EMVM console', {exact: true}));
    const run = page.getByTestId('bw-ack-in-app-emvm-run');
    const runChoices = page.getByTestId('bw-code-primary-run-options');
    const downloadChoices = page.getByTestId('bw-code-primary-download-options');
    const awaitEnabled = async () => page.locator('[data-testid="bw-ack-in-app-emvm-run"]:enabled').waitFor();
    await page.goto(url);
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    for (const [label, language] of [['🔧 C', 'c'], ['Pascal', 'pascal'], ['Modula-2', 'modula2'], ['ACK BAS', 'ack-basic']]) {
        await selectCodeLanguage(page, label);
        const profile = page.getByTestId(`bw-${language}-profile`);
        if (await profile.isVisible()) await profile.selectOption('bw-ack-in-app-emvm-run');
        else await runChoices.selectOption('bw-ack-in-app-emvm-run');
        await page.getByTestId('bw-code-examples-trigger').click();
        const examples = page.getByTestId('bw-code-examples-picker');
        await examples.getByRole('button', {name: 'Print 42 in EMVM', exact: true}).click();
        await examples.waitFor({state: 'hidden'});
        if (await profile.isVisible()) assert.equal(await profile.inputValue(), 'bw-ack-in-app-emvm-run');
        await run.click();
        await serial.getByText('EMVM 42', {exact: true}).waitFor();
        await awaitEnabled();
        assert.equal(await picker.inputValue(), '');
        const emvmDownload = downloadChoices.getByRole('option', {name: 'ACK .OUT · EMVM console', exact: true});
        assert.equal(await emvmDownload.count(), 1);
        await downloadChoices.selectOption({label: await emvmDownload.textContent()});
        const [download] = await Promise.all([page.waitForEvent('download'), page.getByTestId('bw-code-primary-download').click()]);
        assert.equal(download.suggestedFilename(), 'ack-emvm.out');
        validateEmvmImage(await readFile(await download.path()));
        await awaitEnabled();
        if (language === 'c') {
            await runChoices.selectOption('bw-ack-in-app-cpm-run');
            await serial.waitFor({state: 'detached'});
        }
        console.log(`${label}: Scratch stage example ran in EMVM and downloaded 16-bit e.out bytecode.`);
    }

    await selectCodeLanguage(page, '🔧 C');
    await typeIntoEditor(page, 'int main(void) { volatile int zero = 0; return 42 / zero; }');
    await runChoices.selectOption('bw-ack-in-app-emvm-run');
    await run.click();
    await awaitEnabled();
    await page.getByTestId('bw-code-info').click();
    await page.getByText(/EMVM trap 6 at PC/).waitFor();
    await page.getByTestId('bw-code-info').click();

    await typeIntoEditor(page, '#include <stdio.h>\nint main(void) { volatile unsigned x=0; puts("Still running"); fflush(stdout); while (1) x++; }');
    const isEmvm = worker => worker.url().endsWith('/ack-emvm/worker.mjs');
    const start = () => Promise.all([page.waitForEvent('worker', isEmvm), run.click()]);
    const awaitTerminate = async () => {
        const deadline = Date.now() + 5000;
        while (page.workers().some(isEmvm) && Date.now() < deadline) {
            await new Promise(resolve => setTimeout(resolve, 20));
        }
        assert.ok(!page.workers().some(isEmvm));
    };
    await start();
    await serial.getByText('Still running', {exact: true}).waitFor();
    await page.getByTestId('bw-code-stop').click();
    await awaitEnabled();
    await awaitTerminate();
    await start();
    await serial.getByText('Still running', {exact: true}).waitFor();
    await picker.selectOption('z80');
    await serial.waitFor({state: 'detached'});
    await awaitTerminate();
    assert.deepEqual(posts, []);
    console.log('The guest trap appeared in Code notices. Stop and machine replacement released the worker after live output.');
} finally {
    await browser.close();
}
