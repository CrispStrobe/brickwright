// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {mkdir, mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {promisify} from 'node:util';
import {chromium} from 'playwright';
import JSZip from 'jszip';
import {openCodeActions, selectCodeLanguage} from './lib-code-actions.mjs';
import {findCircuitGalleryExample, verifyCircuitGalleryMotorPhases} from './lib/circuit-gallery-example.mjs';

const [url, program, compiler, target = 'uno'] = process.argv.slice(2);
const scenarios = {
    uno: {card: 'avr-l293d', title: 'AVR L293D motor control', profile: 'avr-uno-l293d', device: 'arduino_uno',
        part: 'avr', restoredText: /CircuitDelayMs\(320\)/, edits: [['(250)', '(200)'], ['(250)', '(320)']]},
    lcd: {card: 'stm32-lcd20', title: 'STM32 20×4 LCD text', profile: 'stm32f030-lcd20', device: 'stm32f030',
        part: 'stm32', restoredText: /BRICKLAB/, edits: [['"CRISPLIB"', '"BRICKLAB"']]},
    color: {card: 'stm32-tcs34725', title: 'STM32 TCS34725 clear light', profile: 'stm32f030-tcs34725', device: 'stm32f030',
        part: 'stm32', restoredText: /RedByte/, edits: [[/ClearByte/g, 'RedByte']]}
};
const scenario = scenarios[target];
assert.ok(url && program && compiler && scenario,
    'Usage: node scripts/verify-crisplib-basic-editor-roundtrip.mjs APP_URL EXAMPLE.bas CRISPBASIC_CLI [uno|lcd|color]');
const source = (await readFile(program, 'utf8')).trimEnd();
const work = await mkdtemp(path.join(tmpdir(), 'crisplib-editor-roundtrip-'));
const run = promisify(execFile);

async function buildZip(download, cwd) {
    const archive = await JSZip.loadAsync(await readFile(await download.path()), {checkCRC32: true});
    assert.ok(archive.file('circuit.json'), 'The archive should contain the open circuit');
    for (const [name, entry] of Object.entries(archive.files)) {
        const file = path.join(cwd, name);
        await mkdir(entry.dir ? file : path.dirname(file), {recursive: true});
        if (!entry.dir) await writeFile(file, await entry.async('nodebuffer'));
    }
    await run('sh', ['build.sh'], {cwd, env: {...process.env, CRISPBASIC: path.resolve(compiler)}});
}
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
const editorFor = page => page.getByTestId('bw-code-editor').locator('.cm-content');
const circuitTab = page => page.getByRole('tab', {name: 'Circuit', exact: true}).click();
const codeTab = page => page.getByRole('tab', {name: 'Code', exact: true}).click();

async function openPage() {
    const page = await browser.newPage({locale: 'en-US', viewport: {width: 1440, height: 980},
        serviceWorkers: 'block', acceptDownloads: true});
    page.setDefaultTimeout(45000);
    const origin = new URL(url).origin;
    await page.route(/.*/, r => new URL(r.request().url()).origin === origin ? r.continue() : r.abort());
    await page.addInitScript(() => {
        localStorage.setItem('bw-starter-v1-complete', '1');
        localStorage.setItem('bw-right-pane-hidden', '0');
    });
    await page.goto(url, {waitUntil: 'domcontentloaded'});
    return page;
}

async function chooseFirmwareResult(page, file) {
    await openCodeActions(page);
    const chooser = page.waitForEvent('filechooser');
    await page.getByTestId('bw-basic-load-circuit-firmware').click();
    await (await chooser).setFiles(file);
}

async function checkStoppedImport(page, built) {
    const asset = '**/static/ack-circuit/basic-firmware.json';
    let intercepted;
    const requested = new Promise(resolve => { intercepted = resolve; });
    const pauseProvider = route => { intercepted(route); };
    await page.route(asset, pauseProvider);
    try {
        const isLoading = page.waitForRequest(asset);
        await chooseFirmwareResult(page, built);
        await isLoading;
        const load = await requested;
        const stop = page.getByTestId('bw-code-stop').filter({visible: true});
        if (!await stop.isVisible()) await openCodeActions(page);
        await stop.or(page.getByTestId('bw-code-stop-menu').filter({visible: true})).first().click();
        await load.continue().catch(() => {});
        await stop.or(page.getByTestId('bw-code-stop-menu')).filter({visible: true}).first().waitFor({state: 'hidden'});
        assert.ok(await page.evaluate(() => window.__bwPendingMedia === window.__bwRoundTripPrevious &&
            window.__board === window.__bwRoundTripBoard));
    } finally {
        await page.unroute(asset, pauseProvider);
    }
}

