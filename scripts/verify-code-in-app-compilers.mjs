// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {selectCodeLanguage} from './lib-code-actions.mjs';
import {typeIntoEditor} from './lib/type-into-editor.mjs';

const url = process.argv[2];
assert.ok(url, 'Pass a Brickwright preview with the ACK DOS and CP/M profiles enabled');
const browser = await chromium.launch({headless: true, executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
const verify = async (language, source, runs, setup) => {
    const page = await browser.newPage({locale: 'en-US', viewport: {width: 1650, height: 1050}, serviceWorkers: 'block'});
    page.setDefaultTimeout(25000);
    await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
    page.on('dialog', dialog => dialog.accept());
    try {
        await page.goto(url, {waitUntil: 'domcontentloaded'});
        await page.getByRole('tab', {name: 'Code', exact: true}).click();
        const machine = page.getByTestId('bw-device-select');
        await selectCodeLanguage(page, language);
        if (setup) await setup(page);
        for (const [route, output] of runs) {
            assert.equal(await machine.inputValue(), '');
            await typeIntoEditor(page, source(output));
            await page.getByTestId('bw-code-primary-run-options').selectOption(route);
            await page.getByTestId(route).click();
            await page.getByText(output, {exact: true}).first().waitFor();
            assert.equal(await machine.inputValue(), '');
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
    await verify('Pascal', output => `program hello(output);\nbegin\n  writeln('${output}')\nend.`, ackRuns('Pascal'));
    await verify('Modula-2', output => `MODULE hello;\nFROM InOut IMPORT WriteString, WriteLn;\nBEGIN\n  WriteString('${output}'); WriteLn\nEND hello.`,
        ackRuns('Modula-2'));
    await verify('ACK BAS', output => `10 PRINT "${output}"\n20 END`, ackRuns('BASIC'));
    await verify('📺 BAS', output => [
        'DIM numbers%(1)', 'numbers%()=3,4',
        `IF DIM(numbers%(),1)=1 AND SUM(numbers%())=7 THEN PRINT "${output}"`, 'END'
    ].join('\n'),
        [['bw-basic-run', 'CrispBASIC interpreter'], ['bw-basic-cpm-compiled-run', 'CrispBASIC compiled']],
        page => page.getByTestId('bw-basic-profile').selectOption('crispbasic'));
    console.log('Cowgol, ACK, and CrispBASIC executed with the Code machine selector left at None / In-app.');
} finally {
    await browser.close();
}
