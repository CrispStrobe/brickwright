// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {selectCodeLanguage} from './lib-code-actions.mjs';
import {typeIntoEditor} from './lib/type-into-editor.mjs';
import {blinkMachines, blinkSource} from '../overlay/scratch-gui/src/lib/bw-asm/blink-machines.js';

const url = process.argv[2];
assert.ok(url, 'Pass the production frontend URL');
const browser = await chromium.launch({headless: true, executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});

async function codePage () {
    const page = await browser.newPage({viewport: {width: 1360, height: 860}, locale: 'en-US', serviceWorkers: 'block'});
    page.setDefaultTimeout(15000);
    await page.addInitScript(() => {
        localStorage.setItem('bw-starter-v1-complete', '1');
        localStorage.setItem('bw-right-pane-hidden', '0');
    });
    await page.goto(url, {waitUntil: 'domcontentloaded'});
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    return page;
}

async function showCircuitDesigner (page) {
    const view = page.getByTestId('bw-right-pane-view');
    if (await view.isVisible()) await view.selectOption({label: 'Circuit Designer'});
    else await page.getByTitle('Circuit Designer', {exact: true}).click();
    return page.getByRole('radio', {name: 'Sim mode'});
}

async function loadBlinkExample (page) {
    await page.getByTestId('bw-code-examples-trigger').click();
    await page.getByTestId('bw-code-examples-picker').getByRole('button', {name: 'Blink 0', exact: true}).click();
}

async function verifyBlink (machine, initialFlag) {
    const page = await codePage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('dialog', dialog => dialog.accept());
    const picker = page.getByTestId('bw-blink-machine-dialog');
    const assemble = page.getByTestId('bw-asm-assemble');
    const flag = page.getByTitle('Go', {exact: true});
    const status = page.getByTestId('bw-code-status');
    try {
        await selectCodeLanguage(page, '🔩 ASM');
        assert.equal(await page.getByTestId('bw-stc-firmware-examples').count(), 0, 'Scratch stage has no fixed-chip firmware picker');
        assert.equal(await page.getByTestId('bw-asm-examples').count(), 0);
        const draft = page.locator('.cm-content').first();
        const beforeLoad = await draft.innerText();
        await loadBlinkExample(page);
        await picker.waitFor();
        const choice = picker.locator('select');
        assert.equal(await choice.inputValue(), '');
        assert.ok(await picker.getByRole('button', {name: 'Load example'}).isDisabled());
        const choices = await choice.locator('option').evaluateAll(options => options.map(option => option.value).filter(Boolean));
        assert.deepEqual(choices, blinkMachines.map(option => option.id));
        if (machine.id === 'stc60') {
            await picker.getByRole('button', {name: 'Cancel', exact: true}).click();
            await picker.waitFor({state: 'hidden'});
            assert.equal(await page.evaluate(() => Boolean(window.__bwPendingMedia)), false);
            assert.equal(await draft.innerText(), beforeLoad);
            await loadBlinkExample(page);
        }
        await choice.selectOption(machine.id);
        await picker.getByRole('button', {name: 'Load example', exact: true}).click();
        await picker.waitFor({state: 'hidden'});
        await page.waitForFunction(device => document.querySelector('[data-testid="bw-device-select"]')?.value === device, machine.device);
        assert.match(await draft.innerText(), /BW-BLINK0/);
        assert.equal(await page.evaluate(() => Boolean(window.__bwPendingMedia)), false);
        await (initialFlag ? flag : assemble).click();
        const label = machine.label.split(' · ')[1];
        const widget = page.getByTestId(`bw-ctl-bargraph-Blink 0 · ${label}`);
        await widget.waitFor({timeout: 35000});
        // Require transitions of the emulated output, including a second pulse.
        for (const value of ['1', '0', '1']) {
            await widget.getByText(value, {exact: true}).waitFor({timeout: 12000});
        }
        if (machine.id === 'z80-wired' || machine.family === '8051') {
            await page.evaluate(() => { window.blinkBeforeViewChange = window.__bwPendingMedia.detail; });
            const sim = await showCircuitDesigner(page);
            await sim.and(page.locator('[aria-checked="true"]')).waitFor();
            await page.locator('[data-wokwi-layer] wokwi-led:visible').first().waitFor();
            for (const value of [true, false, true]) {
                await page.waitForFunction(on => {
                    const led = [...document.querySelectorAll('[data-wokwi-layer] wokwi-led')]
                        .find(element => element.getBoundingClientRect().width > 0);
                    return led?.value === on;
                }, value);
            }
            assert.equal(await page.evaluate(() => window.blinkBeforeViewChange === window.__bwPendingMedia.detail), true);
        }
        await page.evaluate(() => { window.blinkFirstRun = window.__bwPendingMedia?.detail; });
        const circuitBefore = machine.circuit && await page.evaluate(() => JSON.stringify(window.__circuit.toJSON()));
        await (initialFlag ? assemble : flag).click();
        await page.waitForFunction(() => window.__bwPendingMedia?.detail !== window.blinkFirstRun &&
            window.__bwPendingMedia?.detail?.asmBlink?.id === window.blinkFirstRun?.asmBlink?.id);
        await widget.getByText('1', {exact: true}).waitFor();
        if (machine.circuit) {
            assert.equal(await page.evaluate(() => JSON.stringify(window.__circuit.toJSON())), circuitBefore);
        }
        assert.equal(await picker.isVisible(), false);
        if (machine.id === 'z80-wired') {
            const before = await page.evaluate(() => window.__bwPendingMedia.detail.asmBlink.id);
            await typeIntoEditor(page, blinkSource('6502'));
            await flag.click();
            await picker.waitFor();
            assert.deepEqual(await picker.locator('option').evaluateAll(options => options.map(option => option.value).filter(Boolean)),
                ['6502-wired', '6502-virtual']);
            await page.keyboard.press('Escape');
            assert.equal(await page.evaluate(() => window.__bwPendingMedia.detail.asmBlink.id), before);
            console.log('PASS incompatible Z80 stays running when the 6502 selector is cancelled');
            const sim = await showCircuitDesigner(page);
            await sim.and(page.locator('[aria-checked="true"]')).waitFor();
            await page.getByTitle('Stop', {exact: true}).click();
            await sim.and(page.locator('[aria-checked="false"]')).waitFor();
        }
        assert.deepEqual(errors, []);
        console.log(`PASS ${machine.label} · pulses, alternate Run control, compatible machine reuse`);
    } catch (error) {
        throw new Error(`${machine.label}: ${error.message}\nCode status: ${await status.allTextContents()}\nPage errors: ${errors.join(', ')}`);
    } finally {
        await page.close();
    }
}

