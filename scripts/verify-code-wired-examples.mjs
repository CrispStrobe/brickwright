// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {selectCodeLanguage} from './lib-code-actions.mjs';
import eater6502Examples from '../overlay/scratch-gui/src/lib/code-example-eater6502-c.js';

function designerOwnsProgramBoard(expectedDevice) {
    const runtime = window.__brickwrightStore?.getState()?.scratchGui?.vm?.runtime;
    const board = window.__circuit?.board;
    return Boolean(board && runtime?.circuitBoard === board &&
        String(runtime.stc?.device).toLowerCase() === expectedDevice);
}

const url = process.argv[2];
assert.ok(url, 'Pass the assembled Brickwright URL.');
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
try {
    for (const {machine, language, title, source, part, compiler, expectLight} of [
        {machine: 'stm32f030', language: '🧩 Pseudo', title: 'Automatic night light',
            source: /PIN led1 = PA0 OUTPUT/, part: 'LED_led1'},
        {machine: 'atmega328p', language: '🧩 Pseudo', title: 'Light a status LED',
            source: /PIN led1 = D13 OUTPUT/, expectLight: true},
        {machine: 'esp8266', language: '🧩 Pseudo', title: 'Light a status LED',
            source: /PIN led1 = GP2 OUTPUT/, expectLight: true},
        {machine: 'eater6502', language: '🔧 C', title: 'Display an XOR checksum',
            source: /LED_DDR/, part: 'led0', compiler: 'bw-run-direct-c'}
    ]) {
        const page = await browser.newPage({viewport: {width: 1600, height: 980}, locale: 'en-US', serviceWorkers: 'block'});
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        page.on('dialog', dialog => dialog.accept());
        await page.addInitScript(() => {
            localStorage.setItem('bw-starter-v1-complete', '1');
            localStorage.setItem('bw-stage-circuit', '0');
            localStorage.setItem('bw-right-pane-hidden', '0');
        });
        await page.goto(url, {waitUntil: 'domcontentloaded'});
        await page.getByRole('tab', {name: 'Code', exact: true}).click();
        const picker = page.getByTestId('bw-device-select');
        await picker.selectOption(machine);
        await picker.locator(`option[value="${machine}"]:checked`).waitFor({state: 'attached'});
        await selectCodeLanguage(page, language);
        const designer = page.locator('[data-bw-circuit-stage-slot]');
        assert.equal(await designer.isVisible(), false, 'the right pane starts on Scratch stage');
        if (compiler) {
            await page.getByTestId('bw-code-primary-run-options').selectOption(compiler);
            await page.evaluate(() => {
                const mirror = window.bwMirrorMachineTerminal;
                window.bwMirrorMachineTerminal = (session, focus) => {
                    window.bwTestExampleTerminalFocus = focus;
                    return mirror(session, focus);
                };
            });
        }

        await page.getByTestId('bw-code-examples-trigger').click();
        await page.getByTestId('bw-open-full-example-library').click();
        const catalog = page.getByTestId('bw-catalog-panel');
        await catalog.getByTestId('bw-catalog-machine-filter').selectOption(machine);
        await catalog.getByTestId('bw-catalog-language-filter').selectOption(compiler ? 'c' : 'pseudocode');
        const search = catalog.getByTestId('bw-catalog-search');
        const exampleNamed = name => catalog.getByTestId('bw-catalog-item')
            .filter({has: page.getByText(name, {exact: true})});
        if (compiler) {
            for (const recipe of eater6502Examples) {
                await search.fill(recipe.title.en);
                await exampleNamed(recipe.title.en).waitFor();
            }
        }
        await search.fill(title);
        await exampleNamed(title).click();

        const editor = page.getByTestId('bw-code-editor').locator('.cm-content');
        try {
            await editor.getByText(source).first().waitFor();
        } catch (error) {
            const state = await page.evaluate(() => ({
                machine: document.querySelector('[data-testid="bw-device-select"]')?.value,
                source: document.querySelector('[data-testid="bw-code-editor"] .cm-content')?.textContent,
                status: document.querySelector('[data-testid="bw-code-editor"]')?.dataset.codeOperationStatus,
                picker: document.querySelector('[data-testid="bw-code-examples-picker"]')?.textContent,
                dialogs: [...document.querySelectorAll('[role="dialog"], dialog[open]')].map(node => node.textContent),
                editorError: document.querySelector('[data-pseudocode-importer-load-error]')?.textContent
            }));
            throw new Error(`${machine} example did not reach Code: ${JSON.stringify({state, errors})}`, {cause: error});
        }
        // The example sets its title after compiling the wired source. The
        // editor text and Circuit Designer can both appear before that step.
        await page.waitForFunction(expected =>
            window.__brickwrightStore?.getState().scratchGui.projectTitle === expected, title);
        await designer.waitFor();
        await page.waitForFunction(({id, expectedDevice}) => {
            const board = window.__circuit?.board;
            const parts = board?.getParts() || [];
            return id ? parts.some(part => part.id === id) :
                parts.some(part => String(part.params?.device).toLowerCase() === expectedDevice) &&
                    board.getLeds().length === 1;
        }, {id: part, expectedDevice: machine});
        assert.equal(await picker.inputValue(), machine);
        if (compiler) {
            await page.waitForFunction(() => typeof window.bwTestExampleTerminalFocus === 'boolean');
            assert.equal(await page.evaluate(() => window.bwTestExampleTerminalFocus), false);
            assert.equal(await page.getByTestId('bw-code-primary-run-options').inputValue(), compiler);
            await page.getByTestId(compiler).click();
            await page.waitForFunction(() => {
                const board = window.__circuit?.board;
                return board?.getLeds().filter(id => board.ledBrightnessNow(id) > 0.02).sort().join() ===
                    'led0,led3,led5,led7';
            });
        }
        if (expectLight) {
            const run = page.getByTestId('bw-code-primary-run');
            try {
                // wait for the board that GPIO blocks write, not just the
                // Designer model that may be ahead of its onBoardReady effect
                await page.waitForFunction(designerOwnsProgramBoard, machine);
                await page.evaluate(() => {
                    const runtime = window.__brickwrightStore.getState().scratchGui.vm.runtime;
                    const events = window.__bwWiredRunEvents = [];
                    for (const event of ['PROJECT_LOADED', 'PROJECT_STOP_ALL', 'PROJECT_START',
                        'PROJECT_RUN_START', 'PROJECT_RUN_STOP']) {
                        runtime.on(event, () => {
                            if (events.length < 16) events.push(event);
                        });
                    }
                });
                await run.click();
                await page.waitForFunction(() => {
                    const board = window.__circuit?.board;
                    const led = board?.getLeds()[0];
                    return led && board.ledBrightnessNow(led) > 0.02;
                });
            } catch (error) {
                const state = await page.evaluate(() => {
                    const board = window.__circuit?.board;
                    const runtime = window.__brickwrightStore?.getState()?.scratchGui?.vm?.runtime;
                    return {
                        leds: board?.getLeds().map(id => [id, board.ledBrightnessNow(id)]),
                        activeBoardIsDesigner: Boolean(board && window.__activeBoard === board),
                        designerIsVmBoard: Boolean(board && runtime?.circuitBoard === board),
                        vmDevice: runtime?.stc?.device,
                        declaredPins: runtime?.stc?.pins,
                        designerPinStates: board?.getPinStates(),
                        vmPinStates: runtime?.circuitBoard?.getPinStates(),
                        vmEvents: window.__bwWiredRunEvents,
                        projectTitle: window.__brickwrightStore?.getState().scratchGui.projectTitle,
                        runPhase: [...document.querySelectorAll('[data-debug-phase]')].map(panel => panel.dataset.debugPhase),
                        codeOperation: document.querySelector('[data-testid="bw-code-editor"]')?.dataset.codeOperationStatus
                    };
                });
                throw new Error(`${machine} wired LED did not light: ${JSON.stringify({state, errors})}`, {cause: error});
            }
        }
        assert.equal(await designer.isVisible(), true);
        assert.equal(await picker.inputValue(), machine, 'running keeps the chosen machine');
        assert.deepEqual(errors, []);
        console.log(`${machine} loaded “${title}” with visible Code and the wired Circuit Designer.`);
        await page.close();
    }
} finally {
    await browser.close();
}
