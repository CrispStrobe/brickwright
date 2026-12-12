// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {selectCodeLanguage} from './lib-code-actions.mjs';
import {typeIntoEditor} from './lib/type-into-editor.mjs';

const [url, compiler] = process.argv.slice(2);
assert.ok(url && compiler, 'Pass the assembled Brickwright URL and AVR BASIC compiler base URL.');
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
try {
    const page = await browser.newPage({viewport: {width: 1600, height: 980}, locale: 'en-US', serviceWorkers: 'block'});
    page.setDefaultTimeout(30_000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('dialog', dialog => dialog.accept());
    await page.addInitScript(() => {
        localStorage.setItem('bw-starter-v1-complete', '1');
        localStorage.setItem('bw-right-pane-hidden', '0');
        window.addEventListener('bw-asm-rom-ready', ({detail}) => {
            if (detail?.format === 'avr-sketch') window.__avrBasicLaunch = [detail.firmware.device, detail.kind];
        });
    });
    await page.goto(url, {waitUntil: 'domcontentloaded'});
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    await selectCodeLanguage(page, '📺 BAS');
    const machine = page.getByTestId('bw-device-select');
    const profile = page.getByTestId('bw-basic-profile');
    const serial = page.getByTestId('bw-ctl-widget-serial');
    const run = page.getByTestId('bw-basic-avr-board-run');

    for (const board of ['arduino-nano', 'arduino-mega', 'atmega168p']) {
        await machine.selectOption(board);
        await page.waitForFunction(value => document.querySelector('[data-testid="bw-basic-profile"]')?.value === value,
            `source:${board}`);
        assert.equal(await profile.locator('optgroup option[value="crispbasic"]').evaluate(option => option.disabled), true);
        await page.getByTestId('bw-code-examples-trigger').click();
        const examples = page.getByTestId('bw-code-examples-picker');
        const is168p = board === 'atmega168p';
        const greeting = examples.getByRole('button', {
            name: is168p ? 'Print a serial startup banner' : 'Send a two-line serial banner', exact: true
        });
        await greeting.waitFor();
        if (is168p) assert.equal(await examples.getByTestId('bw-catalog-item').count(), 12);
        await greeting.click();
        await page.locator('.cm-content').getByText(/READY/).waitFor();
        for (const [button, marker] of [[run, 'CODE RUN'], [page.getByTitle('Go', {exact: true}), 'GREEN FLAG']]) {
            const message = `${board.toUpperCase()} ${marker}`;
            const number = is168p && marker === 'GREEN FLAG' ? '6.5' : '4.25';
            const source = `${is168p ? '' : `PRINT "${message}"\n`}PRINT ${number}\nEND\n`;
            await typeIntoEditor(page, source);
            const [response] = await Promise.all([
                page.waitForResponse(reply => reply.url() === `${compiler}/${board}` && reply.request().method() === 'POST'),
                button.click()
            ]);
            assert.equal(response.request().postDataJSON().source.trim(), source.trim());
            const receipt = await response.json();
            assert.ok(response.ok(), JSON.stringify(receipt).slice(0, 300));
            assert.equal(receipt.target, board);
            if (!is168p) await serial.filter({hasText: message}).waitFor();
            await serial.filter({hasText: number}).waitFor();
            assert.deepEqual(await page.evaluate(() => window.__avrBasicLaunch),
                [board, board === 'arduino-mega' ? 'atmega2560' : 'avr8js']);
            if (marker === 'GREEN FLAG') assert.doesNotMatch(await serial.innerText(), is168p ? /4\.25/ : /CODE RUN/);
            assert.equal(await machine.inputValue(), board);
            await page.getByRole('img', {name: 'Stop', exact: true}).click();
            await serial.waitFor({state: 'detached'});
            console.log(`${board} ${marker} built and ran on the selected AVR, printed ${number} in Controller, and stopped.`);
        }

        if (is168p) {
            await page.getByTestId('bw-code-examples-trigger').click();
            await examples.getByRole('button', {name: 'Add two integer counts', exact: true}).click();
            await run.click();
            await serial.filter({hasText: '42'}).waitFor();
            await page.getByRole('img', {name: 'Stop', exact: true}).click();
            await serial.waitFor({state: 'detached'});
            console.log('ATmega168P ran the arithmetic gallery example and printed 42.');

            for (const [source, diagnosticPattern] of [
                ['FOR N%=1 TO 3\nPRINT N%\nNEXT N%\nPRINT 4.25\nEND', /16384 bytes of flash.*[1-9]\d* bytes/],
                // Keep flash below its limit while reserving more than the chip's
                // 512-byte static allowance. The old GPIO listing fits with GCC 14.1.
                [`PRINT "${'A'.repeat(600)}"\nEND`, /flash\/SRAM budget.*\([0-9]+\/16384 flash, [0-9]+\/512 static RAM bytes\)/]
            ]) {
                await typeIntoEditor(page, source);
                const [response] = await Promise.all([
                    page.waitForResponse(reply => reply.url() === `${compiler}/${board}` && reply.request().method() === 'POST'),
                    run.click()
                ]);
                assert.equal(response.status(), 422);
                assert.match((await response.json()).error, diagnosticPattern);
                await page.getByTestId('bw-crispbasic-diagnostic').filter({hasText: diagnosticPattern}).waitFor();
                assert.equal(await serial.count(), 0);
            }
            await typeIntoEditor(page, 'PRINT "AFTER REFUSAL"\nEND');
            await run.click();
            await serial.filter({hasText: 'AFTER REFUSAL'}).waitFor();
            await page.getByRole('img', {name: 'Stop', exact: true}).click();
            await serial.waitFor({state: 'detached'});
            console.log('ATmega168P rejected flash and SRAM overflows, then ran the corrected listing.');

            for (const [title, expected] of [['Drive PB5 high', [true]], ['Pulse PB5 for 250 milliseconds', [true, false]]]) {
                await page.getByTestId('bw-code-examples-trigger').click();
                await examples.getByRole('button', {name: title, exact: true}).click();
                await page.waitForFunction(() => window.__brickwrightStore?.getState().scratchGui.vm.runtime
                    .circuitBoard?.getLeds().includes('output-led'));
                await page.evaluate(() => {
                    const board = window.__brickwrightStore.getState().scratchGui.vm.runtime.circuitBoard;
                    const transitions = [];
                    let previous = false;
                    const read = () => {
                        const high = board.ledBrightnessNow('output-led') > 0.02;
                        if (high !== previous) transitions.push(high);
                        previous = high;
                    };
                    board.onChange(read);
                    window.__avrBasicLed = {board, transitions, dispose: () => board.offChange(read)};
                });
                try {
                    const [response] = await Promise.all([
                        page.waitForResponse(reply => reply.url() === `${compiler}/${board}` && reply.request().method() === 'POST'),
                        run.click()
                    ]);
                    assert.ok(response.ok(), await response.text());
                    await page.waitForFunction(length => window.__avrBasicLed.transitions.length >= length, expected.length);
                    const deadline = await page.evaluate(() => (window.__avrBasicLed.board.getTime() + 300_000_000n).toString());
                    await page.waitForFunction(end => window.__avrBasicLed.board.getTime() >= BigInt(end), deadline);
                    const observation = await page.evaluate(() => ({
                        transitions: window.__avrBasicLed.transitions,
                        sameBoard: window.__avrBasicLed.board === window.__brickwrightStore.getState().scratchGui.vm.runtime.bwRunBoard,
                        dock: localStorage.getItem('bw-debug-dock')
                    }));
                    assert.deepEqual(observation.transitions, expected, title);
                    assert.equal(observation.sameBoard, true);
                    assert.equal(observation.dock, 'off');
                } finally {
                    await page.getByRole('img', {name: 'Stop', exact: true}).click();
                    await page.waitForFunction(() => {
                        const runtime = window.__brickwrightStore.getState().scratchGui.vm.runtime;
                        return !runtime.bwRunBoard && window.__avrBasicLed.board.ledBrightnessNow('output-led') <= 0.02;
                    });
                    await page.evaluate(() => {
                        window.__avrBasicLed.dispose();
                        delete window.__avrBasicLed;
                    });
                }
            }
            console.log('ATmega168P steady output and timed pulse lit the wired LED in Circuit.');
        }
    }
    assert.deepEqual(errors, []);
} finally {
    await browser.close();
}
