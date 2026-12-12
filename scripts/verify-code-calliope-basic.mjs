// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {selectCodeLanguage} from './lib-code-actions.mjs';
import {typeIntoEditor} from './lib/type-into-editor.mjs';
import {CALLIOPE_BASIC_PROFILE, CALLIOPE_BASIC_RUN_ACTION, CALLIOPE_BASIC_TARGET}
    from '../overlay/scratch-gui/src/lib/bw-debug/calliope-basic-firmware.js';

const [url, compiler] = process.argv.slice(2);
assert.ok(url && compiler, 'Pass the assembled Brickwright URL and Calliope compiler endpoint.');
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
const page = await browser.newPage({viewport: {width: 1600, height: 980}, locale: 'en-US', serviceWorkers: 'block'});
try {
    page.setDefaultTimeout(30_000);
    page.on('dialog', dialog => dialog.accept());
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.addInitScript(() => {
        localStorage.setItem('bw-starter-v1-complete', '1');
        localStorage.setItem('bw-diagnostic-capture', '1');
        localStorage.setItem('bw-right-pane-hidden', '0');
        const seen = new WeakSet();
        window.__calliopeFirmwareLaunches = 0;
        window.addEventListener('bw-asm-rom-ready', ({detail}) => {
            if (detail?.target !== 'calliopemini' || seen.has(detail)) return;
            seen.add(detail);
            window.__calliopeFirmwareLaunches++;
        });
    });
    await page.goto(url, {waitUntil: 'domcontentloaded'});
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    await selectCodeLanguage(page, '📺 BAS');

    const machine = page.getByTestId('bw-device-select');
    const run = page.getByTestId(CALLIOPE_BASIC_RUN_ACTION);
    const pin = page.getByTestId('bw-calliope-p3-output');
    const terminal = page.getByTestId('bw-machine-terminal').filter({has: pin});
    const serial = terminal.getByTestId('bw-serial-console');
    const stop = page.getByRole('img', {name: 'Stop', exact: true});
    const selectCalliope = async () => {
        await machine.selectOption('calliopemini');
        await page.waitForFunction(profile =>
            document.querySelector('[data-testid="bw-basic-profile"]')?.value === profile, CALLIOPE_BASIC_PROFILE);
    };
    const compile = async button => {
        const [response] = await Promise.all([
            page.waitForResponse(reply => reply.url() === compiler && reply.request().method() === 'POST',
                {timeout: 75_000}),
            button.click()
        ]);
        assert.ok(response.ok(), `Calliope compiler returned ${response.status()}`);
        assert.equal(response.request().postDataJSON().contract, 1);
        return response;
    };

    await selectCalliope();
    await page.getByTestId('bw-code-examples-trigger').click();
    const examples = page.getByTestId('bw-code-examples-picker');
    const echo = examples.getByRole('button', {name: 'Read and echo a Calliope serial line', exact: true});
    await echo.waitFor();
    assert.equal(await examples.getByTestId('bw-catalog-item').count(), 12);
    await echo.click();
    await page.locator('.cm-content').getByText(/INPUT LINE/).waitFor();

    const first = await compile(run);
    assert.match(first.request().postDataJSON().source, /INPUT LINE/);
    const receipt = await first.json();
    assert.equal(receipt.target, CALLIOPE_BASIC_TARGET);
    assert.equal(receipt.contract, 1);
    await serial.filter({hasText: 'Type a line?'}).waitFor();

    const line = 'Calliope UART echo';
    await terminal.getByTestId('bw-serial-input').fill(line);
    await terminal.getByTestId('bw-serial-send').click();
    await serial.filter({hasText: `${line.length} characters`}).waitFor();
    assert.match(await serial.innerText(), /Received\s+Calliope UART echo\s+18 characters/);
    await stop.click();
    await terminal.waitFor({state: 'detached'});

    const edited = 'PROCpinMode(3,"output")\nPROCdigitalWrite(3,1)\nPRINT ;"GREEN FLAG P3=";FNdigitalRead(3)\n' +
        'PROCdelay(2500)\nPROCdigitalWrite(3,0)\nPRINT "P3 LOW"\nEND\n';
    await typeIntoEditor(page, edited);
    const second = await compile(page.getByTitle('Go', {exact: true}));
    assert.match(second.request().postDataJSON().source, /GREEN FLAG P3/);
    assert.equal((await second.json()).target, CALLIOPE_BASIC_TARGET);
    await serial.filter({hasText: 'GREEN FLAG P3=1'}).waitFor();
    await pin.filter({hasText: /P3 high/}).waitFor();
    await pin.filter({hasText: /P3 low/}).waitFor({timeout: 120_000});

    await machine.selectOption('microbit');
    await terminal.waitFor({state: 'detached'});
    assert.equal(await machine.inputValue(), 'microbit');
    await selectCalliope();
    await typeIntoEditor(page, 'PRINT "WRONG TARGET MUST NOT RUN"\nEND\n');
    await page.route(compiler, route => route.request().method() === 'POST' ?
        route.fulfill({
            headers: {'access-control-allow-origin': new URL(url).origin},
            json: {...receipt, target: 'microbit-v2'}
        }) : route.continue());
    const rejected = await compile(run);
    assert.equal((await rejected.json()).target, 'microbit-v2');
    await page.getByTestId('bw-crispbasic-diagnostic').filter({hasText: 'wrong firmware target'}).waitFor();
    assert.equal(await terminal.count(), 0);
    assert.equal(await page.evaluate(() => window.__calliopeFirmwareLaunches), 2);
    assert.deepEqual(errors, []);
    console.log('Calliope BASIC passed profile selection, twelve lessons, UART echo, Stop, green flag P3 output, machine switch, and wrong-target rejection.');
} catch (error) {
    const trace = await page.evaluate(() => JSON.parse(sessionStorage.getItem('bw-diagnostic-session-v1') || '[]')
        .filter(row => ['code', 'controls', 'examples', 'debug'].includes(row.area)).slice(-20)).catch(() => []);
    console.error('Recent Code and Run diagnostics:', JSON.stringify(trace, null, 2));
    throw error;
} finally {
    await browser.close();
}
