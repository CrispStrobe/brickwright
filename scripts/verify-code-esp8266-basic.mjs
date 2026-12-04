// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {selectCodeLanguage} from './lib-code-actions.mjs';
import {typeIntoEditor} from './lib/type-into-editor.mjs';

const [url, compiler] = process.argv.slice(2);
assert.ok(url && compiler, 'Pass the assembled Brickwright URL and ESP8266 compiler endpoint.');
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
try {
    const page = await browser.newPage({viewport: {width: 1600, height: 980}, locale: 'en-US', serviceWorkers: 'block'});
    page.setDefaultTimeout(30_000);
    page.on('dialog', dialog => dialog.accept());
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.addInitScript(() => {
        localStorage.setItem('bw-starter-v1-complete', '1');
        localStorage.setItem('bw-right-pane-hidden', '0');
        window.addEventListener('bw-asm-rom-ready', ({detail}) => {
            if (detail?.target === 'esp8266') window.__esp8266Boot = detail.kind;
        });
    });
    await page.goto(url, {waitUntil: 'domcontentloaded'});
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    await selectCodeLanguage(page, '📺 BAS');
    const machine = page.getByTestId('bw-device-select');
    const profile = page.getByTestId('bw-basic-profile');
    const run = page.getByTestId('bw-basic-esp8266-run');
    const serial = page.getByTestId('bw-ctl-widget-serial');
    const stop = page.getByRole('img', {name: 'Stop', exact: true});
    await machine.selectOption('esp8266');
    await page.waitForFunction(() => document.querySelector('[data-testid="bw-basic-profile"]')?.value === 'source:esp8266');
    assert.equal(await profile.locator('optgroup option[value="crispbasic"]').evaluate(option => option.disabled), true);
    await page.getByTestId('bw-code-examples-trigger').click();
    const examples = page.getByTestId('bw-code-examples-picker');
    const echo = examples.getByRole('button', {name: 'Read a line over UART', exact: true});
    await echo.waitFor();
    assert.equal(await examples.getByTestId('bw-catalog-item').count(), 12);
    await echo.click();
    await page.locator('.cm-content').getByText(/INPUT LINE/).waitFor();

    const compile = async button => {
        const [response] = await Promise.all([
            page.waitForResponse(reply => reply.url() === compiler && reply.request().method() === 'POST'),
            button.click()
        ]);
        return response;
    };
    const first = await compile(run);
    assert.ok(first.ok());
    assert.match(first.request().postDataJSON().source, /INPUT LINE/);
    const receipt = await first.json();
    assert.equal(receipt.bootFormat, 'esp8266-open-runtime');
    assert.equal(receipt.target, 'esp8266');
    await serial.filter({hasText: 'Type a line?'}).waitFor();
    assert.equal(await page.evaluate(() => window.__esp8266Boot), 'esp8266');
    const line = `first-${'0123456789'.repeat(18)}-last`;
    assert.ok(line.length > 128);
    await serial.getByTestId('bw-serial-input').fill(line);
    await serial.getByTestId('bw-serial-send').click();
    await serial.filter({hasText: line}).waitFor();
    assert.match(await serial.innerText(), new RegExp(`${line.length} bytes`));
    await stop.click();
    await serial.waitFor({state: 'detached'});

    await typeIntoEditor(page, 'PRINT (\nEND');
    const rejected = await compile(run);
    assert.equal(rejected.status(), 422);
    await page.getByTestId('bw-crispbasic-diagnostic').waitFor();
    assert.equal(await serial.count(), 0);

    await typeIntoEditor(page, 'PRINT "GREEN FLAG SECOND BOOT"\nPRINT 4.25\nEND\n');
    const second = await compile(page.getByTitle('Go', {exact: true}));
    assert.ok(second.ok());
    await serial.filter({hasText: 'GREEN FLAG SECOND BOOT'}).waitFor();
    await serial.filter({hasText: '4.25'}).waitFor();
    assert.doesNotMatch(await serial.innerText(), /Received/);
    await selectCodeLanguage(page, '🔧 C');
    assert.equal(await machine.inputValue(), 'esp8266');
    await serial.waitFor({state: 'detached'});
    assert.deepEqual(errors, []);
    console.log('ESP8266 Code Run and green flag passed; Controller received a full line beyond the UART FIFO, and Stop, rejection recovery, and switching to C cleared the old session.');
} finally {
    await browser.close();
}
