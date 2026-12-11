// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import JSZip from 'jszip';
import {openCodeInfo, selectCodeLanguage, selectCodeMachine} from './lib-code-actions.mjs';
import {typeIntoEditor} from './lib/type-into-editor.mjs';

const url = process.argv[2];
assert.ok(url, 'Pass the URL of the assembled Brickwright frontend.');
const rom = await readFile(new URL('../vendor/gpascal/gpascal.bin', import.meta.resolve('bw-board/m6502-machine.js')));
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
const pageErrors = [];
const open = async () => {
    const page = await browser.newPage({locale: 'en-US', viewport: {width: 1650, height: 1050}, serviceWorkers: 'block'});
    page.setDefaultTimeout(45000);
    await page.addInitScript(() => {
        localStorage.setItem('bw-starter-v1-complete', '1');
        // Machine switches report completion in the diagnostic log.
        localStorage.setItem('bw-diagnostic-capture', '1');
    });
    await page.context().route('**/*', route => {
        const u = new URL(route.request().url());
        return ['http:', 'https:'].includes(u.protocol) && u.origin !== new URL(url).origin ? route.abort() : route.continue();
    });
    page.on('pageerror', error => pageErrors.push(error.message));
    page.on('dialog', dialog => dialog.accept());
    await page.goto(url, {waitUntil: 'domcontentloaded'});
    return page;
};
const code = page => page.getByRole('tab', {name: 'Code', exact: true}).click();
const serial = page => page.locator('[data-bw-stage-dock=controller]').getByTestId('bw-serial-console');
const notice = async (page, message) => {
    const panel = await openCodeInfo(page);
    await panel.getByTestId('bw-code-status').filter({hasText: message}).waitFor();
    await panel.getByRole('button', {name: 'Close Code help', exact: true}).click();
};
const install = async page => {
    await page.getByTestId('bw-gpascal-rom').setInputFiles({name: 'gpascal.bin', mimeType: 'application/octet-stream', buffer: rom});
    await notice(page, 'G-Pascal v4.07 · ROM ready');
};
const run = async (page, value, flag = false) => {
    if (flag) await page.getByTitle('Go', {exact: true}).click();
    else await page.getByTestId('bw-gpascal-resident-run').click();
    await serial(page).filter({hasText: new RegExp('Running\\n' + value + '\\n\\nRun finished')}).waitFor();
    await page.getByTestId('bw-code-stop').waitFor({state: 'detached'});
};
const sample = n => `begin writeln(6 * ${n}) end.`;

try {
    const page = await open();
    await code(page);
    await selectCodeLanguage(page, 'Pascal');
    // Choosing the engine before the machine switch settles cancels the switch.
    await selectCodeMachine(page, 'eater6502');
    await page.getByTestId('bw-pascal-engine').selectOption('gpascal');
    await page.getByTestId('bw-code-examples-trigger').click();
    const picker = page.getByTestId('bw-code-examples-picker');
    await picker.getByRole('button', {name: 'Area of a rectangle', exact: true})
        .and(picker.getByTitle('pascal-gpascal-rectangle-area', {exact: true})).click();
    await picker.waitFor({state: 'hidden'});
    assert.equal(await page.getByTestId('bw-device-select').inputValue(), 'eater6502');
    assert.equal(await page.getByTestId('bw-pascal-engine').inputValue(), 'gpascal');
    await install(page);
    await run(page, 42);
    await typeIntoEditor(page, sample(9));
    await run(page, 54, true);

    await typeIntoEditor(page, sample(''));
    await page.getByTestId('bw-gpascal-resident-run').click();
    await serial(page).filter({hasText: 'Illegal factor'}).waitFor();
    await page.getByTestId('bw-code-stop').waitFor({state: 'detached'});
    assert.doesNotMatch(await serial(page).innerText(), /\nRunning\n/);
    await typeIntoEditor(page, 'begin while 1 = 1 do begin end end.');
    await page.getByTestId('bw-gpascal-resident-run').click();
    await serial(page).filter({hasText: /Running\s*$/}).waitFor();
    await page.getByTestId('bw-code-stop').click();
    await page.getByTestId('bw-code-stop').waitFor({state: 'detached'});
    await typeIntoEditor(page, sample(8));
    await run(page, 48);

    await page.getByText('File', {exact: true}).click();
    const [download] = await Promise.all([page.waitForEvent('download'),
        page.getByText('Save to your computer', {exact: true}).click()]);
    const saved = await readFile(await download.path());
    const zip = await JSZip.loadAsync(saved);
    const {state} = JSON.parse(await zip.file('brickwright/state.json').async('string'));
    assert.equal(state.code.code, sample(8));
    assert.equal(state.code.target, 'eater6502');
    assert.equal(state.code.pascal.engine, 'gpascal');
    assert.equal(state.code.pascal.profiles.eater6502, 'bw-gpascal-resident-run');
    await page.close();

    // Machine Manager stores user media outside .sb3 projects. A fresh browser
    // must be able to reopen the authored code and then install the ROM locally.
    const reopened = await open();
    await reopened.getByText('File', {exact: true}).click();
    await reopened.getByText('Load from your computer', {exact: true}).click();
    await reopened.locator('body > input[type=file][accept*=".sb3"]').setInputFiles({
        name: 'resident-pascal.sb3', mimeType: 'application/x.scratch.sb3', buffer: saved
    });
    await code(reopened);
    assert.equal(await reopened.getByTestId('bw-pascal-engine').inputValue(), 'gpascal');
    assert.equal(await reopened.getByTestId('bw-device-select').inputValue(), 'eater6502');
    await reopened.getByTestId('bw-gpascal-resident-run').click();
    await notice(reopened, /Import a G-Pascal v4\.07 ROM/);
    await install(reopened);
    await run(reopened, 48);
    await reopened.getByTestId('bw-pascal-engine').selectOption('ack');
    assert.equal(await reopened.getByTestId('bw-gpascal-resident-run').count(), 0);
    await reopened.getByTestId('bw-pascal-engine').selectOption('gpascal');
    await run(reopened, 48);
    assert.deepEqual(pageErrors, []);
    console.log('G-Pascal Code → Controller: gallery example 42, green flag 54, failed compile, Stop/reset, recovery 48, reopened SB3 48, dialect switch 48.');
} finally {
    await browser.close();
}
