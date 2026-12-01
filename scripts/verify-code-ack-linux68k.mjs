// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {runLinux68k} from '../overlay/scratch-gui/static/musashi/linux68k.mjs';
import examples from '../overlay/scratch-gui/src/lib/code-example-ack-frontends.js';
import {selectCodeLanguage} from './lib-code-actions.mjs';
import {typeIntoEditor} from './lib/type-into-editor.mjs';

const url = process.argv[2];
assert.ok(url, 'Pass the assembled Brickwright URL.');
const origin = new URL(url).origin;
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
try {
    const page = await browser.newPage({viewport: {width: 1650, height: 1050}, locale: 'en-US', serviceWorkers: 'block'});
    page.setDefaultTimeout(45000);
    await page.route('**/*', request =>
        new URL(request.request().url()).origin === origin ? request.continue() : request.abort());
    page.on('dialog', dialog => dialog.accept());
    const posts = [];
    page.on('request', request => { if (request.method() === 'POST') posts.push(request.url()); });
    await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
    await page.goto(url);
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    const picker = page.getByTestId('bw-code-examples-picker');
    const machine = page.getByTestId('bw-device-select');
    const terminal = page.getByTestId('bw-serial-console').and(page.getByLabel('Linux 68K console', {exact: true}));
    const action = 'bw-ack-in-app-linux68k-run';
    const run = page.getByTestId(action);
    const ready = () => page.locator('[data-testid="' + action + '"]:enabled').waitFor();
    for (const [language, label] of [['algol68', 'Algol 68S'], ['fortran', 'Fortran'], ['occam', 'Occam']]) {
        await selectCodeLanguage(page, label);
        const transcript = text => language === 'algol68' ?
            `STARTING ...\n${text}\n\n ... AND YET ANOTHER ALGOL68 PROGRAM RUNS TO COMPLETION\n` : `${text}\n`;
        for (const [title, lesson, output] of [
            ['Greet the console', 'greeting', 'HELLO'], ['Add three squares', 'calculation', '14']
        ]) {
            await page.getByTestId('bw-code-examples-trigger').click();
            await picker.getByTestId('bw-catalog-search').fill(title);
            await picker.getByRole('button', {name: title, exact: true}).click();
            const id = language + '-ack-in-app-linux68k-retro-console-' + lesson;
            if (language !== 'algol68') {
                await picker.getByTestId('bw-catalog-variant').and(page.getByTitle(id, {exact: true})).click();
            }
            await picker.waitFor({state: 'hidden'});
            if (language === 'algol68' && lesson === 'calculation') {
                await typeIntoEditor(page, examples.find(item => item.id === id).source.trimEnd());
            }
            await run.click();
            await terminal.filter({hasText: output}).waitFor();
            await ready();
            assert.equal(await terminal.textContent(), transcript(output));
            assert.equal(await machine.inputValue(), '');
        }
        await page.getByTestId('bw-code-primary-download-options').selectOption({label: 'ACK .ELF · Linux 68K console'});
        const [download] = await Promise.all([page.waitForEvent('download'), page.getByTestId('bw-code-primary-download').click()]);
        assert.equal(download.suggestedFilename(), 'ack-linux68k.elf');
        const result = await runLinux68k(await readFile(await download.path()));
        assert.deepEqual([result.stdout, result.stderr, result.exitCode], [transcript('14'), '', 0]);
        console.log(label + ': both Controller transcripts and downloaded ELF passed');
    }

    const workerAsset = '**/static/musashi/linux-worker.mjs';
    let release;
    const held = new Promise(resolve => { release = resolve; });
    await page.route(workerAsset, async request => {
        await held;
        await request.continue().catch(() => {});
    });
    try {
        await Promise.all([page.waitForRequest(workerAsset), run.click()]);
        await page.getByTestId('bw-code-stop').click();
        await ready();
        assert.equal((await terminal.textContent()).trim(), '');
    } finally {
        release();
        await page.unroute(workerAsset);
    }
    await run.click();
    await terminal.filter({hasText: '14'}).waitFor();
    await ready();
    await machine.selectOption('z80');
    await terminal.waitFor({state: 'detached'});
    assert.deepEqual(posts, []);
    console.log('Stop retired the held Linux 68K worker; a fresh run succeeded and the machine change cleared Controller.');
} finally {
    await browser.close();
}
