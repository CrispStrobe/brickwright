// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {createI8086DosBench} from '../overlay/scratch-gui/src/lib/bw-debug/i8086-dos-bench.js';
import {runDosProgram} from '../overlay/scratch-gui/src/lib/bw-debug/dos-compile.js';
import {openCodeActions, selectCodeLanguage} from './lib-code-actions.mjs';
import {typeIntoEditor} from './lib/type-into-editor.mjs';

const url = process.argv[2];
assert.ok(url, 'Pass the URL of the assembled Brickwright frontend');
const browser = await chromium.launch({headless: true, executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
const page = await browser.newPage({viewport: {width: 1650, height: 1050}, locale: 'en-US', serviceWorkers: 'block'});
page.setDefaultTimeout(20000);
await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
page.on('dialog', dialog => dialog.accept());
page.on('pageerror', error => console.error('Page error:', error.message));
const tab = label => page.getByTestId('bw-lang-row').getByRole('button', {name: label, exact: true});
const source = page.getByTestId('bw-code-editor').locator('.cm-content');
const profile = page.getByTestId('bw-basic-profile');
const menu = page.getByTestId('bw-code-actions-menu');
const actions = page.getByTestId('bw-code-actions-trigger');
const picker = page.getByTestId('bw-device-select');
const waitSource = text => page.waitForFunction(needle =>
    document.querySelector('[data-testid="bw-code-editor"] .cm-content')?.textContent.includes(needle), text);
const reset = async () => {
    await actions.click();
    await menu.getByTestId('bw-reset-code').click();
    await tab('🧩 Pseudo').waitFor();
    await page.waitForFunction(() => document.querySelector('.cm-content')?.textContent.trim() === '');
};
const selectBasic = async () => {
    await selectCodeLanguage(page, '📺 BAS');
    await profile.waitFor();
};
try {
    await page.goto(url, {waitUntil: 'domcontentloaded'});
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    if (!process.env.BW_SKIP_TARGET_PROOF) {
        await typeIntoEditor(page, 'CLOCK 11059200\nPIN led1 = P1.0 OUTPUT ACTIVE LOW\nWHEN flag clicked:\n  turn on led1');
        await selectCodeLanguage(page, '🐍 Py');
        const target = page.getByTestId('bw-code-target-dialog');
        await target.waitFor();
        await target.getByRole('button', {name: 'Cancel'}).click();
        assert.equal(await picker.inputValue(), '');
        await selectCodeLanguage(page, '🐍 Py');
        await target.getByRole('combobox').selectOption({label: 'None / In-app (Scratch stage)'});
        await target.getByRole('button', {name: 'Continue'}).click();
        await page.getByRole('button', {name: '🐍 Py', exact: true, pressed: true}).waitFor();
        assert.equal(await picker.inputValue(), '');
        assert.equal((await source.innerText()).trim(), '');
        await page.getByTestId('bw-global-undo').click();
        await waitSource('PIN led1 = P1.0');
        await page.getByTestId('bw-global-redo').click();
        await page.getByRole('button', {name: '🐍 Py', exact: true, pressed: true}).waitFor();
        assert.equal((await source.innerText()).trim(), '');
        await typeIntoEditor(page, 'print("In-app Python")');
        await selectCodeLanguage(page, '🧩 Pseudo');
        await waitSource('PIN led1 = P1.0');
        await selectCodeLanguage(page, '🐍 Py');
        await waitSource('print("In-app Python")');
        assert.equal(await target.count(), 0);
        // A lone in-app Python profile lives in the Run menu with its "Allow other
        // machines" choice (42ca7a807); a machine's profiles may sit in the options row.
        // Find the one select wherever it is, opening the menu when it is not shown.
        const pythonProfileSelect = page.getByTestId('bw-python-profile');
        const python = async () => {
            if (!await pythonProfileSelect.isVisible()) {
                if (!await menu.isVisible()) await actions.click();
                // The menu keeps the profile under its own expandable "Python options".
                const details = menu.locator('details', {has: pythonProfileSelect});
                if (await details.count() && !await details.evaluate(node => node.open)) {
                    await details.locator('summary').click();
                }
                await pythonProfileSelect.waitFor({state: 'visible'});
            }
            return pythonProfileSelect;
        };
        const picoSimulator = async () => (await python()).locator('option[value="pico-simulator"]');
        assert.equal(await (await python()).isEnabled(), true);
        assert.equal(await (await picoSimulator()).evaluate(option => option.disabled), true);
        await (await python()).selectOption({label: 'Allow other machines'});
        assert.equal(await picker.inputValue(), '');
        assert.equal(await (await python()).inputValue(), 'skulpt');
        assert.equal(await (await picoSimulator()).evaluate(option => option.disabled), false);
        await (await python()).selectOption('pico-simulator');
        await page.waitForFunction(() =>
            document.querySelector('[data-testid="bw-device-select"]')?.value === 'pico');
        await waitSource('print("In-app Python")');
        assert.equal(await (await python()).inputValue(), 'pico-simulator');
        await python();
        await page.waitForFunction(() =>
            document.querySelector('[data-testid="bw-python-profile"] option[value="skulpt"]')?.disabled);
        await page.getByTestId('bw-global-undo').click();
        await page.waitForFunction(() =>
            document.querySelector('[data-testid="bw-device-select"]')?.value === '');
        assert.equal(await (await python()).inputValue(), 'skulpt');
        await page.getByTestId('bw-global-redo').click();
        await page.waitForFunction(() =>
            document.querySelector('[data-testid="bw-device-select"]')?.value === 'pico');
        assert.equal(await (await python()).inputValue(), 'pico-simulator');
        await (await python()).selectOption({label: 'Allow other machines'});
        await (await python()).selectOption('skulpt');
        await page.waitForFunction(() =>
            document.querySelector('[data-testid="bw-device-select"]')?.value === '');
        await waitSource('print("In-app Python")');
        for (const [id, device] of [['microbit-simulator', 'microbit'], ['calliope-simulator', 'calliopemini']]) {
            await (await python()).selectOption({label: 'Allow other machines'});
            await (await python()).selectOption(id);
            await page.waitForFunction(({id, device}) =>
                document.querySelector('[data-testid="bw-device-select"]')?.value === device &&
                document.querySelector('[data-testid="bw-python-profile"]')?.value === id &&
                document.querySelector('[data-testid="bw-python-profile"] option[value="skulpt"]')?.disabled, {id, device});
            await waitSource('print("In-app Python")');
            const output = `Python on ${device}`;
            await typeIntoEditor(page, `from microbit import display\nprint("${output}")\ndisplay.show("A")`);
            await page.getByTestId('bw-code-run').click();
            const sim = page.getByTestId('bw-microbit-sim-pane');
            // The serial log is the Controller's own panel beside the simulator card.
            await page.getByTestId('bw-microbit-serial').getByText(output, {exact: false}).first().waitFor();
            await sim.getByTestId('bw-microbit-stop').click();
            await (await python()).selectOption({label: 'Allow other machines'});
            await (await python()).selectOption('skulpt');
            await page.waitForFunction(() =>
                document.querySelector('[data-testid="bw-device-select"]')?.value === '');
            await typeIntoEditor(page, 'print("In-app Python")');
        }
        await reset();
        await typeIntoEditor(page, 'CLOCK 11059200\nPIN led1 = P1.0 OUTPUT ACTIVE LOW\nWHEN flag clicked:\n  turn on led1');
        await selectCodeLanguage(page, '🐍 Py');
        await target.getByRole('combobox').selectOption('pico');
        await target.getByRole('button', {name: 'Continue'}).click();
        await waitSource('machine');
        assert.equal(await picker.inputValue(), 'pico');
        assert.doesNotMatch(await source.innerText(), /stc12c5a60s2/i);
        await reset();
    }

    await selectBasic();
    await profile.selectOption('crispbasic');
    assert.equal(await page.getByTestId('bw-basic-engine').count(), 0, 'the profile determines the engine');
    assert.equal(await profile.locator('option[value="bbc"]').evaluate(option => option.disabled), true);
    await typeIntoEditor(page, 'PRINT "Hallo"');
    const row = page.getByTestId('bw-basic-options-row');
    const lineNumbers = row.getByTestId('bw-basic-line-numbers');
    if (await lineNumbers.isChecked()) await lineNumbers.uncheck();
    await lineNumbers.check();
    await waitSource('1 PRINT "Hallo"');
    await row.getByTestId('bw-basic-line-numbers').uncheck();
    await waitSource('PRINT "Hallo"');
    assert.doesNotMatch(await source.innerText(), /^\s*\d+/);
    await row.getByRole('button', {name: 'Hide BASIC options row'}).click();
    assert.equal(await row.count(), 0);
    await actions.click();
    await menu.getByText('BASIC options', {exact: true}).click();
    const options = menu.getByTestId('bw-basic-options-menu');
    await options.getByTestId('bw-crispbasic-connect-circuit').waitFor();
    await options.getByTestId('bw-basic-portable-library').check();
    await options.getByRole('button', {name: 'Show BASIC options row'}).click();
    if (await menu.isVisible()) await page.keyboard.press('Escape');

    const wasm = page.waitForResponse(response => /\/static\/crispbasic\/wasm\/crispbasic\.wasm$/.test(response.url()));
    await page.getByTestId('bw-basic-run').click();
    assert.equal((await wasm).headers()['content-type'], 'application/wasm');
    await page.getByTestId('bw-basic-output').getByText('Hallo', {exact: false}).waitFor();
    assert.equal(await page.getByTestId('bw-vdu-terminal').count(), 0);
    if (!process.env.BW_SKIP_CONSOLE_CONVERSION_PROOF) {
        await selectCodeLanguage(page, '🐍 Py');
        await waitSource('print("Hallo")');
        // A lone in-app Python profile has no options row to show or hide
        // (42ca7a807): it lives in the Run menu with "Allow other machines".
        assert.equal(await page.getByTestId('bw-python-options-row').count(), 0);
        await actions.click();
        await menu.getByText('Python options', {exact: true}).click();
        const pythonOptions = menu.getByTestId('bw-python-options-menu');
        assert.equal(await pythonOptions.getByTestId('bw-python-profile').inputValue(), 'skulpt');
        assert.equal(await pythonOptions.getByRole('button', {name: 'Show Python options row'}).count(), 0);
        if (await menu.isVisible()) await page.keyboard.press('Escape');
        await selectCodeLanguage(page, '📺 BAS');
        await selectCodeLanguage(page, '🟨 JS');
        await waitSource('console.log("Hallo")');
        assert.doesNotMatch(await source.innerText(), /crispbasic-portable|_Stc12Driver/);
        await selectCodeLanguage(page, '📺 BAS');
    }
    for (const [id, device] of [['bbc', 'z80'], ['ms', 'eater6502'], ['i8086', 'i8086'],
        ['i8086-dos', 'i8086'], ['i8086-ubasic', 'i8086']]) {
        const option = profile.locator(`option[value="${id}"]`);
        if (await option.evaluate(element => element.disabled)) {
            await profile.selectOption('__all_profiles__');
            await page.waitForFunction(id => !document.querySelector(
                '[data-testid="bw-basic-profile"] option[value="' + id + '"]')?.disabled, id);
        }
        await profile.selectOption(id);
        await page.waitForFunction(({device: target, id: selected}) =>
            document.querySelector('[data-testid="bw-device-select"]')?.value === target &&
            document.querySelector('[data-testid="bw-basic-profile"]')?.value === selected, {device, id});
        if (!(await source.innerText()).trim()) await typeIntoEditor(page, 'PRINT "Hallo"');
        assert.match(await source.innerText(), /PRINT "Hallo"/);
        assert.equal(await page.getByTestId('bw-basic-engine').count(), 0);
        if (id === 'bbc') {
            await page.getByTestId('bw-basic-run').click();
            await page.getByTestId('bw-basic-output').getByText('Hallo', {exact: false}).waitFor();
            assert.doesNotMatch(await source.innerText(), /^ *\d+/);
            assert.equal(await picker.inputValue(), 'z80');
        }
    }
    await page.getByTestId('bw-basic-run').click();
    await page.getByTestId('bw-basic-output').getByText('Hallo', {exact: false}).waitFor();
    assert.equal(await page.getByTestId('bw-vdu-terminal').count(), 0);

    await actions.click();
    await menu.getByTestId('bw-examples-library').click();
    const gallery = page.getByRole('dialog', {name: 'Examples library'});
    await gallery.getByText('Targets', {exact: true}).click();
    const circuit = gallery.getByRole('checkbox', {name: 'Circuit', exact: true});
    const robots = gallery.getByRole('checkbox', {name: 'Robots', exact: true});
    await circuit.check();
    await robots.check();
    assert.equal(await circuit.isChecked(), true);
    assert.equal(await robots.isChecked(), true);
    await gallery.getByTestId('bw-catalog-search').fill('Scout TT rover');
    await gallery.getByTestId('bw-catalog-item').filter({hasText: 'Scout TT rover'}).waitFor();
    await gallery.getByRole('button', {name: 'Close', exact: true}).click();

    await reset();
    assert.equal(await picker.inputValue(), '');
    await typeIntoEditor(page, 'WHEN flag clicked:\n  say "Hard reload me"');
    await page.waitForFunction(() => localStorage.getItem('bw-code-autosave')?.includes('Hard reload me'));
    const settingsMenu = page.getByTestId('bw-settings-menu-trigger');
    await settingsMenu.click();
    await Promise.all([
        page.waitForURL(/bw-hard-reload=/),
        page.getByText(/^Reload BrickWright$/i).first().click()
    ]);
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    await source.waitFor();
    assert.equal((await source.innerText()).trim(), '');
    console.log('PASS Code target chooser, Python settings, BASIC numbering, Circuit options, WASM, conversion, native profiles, uBASIC, overlapping gallery filters, Reset Code and Hard Reload');

    await selectBasic();
    await typeIntoEditor(page, '10 FOR I=1 TO 5\n20 S=S+I\n30 NEXT I\n40 PRINT S\n50 END');
    await openCodeActions(page);
    await menu.getByTestId('bw-basic-compile-target').click();
    const emTarget = page.getByTestId('bw-code-target-dialog');
    await emTarget.getByRole('combobox').selectOption('em44');
    await emTarget.getByRole('button', {name: 'Continue', exact: true}).click();
    await waitSource('CrispBASIC C89 target: em44');
    const remoteBuilds = [];
    page.on('request', request => {
        if (request.method() === 'POST' && /\/compile(?:\/|$)/.test(new URL(request.url()).pathname)) {
            remoteBuilds.push(request.url());
        }
    });
    await page.getByTestId('bw-code-primary-run-options').selectOption('bw-ack-in-app-em44-run');
    await page.getByTestId('bw-ack-in-app-em44-run').click();
    await page.locator('[data-bw-stage-dock=controller]').getByTestId('bw-serial-console')
        .getByText(/^\s*15\s*$/).waitFor();
    assert.deepEqual(remoteBuilds, []);
    console.log('PASS compact CrispBASIC compiles through packaged ACK and prints 15 in the EM44 Controller');

    await selectBasic();
    await profile.selectOption('crispbasic-em44');
    await typeIntoEditor(page, '');
    const basicRun = page.getByTestId('bw-basic-run');
    await basicRun.waitFor({state: 'visible'});
    await page.waitForFunction(() => document.querySelector('[data-testid=bw-basic-run]')?.disabled);

    const examples = page.getByTestId('bw-code-examples-picker');
    const pickExample = async (id, expression) => {
        await page.getByTestId('bw-code-examples-trigger').click();
        const example = examples.locator(`[data-testid=bw-catalog-item][title="basic-crispbasic-em44-${id}"]`);
        await example.waitFor();
        assert.equal(await examples.getByTestId('bw-catalog-item').count(), 17);
        await example.click();
        await waitSource(expression);
    };
    const terminal = page.locator('[data-bw-stage-dock=controller]').getByTestId('bw-serial-console');
    await pickExample('greeting', 'HELLO, BRICKWRIGHT!');
    await page.getByTestId('bw-basic-run').click();
    await terminal.getByText('HELLO, BRICKWRIGHT!', {exact: false}).waitFor();
    await pickExample('sum', 'S = S + I');
    await page.getByTitle('Go', {exact: true}).click();
    await terminal.getByText(/^\s*15\s*$/).waitFor();
    assert.equal(await profile.inputValue(), 'crispbasic-em44');
    assert.equal(await picker.inputValue(), '');
    assert.equal(await page.locator('[data-code-language-tab=basic]').getAttribute('aria-pressed'), 'true');
    assert.deepEqual(remoteBuilds, []);
    await typeIntoEditor(page, '10 GOTO 10');
    const workerReady = page.waitForEvent('worker', {predicate: worker => worker.url().endsWith('/ack-wasm-cpm/em-worker.mjs')});
    await page.getByTestId('bw-basic-run').click();
    const loopingWorker = await workerReady;
    await Promise.all([
        once(loopingWorker, 'close', {signal: AbortSignal.timeout(5000)}),
        page.locator('[class*="stop-all_stop-all"]:visible').first().click()
    ]);
    await typeIntoEditor(page, '10 PRINT "STOP RECOVERED"\n20 END');
    await page.getByTestId('bw-basic-run').click();
    await terminal.getByText('STOP RECOVERED', {exact: false}).waitFor();
    assert.deepEqual(remoteBuilds, []);
    const downloadSource = '10 PRINT "DOWNLOADED EM44"\n20 END';
    await typeIntoEditor(page, downloadSource);
    const downloadChoices = page.getByTestId('bw-code-primary-download-options');
    if (await downloadChoices.isVisible()) await downloadChoices.selectOption('bw-basic-em44-download');
    const [download] = await Promise.all([
        page.waitForEvent('download'), page.getByTestId('bw-code-primary-download').click()
    ]);
    assert.equal(download.suggestedFilename(), 'crispbasic-em44.em');
    const image = await readFile(await download.path());
    await openCodeActions(page);
    const [chooser] = await Promise.all([
        page.waitForEvent('filechooser'), page.getByTestId('bw-run-linked-ack-image').click()
    ]);
    await chooser.setFiles({name: download.suggestedFilename(), mimeType: 'application/octet-stream', buffer: image});
    await terminal.getByText('DOWNLOADED EM44', {exact: false}).waitFor();
    assert.equal((await source.innerText()).trim(), downloadSource);
    assert.deepEqual(remoteBuilds, []);
    console.log('PASS CrispBASIC EM44 Examples, Code Run, green flag, Stop and download/reopen preserve the BASIC editor');

    await profile.selectOption('crispbasic-em22');
    await page.getByTestId('bw-code-examples-trigger').click();
    const wordBoundary = examples.locator('[data-testid=bw-catalog-item][title="basic-crispbasic-em22-word-boundary"]');
    await wordBoundary.waitFor();
    assert.equal(await examples.getByTestId('bw-catalog-item').count(), 18);
    await wordBoundary.click();
    await page.getByTestId('bw-basic-run').click();
    await terminal.getByText('65536,10000', {exact: false}).waitFor();
    assert.equal(await profile.inputValue(), 'crispbasic-em22');
    await profile.selectOption('crispbasic-em44');
    await waitSource('DOWNLOADED EM44');
    assert.deepEqual(remoteBuilds, []);
    console.log('PASS CrispBASIC EM22 compiles its word-boundary example and retains the EM44 draft');

    await selectCodeLanguage(page, 'EM22');
    await page.getByTestId('bw-code-examples-trigger').click();
    const em22Examples = examples.getByTestId('bw-catalog-item');
    const em22Greeting = em22Examples.filter({hasText: 'Print from an EM22 module'});
    await em22Greeting.waitFor();
    assert.equal(await em22Examples.count(), 12);
    await em22Greeting.click();
    await waitSource('Hello, EM22!');
    await page.getByTestId('bw-ack-in-app-em22-run').click();
    await terminal.getByText('Hello, EM22!', {exact: false}).waitFor();
    const em22Source = await source.innerText();
    await downloadChoices.selectOption('ack-in-app-em22-download');
    const [download22] = await Promise.all([
        page.waitForEvent('download'), page.getByTestId('bw-code-primary-download').click()
    ]);
    const bytes22 = await readFile(await download22.path());
    await openCodeActions(page);
    const [chooser22] = await Promise.all([
        page.waitForEvent('filechooser'), page.getByTestId('bw-run-linked-ack-image').click()
    ]);
    await chooser22.setFiles({name: download22.suggestedFilename(), mimeType: 'application/octet-stream', buffer: bytes22});
    await page.waitForFunction(filename => document.querySelector('[data-testid=bw-code-editor]')
        ?.getAttribute('data-code-operation-status')?.includes(filename + ' exited with status 0'), download22.suggestedFilename());
    assert.equal(await source.innerText(), em22Source);
    assert.deepEqual(remoteBuilds, []);
    await typeIntoEditor(page, em22Source.replace('Hello, EM22!', 'World, EM22!'));
    await page.getByTitle('Go', {exact: true}).click();
    await terminal.getByText('World, EM22!', {exact: false}).waitFor();
    assert.deepEqual(remoteBuilds, []);
    console.log('PASS EM22 examples, Code Run, green flag and Download reopen offline with the source preserved');

    const ackManifest = await page.request.get(new URL('static/ack-wasm-cpm/manifest.json', url).href);
    assert.ok(ackManifest.ok(), 'The packaged ACK capability manifest is available');
    const dosAvailable = (await ackManifest.json()).capabilities.externalEm?.models?.em22?.targets?.includes('msdos86');
    const emProfile = page.getByTestId('bw-ack-em22-profile');
    const dosProfile = 'bw-ack-in-app-msdos86-run';
    const dosOption = emProfile.locator(`option[value="${dosProfile}"]`);
    if (dosAvailable) {
        await emProfile.selectOption(dosProfile);
        await page.getByTestId('bw-code-examples-trigger').click();
        const dosExamples = examples.getByTestId('bw-catalog-item');
        const dosGreeting = dosExamples.filter({hasText: 'Print from an EM22 module on DOS'});
        await dosGreeting.waitFor();
        assert.equal(await dosExamples.count(), 12);
        await dosGreeting.click();
        await waitSource('Hello, EM22!');
        const dosSource = await source.innerText();
        await downloadChoices.selectOption({label: 'ACK .COM · DOS 8086'});
        const [comDownload] = await Promise.all([
            page.waitForEvent('download'), page.getByTestId('bw-code-primary-download').click()
        ]);
        assert.equal(comDownload.suggestedFilename(), 'ack-msdos86.com');
        const comBytes = await readFile(await comDownload.path());
        const dos = await runDosProgram({bytes: comBytes, maxSteps: 300000});
        assert.equal(dos.terminated, true);
        assert.equal(dos.exitCode, 0);
        assert.equal(dos.screen, 'Hello, EM22!\r\n');

        const dosRun = page.getByTestId('bw-ack-in-app-msdos86-run');
        await dosRun.click();
        const dosTerminal = terminal.and(page.locator('[aria-label="DOS Console"]'));
        await dosTerminal.getByText('Hello, EM22!', {exact: false}).waitFor();
        await page.waitForFunction(() => document.querySelector('[data-testid=bw-ack-in-app-msdos86-run]')?.disabled === false);
        const editedDosSource = dosSource.replace('Hello, EM22!', 'World, EM22!');
        await typeIntoEditor(page, editedDosSource);
        await page.getByTitle('Go', {exact: true}).click();
        await dosTerminal.getByText('World, EM22!', {exact: false}).waitFor();
        assert.equal((await source.innerText()).trim(), editedDosSource.trim());
        assert.equal(await emProfile.inputValue(), dosProfile);
        assert.equal(await picker.inputValue(), '');
        assert.deepEqual(remoteBuilds, []);
        console.log('PASS EM22 DOS gallery, offline COM execution, and DOS Console output from Code Run and green flag');
    } else {
        assert.equal(await dosOption.count(), 0, 'EM22 DOS stays hidden until the packaged compiler supports it');
        console.log('PASS EM22 DOS profile availability follows the packaged ACK manifest');
    }

    await selectBasic();
    await profile.selectOption('crispbasic-pc86');
    await page.getByTestId('bw-code-examples-trigger').click();
    const pcExamples = examples.getByTestId('bw-catalog-item');
    const pcGreeting = pcExamples.filter({hasText: 'Print from compact BASIC'});
    await pcGreeting.waitFor();
    assert.equal(await pcExamples.count(), 18);
    await pcGreeting.click();
    await waitSource('HELLO, PC/XT');
    const floppySource = await source.innerText();
    await downloadChoices.selectOption('bw-basic-pc86-download');
    const [floppy] = await Promise.all([
        page.waitForEvent('download'), page.getByTestId('bw-code-primary-download').click()
    ]);
    assert.equal(floppy.suggestedFilename(), 'crispbasic-pc86.img');
    const floppyBytes = await readFile(await floppy.path());
    assert.equal(floppyBytes.length, 360 * 1024);
    const pc = await createI8086DosBench({bytes: floppyBytes, variant: '8086', format: 'disk'});
    const printed = () => pc.screenText().some(line => line.trim() === 'HELLO, PC/XT');
    for (let step = 0; step < 300000; step++) {
        pc.step();
        if (step % 1024 === 0 && printed()) break;
    }
    assert.ok(printed(), pc.screenText().join('\n'));
    await page.evaluate(() => window.addEventListener('bw-machine-media-load', ({detail}) => {
        document.body.dataset.pcxtTestBoot = `${detail.kind}:${detail.slotId}:${detail.bytes.length}`;
    }, {once: true}));
    await page.getByTestId('bw-basic-run').click();
    await page.waitForFunction(() => document.body.dataset.pcxtTestBoot === 'i8086:disk:368640');
    await page.waitForFunction(() => document.querySelector('[data-testid=bw-basic-run]')?.disabled === false);
    await page.locator('[data-bw-stage-dock=controller]').waitFor();
    assert.equal(await source.innerText(), floppySource);
    assert.equal(await picker.inputValue(), '');
    assert.equal(await profile.inputValue(), 'crispbasic-pc86');
    assert.deepEqual(remoteBuilds, []);
    console.log('PASS dedicated CrispBASIC PC/XT profile, all 18 gallery entries, Code Run attachment and offline bootable IMG download');

    await profile.selectOption('crispbasic-msdos86');
    await page.getByTestId('bw-code-examples-trigger').click();
    const basicDosExamples = examples.getByTestId('bw-catalog-item');
    const basicDosGreeting = basicDosExamples.filter({hasText: 'Print from compact BASIC'});
    await basicDosGreeting.waitFor();
    assert.equal(await basicDosExamples.count(), 18);
    await basicDosGreeting.click();
    await waitSource('HELLO, DOS');
    const basicDosTerminal = terminal.and(page.locator('[aria-label="DOS Console"]'));
    await basicRun.click();
    await basicDosTerminal.getByText('HELLO, DOS', {exact: false}).waitFor();
    await page.waitForFunction(() => document.querySelector('[data-testid=bw-basic-run]')?.disabled === false);
    await typeIntoEditor(page, '10 PRINT "DOS FLAG"\n20 END');
    const editedDraft = await source.innerText();
    await page.getByTitle('Go', {exact: true}).click();
    await basicDosTerminal.getByText('DOS FLAG', {exact: false}).waitFor();
    await downloadChoices.selectOption('bw-basic-msdos86-download');
    const [basicCom] = await Promise.all([
        page.waitForEvent('download'), page.getByTestId('bw-code-primary-download').click()
    ]);
    assert.equal(basicCom.suggestedFilename(), 'crispbasic-msdos86.com');
    const basicDos = await runDosProgram({bytes: await readFile(await basicCom.path()), maxSteps: 300000});
    assert.deepEqual([basicDos.terminated, basicDos.exitCode, basicDos.screen], [true, 0, 'DOS FLAG\r\n']);
    assert.equal(await source.innerText(), editedDraft);
    assert.equal(await profile.inputValue(), 'crispbasic-msdos86');
    assert.equal(await picker.inputValue(), '');
    assert.deepEqual(remoteBuilds, []);
    console.log('PASS dedicated CrispBASIC DOS profile, 18 gallery entries, both Run controls and offline COM download');

    await typeIntoEditor(page, '10 PRINT "CURRENT DRAFT"\n20 END');
    const currentDraft = await source.innerText();
    await basicRun.click();
    await basicDosTerminal.getByText('CURRENT DRAFT', {exact: false}).waitFor();
    await page.waitForFunction(() => document.querySelector('[data-testid=bw-basic-run]')?.disabled === false);
    await openCodeActions(page);
    const [localDos] = await Promise.all([
        page.waitForEvent('filechooser'), page.getByTestId('bw-run-local-msdos86').click()
    ]);
    await localDos.setFiles({name: basicCom.suggestedFilename(), mimeType: 'application/octet-stream',
        buffer: await readFile(await basicCom.path())});
    await basicDosTerminal.getByText('DOS FLAG', {exact: false}).waitFor();
    assert.equal(await source.innerText(), currentDraft);
    assert.equal(await profile.inputValue(), 'crispbasic-msdos86');
    assert.equal(await picker.inputValue(), '');
    assert.deepEqual(remoteBuilds, []);
    console.log('PASS reopening a downloaded DOS program runs its bytes and preserves the current BASIC draft');

} catch (error) {
    console.error('Current editor', await picker.inputValue().catch(() => ''),
        await source.innerText().catch(() => ''), await page.getByTestId('bw-code-editor').getAttribute('data-code-operation-status').catch(() => ''));
    throw error;
} finally {
    await browser.close();
}