async function loadAndRun(page, built, forwardMs) {
    await page.evaluate(() => {
        window.__bwRoundTripPrevious = window.__bwPendingMedia;
        window.__bwRoundTripBoard = window.__board;
    });
    await chooseFirmwareResult(page, built);
    await page.waitForFunction(() => {
        const pending = window.__bwPendingMedia;
        return pending !== window.__bwRoundTripPrevious && pending?.attached &&
            pending.detail.firmware?.wiredBoard === window.__bwRoundTripBoard;
    });
    await circuitTab(page);
    if (target === 'uno') {
        await page.evaluate(() => {
            const board = window.__board;
            let begin;
            window.__bwRoundTripForwardMs = null;
            const observe = ({type}) => {
                if (type !== 'pin' && type !== 'time') return;
                const enabled = board.readPin('d9') === 1;
                if (begin === undefined && enabled && board.readPin('d4') === 1 && board.readPin('d5') === 0)
                    begin = board.getTime();
                if (begin !== undefined && !enabled) {
                    window.__bwRoundTripForwardMs = Number(board.getTime() - begin) / 1e6;
                    board.offChange(observe);
                }
            };
            board.onChange(observe);
        });
        await verifyCircuitGalleryMotorPhases(page, ['d9', 'd4', 'd5']);
        const measured = await page.evaluate(() => window.__bwRoundTripForwardMs);
        assert.ok(Number.isFinite(measured) && Math.abs(measured - forwardMs) < 0.5,
            `Expected ${forwardMs} ms on the wired L293D. Measured ${measured} ms.`);
        console.log(`Wired L293D forward drive measured ${measured.toFixed(3)} ms.`);
    } else {
        await page.getByRole('radio', {name: 'Sim mode', exact: true}).click();
        if (target === 'lcd') {
            await page.waitForFunction(() => {
                const state = window.__board?.getDeviceState('lcd');
                const screen = document.querySelector('wokwi-lcd2004');
                return state?.displayOn && state.contrast > 0 &&
                    screen?.text?.split('\n').map(row => row.trimEnd()).join('|') ===
                    'BRICKLAB|  READY|ROW-THREE|               EDGE!';
            });
        } else {
            const compact = page.getByTestId('bw-right-pane-view');
            const expanded = page.locator('[data-right-pane] button[title="Controller"]');
            await compact.or(expanded).filter({visible: true}).first().waitFor();
            if (await compact.isVisible()) await compact.selectOption({label: 'Controller'});
            else await expanded.click();
            await page.locator('[data-bw-stage-dock="controller"]').getByTestId('bw-serial-console')
                .filter({hasText: /SENSOR[ -]OK/}).first().waitFor({state: 'visible'});
            await page.waitForFunction(() => ['PA0', 'PA1'].every(pin => window.__board?.readPin(pin) === 1));
        }
    }
    await page.getByRole('radio', {name: 'Build mode', exact: true}).click();
    if (target === 'uno') await page.waitForFunction(() => window.__board?.readPin('d9') === 0);
}

