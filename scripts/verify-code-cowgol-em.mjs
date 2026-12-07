// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {runDosProgram} from '../overlay/scratch-gui/src/lib/bw-debug/dos-compile.js';
import {openCodeActions, selectCodeLanguage} from './lib-code-actions.mjs';
import {typeIntoEditor} from './lib/type-into-editor.mjs';

const url = process.argv[2];
assert.ok(url, 'Pass the URL of the assembled Brickwright frontend');
const origin = new URL(url).origin;
const model = process.argv[3] || 'em22';
assert.ok(['em22', 'em44'].includes(model));
const label = model.toUpperCase();
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
try {
    const page = await browser.newPage({viewport: {width: 1650, height: 1050}, locale: 'en-US', serviceWorkers: 'block'});
    page.setDefaultTimeout(45000);
    const errors = [];
    const remoteBuilds = [];
    const stages = new Set();
    page.on('pageerror', error => errors.push(error.message));
    page.on('dialog', dialog => dialog.accept());
    await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
    await page.route('**/*', route => {
        const request = route.request();
        const target = new URL(request.url());
        if (target.origin !== origin) {
            if (request.method() === 'POST' || /compile/i.test(target.pathname)) remoteBuilds.push(request.url());
            return route.abort();
        }
        if (target.pathname.includes(`/static/cowgol-wasm/${model}/`) && target.pathname.endsWith('.wasm')) stages.add(target.pathname);
        return route.continue();
    });

    await page.goto(url, {waitUntil: 'domcontentloaded'});
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    await selectCodeLanguage(page, '🐄 Cowgol');
    const profile = page.getByTestId('bw-cowgol-profile');
    const profileId = `bw-cowgol-in-app-${model}`;
    await profile.selectOption(profileId);
    await page.getByTestId('bw-code-examples-trigger').click();
    const examples = page.getByTestId('bw-code-examples-picker');
    await examples.locator('[data-catalog=ready]').waitFor();
    assert.equal(await examples.getByTestId('bw-catalog-item').count(), 22);
    await examples.getByRole('button', {name: 'Choose a response', exact: true}).click();
    const terminal = page.locator('[data-bw-stage-dock=controller]').getByTestId('bw-serial-console');
    const run = page.getByTestId('bw-code-primary-run-options').locator('..').getByRole('button');
    const stop = page.getByTestId('bw-code-stop');
    const interruptDuring = async (pattern, interrupt) => {
        let hold;
        const requestStarted = new Promise(resolve => { hold = resolve; });
        await page.route(pattern, hold, {times: 1});
        await run.click();
        const request = await Promise.race([
            requestStarted,
            new Promise((resolve, reject) => {
                const timer = setTimeout(() => reject(new Error(`The compiler did not request ${pattern}`)), 15000);
                timer.unref();
                requestStarted.then(() => clearTimeout(timer));
            })
        ]);
        await interrupt();
        await request.abort().catch(() => {});
    };
    const stopDuring = async pattern => {
        await interruptDuring(pattern, () => stop.click());
        await page.waitForFunction(() => document.querySelector('[data-testid=bw-code-primary-run-options]')
            ?.closest('[data-code-split-action]')?.querySelector('button')?.disabled === false);
    };
    await stopDuring(`**/static/cowgol-wasm/${model}/cowfe-${model}.wasm`);
    await stopDuring('**/static/ack-wasm-cpm/ack-driver.wasm');
    await run.click();
    await terminal.getByText('below limit', {exact: false}).waitFor();
    assert.equal(stages.size, 3);

    const editor = page.getByTestId('bw-code-editor').locator('.cm-content');
    const source = `include "cowgol.coh";\nprint("COWGOL ${label} FLAG");\nprint_nl();`;
    await typeIntoEditor(page, source);
    await page.getByTitle('Go', {exact: true}).click();
    await terminal.getByText(`COWGOL ${label} FLAG`, {exact: false}).waitFor();

    const downloadChoices = page.getByTestId('bw-code-primary-download-options');
    if (await downloadChoices.isVisible()) await downloadChoices.selectOption(`cowgol-in-app-${model}-download`);
    const [download] = await Promise.all([
        page.waitForEvent('download'), page.getByTestId('bw-code-primary-download').click()
    ]);
    assert.equal(download.suggestedFilename(), 'program.em');
    const image = await readFile(await download.path());
    await openCodeActions(page);
    const [chooser] = await Promise.all([
        page.waitForEvent('filechooser'), page.getByTestId('bw-run-linked-ack-image').click()
    ]);
    await chooser.setFiles({name: download.suggestedFilename(), mimeType: 'application/octet-stream', buffer: image});
    await page.waitForFunction(() => document.querySelector('[data-testid=bw-code-editor]')
        ?.getAttribute('data-code-operation-status')?.includes('program.em exited with status 0'));
    assert.equal((await editor.innerText()).trim(), source);
    assert.equal(await profile.inputValue(), profileId);
    assert.equal(await page.getByTestId('bw-device-select').inputValue(), '');

    const [exportPlatform, extension] = model === 'em22' ? ['pc86', 'img'] : ['linux386', 'elf'];
    await downloadChoices.selectOption(`cowgol-${exportPlatform}-download`);
    const [targetDownload] = await Promise.all([
        page.waitForEvent('download'), page.getByTestId('bw-code-primary-download').click()
    ]);
    assert.equal(targetDownload.suggestedFilename(), `program.${extension}`);
    const exported = await readFile(await targetDownload.path());
    if (model === 'em22') {
        assert.equal(exported.length, 360 * 1024);
        assert.equal(exported.readUInt16LE(510), 0xaa55);
    } else {
        assert.deepEqual([...exported.subarray(0, 7)], [127, 69, 76, 70, 1, 1, 1]);
        assert.equal(exported.readUInt16LE(18), 3);
    }
    if (process.env.BW_COWGOL_EXPORT_DIR) {
        await targetDownload.saveAs(join(process.env.BW_COWGOL_EXPORT_DIR, `program.${extension}`));
    }
    assert.equal(await profile.inputValue(), profileId);
    assert.equal((await editor.innerText()).trim(), source);

    await typeIntoEditor(page, 'include "cowgol.coh";\nvar missing: uint8 := ;');
    await run.click();
    await page.waitForFunction(() => document.querySelector('[data-testid=bw-code-editor]')
        ?.getAttribute('data-code-operation-status')?.includes('main.cow: 2: static initialisers'));
    await typeIntoEditor(page, source.replace('FLAG', 'RECOVERY'));
    await run.click();
    await terminal.getByText(`COWGOL ${label} RECOVERY`, {exact: false}).waitFor();
    await interruptDuring('**/static/ack-wasm-cpm/ack-driver.wasm', () =>
        profile.selectOption('bw-cowgol-in-app-i8080-cpm'));
    await profile.selectOption(profileId);
    await interruptDuring('**/static/ack-wasm-cpm/ack-driver.wasm', () => selectCodeLanguage(page, '🐍 Py'));
    await page.locator('[data-code-language-tab=python][aria-pressed=true]').waitFor();
    await selectCodeLanguage(page, '🐄 Cowgol');
    assert.equal(await profile.inputValue(), profileId);
    assert.equal((await editor.innerText()).trim(), source.replace('FLAG', 'RECOVERY'));
    assert.equal(await page.getByTestId('bw-device-select').inputValue(), '');
    if (model === 'em22') {
        const manifest = await page.request.get(new URL('static/ack-wasm-cpm/manifest.json', url).href);
        assert.ok(manifest.ok());
        const em22Targets = (await manifest.json()).capabilities.externalEm?.models?.em22?.targets || [];
        const cpmProfile = 'bw-cowgol-in-app-em22-cpm';
        if (em22Targets.includes('cpm')) {
            await profile.selectOption(cpmProfile);
            await page.getByTestId('bw-code-examples-trigger').click();
            await examples.locator('[data-catalog=ready]').waitFor();
            assert.equal(await examples.getByTestId('bw-catalog-item').count(), 22);
            const greeting = examples.getByRole('button', {name: 'Say hello', exact: true});
            assert.equal(await greeting.getAttribute('aria-expanded'), null);
            await greeting.click();
            assert.equal(await profile.inputValue(), cpmProfile);
            const readListing = async () => (await editor.locator('.cm-line').allTextContents()).join('\n').trim();
            const listing = await readListing();
            assert.match(listing, /Hello from Cowgol/);
            await run.click();
            await terminal.filter({hasText: 'Hello from Cowgol'}).waitFor();
            const marker = 'Cowgol CP/M green flag';
            await page.getByRole('img', {name: 'Stop', exact: true}).click();
            const edited = listing.replace('Hello from Cowgol', marker);
            await typeIntoEditor(page, edited);
            await page.getByTitle('Go', {exact: true}).click();
            const rerun = terminal.filter({hasText: marker});
            await rerun.waitFor();
            assert.ok(!(await rerun.innerText()).includes('Hello from Cowgol'));
            assert.equal(await profile.inputValue(), cpmProfile);
            assert.equal(await readListing(), edited);
            assert.equal(await page.getByTestId('bw-device-select').inputValue(), '');
            console.log('PASS Cowgol EM22 CP/M gallery, Code Run, Stop and edited green-flag run offline');
        } else {
            assert.equal(await profile.locator(`option[value="${cpmProfile}"]`).count(), 0);
        }

        const bootProfile = 'bw-cowgol-in-app-em22-pc86';
        await profile.selectOption(bootProfile);
        await page.getByTestId('bw-code-examples-trigger').click();
        await examples.locator('[data-catalog=ready]').waitFor();
        assert.equal(await examples.getByTestId('bw-catalog-item').count(), 22);
        await examples.getByRole('button', {name: 'Say hello', exact: true}).click();
        const bootSource = (await editor.innerText()).trim();
        assert.match(bootSource, /Hello from Cowgol/);
        await page.evaluate(() => {
            document.body.dataset.cowgolPcxtBoots = '0';
            window.addEventListener('bw-machine-media-load', ({detail}) => {
                if (detail.kind === 'i8086' && detail.slotId === 'disk' && detail.bytes.length === 360 * 1024) {
                    document.body.dataset.cowgolPcxtBoots = String(Number(document.body.dataset.cowgolPcxtBoots) + 1);
                }
            });
        });
        await run.click();
        await page.waitForFunction(() => document.body.dataset.cowgolPcxtBoots === '1');
        await page.locator('[data-bw-stage-dock=controller]').waitFor();
        await page.waitForFunction(() => document.querySelector('[data-testid=bw-code-primary-run-options]')
            ?.closest('[data-code-split-action]')?.querySelector('button')?.disabled === false);
        await page.getByTitle('Go', {exact: true}).click();
        await page.waitForFunction(() => document.body.dataset.cowgolPcxtBoots === '2');
        assert.equal(await profile.inputValue(), bootProfile);
        assert.equal((await editor.innerText()).trim(), bootSource);
        assert.equal(await page.getByTestId('bw-device-select').inputValue(), '');
        console.log('PASS Cowgol PC/XT gallery, Code Run and green flag attachment offline');

        const dosProfile = 'bw-cowgol-in-app-em22-msdos86';
        if (em22Targets.includes('msdos86')) {
            await profile.selectOption(dosProfile);
            await page.getByTestId('bw-code-examples-trigger').click();
            await examples.locator('[data-catalog=ready]').waitFor();
            assert.equal(await examples.getByTestId('bw-catalog-item').count(), 22);
            await examples.getByRole('button', {name: 'Say hello', exact: true}).click();
            const dosTerminal = terminal.and(page.locator('[aria-label="DOS Console"]'));
            await run.click();
            await dosTerminal.getByText('Hello from Cowgol', {exact: false}).waitFor();
            await page.waitForFunction(() => document.querySelector('[data-testid=bw-cowgol-in-app-em22-msdos86]')?.disabled === false);
            const edited = bootSource.replace('Hello from Cowgol', 'Cowgol DOS flag');
            await typeIntoEditor(page, edited);
            const editedDraft = await editor.innerText();
            await page.getByTitle('Go', {exact: true}).click();
            await dosTerminal.getByText('Cowgol DOS flag', {exact: false}).waitFor();
            await page.getByTestId('bw-code-primary-download-options').selectOption('cowgol-msdos86-download');
            const [com] = await Promise.all([
                page.waitForEvent('download'), page.getByTestId('bw-code-primary-download').click()
            ]);
            assert.equal(com.suggestedFilename(), 'program.com');
            const result = await runDosProgram({bytes: await readFile(await com.path()), maxSteps: 300000});
            assert.equal(result.exitCode, 0);
            assert.equal(result.terminated, true);
            assert.equal(result.screen.trim(), 'Cowgol DOS flag');
            assert.equal(await profile.inputValue(), dosProfile);
            assert.equal(await editor.innerText(), editedDraft);
            assert.equal(await page.getByTestId('bw-device-select').inputValue(), '');
            console.log('PASS Cowgol DOS gallery, Controller output from Code Run and green flag, and offline COM download');
        } else {
            assert.equal(await profile.locator(`option[value="${dosProfile}"]`).count(), 0);
        }
    }
    assert.deepEqual(remoteBuilds, []);
    assert.deepEqual(errors, []);
    console.log(`PASS Cowgol ${label} gallery, Run, green flag, Stop, Controller, download/reopen, ${extension.toUpperCase()} export, error recovery and navigation offline`);
} finally {
    await browser.close();
}
