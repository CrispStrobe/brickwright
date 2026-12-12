// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {calliopePseudocodeExamples} from '../overlay/scratch-gui/src/lib/code-example-calliope-pseudocode.js';

const [url] = process.argv.slice(2);
assert.ok(url, 'Pass the assembled Brickwright URL.');
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});

try {
    const page = await browser.newPage({viewport: {width: 1440, height: 900}, locale: 'en-US', serviceWorkers: 'block'});
    const pageErrors = [];
    page.setDefaultTimeout(20000);
    page.on('dialog', dialog => dialog.accept());
    page.on('pageerror', error => pageErrors.push(error.message));
    await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
    await page.goto(url);
    await page.getByRole('tab', {name: 'Code', exact: true}).click();

    const machine = page.getByTestId('bw-device-select');
    if (await machine.locator('option[value=calliopemini]').isDisabled()) await machine.selectOption('__all_machines__');
    await machine.selectOption('calliopemini');

    const outputs = [
        ['greeting', 'Calliope greeting complete'],
        ['serial-total', 'Sum of 1 through 5: 15']
    ];
    for (const [id, expectedOutput] of outputs) {
        await page.getByTestId('bw-code-examples-trigger').click();
        const catalog = page.getByTestId('bw-code-examples-picker');
        await catalog.locator('[data-catalog=ready]').waitFor();
        for (const example of calliopePseudocodeExamples) {
            assert.equal(await catalog.getByTestId('bw-catalog-item').filter({hasText: example.title}).count(), 1,
                example.id);
        }

        const selected = calliopePseudocodeExamples.find(example => example.id === `calliopemini-pseudocode-${id}`);
        await catalog.getByRole('button', {name: selected.title, exact: true}).click();
        assert.equal(await machine.inputValue(), 'calliopemini');
        await page.waitForFunction(text => {
            const editor = document.querySelector('.cm-content');
            return editor && [...editor.querySelectorAll('.cm-line')].map(line => line.textContent).join('\n').trim() === text;
        }, selected.source.trim());

        await page.getByTestId('bw-microbit-pseudocode-run').click();
        const canvas = page.getByTestId('bw-controller-canvas');
        const widget = canvas.getByTestId('bw-controller-microbit-widget');
        await canvas.getByTestId('bw-microbit-serial').getByTestId('bw-serial-console')
            .filter({hasText: expectedOutput}).waitFor();
        await widget.getByTestId('bw-microbit-stop').click();
        console.log(`${selected.title} ran on the Calliope simulator and printed ${expectedOutput}.`);
    }
    assert.deepEqual(pageErrors, []);
} finally {
    await browser.close();
}