try {
    const page = await openPage();
    const card = await findCircuitGalleryExample(page, `crisplib-${scenario.card}-crispbasic`,
        `CrispLib ${scenario.title} · CrispBASIC`);
    await card.click();
    const dialog = page.getByRole('dialog');
    if (target === 'uno') await dialog.getByRole('combobox', {name: 'Chip'}).selectOption('arduino-uno');
    await dialog.getByRole('button', {name: 'OK', exact: true}).click();
    await page.waitForFunction(() => window.__bwPendingMedia?.attached && window.__board);
    let built, edited;
    for (const [from, to] of scenario.edits) {
        edited = source.replaceAll(from, to);
        if (target === 'color') edited = edited.replace('50000', '256');
        assert.notEqual(edited, source);
        await codeTab(page);
        await selectCodeLanguage(page, '📺 BAS');
        const profile = page.getByTestId('bw-basic-profile');
        if (await profile.locator('option[value="crispbasic"]').count()) await profile.selectOption('crispbasic');
        await editorFor(page).click();
        await page.keyboard.press('ControlOrMeta+a');
        await page.keyboard.insertText(edited);
        if (built) {
            await page.evaluate(() => { window.__bwRoundTripPrevious = window.__bwPendingMedia; });
            await chooseFirmwareResult(page, built);
            await page.getByText('The BASIC source changed since this firmware was built. Build the current source again.',
                {exact: true}).first().waitFor();
            assert.ok(await page.evaluate(() => window.__bwPendingMedia === window.__bwRoundTripPrevious));
        }
        await openCodeActions(page);
        await page.getByTestId('bw-basic-export-circuit-firmware').click();
        const exportDialog = page.getByRole('dialog', {name: 'Choose a CrispLib firmware profile'});
        const choices = await exportDialog.getByRole('combobox').locator('option[value]').evaluateAll(options =>
            options.map(option => option.value).filter(Boolean));
        assert.deepEqual(choices, target === 'uno' ? ['avr-uno-l293d', 'avr-uno-gpio-peripherals'] :
            ['l293d', 'lcd20', 'oled-text', 'sh1106-text', 'tcs34725'].map(part => `stm32f030-${part}`));
        await exportDialog.getByRole('combobox').selectOption(scenario.profile);
        const downloaded = page.waitForEvent('download');
        await exportDialog.getByRole('button', {name: 'Continue'}).click();
        const build = await mkdtemp(path.join(work, 'build-'));
        await buildZip(await downloaded, build);
        await page.waitForFunction(profileId => {
            const saved = JSON.parse(localStorage.getItem('bw-code-autosave') || '{}');
            return saved.crisplibFirmwareProfile === profileId;
        }, scenario.profile);
        built = path.join(build, 'build/crispbasic-result.json');
        await loadAndRun(page, built, target === 'uno' ? Number(to.slice(1, -1)) : undefined);
        if (target === 'uno' && to === '(200)') {
            await codeTab(page);
            await page.evaluate(() => {
                window.__bwRoundTripPrevious = window.__bwPendingMedia;
                window.__bwRoundTripBoard = window.__board;
            });
            await chooseFirmwareResult(page, {
                name: 'invalid-result.json', mimeType: 'application/json', buffer: Buffer.from('{')
            });
            await page.getByText('The CrispLib firmware result is not valid JSON.', {exact: true}).first().waitFor();
            assert.ok(await page.evaluate(() => window.__bwPendingMedia === window.__bwRoundTripPrevious &&
                window.__board === window.__bwRoundTripBoard));
            await checkStoppedImport(page, built);
            console.log('The malformed result and the stopped import preserved the firmware and circuit.');
        }
        console.log(`${scenario.title} loaded through the Code menu and ran on the original wired board after changing the source to ${to}.`);
    }

    await page.getByText('File', {exact: true}).click();
    const [file] = await Promise.all([page.waitForEvent('download'),
        page.getByText('Save to your computer', {exact: true}).click()]);
    const bytes = await readFile(await file.path());
    const project = await JSZip.loadAsync(bytes);
    const sidecar = JSON.parse(await project.file('brickwright/state.json').async('text'));
    assert.equal(sidecar.state.code.crisplibFirmwareProfile, scenario.profile);
    assert.equal(sidecar.state.code.code, edited);

    const reopened = await openPage();
    await reopened.getByText('File', {exact: true}).click();
    await reopened.getByText('Load from your computer', {exact: true}).click();
    await reopened.locator('body > input[type="file"][accept*=".sb3"]').setInputFiles({
        name: 'rebuilt-firmware.sb3', mimeType: 'application/x.scratch.sb3', buffer: bytes
    });
    await circuitTab(reopened);
    await reopened.waitForFunction(({device, part}) => window.__board?.getParts().some(item =>
        item.kind === device && item.id === part), {device: scenario.device, part: scenario.part});
    await codeTab(reopened);
    await editorFor(reopened).getByText(scenario.restoredText).first().waitFor();
    await openCodeActions(reopened);
    await reopened.getByTestId('bw-basic-export-circuit-firmware').click();
    const reopenedExport = reopened.getByRole('dialog', {name: 'Choose a CrispLib firmware profile'});
    assert.equal(await reopenedExport.getByRole('combobox').inputValue(), scenario.profile);
    await reopenedExport.getByRole('button', {name: 'Cancel'}).click();
    await loadAndRun(reopened, built, target === 'uno' ? 320 : undefined);
    console.log(`The reopened project restored ${scenario.profile} as the export choice and ran its result on the restored wiring.`);
} finally {
    await browser.close();
    await rm(work, {recursive: true, force: true});
}
