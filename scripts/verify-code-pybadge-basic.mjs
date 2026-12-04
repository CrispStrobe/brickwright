// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {chromium} from 'playwright';
import {selectCodeLanguage} from './lib-code-actions.mjs';
import {typeIntoEditor} from './lib/type-into-editor.mjs';

const url = process.argv[2];
assert.ok(url, 'Pass the URL of the assembled Brickwright frontend');
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
try {
    const page = await browser.newPage({viewport: {width: 1560, height: 960}, locale: 'en-US', serviceWorkers: 'block'});
    await page.addInitScript(() => {
        localStorage.setItem('bw-starter-v1-complete', '1');
        localStorage.setItem('bw-right-pane-hidden', '0');
    });
    const requests = [];
    let pickers = 0;
    page.on('filechooser', () => { pickers++; });
    page.on('dialog', dialog => dialog.accept());
    const compile = request => request.method() === 'POST' && new URL(request.url()).port === '8788' &&
        request.postDataJSON()?.contract === 1;
    page.on('request', request => { if (compile(request)) requests.push(request.postDataJSON().source); });
    await page.goto(url, {waitUntil: 'domcontentloaded'});
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    const machine = page.getByTestId('bw-device-select');
    await machine.selectOption('pybadge');
    await selectCodeLanguage(page, '📺 BAS');
    assert.equal(await page.getByTestId('bw-basic-profile').inputValue(), 'source:pybadge');
    await page.getByTestId('bw-code-examples-trigger').click();
    await page.getByTestId('bw-code-examples-picker').getByText('Send a greeting over USB serial', {exact: true}).click();
    const serial = page.getByTestId('bw-serial-console');
    const debuggerPanel = page.locator('[data-debug-panel]');
    const firmware = debuggerPanel.locator('[data-firmware-chip]');
    const run = async (control, text) => {
        const [response] = await Promise.all([
            page.waitForResponse(reply => compile(reply.request()), {timeout: 320_000}), control.click()
        ]);
        if (!response.ok()) assert.fail(await response.text());
        const source = response.request().postDataJSON().source;
        const {elf} = await response.json();
        const binding = createHash('sha256').update(source).digest('hex');
        assert.ok(Buffer.from(elf, 'base64').includes(`bw-pybadge-source:${binding}`));
        await serial.getByText(text, {exact: false}).waitFor();
        await firmware.filter({hasText: 'pybadge-basic.elf'}).waitFor();
    };
    await run(page.getByTestId('bw-basic-run-pybadge'), 'HELLO, PYBADGE!');
    const stop = debuggerPanel.getByRole('button', {name: 'Stop', exact: true});
    await stop.click();
    await firmware.waitFor({state: 'hidden'});
    await typeIntoEditor(page, 'PRINT "PYBADGE GREEN FLAG"\nEND');
    await run(page.getByTitle('Go', {exact: true}), 'PYBADGE GREEN FLAG');
    assert.equal(await serial.getByText('HELLO, PYBADGE!', {exact: false}).count(), 0);
    assert.equal(requests.length, 2);
    assert.match(requests[1], /PYBADGE GREEN FLAG/);
    await machine.selectOption('riscv32');
    await firmware.waitFor({state: 'hidden'});
    assert.equal(pickers, 0);
    console.log('PyBadge CrispBASIC compiles the chosen and edited examples, prints over UART, and releases the debugger on Stop and target change.');
} finally {
    await browser.close();
}