async function verifySelectedBlink (device, instruction) {
    const page = await codePage();
    page.on('dialog', dialog => dialog.accept());
    try {
        await selectCodeLanguage(page, '🔩 ASM');
        await page.getByTestId('bw-device-select').selectOption(device);
        await loadBlinkExample(page);
        const source = page.locator('.cm-content').first();
        await source.getByText(instruction).waitFor();
        assert.doesNotMatch(await source.innerText(), /Choose a machine when you run/);

        await page.setViewportSize({width: 940, height: 800});
        assert.ok(await page.locator('[data-code-language-tab]').count() <= 3);
        const run = page.getByTestId('bw-asm-assemble');
        const bounds = await run.boundingBox();
        const editor = await page.getByTestId('bw-code-editor').boundingBox();
        assert.ok(bounds.x + bounds.width <= editor.x + editor.width, 'Run is visible with the right pane open');
        await run.click();

        if (device === 'z80') {
            const choice = page.getByTestId('bw-blink-machine-dialog');
            const widget = page.getByTestId('bw-ctl-bargraph-Blink 0 · breadboard LED 0');
            const needsConfirm = await Promise.race([
                choice.waitFor().then(() => true),
                widget.waitFor().then(() => false)
            ]);
            if (needsConfirm) await choice.getByRole('button', {name: 'Create and run'}).click();
            for (const value of ['1', '0', '1']) await widget.getByText(value, {exact: true}).waitFor();
            await page.getByTestId('bw-right-pane-view').selectOption({label: 'Circuit Designer'});
            await page.locator('[data-bw-circuit-theme]:visible').waitFor();
            assert.ok(await page.evaluate(() => window.__board.getParts().some(part => part.kind === 'z80')));
        } else {
            await page.waitForFunction(() => window.__bwPendingMedia?.detail?.firmware?.device === 'atmega328p' &&
                window.__bwPendingMedia.detail.kind === 'avr8js');
        }
        console.log(`PASS Blink 0 on selected ${device}`);
    } finally {
        await page.close();
    }
}

