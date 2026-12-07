// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';
import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import JSZip from 'jszip';
import {selectCodeLanguage} from './lib-code-actions.mjs';
import {typeIntoEditor} from './lib/type-into-editor.mjs';
import {crispLibPascalCrcSource} from '../overlay/scratch-gui/src/lib/code-example-pascal-crc.js';
import {c89Files} from '../overlay/scratch-gui/src/lib/bw-lang/crisplib-pascal-c89.js';

const runProfile = 'bw-ack-in-app-em44-run';

export async function verifyPascalCrc (browser, url, {c89 = false} = {}) {
    const provider = c89 ? 'crisplib.crc16.c89' : 'standalone-pascal';
    const source = c89 ? c89Files['checksum.p'] : crispLibPascalCrcSource;
    const edited = source.replace("'123456789'", "'123456788'");
    const origin = new URL(url).origin;
    const compilerPosts = [];
    const openPage = async () => {
        const page = await browser.newPage({locale: 'en-US', viewport: {width: 1650, height: 1050}, serviceWorkers: 'block'});
        page.setDefaultTimeout(45000);
        await page.context().route('**/*', route => {
            const request = route.request();
            const target = new URL(request.url());
            if (request.method() === 'POST' && target.pathname.endsWith('/compile')) {
                compilerPosts.push(request.url());
                return route.abort();
            }
            return target.origin === origin || !['http:', 'https:'].includes(target.protocol) ?
                route.continue() : route.abort();
        });
        await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
        page.on('dialog', dialog => dialog.accept());
        await page.goto(url, {waitUntil: 'domcontentloaded'});
        return page;
    };
    const waitForOutput = (page, expected) => page.locator('[data-bw-stage-dock=controller]')
        .getByTestId('bw-serial-console').filter({hasText: new RegExp('^\\s*' + expected + '\\s*$')}).waitFor();
    const openCode = page => page.getByRole('tab', {name: 'Code', exact: true}).click();
    const page = await openPage();
    let saved;
    try {
        await openCode(page);
        await selectCodeLanguage(page, 'Pascal');
        await page.getByTestId('bw-pascal-profile').selectOption(runProfile);
        await page.getByTestId('bw-code-examples-trigger').click();
        const picker = page.getByTestId('bw-code-examples-picker');
        await picker.locator('[data-catalog=ready]').waitFor();
        await picker.getByRole('button', {name: 'CRC-16 checksum (CrispLib)', exact: true}).click();
        const selector = page.getByTestId('bw-pascal-provider');
        await selector.waitFor();
        if (c89) {
            await selector.locator('option[value="crisplib.crc16.c89"]:enabled').waitFor({state: 'attached'});
            await selector.selectOption(provider);
            await selector.locator('option[value="crisplib.crc16.c89"]:checked').waitFor({state: 'attached'});
        }
        assert.equal(await selector.inputValue(), provider);
        await page.getByTestId(runProfile).click();
        await waitForOutput(page, '10673');
        await typeIntoEditor(page, edited);
        await page.getByTitle('Go', {exact: true}).click();
        await waitForOutput(page, '14736');

        await page.getByText('File', {exact: true}).click();
        const [download] = await Promise.all([page.waitForEvent('download'),
            page.getByText('Save to your computer', {exact: true}).click()]);
        saved = await readFile(await download.path());
        const archive = await JSZip.loadAsync(saved);
        const {state} = JSON.parse(await archive.file('brickwright/state.json').async('string'));
        assert.equal(state.code.code, edited);
        assert.equal(state.code.pascal.engine, 'ack');
        assert.equal(state.code.pascal.provider, provider);
        assert.equal(state.code.pascal.profiles['scratch-stage'], runProfile);
    } finally {
        await page.close();
    }

    const reopened = await openPage();
    try {
        await reopened.getByText('File', {exact: true}).click();
        await reopened.getByText('Load from your computer', {exact: true}).click();
        await reopened.locator('body > input[type=file][accept*=".sb3"]').setInputFiles({
            name: 'checksum.sb3', mimeType: 'application/x.scratch.sb3', buffer: saved
        });
        await openCode(reopened);
        const selector = reopened.getByTestId('bw-pascal-provider');
        // gate-shapes-allow: synchronisation; the restored provider, profile and device values are asserted next.
        await selector.waitFor();
        assert.equal(await selector.inputValue(), provider);
        assert.equal(await reopened.getByTestId('bw-pascal-profile').inputValue(), runProfile);
        assert.equal(await reopened.getByTestId('bw-device-select').inputValue(), '');
        await reopened.getByTestId(runProfile).click();
        await waitForOutput(reopened, '14736');
        assert.deepEqual(compilerPosts, []);
        console.log(`Pascal CRC on EM44 (${provider}): Code Run 10673, edited green flag 14736, reopened SB3 14736.`);
    } finally {
        await reopened.close();
    }
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
    const url = process.argv[2];
    assert.ok(url, 'Pass the URL of the assembled Brickwright frontend.');
    const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
    try {
        await verifyPascalCrc(browser, url);
    } finally {
        await browser.close();
    }
}
