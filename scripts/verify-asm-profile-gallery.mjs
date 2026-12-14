// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {openCodeAfterProjectLoad, selectCodeLanguage, selectCodeMachine} from './lib-code-actions.mjs';

const url = process.argv[2];
assert.ok(url, 'Pass the assembled Brickwright URL.');
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});

async function runExample ({machine, title, source, check}) {
    const page = await browser.newPage({viewport: {width: 1600, height: 980}, locale: 'en-US', serviceWorkers: 'block'});
    page.setDefaultTimeout(25000);
    const errors = [];
    const requests = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('dialog', dialog => dialog.accept());
    page.on('request', request => {
        if (request.method() === 'POST' && new URL(request.url()).pathname === '/assemble') requests.push(request.postDataJSON());
    });
    try {
        await page.addInitScript(() => {
            localStorage.setItem('bw-starter-v1-complete', '1');
            localStorage.setItem('bw-right-pane-hidden', '0');
            localStorage.setItem('bw-diagnostic-capture', '1');
        });
        await page.goto(url, {waitUntil: 'domcontentloaded'});
        await openCodeAfterProjectLoad(page);
        const device = page.getByTestId('bw-device-select');
        await selectCodeMachine(page, machine);
        await selectCodeLanguage(page, '🔩 ASM');
        await page.getByTestId('bw-code-examples-trigger').click();
        const picker = page.getByTestId('bw-code-examples-picker');
        const example = picker.getByRole('button', {name: title, exact: true});
        await example.waitFor();
        assert.ok(await picker.getByTestId('bw-catalog-item').count() >= 12, `${machine} gallery`);
        const grouped = await example.getAttribute('aria-expanded') !== null;
        await example.click();
        if (grouped) await picker.getByTestId('bw-catalog-variant').first().click();
        // gate-shapes-allow (EVENT-AS-STATE): the chosen example's own source appearing IS the verdict that it loaded; each example's source is distinct.
        await page.getByTestId('bw-code-editor').locator('.cm-content').getByText(source).first().waitFor();
        assert.equal(await device.inputValue(), machine);
        if (machine === 'eater6502') {
            await page.locator('[data-bw-circuit-stage-slot]').waitFor();
            await page.waitForFunction(() => window.__circuit?.board?.getLeds().length === 8);
            await page.evaluate(() => { window.bwTestLoadedCircuitBoard = window.__circuit.board; });
        }
        await page.getByTestId('bw-asm-assemble').click();
        await check(page);
        assert.deepEqual(requests.map(request => request.target), machine === 'eater6502' ? ['eater6502'] : []);
        assert.equal(await device.inputValue(), machine);
        assert.deepEqual(errors, []);
        console.log(`${machine} ran “${title}” from the built ASM picker.`);
    } catch (error) {
        const state = await page.evaluate(() => ({
            operation: document.querySelector('[data-testid=bw-code-editor]')?.dataset.codeOperationStatus,
            media: window.__bwPendingMedia?.detail?.target,
            observations: window.__circuit?.board?.getLeds().map(id => [id, window.__circuit.board.ledBrightnessNow(id)]),
            phase: [...document.querySelectorAll('[data-debug-panel]')].map(panel => panel.dataset.debugPhase),
            mode: localStorage.getItem('bw-debug-dock'),
            originallyLoadedLed0: window.bwTestLoadedCircuitBoard?.ledBrightnessNow('led0'),
            attachedLed0: window.__bwMachineBoard?.board?.ledBrightnessNow?.('led0'),
            attachedIsLoaded: !!window.bwTestLoadedCircuitBoard && window.__bwMachineBoard?.board === window.bwTestLoadedCircuitBoard,
            programCounter: window.__benchTarget?.regs?.()?.pc,
            boardSource: window.__bwMachineBoard?.why,
            designerBoardIsActive: !!window.__circuit?.board && window.__activeBoard === window.__circuit.board
        }));
        throw new Error(`${machine}: ${error.message}\n${JSON.stringify({state, errors})}`, {cause: error});
    } finally {
        await page.close();
    }
}

const examples = [
    {machine: 'eater6502', title: 'Count set bits in a byte', source: /lsr a/, check: async page => {
        await page.waitForFunction(() => {
            const board = window.__circuit?.board;
            return board?.ledBrightnessNow('led0') > 0.02 && board.ledBrightnessNow('led1') > 0.02 &&
                board.getLeds().filter(id => id !== 'led0' && id !== 'led1').every(id => board.ledBrightnessNow(id) < 0.001);
        });
        assert.equal(await page.locator('[data-bw-circuit-stage-slot]').isVisible(), true);
    }},
    {machine: 'i8086', title: 'Copy a string with REP MOVSB', source: /REP MOVSB/, check: async page => {
        await page.waitForFunction(() => {
            const bytes = window.__benchTarget?.readMem('mem', 0xb8000, 4000);
            return bytes && Array.from(bytes.filter((_value, index) => index % 2 === 0), byte =>
                String.fromCharCode(byte)).join('').includes('Copy: 8086');
        });
    }}
];

try {
    const results = await Promise.allSettled(examples.map(runExample));
    const failures = results.filter(result => result.status === 'rejected').map(result => result.reason);
    if (failures.length) throw new AggregateError(failures, 'ASM gallery regressions');
} finally {
    await browser.close();
}
