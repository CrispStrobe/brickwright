// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {runCpmProgram} from '../overlay/scratch-gui/src/lib/bw-debug/cpm-compile.js';
import {selectCodeLanguage} from './lib-code-actions.mjs';
import {typeIntoEditor} from './lib/type-into-editor.mjs';

const url = process.argv[2];
assert.ok(url, 'Pass the assembled Brickwright URL');
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
try {
    const page = await browser.newPage({viewport: {width: 1400, height: 1000}, locale: 'en-US', serviceWorkers: 'block'});
    page.setDefaultTimeout(45000);
    await page.addInitScript(() => {
        localStorage.setItem('bw-starter-v1-complete', '1');
        localStorage.setItem('bw-right-pane-hidden', '0');
        localStorage.setItem('bw-diagnostic-capture', '1');
    });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('request', request => {
        assert(!(request.method() === 'POST' && new URL(request.url()).pathname === '/compile'),
            'Cowgol CP/M must compile in-app');
    });
    page.on('dialog', dialog => dialog.accept());
    await page.goto(url, {waitUntil: 'domcontentloaded'});
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    await selectCodeLanguage(page, '🐄 Cowgol');
    const machine = page.getByTestId('bw-device-select');
    assert.equal(await machine.inputValue(), '');
    await page.getByTestId('bw-code-examples-trigger').click();
    await page.getByTestId('bw-code-examples-picker').getByRole('button', {name: 'Choose a response', exact: true}).click();
    const editor = page.locator('.cm-content');
    await editor.getByText(/cowgol\.coh/).waitFor();
    const currentSource = await editor.evaluate(element => element.cmTile.root.view.state.doc.toString());
    const legacySource = currentSource.replace(/^include "cowgol\.coh";\n/m, '');
    assert.notEqual(legacySource, currentSource);
    await typeIntoEditor(page, legacySource);
    const run = page.getByTestId('bw-code-primary-run-options');
    // The in-app EM, PC/XT and DOS routes joined the list (their own gates
    // cover them); this pane journey needs both CP/M routes to be offered.
    const routes = await run.locator('option').evaluateAll(options => options.map(option => option.value));
    for (const target of ['z80-cpm', 'i8080-cpm']) assert.ok(routes.includes(`bw-cowgol-in-app-${target}`), routes.join(', '));
    const download = page.getByTestId('bw-code-primary-download-options');
    for (const target of ['z80-cpm', 'i8080-cpm']) {
        await run.selectOption(`bw-cowgol-in-app-${target}`);
        await page.getByTestId(`bw-cowgol-in-app-${target}`).click();
        await page.getByTestId('bw-code-output').getByText('below limit', {exact: false}).waitFor();
        assert.equal(await machine.inputValue(), '');
        await download.selectOption(`cowgol-in-app-${target}-download`);
        const [saved] = await Promise.all([
            page.waitForEvent('download'), page.getByTestId('bw-code-primary-download').click()
        ]);
        assert.match(saved.suggestedFilename(), /\.com$/i);
        const result = await runCpmProgram({bytes: new Uint8Array(await readFile(await saved.path())), maxSteps: 8_000_000});
        assert.equal(result.terminated, true);
        assert.equal(result.exitCode, 0);
        assert.equal(result.screen.trim(), 'below limit');
        console.log(`Cowgol ${target} ran an older draft in the editor and the download ran in CP/M.`);
    }
    assert.equal(await editor.evaluate(element => element.cmTile.root.view.state.doc.toString()), legacySource);

    await typeIntoEditor(page, legacySource.replace('below limit', '8080 flag run'));
    await run.selectOption('bw-cowgol-in-app-i8080-cpm');
    await page.getByTitle('Go', {exact: true}).click();
    await page.getByTestId('bw-code-output').getByText('8080 flag run', {exact: true}).waitFor();
    await page.getByTestId('bw-settings-menu-trigger').click();
    await page.getByText('Debug log…', {exact: true}).click();
    const log = await page.getByLabel('Diagnostic log entries').inputValue();
    assert.match(log, /green flag resolved .*"action":"bw-cowgol-in-app-i8080-cpm"/);
    await page.getByTestId('bw-debug-log').getByRole('button', {name: 'Close'}).click();
    await typeIntoEditor(page, legacySource);
    console.log('The green flag used the selected 8080 profile and produced fresh output.');

    const slot = page.locator('[data-bw-circuit-stage-slot]');
    const verifyPane = async (button, body) => {
        await page.getByTitle(button, {exact: true}).click();
        await slot.locator(body).waitFor({state: 'visible'});
        const bounds = await slot.boundingBox();
        assert(bounds?.height > 150 && bounds?.width > 150, `usable ${button} pane: ${JSON.stringify(bounds)}`);
        assert(await slot.locator(body).first().evaluate(element => {
            const pos = element.getBoundingClientRect();
            return element.contains(document.elementFromPoint(pos.left + Math.min(20, pos.width / 2),
                pos.top + Math.min(15, pos.height / 2)));
        }), `${button} is inside the viewport and receives clicks`);
    };
    await verifyPane('Circuit Designer', '[data-circuit-toolbar]');
    await verifyPane('Debugger', '[data-bw-debug-host] > *');
    await verifyPane('Circuit Designer', '[data-circuit-toolbar]');
    console.log('Circuit Designer and Debugger are visible in the split Code workspace.');

    await machine.selectOption('z80');
    await page.waitForFunction(() => document.querySelector('[data-testid="bw-device-select"]')?.value === 'z80');
    await run.selectOption('bw-cowgol-native-run');
    await page.getByTestId('bw-cowgol-native-run').click();
    // gate-shapes-allow (EVENT-AS-STATE): runNativeCowgol clears the output (output: null) before its first await, so the text is this run's.
    await page.getByText('below limit', {exact: true}).first().waitFor();
    assert.equal(await machine.inputValue(), 'z80');
    assert.deepEqual(errors, []);
    console.log('The selected Z80 machine compiled and ran the same Cowgol example.');

    const scratch = await browser.newPage({viewport: {width: 1300, height: 900}, locale: 'en-US', serviceWorkers: 'block'});
    await scratch.addInitScript(() => {
        localStorage.setItem('bw-starter-v1-complete', '1');
        localStorage.setItem('bw-right-pane-hidden', '1');
        localStorage.setItem('bw-stage-circuit', '1');
        localStorage.setItem('bw-debug-dock', 'right');
        localStorage.setItem('bw-cad-circuit-bindings', JSON.stringify({
            version: 1, enabled: true, cadDocumentId: 'previous-robot-design',
            drives: [{partId: 'previous-motor', jointId: 'previous-joint'}]
        }));
        localStorage.setItem('bw-pane-layout', JSON.stringify({
            left: {upper: 'blocks-palette', lower: null, size: 'm'},
            middle: {upper: 'blocks-canvas', lower: null, size: 'l'},
            right: {upper: 'stage', lower: 'sprites', size: 'xs'}, activePreset: 'blocks'
        }));
    });
    await scratch.goto(url, {waitUntil: 'domcontentloaded'});
    const codeTab = scratch.getByRole('tab', {name: 'Code', exact: true});
    await codeTab.click();
    await scratch.getByTestId('bw-code-editor').waitFor();
    if (process.env.BW_VERIFY_STAGE_WITH_CAD === '1') {
        await scratch.waitForFunction(() => window.__brickwrightStore.getState().scratchGui.vm.runtime.cadCircuitSimulation);
    }
    await scratch.evaluate(async () => {
        const vm = window.__brickwrightStore.getState().scratchGui.vm;
        const project = JSON.parse(vm.toJSON());
        project.targets = project.targets.filter(target => target.isStage);
        project.targets[0].blocks = {};
        await vm.loadProject(JSON.stringify(project));
        const {runtime} = vm;
        window.__countdown = [];
        runtime.on('SAY', (target, _kind, text) => {
            const pane = document.querySelector('[data-right-pane]');
            const canvas = pane?.querySelector('canvas');
            window.__countdown.push({text: String(text), width: pane?.getBoundingClientRect().width,
                height: canvas?.getBoundingClientRect().height,
                bubble: target.getCustomState('Scratch.looks')?.text,
                drawable: target.getCustomState('Scratch.looks')?.drawableId, stage: target.isStage});
        });
    });
    for (const [button, message] of [
        [scratch.getByRole('button', {name: 'Run on Scratch stage', exact: true}), 'Go!'],
        [scratch.locator('[data-right-pane] img[class*="green-flag_green-flag"]:visible'), 'Edited Go!']
    ]) {
        await typeIntoEditor(scratch, 'WHEN flag clicked:\n  set count to 5\n  REPEAT 5:\n' +
            `    say count for 0.4 seconds\n    change count by -1\n  say "${message}" for 2 seconds\n`);
        await scratch.evaluate(() => { window.__countdown.length = 0; });
        await button.click();
        await scratch.waitForFunction(text => window.__countdown?.some(item => item.text === text), message);
        const utterances = await scratch.evaluate(() => window.__countdown.slice(0, 6));
        assert.deepEqual(utterances.map(item => item.text), ['5', '4', '3', '2', '1', message]);
        assert(utterances.every(item => item.width > 150 && item.height > 150 && item.stage &&
            item.bubble === item.text && Number.isInteger(item.drawable)), JSON.stringify(utterances));
        assert.equal(await codeTab.getAttribute('aria-selected'), 'true');
    }
    console.log('Code Run and the green flag execute the current countdown on a sprite-free Scratch stage.');
} finally {
    await browser.close();
}
