// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {ackActionPrefix, ackRouteFor} from '../overlay/scratch-gui/src/lib/bw-lang/ack.js';
import {runCpmProgram} from '../overlay/scratch-gui/src/lib/bw-debug/cpm-compile.js';
import {runDosProgram} from '../overlay/scratch-gui/src/lib/bw-debug/dos-compile.js';
import {selectCodeLanguage} from './lib-code-actions.mjs';

const [url, ...filter] = process.argv.slice(2);
assert.ok(url, 'Pass the assembled Brickwright URL.');
const origin = new URL(url).origin;
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
try {
    for (const [language, label] of [['fortran', 'Fortran'], ['occam', 'Occam']]) {
        if (filter.length && !filter.includes(language)) continue;
        const page = await browser.newPage({viewport: {width: 1650, height: 1050}, locale: 'en-US', serviceWorkers: 'block'});
        try {
            page.setDefaultTimeout(45000);
            page.on('dialog', dialog => dialog.accept());
            const requests = [];
            page.on('request', request => { if (request.method() === 'POST') requests.push(request.url()); });
            await page.route('**/*', route =>
                new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
            await page.addInitScript(() => {
                localStorage.setItem('bw-starter-v1-complete', '1');
                window.ackGuestLaunches = [];
                addEventListener('bw-machine-media-load', ({detail}) => {
                    if (detail?.slotId === 'com') window.ackGuestLaunches.push(detail.kind);
                });
            });
            await page.goto(url);
            await page.getByRole('tab', {name: 'Code', exact: true}).click();
            await selectCodeLanguage(page, label);
            const machine = page.getByTestId('bw-device-select');
            const gallery = page.getByTestId('bw-code-examples-picker');
            const terminal = page.getByTestId('bw-serial-console');
            for (const [target, device, runArtifact] of [
                ['cpm', 'z80', runCpmProgram], ['msdos86', 'i8086', runDosProgram]
            ]) {
                const route = ackRouteFor(language, device, target);
                for (const selected of ['', device]) {
                    if (await machine.inputValue() !== selected) {
                        await machine.selectOption(selected);
                        await page.waitForFunction(value =>
                            document.querySelector('[data-testid="bw-device-select"]')?.value === value, selected);
                        await terminal.waitFor({state: 'detached'});
                    }
                    const action = ackActionPrefix(route, selected) + '-run';
                    const button = page.getByTestId(action);
                    const lesson = selected ? 'Greet the console' : 'Add three squares';
                    const output = selected ? 'HELLO' : '14';
                    await page.getByTestId('bw-code-examples-trigger').click();
                    await gallery.getByTestId('bw-catalog-search').fill(lesson);
                    await gallery.getByRole('button', {name: lesson, exact: true}).click();
                    if (!selected) {
                        const id = language + '-ack-in-app-' + target + '-retro-console-calculation';
                        await gallery.getByTestId('bw-catalog-variant').and(page.getByTitle(id, {exact: true})).click();
                    }
                    await gallery.waitFor({state: 'hidden'});
                    if (target === 'cpm' && !selected) {
                        const workerResource = '**/static/ack-wasm-cpm/worker.mjs';
                        let workerRequested;
                        let releaseWorker;
                        const requested = new Promise(resolve => { workerRequested = resolve; });
                        const held = new Promise(resolve => { releaseWorker = resolve; });
                        await page.route(workerResource, async request => {
                            workerRequested();
                            await held;
                            await request.continue().catch(() => {});
                        });
                        const launches = await page.evaluate(() => window.ackGuestLaunches);
                        await button.click();
                        try {
                            await Promise.race([requested, page.waitForRequest(workerResource, {timeout: 15000})]);
                            assert.equal(await button.isDisabled(), true);
                            await page.getByTestId('bw-code-stop').click();
                            await page.locator('[data-testid="' + action + '"]:enabled').waitFor({timeout: 5000});
                            assert.deepEqual(await page.evaluate(() => window.ackGuestLaunches), launches,
                                'Stop cancels the compile');
                        } finally {
                            releaseWorker();
                            await page.unroute(workerResource);
                        }
                    }
                    await button.click();
                    await terminal.getByText(output, {exact: true}).waitFor();
                    assert.equal(await machine.inputValue(), selected);
                    const options = page.getByTestId('bw-code-primary-download-options');
                    if (await options.count()) await options.selectOption({label: 'ACK .COM · ' + route.label});
                    const [download] = await Promise.all([page.waitForEvent('download'),
                        page.getByTestId('bw-code-primary-download').click()]);
                    assert.equal(download.suggestedFilename(), 'ack-' + target + '.com');
                    const artifact = await runArtifact({bytes: await readFile(await download.path()), maxSteps: 8_000_000});
                    assert.deepEqual([artifact.terminated, artifact.exitCode, artifact.screen.trim()], [true, 0, output]);
                    console.log(label + '/' + target + ' on ' + (selected || 'Scratch stage') + ': live output and .COM execution passed');
                }
            }
            assert.deepEqual(requests, []);
        } finally {
            await page.close();
        }
    }
} finally {
    await browser.close();
}
