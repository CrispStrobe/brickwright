// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {chromium} from 'playwright';
import {typeIntoEditor} from './lib/type-into-editor.mjs';

const url = process.argv[2];
assert.ok(url, 'Pass the URL of the assembled Brickwright frontend');
const compilerUrl = process.argv[3] || 'http://127.0.0.1:8788/compile';
const browser = await chromium.launch({
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
    headless: process.env.BW_BROWSER_HEADED !== '1'
});
try {
    const page = await browser.newPage({viewport: {width: 1560, height: 960}, locale: 'en-US', serviceWorkers: 'block'});
    page.setDefaultTimeout(30_000);
    await page.addInitScript(() => {
        localStorage.setItem('bw-starter-v1-complete', '1');
        localStorage.setItem('bw-right-pane-hidden', '0');
    });
    const requests = [];
    let pickers = 0;
    page.on('filechooser', () => { pickers++; });
    page.on('dialog', dialog => dialog.accept());
    const compile = request => request.method() === 'POST' && request.url() === compilerUrl &&
        request.postDataJSON()?.contract === 1;
    page.on('request', request => { if (compile(request)) requests.push(request.postDataJSON().source); });
    await page.goto(url, {waitUntil: 'domcontentloaded'});
    await page.waitForFunction(() => !!document.createElement('canvas').getContext('webgl'), null, {timeout: 10_000});
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    const machine = page.getByTestId('bw-device-select');
    await machine.selectOption('pybadge');
    await page.locator('[data-code-language-tab="basic"]').click();
    assert.equal(await page.getByTestId('bw-basic-profile').inputValue(), 'source:pybadge');
    await page.getByTestId('bw-code-examples-trigger').click();
    await page.getByTestId('bw-code-examples-picker').getByText('Send a greeting over USB serial', {exact: true}).click();
    const serial = page.locator('[data-bw-stage-dock=controller]').getByTestId('bw-serial-console');
    const debuggerPanel = page.locator('[data-debug-panel]');
    const firmware = debuggerPanel.locator('[data-firmware-chip]');
    const run = async (control, text, timeout) => {
        const [response] = await Promise.all([
            page.waitForResponse(reply => compile(reply.request()), {timeout: 320_000}), control.click()
        ]);
        if (!response.ok()) assert.fail(await response.text());
        const source = response.request().postDataJSON().source;
        const {elf} = await response.json();
        const binding = createHash('sha256').update(source).digest('hex');
        assert.ok(Buffer.from(elf, 'base64').includes(`bw-pybadge-source:${binding}`));
        await serial.filter({hasText: text}).waitFor({timeout});
    };
    await run(page.getByTestId('bw-basic-run-pybadge'), 'HELLO, PYBADGE!');
    const view = page.getByTestId('bw-right-pane-view');
    if (await view.isVisible()) await view.selectOption({label: 'Debugger'});
    else await page.getByTitle('Debugger', {exact: true}).click();
    await firmware.filter({hasText: 'pybadge-basic.elf'}).waitFor();
    const stop = debuggerPanel.getByRole('button', {name: 'Stop', exact: true});
    await stop.click();
    await firmware.waitFor({state: 'detached'});
    await typeIntoEditor(page, 'FOR I% = 5 TO 1 STEP -1\nPRINT I%\nPROCdelay(200)\nNEXT I%\nPRINT "GO!"\nEND');
    await run(page.getByTitle('Go', {exact: true}), 'GO!', 12_000);
    assert.deepEqual((await serial.innerText()).trim().split(/\s+/), ['5', '4', '3', '2', '1', 'GO!']);
    assert.equal(await serial.filter({hasText: 'HELLO, PYBADGE!'}).count(), 0);
    assert.equal(requests.length, 2);
    assert.match(requests[1], /PROCdelay\(200\)/);
    await machine.selectOption('riscv32');
    await serial.waitFor({state: 'detached'});
    await firmware.waitFor({state: 'detached'});
    assert.equal(pickers, 0);
    console.log('PyBadge CrispBASIC passed Code Run, the timed green-flag countdown, Stop, and target change.');
} finally {
    await browser.close();
}
