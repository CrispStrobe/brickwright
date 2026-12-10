// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {selectCodeLanguage} from './lib-code-actions.mjs';
import {typeIntoEditor} from './lib/type-into-editor.mjs';

const url = process.argv[2];
assert.ok(url, 'Pass a built Brickwright URL.');
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
const profiles = [
    {device: 'eater6502', profile: 'ms', rom: 'basic.rom'},
    {device: 'z80', profile: 'bbc', rom: 'bbcbasic.com'}
];

try {
    for (const {device, profile, rom} of profiles) {
        const page = await browser.newPage({viewport: {width: 1560, height: 980}, locale: 'en-US', serviceWorkers: 'block'});
        page.setDefaultTimeout(30000);
        const errors = [];
        const release = Promise.withResolvers();
        let held = false;
        const isRom = request => new URL(request.url()).pathname.endsWith(`/static/roms/${rom}`);
        page.on('pageerror', error => errors.push(error.message));
        page.on('dialog', dialog => dialog.accept());
        await page.addInitScript(filename => {
            localStorage.setItem('bw-starter-v1-complete', '1');
            localStorage.setItem('bw-right-pane-hidden', '0');
            const fetch = window.fetch;
            window.fetch = function (resource, options) {
                if (String(resource).endsWith(`/static/roms/${filename}`) ||
                    String(resource) === `static/roms/${filename}`) {
                    options?.signal?.addEventListener('abort', () => { window.basicRomAborted = true; }, {once: true});
                }
                return fetch.call(this, resource, options);
            };
        }, rom);
        await page.route(`**/static/roms/${rom}`, async route => {
            if (!held) {
                held = true;
                await release.promise;
            }
            // Stop can abort the intercepted request before Chromium sends it.
            await route.continue().catch(() => undefined);
        });
        try {
            await page.goto(url, {waitUntil: 'domcontentloaded'});
            await page.getByRole('tab', {name: 'Code', exact: true}).click();
            // Start on the BASIC editor so that a pending pseudocode project
            // conversion cannot be superseded by the language change.
            await selectCodeLanguage(page, '📺 BAS');
            await page.getByTestId('bw-basic-profile').waitFor();
            const machine = page.getByTestId('bw-device-select');
            await machine.selectOption(device);
            await page.waitForFunction(id => document.querySelector('[data-testid=bw-device-select]')?.value === id, device);
            const profiles = page.getByTestId('bw-basic-profile');
            await profiles.selectOption(profile);
            await page.waitForFunction(id => document.querySelector('[data-testid=bw-basic-profile]')?.value === id, profile);
            const run = page.getByTestId('bw-basic-run');
            const output = page.getByTestId('bw-basic-output');
            await typeIntoEditor(page, '10 PRINT 1234\n20 END');
            await Promise.all([page.waitForRequest(isRom), run.click()]);
            const stop = device === 'z80' ? page.getByTestId('bw-code-stop') :
                page.getByTitle('Stop', {exact: true}).first();
            await stop.click();
            await page.waitForFunction(() => window.basicRomAborted === true);
            await run.and(page.locator(':enabled')).waitFor();
            release.resolve();
            await page.unrouteAll({behavior: 'wait'});
            assert.doesNotMatch(await output.textContent(), /1234/);

            await typeIntoEditor(page, '10 PRINT 42\n20 END');
            await (device === 'z80' ? page.getByTitle('Go', {exact: true}) : run).click();
            await page.waitForFunction(() =>
                document.querySelector('[data-testid="bw-basic-output"]')?.textContent.trim() === '42');
            if (device === 'z80') {
                const keys = page.getByTestId('bw-crispbasic-direct-keys');
                await typeIntoEditor(page, '10 PRINT GET\n20 INPUT A$\n30 END');
                await run.click();
                await keys.click();
                await page.keyboard.press('ArrowRight');
                await page.waitForFunction(() =>
                    /^\s*137\s*\?\s*$/.test(document.querySelector('[data-testid="bw-basic-output"]')?.textContent));
                await page.keyboard.press('Escape');
                assert.equal(await keys.evaluate(button => document.activeElement === button), false);
                await stop.click();
                await run.and(page.locator(':enabled')).waitFor();
                assert.equal(await keys.count(), 0);

                await typeIntoEditor(page, '10 INPUT A$\n20 PRINT "NEW "+A$\n30 END');
                await run.click();
                await keys.click();
                await page.keyboard.type('OK');
                await page.keyboard.press('Enter');
                await page.waitForFunction(() =>
                    document.querySelector('[data-testid="bw-basic-output"]')?.textContent.trim().endsWith('NEW OK'));
                await run.and(page.locator(':enabled')).waitFor();
                assert.equal(await keys.count(), 0);
                assert.doesNotMatch(await output.textContent(), /137/);
                console.log('PASS Z80 GET, keyboard release, Stop during INPUT and fresh line input');
            }
            assert.equal(await machine.inputValue(), device);
            assert.equal(await profiles.inputValue(), profile);
            assert.deepEqual(errors, []);
            console.log(`PASS ${device} BASIC cancels the old ROM download and runs the new program`);
        } catch (error) {
            const state = await page.evaluate(() => ({
                machine: document.querySelector('[data-testid="bw-device-select"]')?.value,
                profile: document.querySelector('[data-testid="bw-basic-profile"]')?.value,
                run: document.querySelector('[data-testid="bw-basic-run"]')?.title,
                status: document.querySelector('[data-testid="bw-code-editor"]')?.dataset.codeOperationStatus,
                output: document.querySelector('[data-testid="bw-basic-output"]')?.textContent
            }));
            throw new Error(`${device} BASIC: ${error.message} ${JSON.stringify({state, errors})}`, {cause: error});
        } finally {
            release.resolve();
            await page.close();
        }
    }
} finally {
    await browser.close();
}
