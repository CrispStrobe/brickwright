// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {typeIntoEditor} from './lib/type-into-editor.mjs';

const [url] = process.argv.slice(2);
assert.ok(url, 'Pass the production app URL.');
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
try {
    const page = await browser.newPage({locale: 'en-US', serviceWorkers: 'block'});
    page.setDefaultTimeout(90_000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
    await page.goto(url, {waitUntil: 'domcontentloaded'});
    await page.getByTestId('bw-file-menu-trigger').click();
    await page.getByRole('menuitem', {name: 'Machines…', exact: true}).click();
    const dialog = page.getByTestId('bw-machine-manager');
    await dialog.getByRole('searchbox', {name: 'Search firmware'}).fill('Tiny BASIC for KIM-1');
    const row = dialog.locator('[data-machine-media="kim1-tiny-basic"]');
    const [response] = await Promise.all([
        page.waitForResponse(/\/kim1-tiny-basic\/tinybasic[.]bin$/),
        row.getByRole('button', {name: 'Run', exact: true}).click()
    ]);
    assert.ok(response.ok());
    const terminal = page.getByTestId('bw-machine-terminal');
    const output = terminal.getByTestId('bw-serial-console');
    await output.filter({hasText: /Tiny BASIC[\s\S]*>\s*$/}).waitFor();
    const input = terminal.getByRole('textbox', {name: 'BASIC', exact: true});
    const command = async (line, expected) => {
        await input.fill(line);
        await input.press('Enter');
        await output.filter({hasText: expected}).waitFor();
    };
    await command('PRINT 7*6', /[\r\n]42[\r\n]+>\s*$/);
    await command('INPUT A', /[\r\n][?]\s*$/);
    await command('6', /[?]\s*6[\r\n]+>\s*$/);
    await command('PRINT A+1', /[\r\n]7[\r\n]+>\s*$/);
    await terminal.getByTestId('bw-machine-fullscreen').click();
    await terminal.getByRole('button', {name: 'Exit full screen', exact: true}).click();
    await page.getByTitle('Stop', {exact: true}).click();
    await terminal.waitFor({state: 'hidden'});
    await page.getByTestId('bw-file-menu-trigger').click();
    await page.getByRole('menuitem', {name: 'Machines…', exact: true}).click();
    await dialog.getByRole('searchbox', {name: 'Search firmware'}).fill('Tiny BASIC for KIM-1');
    const [sample] = await Promise.all([
        page.waitForResponse(/\/kim1-tiny-basic\/total[.]bas$/),
        row.getByRole('button', {name: 'Run Total example', exact: true}).click()
    ]);
    assert.ok(sample.ok());
    await dialog.waitFor({state: 'hidden'});
    await output.filter({hasText: /TOTAL42[\r\n]+>\s*$/}).waitFor();
    await command('10 LET A=7', /10 LET A=7[\r\n]+>\s*$/);
    await command('RUN', /TOTAL49[\r\n]+>\s*$/);
    await page.getByTitle('Stop', {exact: true}).click();
    await terminal.waitFor({state: 'hidden'});
    await page.getByTestId('bw-file-menu-trigger').click();
    await page.getByRole('menuitem', {name: 'Machines…', exact: true}).click();
    await dialog.getByRole('searchbox', {name: 'Search firmware'}).fill('Tiny BASIC for KIM-1');
    await row.getByRole('button', {name: 'Edit Total in Code', exact: true}).click();
    await dialog.waitFor({state: 'hidden'});
    await typeIntoEditor(page, '10 LET A=7\n20 PRINT "TOTAL";A*7\n30 END\n');
    await page.getByTestId('bw-basic-run').click();
    await output.filter({hasText: /TOTAL49[\r\n]+>\s*$/}).waitFor();
    await typeIntoEditor(page, '10 INPUT A\n20 PRINT "TOTAL";A*7\n30 END\n');
    await page.getByTitle('Go', {exact: true}).click();
    await output.filter({hasText: /[\r\n][?]\s*$/}).waitFor();
    await command('8', /TOTAL56[\r\n]+>\s*$/);
    assert.deepEqual(errors, []);
    console.log('Tiny BASIC downloaded directly, ran arithmetic, handled numeric INPUT, ran and edited the Total example, and stopped.');
} finally {
    await browser.close();
}
