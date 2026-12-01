// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {selectCodeLanguage} from './lib-code-actions.mjs';

const url = process.argv[2];
assert.ok(url, 'Pass the assembled Brickwright URL');
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
try {
    for (const [language, label] of [['pascal', 'Pascal'], ['modula2', 'Modula-2'], ['ack-basic', 'ACK BAS']]) {
        const page = await browser.newPage({viewport: {width: 1650, height: 1050}, locale: 'en-US', serviceWorkers: 'block'});
        try {
            page.setDefaultTimeout(45000);
            await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
            const localOrigin = new URL(url).origin;
            const compileRequests = [];
            const confirmations = [];
            page.on('dialog', dialog => {
                confirmations.push(dialog.message());
                return dialog.accept();
            });
            page.on('request', request => {
                if (request.method() === 'POST' && new URL(request.url()).pathname === '/compile') {
                    compileRequests.push(request.url());
                }
            });
            await page.route('**/*', route =>
                new URL(route.request().url()).origin === localOrigin ? route.continue() : route.abort());
            await page.goto(url, {waitUntil: 'domcontentloaded'});
            await page.getByRole('tab', {name: 'Code', exact: true}).click();
            await selectCodeLanguage(page, label);
            const machine = page.getByTestId('bw-device-select');
            const picker = page.getByTestId('bw-code-examples-picker');
            const select = page.getByTestId('bw-code-primary-run-options');
            for (const [platform, routeLabel, id, title, output] of [
                ['cpm', 'CP/M (8080)', 'check-a-measurement', 'Check a measurement', /Below limit/],
                ['linux68k', 'Linux 68K console', 'sum-the-squares', 'Sum the squares', /Sum of squares: *55/]
            ]) {
                const action = `bw-ack-in-app-${platform}-run`;
                await page.getByTestId('bw-code-examples-trigger').click();
                await picker.getByRole('button', {name: title, exact: true}).click();
                const variantId = `${language}-ack-in-app-${platform}-${id}`;
                const variant = picker.getByTestId('bw-catalog-variant').and(page.getByTitle(variantId, {exact: true}));
                await variant.waitFor();
                assert.ok((await variant.textContent()).includes(routeLabel));
                await variant.click();
                await picker.waitFor({state: 'hidden'});
                assert.equal(await machine.inputValue(), '');
                assert.equal(await select.inputValue(), action);
                await page.getByTestId(action).click();
                const terminal = page.getByTestId(platform === 'linux68k' ? 'bw-code-output' : 'bw-serial-console');
                await terminal.filter({hasText: output}).first().waitFor();
                assert.equal(await machine.inputValue(), '');
                console.log(`${language}/${platform}: ${title}`);
            }
            assert.deepEqual(compileRequests, []);
            assert.equal(confirmations.length, 1);
            assert.match(confirmations[0], /different run profile/);
        } finally {
            await page.close();
        }
    }
} finally {
    await browser.close();
}
