// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile, writeFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {typeIntoEditor} from './lib/type-into-editor.mjs';
import {sqliteWorksheet} from '../overlay/scratch-gui/src/lib/bw-machines/sqlite-dos.js';
import {readDosFloppyFiles} from '../overlay/scratch-gui/src/lib/bw-machines/kim1-xkim-fat.js';

const [url, floppy, sqlite, extender, coprocessor, output] = process.argv.slice(2);
const auto = floppy === '--download';
assert.ok(url && (auto || (floppy && sqlite && extender && coprocessor)),
    'Pass the app URL and --download, or pass official FreeDOS, SQLite ZIP, CWSDPMI ZIP and DJGPP ZIP. Optionally pass a path for the exported database.');
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
const page = await browser.newPage({viewport: {width: 1550, height: 980}, locale: 'en-US', serviceWorkers: 'block'});
page.setDefaultTimeout(90000);
await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
const errors = [];
const directDownloads = new Set();
const inAppAssets = new Set();
page.context().on('response', response => {
    const parsed = new URL(response.url());
    // gate-shapes-allow (SEGMENT-MATCH): the includes() on this line bounds the directory before the file name is taken.
    if (response.ok() && parsed.pathname.includes('/static/sqlite-in-app/')) inAppAssets.add(parsed.pathname.split('/').pop());
    if (response.ok() && parsed.hostname === 'raw.githubusercontent.com' &&
        parsed.pathname.includes('/projects/dos-guest-media/')) directDownloads.add(parsed.pathname.split('/').pop());
});
page.on('pageerror', error => errors.push(error.message));
page.on('crash', () => errors.push('Chromium page crashed.'));
const dialog = page.getByTestId('bw-machine-manager');
const controller = page.getByTestId('bw-machine-console');
const canvas = controller.getByTestId('bw-machine-canvas');
const code = page.locator('.cm-content').first();
const editorText = () => code.evaluate(element => element.cmTile.root.view.state.doc.toString());

const screenText = () => {
    const bytes = window.__benchTarget?.readMem('mem', 0xb8000, 4000);
    return bytes && Array.from({length: 25}, (_, row) => String.fromCharCode(
        ...Array.from({length: 80}, (_, col) => bytes[(row * 80 + col) * 2] || 32)).trimEnd()).join('\n');
};
const screenContains = expression => page.waitForFunction(`(${expression}).test((${screenText})() || '')`,
    null, {polling: 350, timeout: 600000});
const showLesson = async () => {
    await page.getByTestId('bw-file-menu-trigger').click();
    await page.getByRole('menuitem', {name: 'Machines…', exact: true}).click();
    await dialog.getByRole('searchbox', {name: 'Search firmware'}).fill('SQLite');
    return dialog.locator('[data-machine-media="sqlite-dos"]');
};
const setPackages = async row => {
    if (auto) return;
    await row.getByTestId('bw-mm-freedos-guest-media').setInputFiles(floppy);
    await row.getByTestId('bw-mm-freedos-guest-package').setInputFiles(sqlite);
    await row.getByTestId('bw-mm-sqlite-cwsdpmi').setInputFiles(extender);
    await row.getByTestId('bw-mm-sqlite-djgpp').setInputFiles(coprocessor);
};
const execute = async line => {
    await canvas.click({position: {x: 10, y: 12}});
    const [first, ...rest] = line.split('_');
    await page.keyboard.type(first, {delay: 32});
    for (const part of rest) {
        await page.keyboard.press('Shift+Minus');
        await page.keyboard.type(part, {delay: 32});
    }
    await page.keyboard.press('Enter');
};
const download = async name => {
    const pending = page.waitForEvent('download');
    await controller.getByRole('button', {name, exact: true}).click();
    const file = await pending;
    return readFile(await file.path());
};
const databaseFile = buffer => ({name: 'LAB.DB', mimeType: 'application/octet-stream', buffer});

