// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {closeCodeActions, openCodeActions, selectCodeLanguage} from './lib-code-actions.mjs';
import {typeIntoEditor} from './lib/type-into-editor.mjs';

const url = process.argv[2];
assert.ok(url, 'Pass the assembled Brickwright URL');
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
try {
    const page = await browser.newPage({viewport: {width: 1560, height: 960}, locale: 'en-US', serviceWorkers: 'block'});
    page.setDefaultTimeout(30000);
    await page.addInitScript(() => {
        localStorage.setItem('bw-starter-v1-complete', '1');
        // Exercise the file fallback without requiring a physical board.
        Object.defineProperty(navigator, 'serial', {value: undefined, configurable: true});
        Object.defineProperty(navigator, 'usb', {value: {requestDevice () {
            window.__swdChooserCalls = (window.__swdChooserCalls || 0) + 1;
            return Promise.reject(new DOMException('No device selected', 'NotFoundError'));
        }}, configurable: true});
    });
    page.on('dialog', dialog => dialog.accept());
    const compileUrl = 'https://stc-compiler.vercel.app/compile';
    const hex = ':0100000042BD\n:00000001FF\n';
    const bin = Buffer.of(0x42, 0x43);
    // Keep this UI qualification repeatable and offline. The compiler boundary
    // returns known bytes, so each download can be compared byte for byte.
    await page.route(compileUrl, route => route.fulfill({json: {
        success: true,
        base64: (route.request().postDataJSON().format === 'bin' ? bin : Buffer.from(hex)).toString('base64')
    }}));
    await page.goto(url, {waitUntil: 'domcontentloaded'});
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    const machine = page.getByTestId('bw-device-select');
    const onMachine = async target => {
        await machine.selectOption(target);
        await page.waitForFunction(value => document.querySelector('[data-testid="bw-device-select"]').value === value, target);
        await selectCodeLanguage(page, '🔧 C');
    };
    const downloadFrom = async (control, expected) => {
        await openCodeActions(page);
        const [file] = await Promise.all([page.waitForEvent('download'), page.getByTestId(control).click()]);
        assert.deepEqual(await readFile(await file.path()), Buffer.from(expected));
        await closeCodeActions(page);
        return file.suggestedFilename();
    };
    const compileWith = async (control, expected, bytes) => {
        const [request, name] = await Promise.all([
            page.waitForRequest(request => request.url() === compileUrl && request.method() === 'POST'),
            downloadFrom(control, bytes)
        ]);
        assert.deepEqual(request.postDataJSON(), expected);
        return name;
    };

    await onMachine('arduino-nano');
    const sketch = 'void setup() {}\nvoid loop() {}';
    await typeIntoEditor(page, sketch);
    assert.equal(await compileWith('bw-flash-board-menu',
        {code: sketch, language: 'arduino', target: 'arduino-nano', format: 'hex'}, hex), 'sketch.hex');
    assert.match(await downloadFrom('bw-save-file', sketch), /\.c$/i);
    console.log('PASS Nano sketch compiler selection, byte-exact HEX download, and authored C source save');

    const plain = '/* void setup() {} */\nint main(void) { return 0; }';
    await typeIntoEditor(page, plain);
    assert.equal(await compileWith('bw-flash-board-menu',
        {code: plain, language: 'c', target: 'atmega328p', format: 'ihx'}, hex), 'firmware.hex');
    console.log('PASS Nano plain AVR C compiler selection');

    await onMachine('stm32f030');
    const stm = 'int main(void) { for (;;) {} }';
    await typeIntoEditor(page, stm);
    assert.equal(await compileWith('bw-flash-board-menu',
        {code: stm, language: 'c', target: 'stm32f030', format: 'bin'}, bin), 'firmware.bin');
    await openCodeActions(page);
    const [request] = await Promise.all([
        page.waitForRequest(request => request.url() === compileUrl && request.method() === 'POST'),
        page.getByTestId('bw-flash-swd-menu').click()
    ]);
    assert.deepEqual(request.postDataJSON(), {code: stm, language: 'c', target: 'stm32f030', format: 'bin'});
    await page.waitForFunction(() => window.__swdChooserCalls === 1);
    console.log('PASS STM32 authored C UART BIN download and SWD dispatch to the USB picker');
} finally {
    await browser.close();
}
