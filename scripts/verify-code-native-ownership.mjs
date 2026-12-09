// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {DatabaseSync} from 'node:sqlite';
import {chromium} from 'playwright';
import {openCodeActions, selectCodeLanguage} from './lib-code-actions.mjs';

const url = process.argv[2];
assert.ok(url, 'Pass the assembled Brickwright URL');
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
try {
    const page = await browser.newPage({viewport: {width: 1560, height: 960}, locale: 'en-US', serviceWorkers: 'block'});
    page.setDefaultTimeout(25000);
    await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(url, {waitUntil: 'domcontentloaded'});
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    const source = 'CREATE TABLE sample (n INTEGER); INSERT INTO sample VALUES (42); SELECT n AS proof FROM sample;';
    const openSource = async (name, code, marker) => {
        await openCodeActions(page);
        await page.getByTestId('bw-open-file').locator('input').setInputFiles({
            name, mimeType: 'text/plain', buffer: Buffer.from(code)
        });
        await page.locator('.cm-content').getByText(marker).waitFor();
    };
    const openSql = () => openSource('ownership.sql', source, /SELECT n AS proof/);
    await openSql();

    const switchWhileLoading = async (request, action, missing) => {
        const starting = Promise.withResolvers();
        const resume = Promise.withResolvers();
        await page.route(request, async route => {
            starting.resolve();
            await resume.promise;
            await route.continue().catch(() => undefined);
        });
        const expired = Promise.withResolvers();
        const timer = setTimeout(() => expired.reject(new Error(`The app never requested ${request}`)), 20000);
        try {
            await page.getByTestId(action).click();
            await Promise.race([starting.promise, expired.promise]);
            await selectCodeLanguage(page, '🐍 Py');
            await page.getByTestId(action).waitFor({state: 'detached'});
            assert.equal(await missing.count(), 0);
        } finally {
            clearTimeout(timer);
            resume.resolve();
            await page.unrouteAll({behavior: 'wait'});
        }
    };
    await switchWhileLoading('**/static/sqlite-in-app/sql-wasm-browser.wasm', 'bw-code-sql-run',
        page.getByTestId('bw-sqlite-results'));

    await openSql();
    await page.getByTestId('bw-code-sql-run').click();
    const result = page.getByTestId('bw-sqlite-results');
    await result.getByRole('cell', {name: '42', exact: true}).waitFor();
    const [download] = await Promise.all([
        page.waitForEvent('download'),
        page.getByTestId('bw-sqlite-export').click()
    ]);
    assert.equal(download.suggestedFilename(), 'LAB.DB');
    const file = await download.path();
    const database = await readFile(file);
    assert.equal(database.subarray(0, 16).toString('ascii'), 'SQLite format 3\0');
    const saved = new DatabaseSync(file, {readOnly: true});
    try {
        assert.equal(saved.prepare('SELECT n FROM sample').get().n, 42);
    } finally {
        saved.close();
    }
    console.log('PASS switching Code languages cancels a real SQLite worker, then a later query runs and exports a valid database');

    const program = "program Ownership(output);\nbegin\n  writeln('native route 42')\nend.\n";
    const openPascal = async () => {
        await openSource('ownership.pas', program, /program Ownership/);
        await page.getByTestId('bw-pascal-profile').selectOption('bw-ack-in-app-em44-run');
    };
    const output = page.getByTestId('bw-serial-console').filter({hasText: 'native route 42'});
    await openPascal();
    await switchWhileLoading('**/static/ack-wasm-cpm/ack.mjs', 'bw-ack-in-app-em44-run', output);
    await openPascal();
    await page.getByTestId('bw-ack-in-app-em44-run').click();
    await output.waitFor({timeout: 60000});
    console.log('PASS a pending ACK Pascal build allows a language switch, and a later build prints through Controller');
    assert.deepEqual(errors, []);
} finally {
    await browser.close();
}