async function verifyStopDuringBenchDownload () {
    const page = await codePage();
    const bench = '**/examples/z80-pd-bench/circuit.json';
    const download = Promise.withResolvers();
    await page.route(bench, async route => {
        await download.promise;
        // Chromium can discard the intercepted request as soon as Stop aborts it.
        await route.continue().catch(() => undefined);
    });
    try {
        await selectCodeLanguage(page, '🔩 ASM');
        await typeIntoEditor(page, blinkSource('z80'));
        const run = page.getByTestId('bw-asm-assemble');
        await run.click();
        const picker = page.getByTestId('bw-blink-machine-dialog');
        await picker.locator('select').selectOption('z80-wired');
        await Promise.all([
            page.waitForRequest(request => new URL(request.url()).pathname.endsWith('/examples/z80-pd-bench/circuit.json')),
            picker.getByRole('button', {name: 'Create and run'}).click()
        ]);
        const before = await page.evaluate(() => JSON.stringify(window.__circuit?.toJSON()));
        await page.getByTitle('Stop', {exact: true}).click();
        await run.and(page.locator(':enabled')).waitFor();
        download.resolve();
        await page.unrouteAll({behavior: 'wait'});
        assert.equal(await page.evaluate(() => JSON.stringify(window.__circuit?.toJSON())), before);
        assert.equal(await page.evaluate(() => Boolean(window.__bwPendingMedia?.detail?.asmBlink)), false);
        assert.equal(await page.getByTestId('bw-ctl-bargraph-Blink 0 · breadboard LED 0').count(), 0);
        console.log('PASS Stop during the Z80 Blink bench download preserves the live circuit and clears the pending boot');
    } finally {
        download.resolve();
        await page.close();
    }
}

async function verifyMenu () {
    const page = await codePage();
    try {
        await page.setViewportSize({width: 950, height: 720});
        assert.ok(await page.locator('[data-code-language-tab]').count() <= 3);
        await selectCodeLanguage(page, '🔧 C');
        const trigger = page.getByTestId('bw-code-actions-trigger');
        await trigger.focus();
        await page.keyboard.press('ArrowDown');
        const menu = page.getByTestId('bw-code-actions-menu');
        await menu.waitFor();
        const rows = ['About the Code tab', 'Show the language and device matrix', 'Open debugger'];
        for (const name of rows) {
            const row = menu.getByRole('button', {name, exact: true});
            assert.equal(await row.count(), 1);
            const {width, height, icons, nestedWidth} = await row.evaluate(element => ({
                width: element.getBoundingClientRect().width, height: element.getBoundingClientRect().height,
                icons: element.querySelectorAll('svg').length, nestedWidth: element.parentElement.getBoundingClientRect().width
            }));
            assert.ok(width > 200 && width >= nestedWidth - 2 && height <= 40 && icons === 1, name);
        }
        const disclosure = menu.locator('summary').filter({hasText: 'Languages'});
        await disclosure.click();
        await menu.getByRole('button', {name: 'ASM', exact: true}).click();
        await menu.waitFor({state: 'hidden'});
        await trigger.click();
        await menu.getByTestId('bw-asm-assemble-menu').waitFor();
        await page.keyboard.press('Escape');
        await menu.waitFor({state: 'hidden'});
        console.log('PASS Code overflow · full-width icon rows, language disclosure, ASM action, keyboard dismissal');
    } finally {
        await page.close();
    }
}

try {
    const machines = blinkMachines.filter(machine => !process.env.BW_BLINK_MACHINE || machine.id === process.env.BW_BLINK_MACHINE);
    await verifyMenu();
    if (machines.some(machine => machine.id === 'z80-wired')) await verifyStopDuringBenchDownload();
    if (!process.env.BW_BLINK_MACHINE) {
        await verifySelectedBlink('z80', 'ld   sp, #0xfffe');
        await verifySelectedBlink('atmega328p', 'sbi 0x04, 0');
    }
    const queue = machines.map((machine, index) => [machine, index % 2 !== 0]);
    const failures = [];
    await Promise.all(Array.from({length: Math.min(queue.length, 2)}, async () => {
        while (queue.length) {
            try {
                await verifyBlink(...queue.shift());
            } catch (error) {
                console.error(error);
                failures.push(error);
            }
        }
    }));
    assert.equal(failures.length, 0);
} finally {
    await browser.close();
}
