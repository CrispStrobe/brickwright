// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {closeCodeActions, openCodeActions} from './lib-code-actions.mjs';
import {typeIntoEditor} from './lib/type-into-editor.mjs';
import {readDosFloppyFiles} from '../overlay/scratch-gui/src/lib/bw-machines/kim1-xkim-fat.js';

const [url, manifest] = process.argv.slice(2);
assert.ok(url, 'Pass the Brickwright URL and optionally a GW-BASIC manifest URL.');
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
try {
    const page = await browser.newPage({viewport: {width: 1500, height: 990}, locale: 'en-US', serviceWorkers: 'block'});
    page.setDefaultTimeout(30000);
    await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('crash', () => errors.push('Chromium page crashed'));
    await page.goto(url, {waitUntil: 'domcontentloaded'});
    await page.getByTestId('bw-file-menu-trigger').click();
    await page.getByText('Machines…', {exact: true}).click();
    const manager = page.getByTestId('bw-machine-manager');
    if (manifest) {
        await manager.getByTestId('bw-mm-import-text').fill(manifest);
        await manager.getByTestId('bw-mm-import').click();
        const row = manager.getByTestId('bw-mm-row').filter({hasText: 'GW-BASIC (FreeDOS XT)'});
        await row.getByTestId('bw-mm-run').click();
    } else {
        await manager.getByRole('combobox', {name: 'Machine type'}).selectOption('i8086');
        const row = manager.locator('[data-machine-media="gwbasic-dos"]');
        await row.getByRole('button', {name: 'Run', exact: true}).click();
    }
    const runBasic = async surface => {
        const run = surface.getByTestId('bw-basic-run');
        if (await run.isVisible()) await run.click();
        else {
            await openCodeActions(surface);
            await surface.getByTestId('bw-basic-run-menu').click();
        }
    };
    const canvas = page.getByTestId('bw-machine-canvas');
    // gate-shapes-allow (EVENT-AS-STATE): synchronisation: the canvas must exist before the guest's text memory is read.
    await canvas.waitFor();
    const text = () => {
        const bytes = window.__benchTarget?.readMem?.('mem', 0xb8000, 4000);
        return bytes && Array.from({length: 2000}, (_, index) => String.fromCharCode(bytes[index * 2] || 32)).join('');
    };
    const waitForScreen = (pattern, timeout = 25000, surface = page) => surface.waitForFunction(
        `(() => (${pattern}).test((${text})() || ''))()`, null, {timeout, polling: 400}
    );
    await waitForScreen(/GW-BASIC RESULT +91/, 90000);
    let savedSource;
    if (!manifest) {
        const editor = page.getByTestId('bw-code-editor').locator('.cm-content[contenteditable="true"]');
        await editor.waitFor();
        const sample = await editor.evaluate(element => element.cmTile.root.view.state.doc.toString());
        assert.match(sample, /^20 FOR I=1 TO 6$/m);
        assert.match(sample, /OPEN "RESULT[.]TXT" FOR OUTPUT/);
        const firstEdit = sample.replace('20 FOR I=1 TO 6', '20 FOR I=1 TO 5');
        await typeIntoEditor(page, firstEdit);
        await runBasic(page);
        await waitForScreen(/GW-BASIC RESULT +55/, 90000);
        savedSource = sample.replace('20 FOR I=1 TO 6', '20 FOR I=1 TO 7');
        await typeIntoEditor(page, savedSource);
        await page.getByTitle('Go', {exact: true}).click();
    } else {
        await canvas.click();
        await page.keyboard.type('20 for i=1 to 7', {delay: 75});
        await page.keyboard.press('Enter');
        await waitForScreen(/20 for i=1 to 7/i);
        await page.keyboard.type('run', {delay: 100});
        await page.keyboard.press('Enter');
    }
    await waitForScreen(/GW-BASIC RESULT +140/, 90000);
    const [download] = await Promise.all([
        page.waitForEvent('download'), page.getByRole('button', {name: 'Save image', exact: true}).click()
    ]);
    const files = readDosFloppyFiles(await readFile(await download.path()));
    const saved = files.find(file => file.name === 'RESULT.TXT');
    assert.ok(saved);
    assert.equal(new TextDecoder().decode(saved.bytes).split('\x1a')[0].trim(), '140');
    if (savedSource) {
        assert.equal(new TextDecoder().decode(files.find(file => file.name === 'PROG.BAS').bytes)
            .replace(/\r\n/g, '\n'), savedSource);
    }
    if (!manifest) {
        const profilePage = await browser.newPage({viewport: {width: 1500, height: 990}, serviceWorkers: 'block'});
        profilePage.on('pageerror', error => errors.push(error.message));
        await profilePage.addInitScript(() => {
            localStorage.setItem('bw-starter-v1-complete', '1');
            window.gwBasicBoot = [];
            window.addEventListener('bw-machine-media-load', event => {
                const {kind, slotId} = event.detail;
                window.gwBasicBoot.push({kind, slotId});
            });
        });
        await profilePage.goto(url, {waitUntil: 'domcontentloaded'});
        await profilePage.getByRole('tab', {name: 'Code', exact: true}).click();
        const languageRow = profilePage.getByTestId('bw-lang-row');
        await languageRow.waitFor();
        const basicTab = languageRow.locator('[data-code-language-tab="basic"]');
        if (await basicTab.isVisible()) await basicTab.click();
        else {
            await openCodeActions(profilePage);
            const menu = profilePage.getByTestId('bw-code-actions-menu');
            await menu.locator('summary').filter({hasText: /^Languages$/}).click();
            await menu.getByRole('button', {name: 'BASIC', exact: true}).click();
            await closeCodeActions(profilePage);
        }
        const profile = profilePage.getByTestId('bw-basic-profile');
        const option = profile.locator('option[value="gwbasic-dos"]');
        if (!await profile.count()) {
            await openCodeActions(profilePage);
            const menu = profilePage.getByTestId('bw-code-actions-menu');
            await menu.locator('summary').filter({hasText: /^BASIC options$/}).click();
        }
        if (await option.evaluate(element => element.disabled)) {
            await profile.selectOption('__all_profiles__');
            await profilePage.waitForFunction(() =>
                document.querySelector('[data-testid="bw-basic-profile"] option[value="gwbasic-dos"]')?.disabled === false);
        }
        await profile.selectOption('gwbasic-dos');
        const expectProfile = () => profilePage.waitForFunction(() =>
            document.querySelector('[data-testid="bw-basic-profile"]')?.value === 'gwbasic-dos');
        await expectProfile();
        await closeCodeActions(profilePage);
        await typeIntoEditor(profilePage, '10 PRINT "GW BASIC PROFILE";6*7\n20 END');
        if (await profile.count()) await expectProfile();
        await runBasic(profilePage);
        try {
            await profilePage.getByTestId('bw-machine-console').getByTestId('bw-machine-canvas').waitFor();
            await waitForScreen(/GW BASIC PROFILE +42/, 90000, profilePage);
        } catch (error) {
            const diagnostics = await profilePage.evaluate(() => ({
                status: document.querySelector('[data-testid="bw-code-editor"]')?.dataset.codeOperationStatus,
                notices: [...document.querySelectorAll('[data-code-notice]')].map(notice => notice.textContent),
                profile: document.querySelector('[data-testid="bw-basic-profile"]')?.value,
                boot: window.gwBasicBoot
            }));
            console.error({diagnostics, screen: await profilePage.evaluate(text), errors});
            throw error;
        }
    }
    assert.deepEqual(errors, []);
    console.log(manifest ? 'GW-BASIC accepted the Controller keyboard edit and exported RESULT.TXT containing 140.' :
        'GW-BASIC ran BAS edits through Run and the green flag, then exported the last listing and its result.');
} finally {
    await browser.close();
}
