// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {typeIntoEditor} from './lib/type-into-editor.mjs';

const url = process.argv[2];
assert.ok(url, 'Pass the assembled Brickwright URL');
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
try {
    const page = await browser.newPage({locale: 'en-US', viewport: {width: 1400, height: 950}, serviceWorkers: 'block'});
    await page.context().grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.addInitScript(() => {
        localStorage.setItem('bw-starter-v1-complete', '1');
        localStorage.setItem('bw-cad-circuit-bindings', JSON.stringify({
            version: 1, enabled: true, cadDocumentId: 'old-project',
            drives: [{partId: 'motor', jointId: 'joint'}]
        }));
    });
    await page.goto(url, {waitUntil: 'domcontentloaded'});
    const dialog = page.getByTestId('bw-debug-log');
    const open = async () => {
        await page.getByTestId('bw-settings-menu-trigger').click();
        await page.getByText('Debug log…', {exact: true}).click();
        // gate-shapes-allow (EVENT-AS-STATE): synchronisation: the dialog must be open before its controls are read, and every verdict after it reads those controls.
        await dialog.waitFor({state: 'visible'});
    };
    await open();
    const capture = dialog.getByRole('checkbox', {name: 'Capture diagnostics'});
    const transcript = dialog.getByLabel('Diagnostic log entries');
    assert.equal(await capture.isChecked(), false);
    assert.equal(await transcript.inputValue(), '');
    await capture.check();
    await dialog.getByRole('button', {name: 'Close'}).click();
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    await page.waitForFunction(() => window.__brickwrightStore.getState().scratchGui.vm.runtime.cadCircuitSimulation);
    const source = 'WHEN flag clicked:\n  say "Private draft" for 0.2 seconds\n';
    await typeIntoEditor(page, source);
    await page.getByRole('button', {name: 'Run on Scratch stage', exact: true}).click();
    await open();
    await page.waitForFunction(() => document.querySelector('[aria-label="Diagnostic log entries"]').value
        .includes('[vm] scripts finished'));
    const log = await transcript.inputValue();
    for (const entry of ['[code] run clicked', '[code] preparing Pseudocode', '[vm] project loaded',
        '[cad] green flag bypassed coupling', '[vm] start requested', '[vm] scripts running']) {
        assert.ok(log.includes(entry), entry);
    }
    assert.ok(!log.includes('Private draft'));
    await dialog.getByLabel('Filter').fill('cad');
    const filtered = await transcript.inputValue();
    assert.match(filtered, /\[cad\]/);
    assert.ok(!filtered.includes('[vm]'));
    await dialog.getByRole('button', {name: 'Copy'}).click();
    await dialog.getByRole('status').getByText('Copied.').waitFor();
    assert.equal(await page.evaluate(() => navigator.clipboard.readText()), filtered);
    await capture.uncheck();
    await dialog.getByRole('button', {name: 'Clear'}).click();
    await dialog.getByRole('button', {name: 'Close'}).click();
    await page.getByRole('button', {name: 'Run on Scratch stage', exact: true}).click();
    await open();
    assert.equal(await transcript.inputValue(), '');
    console.log('Debug log capture, Code and VM breadcrumbs, filter, clear, and disabled capture passed.');
} finally {
    await browser.close();
}
