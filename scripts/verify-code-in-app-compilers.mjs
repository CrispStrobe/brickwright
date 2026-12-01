// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {ackAvailableRoutes} from '../overlay/scratch-gui/src/lib/bw-lang/ack.js';
import {selectCodeLanguage} from './lib-code-actions.mjs';
import {typeIntoEditor} from './lib/type-into-editor.mjs';

const [url, ...args] = process.argv.slice(2);
assert.ok(url, 'Pass a Brickwright preview with the ACK DOS and CP/M profiles enabled');
assert.ok(args.length === 0 || (args.length === 1 && args[0] === '--ack-cowgol-only'), 'Unknown compiler gate option');
const includeCrispBasic = args.length === 0;
const browser = await chromium.launch({headless: true, executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
const verify = async (language, source, runs, setup, verifyMachines = false) => {
    const page = await browser.newPage({locale: 'en-US', viewport: {width: 1650, height: 1050}, serviceWorkers: 'block'});
    page.setDefaultTimeout(25000);
    await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
    page.on('dialog', dialog => dialog.accept());
    const compilerRequests = [];
    page.on('request', request => {
        if (request.method() === 'POST' && new URL(request.url()).pathname === '/compile') compilerRequests.push(request);
    });
    try {
        await page.goto(url, {waitUntil: 'domcontentloaded'});
        await page.getByRole('tab', {name: 'Code', exact: true}).click();
        const {capabilities} = await fetch(new URL('static/ack-wasm-cpm/manifest.json', url))
            .then(response => response.json());
        const machine = page.getByTestId('bw-device-select');
        if (verifyMachines) {
            await machine.selectOption('pico');
            await page.waitForFunction(() =>
                document.querySelector('[data-testid="bw-device-select"]')?.value === 'pico');
            const more = page.getByTestId('bw-lang-more-menu');
            await page.getByTestId('bw-lang-row').getByTestId('bw-lang-more').click();
            await more.getByTestId('bw-code-language-mode-override').click();
            await more.getByRole('button', {name: language, exact: true}).click();
            const picker = page.getByTestId('bw-code-target-dialog');
            const choices = picker.getByRole('combobox');
            const ids = await choices.locator('option:not([disabled])').evaluateAll(options => options.map(option => option.value));
            const expected = new Set(['', ...ackAvailableRoutes('pascal').map(route => route.device ?? '')]);
            assert.deepEqual(ids.sort(), [...expected].sort());
            await choices.selectOption({label: 'None / In-app (Scratch stage)'});
            await picker.getByRole('button', {name: 'Continue'}).click();
            await page.waitForFunction(() =>
                document.querySelector('[data-testid="bw-device-select"]')?.value === '');
        } else {
            await selectCodeLanguage(page, language);
        }
        if (setup) await setup(page);
        for (const [route, output] of runs) {
            assert.equal(await machine.inputValue(), '');
            await typeIntoEditor(page, source(output));
            const requestsBefore = compilerRequests.length;
            await page.getByTestId('bw-code-primary-run-options').selectOption(route);
            await page.getByTestId(route).click();
            await page.getByText(output, {exact: true}).first().waitFor();
            const ackTarget = /^bw-ack-in-app-(.+)-run$/.exec(route)?.[1];
            if (capabilities.targets.includes(ackTarget) || route === 'bw-basic-cpm-compiled-run') {
                assert.equal(compilerRequests.length, requestsBefore, `${route} must use packaged ACK WASM`);
            }
            assert.equal(await machine.inputValue(), '');
        }
        const ack = runs.some(([route]) => route.startsWith('bw-ack-in-app-'));
        const benchAvailable = capabilities.targets.includes('z80bench') || process.env.BW_VERIFY_ACK_Z80BENCH === '1';
        const launchSelected = async (target, buttonId, output, ackTarget) => {
            await machine.selectOption(target);
            await page.waitForFunction(id =>
                document.querySelector('[data-testid="bw-device-select"]')?.value === id, target);
            await typeIntoEditor(page, source(output));
            const requestsBefore = compilerRequests.length;
            const runOptions = page.getByTestId('bw-code-primary-run-options');
            if (await runOptions.count()) await runOptions.selectOption(buttonId);
            await page.getByTestId(buttonId).click();
            await page.getByText(output, {exact: true}).first().waitFor();
            if (capabilities.targets.includes(ackTarget)) {
                assert.equal(compilerRequests.length, requestsBefore, `${buttonId} must use packaged ACK WASM`);
            }
            assert.equal(await machine.inputValue(), target);
        };
        if (ack && benchAvailable) {
            await launchSelected('', 'bw-ack-in-app-z80bench-run', 'ACK in-app bench', 'z80bench');
        }
        if (ack) {
            await launchSelected('i8086', 'bw-ack-run', 'ACK selected DOS', 'msdos86');
            await launchSelected('z80', 'bw-ack-run', 'ACK selected CPM', 'cpm');
            if (benchAvailable) {
                await launchSelected('z80', 'bw-ack-z80bench-run', 'ACK selected bench', 'z80bench');
            }
        }
    } finally {
        await page.close();
    }
};
try {
    await verify('🐄 Cowgol', output => `include "cowgol.coh";\ninclude "brickwright.coh";\nbw_print_number(${output} as int32);`,
        [['bw-cowgol-in-app-z80-cpm', '3141'], ['bw-cowgol-in-app-i8080-cpm', '3142']]);
    const ackRuns = language => [
        ['bw-ack-in-app-msdos86-run', `ACK ${language} DOS`],
        ['bw-ack-in-app-cpm-run', `ACK ${language} CPM`]
    ];
    await verify('🔧 C', output => `#include <stdio.h>\nint main(void) { puts("${output}"); return 0; }`, ackRuns('C'));
    await verify('Pascal', output => `program hello(output);\nbegin\n  writeln('${output}')\nend.`, ackRuns('Pascal'), null, true);
    await verify('Modula-2', output => `MODULE hello;\nFROM InOut IMPORT WriteString, WriteLn;\nBEGIN\n  WriteString('${output}'); WriteLn\nEND hello.`,
        ackRuns('Modula-2'));
    await verify('ACK BAS', output => `10 PRINT "${output}"\n20 END`, ackRuns('BASIC'));
    if (includeCrispBasic) {
        await verify('📺 BAS', output => [
            'DIM numbers%(1)', 'numbers%()=3,4',
            `IF DIM(numbers%(),1)=1 AND SUM(numbers%())=7 THEN PRINT "${output}"`, 'END'
        ].join('\n'),
        [['bw-basic-run', 'CrispBASIC interpreter'], ['bw-basic-cpm-compiled-run', 'CrispBASIC compiled']],
        page => page.getByTestId('bw-basic-profile').selectOption('crispbasic'));
    }
    const tested = includeCrispBasic ? 'Cowgol, ACK, and CrispBASIC' : 'Cowgol and ACK';
    console.log(`${tested} executed with the Code machine selector left at None / In-app.`);
} finally {
    await browser.close();
}
