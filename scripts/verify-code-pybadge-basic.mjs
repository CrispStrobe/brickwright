// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {compileSource} from '../packages/crisp-basic/src/compiler/index.mjs';
import pybadgeExamples from '../overlay/scratch-gui/src/lib/code-example-pybadge-basic.js';
import {openCodeActions, selectCodeLanguage} from './lib-code-actions.mjs';
import {typeIntoEditor} from './lib/type-into-editor.mjs';
import {captureControllerVdu, waitForControllerVdu} from './lib/controller-vdu-output.mjs';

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
    await captureControllerVdu(page);
    await page.goto(url, {waitUntil: 'domcontentloaded'});
    await page.waitForFunction(() => !!document.createElement('canvas').getContext('webgl'), null, {timeout: 10_000});
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    const machine = page.getByTestId('bw-device-select');
    await machine.selectOption('pybadge');
    await page.locator('[data-code-language-tab="basic"]').click();
    assert.equal(await page.getByTestId('bw-basic-profile').inputValue(), 'source:pybadge');
    const toggleMatrix = async () => {
        await openCodeActions(page);
        await page.getByTestId('bw-matrix-toggle-menu').click();
    };
    await toggleMatrix();
    const matrix = page.getByTestId('bw-matrix-panel');
    await matrix.getByTestId('bw-matrix-machine-filter').selectOption('pybadge');
    await matrix.getByTestId('bw-matrix-language-filter').selectOption('basic');
    const basicCell = matrix.getByTestId('bw-matrix-cell-basic-pybadge');
    await basicCell.locator('[data-profile-id="crispbasic-pybadge-uart"][data-profile-kind="simulator"][data-profile-available="true"]').waitFor();
    await basicCell.locator('[data-profile-id="bw-basic-run-pybadge-tft"][data-profile-kind="simulator"][data-profile-available="true"]').waitFor();
    await basicCell.locator('[data-profile-id="source:pybadge"][data-profile-kind="export"][data-profile-runnable="false"]').waitFor();
    assert.equal(await basicCell.locator('[data-profile-kind="browser"]').count(), 0);
    await toggleMatrix();
    await matrix.waitFor({state: 'detached'});
    await page.getByTestId('bw-code-examples-trigger').click();
    await page.getByTestId('bw-code-examples-picker').getByText('Send a greeting over USB serial', {exact: true}).click();
    await page.getByTestId('bw-code-editor').locator('.cm-content').getByText(/HELLO, PYBADGE!/).waitFor();
    await page.getByTestId('bw-code-primary-download-options').selectOption('bw-basic-compile');
    const [download] = await Promise.all([
        page.waitForEvent('download'),
        page.getByRole('button', {name: 'Download C source for Adafruit PyBadge', exact: true}).click()
    ]);
    assert.equal(download.suggestedFilename(), 'pybadge-basic.c');
    const downloaded = await readFile(await download.path(), 'utf8');
    assert.match(downloaded, /^\/\* CrispBASIC C99 target: pybadge \*\//);
    assert.match(downloaded, /crispbasic_sdk_init/);
    const greeting = pybadgeExamples.find(example => example.id === 'basic-pybadge-usb-greeting');
    const expectedC = '/* CrispBASIC C99 target: pybadge */\n' +
        compileSource(greeting.source, {target: 'pybadge', filename: 'editor.bas'}).c;
    const digest = bytes => createHash('sha256').update(bytes).digest('hex');
    assert.equal(digest(downloaded), digest(expectedC), 'the download must compile the selected BASIC listing');
    assert.equal(requests.length, 0, 'C99 export uses the bundled compiler');
    assert.equal(await machine.inputValue(), 'pybadge');
    assert.equal(await page.getByTestId('bw-basic-profile').inputValue(), 'source:pybadge');
    const serial = page.locator('[data-bw-stage-dock=controller]').getByTestId('bw-serial-console');
    const debuggerPanel = page.locator('[data-debug-panel]');
    const firmware = debuggerPanel.locator('[data-firmware-chip]');
    const tftRun = page.getByTestId('bw-basic-run-pybadge-tft');
    const run = async (control, text, timeout) => {
        const [response] = await Promise.all([
            page.waitForResponse(reply => compile(reply.request()), {timeout: 320_000}), control.click()
        ]);
        if (!response.ok()) assert.fail(await response.text());
        assert.equal(response.request().postDataJSON().tft === true, control === tftRun);
        const source = response.request().postDataJSON().source;
        const {elf} = await response.json();
        const binding = createHash('sha256').update(source).digest('hex');
        assert.ok(Buffer.from(elf, 'base64').includes(`bw-pybadge-source:${binding}`));
        if (text) {
            try {
                await serial.filter({hasText: text}).waitFor({timeout});
            } catch (error) {
                const output = await serial.allTextContents();
                throw new Error(`PyBadge serial did not emit ${text}. Captured: ${JSON.stringify(output)}`, {cause: error});
            }
        }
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
    await run(page.getByTitle('Go', {exact: true}), 'GO!', 120_000);
    assert.deepEqual((await serial.innerText()).trim().split(/\s+/), ['5', '4', '3', '2', '1', 'GO!']);
    assert.equal(await serial.filter({hasText: 'HELLO, PYBADGE!'}).count(), 0);
    assert.equal(requests.length, 2);
    assert.match(requests[1], /PROCdelay\(200\)/);
    await typeIntoEditor(page, [
        'PROCpinMode(5, "input-pullup")',
        'PROCpinMode(13, "output")',
        'REPEAT',
        'PROCdigitalWrite(13, 1 - FNdigitalRead(5))',
        'PROCdelay(10)',
        'UNTIL FALSE'
    ].join('\n'));
    await run(page.getByTestId('bw-basic-run-pybadge'));
    const pins = page.locator('[data-bw-stage-dock=controller]').getByRole('group', {name: 'PyBadge GPIO'});
    const button = pins.getByRole('button', {name: 'D5 button'});
    const d13 = pins.getByTestId('bw-pybadge-d13-output');
    await d13.getByText('D13 off').waitFor();
    await button.focus();
    await page.keyboard.down('Space');
    await d13.getByText('D13 on').waitFor();
    await page.keyboard.up('Space');
    await d13.getByText('D13 off').waitFor();
    await button.hover();
    await page.mouse.down();
    await d13.getByText('D13 on').waitFor();
    await button.dispatchEvent('pointercancel');
    await d13.getByText('D13 off').waitFor();
    await page.mouse.up();
    await page.getByTestId('bw-code-examples-trigger').click();
    await page.getByTestId('bw-code-examples-picker')
        .getByText('Draw a line and rectangle on the PyBadge TFT', {exact: true}).click();
    await run(tftRun, 'TFT READY', 120_000);
    const tft = page.getByTestId('bw-ctl-widget-PyBadge TFT');
    await tft.waitFor({state: 'visible'});
    await page.waitForFunction(() => {
        const canvas = document.querySelector('[data-testid="bw-ctl-widget-PyBadge TFT"] canvas');
        if (canvas?.width !== 128 || canvas.height !== 160) return false;
        const {data} = canvas.getContext('2d').getImageData(0, 0, 128, 160);
        const pixel = (x, y) => data.slice((y * 128 + x) * 4, (y * 128 + x) * 4 + 3).join();
        return pixel(0, 159) === '255,0,255' && pixel(127, 159) === '255,0,255' &&
            pixel(20, 86) === '0,255,0';
    }, undefined, {timeout: 30_000});
    await page.getByTestId('bw-code-examples-trigger').click();
    await page.getByTestId('bw-code-examples-picker')
        .getByText('Send a greeting over USB serial', {exact: true}).click();
    await run(page.getByTestId('bw-basic-run-pybadge'), 'HELLO, PYBADGE!');
    await tft.waitFor({state: 'detached'});
    assert.equal(requests.length, 5, 'each PyBadge run compiled the selected firmware mode');
    const boardBuilds = requests.length;
    await machine.selectOption('riscv32');
    await tft.waitFor({state: 'detached'});
    await serial.waitFor({state: 'detached'});
    await firmware.waitFor({state: 'detached'});
    await pins.waitFor({state: 'detached'});
    await machine.selectOption('');
    await selectCodeLanguage(page, '📺 BAS');
    assert.equal(await page.getByTestId('bw-basic-profile').inputValue(), 'crispbasic');
    await typeIntoEditor(page, 'FOR I = 1 TO 5\nPRINT I\nNEXT I\nEND');
    await page.getByTestId('bw-basic-run').click();
    await waitForControllerVdu(page, '         1         2         3         4         5');
    assert.equal(requests.length, boardBuilds, 'in-app execution uses the bundled interpreter');
    assert.equal(pickers, 0);
    console.log('BASIC passed in-app interpretation, the PyBadge matrix, C99 Download, Code Run, green flag, GPIO, TFT, Stop, and target change.');
} finally {
    await browser.close();
}