try {
    await page.goto(url, {waitUntil: 'domcontentloaded'});
    let row = await showLesson();
    let run = row.getByRole('button', {name: 'Run', exact: true});
    assert.ok(await run.isEnabled());
    assert.equal(await row.locator('input[type=file]').count(), 0);
    if (!auto) {
        await row.getByTestId('bw-mm-item-info').click();
        await setPackages(row);
    }
    await run.click();
    await dialog.waitFor({state: 'hidden'});
    await canvas.waitFor();
    await screenContains(/heat\|19\nlight\|54[\s\S]+SQLite version 3\.46\.1[\s\S]+sqlite>/);
    if (auto) assert.deepEqual([...directDownloads].sort(),
        ['cwsdpmi.zip', 'emu387.zip', 'freedos-1200.img', 'sqlite-dos.zip']);
    console.log('The DOS guest created, indexed and queried the starter database.');

    assert.equal(await editorText(), sqliteWorksheet);
    const worksheet = 'UPDATE readings SET value=37 WHERE id=2;\n' + sqliteWorksheet;
    await typeIntoEditor(page, worksheet);
    await page.evaluate(() => { window.__sqlitePrior = window.__benchTarget; });
    const runSql = page.getByTestId('bw-code-sql-run');
    if (await runSql.isVisible()) {
        await runSql.click();
    } else {
        await page.getByTestId('bw-code-actions-trigger').click();
        await page.getByTestId('bw-code-sql-run-menu').click();
    }
    await screenContains(/heat\|19\nlight\|61[\s\S]+sqlite>/);
    assert.ok(await page.evaluate(() => window.__benchTarget === window.__sqlitePrior));
    console.log('Run SQL evaluated the edited worksheet inside the existing DOS guest.');
    await execute("SELECT value FROM readings WHERE id=2;");
    await screenContains(/^37\nsqlite>/m);
    await execute('.quit');
    await screenContains(/^A:\\>/m);

    const bytes = await download('LAB.DB');
    assert.equal(bytes.toString('ascii', 0, 16), 'SQLite format 3\0');
    const snapshot = readDosFloppyFiles(await download('Save image'));
    assert.deepEqual(Buffer.from(snapshot.find(file => file.name === 'LAB.DB').bytes), bytes);
    assert.equal(Buffer.from(snapshot.find(file => file.name === 'QUERY.SQL').bytes).toString()
        .replace(/\r\n/g, '\n').trimEnd(), worksheet);
    if (output) await writeFile(output, bytes);
    console.log('The direct download contains the same database as the saved floppy.');

    row = await showLesson();
    run = row.getByRole('button', {name: 'Run', exact: true});
    await row.getByTestId('bw-mm-item-info').click();
    await setPackages(row);
    await row.getByTestId('bw-mm-sqlite-db').setInputFiles(databaseFile(Buffer.alloc(4096)));
    await run.click();
    await dialog.getByText(/Choose a completed SQLite database/).waitFor();
    await row.getByTestId('bw-mm-sqlite-db').setInputFiles(databaseFile(bytes));
    await run.click();
    await dialog.waitFor({state: 'hidden'});
    await screenContains(/heat\|19\nlight\|61[\s\S]+sqlite>/);
    await execute('PRAGMA integrity_check;');
    await screenContains(/^ok\nsqlite>/m);
    assert.equal(await editorText(), worksheet);
    await typeIntoEditor(page, "SELECT 'RESTORED', sum(value) FROM readings WHERE sensor='light';");
    await page.evaluate(() => { window.__sqlitePrior = window.__benchTarget; });
    await page.getByTitle('Go', {exact: true}).click();
    await screenContains(/^RESTORED\|61$/m);
    assert.ok(await page.evaluate(() => window.__benchTarget === window.__sqlitePrior));
    assert.equal(inAppAssets.size, 0, 'the DOS and startup paths do not fetch in-app SQL');
    const profile = page.getByTestId('bw-sql-profile');
    if (!await profile.isVisible()) {
        await page.getByTestId('bw-code-actions-trigger').click();
        await page.locator('summary').filter({hasText: 'SQL options'}).click();
    }
    await profile.selectOption('sqlite-in-app');
    assert.equal(inAppAssets.size, 0, 'selecting the profile does not start the worker');
    await page.getByTestId('bw-sqlite-import-file').setInputFiles(databaseFile(bytes));
    const exportDatabase = page.getByTestId('bw-sqlite-export');
    await exportDatabase.filter({visible: true}).waitFor();
    await page.waitForFunction(() => [...document.querySelectorAll('[data-testid="bw-sqlite-export"]')]
        .some(button => !button.disabled));
    await typeIntoEditor(page, "PRAGMA integrity_check; SELECT 'IN-APP', sum(value) FROM readings WHERE sensor='light';");
    await page.getByTitle('Go', {exact: true}).click();
    const results = page.getByTestId('bw-sqlite-results');
    await results.getByRole('cell', {name: '61', exact: true}).waitFor();
    assert.equal(await results.getByRole('cell', {name: 'ok', exact: true}).count(), 1);
    assert.ok(inAppAssets.has('sql-wasm-browser.wasm'));
    assert.deepEqual(errors, []);
    console.log('A fresh 386 guest reopened the exported database, retained the edit and returned ok from integrity_check.');
} catch (error) {
    console.error(errors, await page.evaluate(screenText), await dialog.allTextContents());
    throw error;
} finally {
    await browser.close();
}
