// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import JSZip from 'jszip';
import {makeCodeProjectFile, readMakeCodeProjectText} from '../overlay/scratch-gui/src/lib/bw-makecode/project-file.js';
import {openCodeActions} from './lib-code-actions.mjs';
import {typeIntoEditor} from './lib/type-into-editor.mjs';

const url = process.argv[2];
assert.ok(url, 'Pass the assembled Brickwright URL');
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
const context = await browser.newContext({viewport: {width: 1560, height: 960}, locale: 'en-US', serviceWorkers: 'block'});
await context.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
const editor = page => page.locator('.cm-content');
const marker = 'Arcade export proof';
const waitForListing = (page, text) => page.waitForFunction(value =>
    document.querySelector('.cm-content')?.innerText.includes(value), text);
const parsed = bytes => readMakeCodeProjectText(bytes.toString('utf8'));
async function openPage () {
    const page = await context.newPage();
    page.setDefaultTimeout(25000);
    page.on('dialog', dialog => dialog.accept());
    await page.goto(url, {waitUntil: 'domcontentloaded'});
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    await editor(page).waitFor();
    return page;
}
async function download (page, id) {
    await openCodeActions(page);
    const [file] = await Promise.all([page.waitForEvent('download'), page.getByTestId(id).click()]);
    return readFile(await file.path());
}
async function openSource (page, payload) {
    await openCodeActions(page);
    await page.getByTestId('bw-open-file').locator('input').setInputFiles(payload);
}
async function downloadPair (page, testid) {
    await openCodeActions(page);
    const ready = Promise.withResolvers();
    const files = [];
    const collect = file => {
        files.push(file);
        if (files.length === 2) ready.resolve();
    };
    page.on('download', collect);
    const timer = setTimeout(() => ready.reject(new Error(`Both files were not saved by ${testid}`)), 40000);
    try {
        await page.getByTestId(testid).click();
        await ready.promise;
        return Promise.all(files.map(async file => ({name: file.suggestedFilename(), bytes: await readFile(await file.path())})));
    } finally {
        clearTimeout(timer);
        page.off('download', collect);
    }
}
try {
    const stage = await openPage();
    await typeIntoEditor(stage, `STAGE:\n  WHEN flag clicked:\n    say "${marker}"\n`);
    await openCodeActions(stage);
    await stage.getByTestId('bw-code-actions-menu').getByRole('button', {name: /To blocks$/}).click();
    await stage.waitForFunction(value => {
        const vm = window.__brickwrightStore?.getState().scratchGui.vm;
        return vm?.runtime.getTargetForStage()?.blocks.toXML(1)?.includes(value);
    }, marker);
    const arcade = parsed(await download(stage, 'bw-makecode-arcade-export'));
    assert.equal(arcade.meta.cloudId, 'pxt/arcade');
    assert.match(arcade.files['main.ts'], /Arcade export proof/);

    const zipWeb = await JSZip.loadAsync(await download(stage, 'bw-game-export-web'));
    const html = await zipWeb.file(/\/play\.html$/)[0].async('string');
    assert.match(html, /Arcade export proof/);
    const playable = await context.newPage();
    const errors = [];
    playable.on('pageerror', error => errors.push(error.message));
    await playable.setContent(html);
    await playable.locator('canvas').first().waitFor();
    assert.ok(await playable.locator('canvas').first().evaluate(c => c.width > 0 && c.height > 0), 'the exported game draws on a sized canvas');
    assert.deepEqual(errors, []);
    await playable.close();

    const zipPy = await JSZip.loadAsync(await download(stage, 'bw-game-export-pygame'));
    assert.equal(zipPy.file(/\/main\.py$/).length, 1);
    assert.match(await zipPy.file(/\/game\.py$/)[0].async('string'), /Arcade export proof/);
    const readInputReceipt = async zip => JSON.parse(await zip.file(/\/export-report\.json$/)[0].async('string')).input;
    const originalInput = await readInputReceipt(zipWeb);
    assert.deepEqual(await readInputReceipt(zipPy), originalInput);
    assert.equal(originalInput.kind, 'blocks');
    assert.ok(originalInput.entries.length, 'The exported game should identify its source assets.');

    await typeIntoEditor(stage, 'STAGE:\n  WHEN flag clicked:\n    say "Unapplied Code draft"\n');
    const unapplied = await JSZip.loadAsync(await download(stage, 'bw-game-export-web'));
    const unappliedJs = await unapplied.file(/\/game\.js$/)[0].async('string');
    assert.match(unappliedJs, /Arcade export proof/);
    assert.doesNotMatch(unappliedJs, /Unapplied Code draft/);
    assert.deepEqual(await readInputReceipt(unapplied), originalInput);

    await stage.evaluate(async () => {
        const {vm} = window.__brickwrightStore.getState().scratchGui;
        vm.setEditingTarget(vm.runtime.getTargetForStage().id);
        vm.updateSvg(0, '<svg xmlns="http://www.w3.org/2000/svg" width="48" height="32">' +
            '<rect width="48" height="32" fill="#4a86d9"/></svg>', 24, 16);
    });
    const assetEdit = await readInputReceipt(await JSZip.loadAsync(await download(stage, 'bw-game-export-web')));
    assert.notDeepEqual(assetEdit.entries, originalInput.entries);
    await stage.evaluate(async () => {
        const {vm} = window.__brickwrightStore.getState().scratchGui;
        const saved = await vm.saveProjectSb3();
        await vm.loadProject(await saved.arrayBuffer());
    });
    const reopened = await readInputReceipt(await JSZip.loadAsync(await download(stage, 'bw-game-export-pygame')));
    assert.deepEqual(reopened, assetEdit);
    console.log('PASS matching Blocks source receipts, unapplied Code isolation, live asset edits, and reopening');

    const directCode = 'STAGE:\n  WHEN flag clicked:\n    say "Direct authored code"\n    play sound "Pop"\n';
    await typeIntoEditor(stage, directCode);
    const blocksBefore = await stage.evaluate(() => {
        const {vm} = window.__brickwrightStore.getState().scratchGui;
        return vm.runtime.getTargetForStage().blocks.toXML(1);
    });
    let directReceipt;
    for (const [target, game] of [['web', 'game.js'], ['pygame', 'game.py']]) {
        const zip = await JSZip.loadAsync(await download(stage, 'bw-game-export-pseudocode-' + target));
        const get = path => Object.values(zip.files).find(file => !file.dir && file.name.endsWith('/' + path)).async('string');
        const receipt = await readInputReceipt(zip);
        assert.equal(receipt.kind, 'pseudocode');
        assert.equal(await get('source/main.bw'), directCode);
        assert.match(await get(game), /Direct authored code/);
        assert.doesNotMatch(await get(game), /Arcade export proof/);
        assert.ok(Object.values(receipt.blockLines).includes(4));
        assert.deepEqual(receipt.entries, reopened.entries);
        if (directReceipt) assert.deepEqual(receipt, directReceipt);
        directReceipt = receipt;
    }
    assert.equal(await stage.evaluate(() => {
        const {vm} = window.__brickwrightStore.getState().scratchGui;
        return vm.runtime.getTargetForStage().blocks.toXML(1);
    }), blocksBefore);

    await typeIntoEditor(stage, 'STAGE:\n  WHEN flag clicked:\n    invalid directive one\n    invalid directive two');
    let refusedDownloads = 0;
    stage.on('download', () => refusedDownloads++);
    await openCodeActions(stage);
    await stage.getByTestId('bw-game-export-pseudocode-web').click();
    await stage.waitForFunction(() => document.querySelector('[data-testid="bw-code-editor"]')
        ?.getAttribute('data-code-operation-status')?.includes('Line 3'));
    assert.equal(refusedDownloads, 0);
    console.log('PASS direct Pseudocode downloads preserve exact text, target media, untouched live Blocks and line diagnostics');


    console.log('PASS real Blocks export to Arcade, runnable standalone HTML, and a Python/Pygame project');
    await stage.close();

    const boards = await openPage();
    const fixture = new URL('../test/fixtures/multi-board/radio-pair.bw', import.meta.url);
    await openSource(boards, {name: 'radio-pair.bw', mimeType: 'text/plain', buffer: await readFile(fixture)});
    await waitForListing(boards, 'DEVICE CALLIOPEMINI AS Car:');
    const projects = (await downloadPair(boards, 'bw-makecode-export')).map(file => parsed(file.bytes));
    assert.deepEqual(projects.map(project => project.meta.cloudId).sort(), ['pxt/calliopemini', 'pxt/microbit']);
    assert.ok(projects.every(project => project.files['main.ts'].includes('radio.')));
    console.log('PASS a two-board Pseudocode project exposes export and saves two target-specific MakeCode projects');
    if (process.argv.includes('--firmware')) {
        const firmware = await downloadPair(boards, 'bw-makecode-firmware');
        assert.deepEqual(firmware.map(file => file.name).sort(), [
            'calliopemini-brickwright-car.hex', 'microbit-brickwright-remote.hex'
        ]);
        assert.ok(firmware.every(file => /^:[0-9A-F]+/i.test(file.bytes.toString('ascii')) && file.bytes.length > 10000));
        console.log('PASS the pinned PXT compilers produce two board-specific firmware downloads from the Code menu');
    }
    await boards.close();

    const imported = await openPage();
    const source = 'basic.showNumber(13)\n';
    const original = {'main.ts': source, 'pxt.json': JSON.stringify({name: 'retained proof',
        dependencies: {core: '*'}, files: ['main.ts']})};
    await openSource(imported, {name: 'retained.mkcd', mimeType: 'application/octet-stream',
        buffer: Buffer.from(makeCodeProjectFile(original, {name: 'retained proof', target: 'microbit'}))});
    await waitForListing(imported, 'DEVICE MICROBIT');
    const exact = parsed(await download(imported, 'bw-makecode-export'));
    assert.equal(exact.files['main.ts'], source);
    await openSource(imported, {name: 'invalid.mkcd', mimeType: 'application/octet-stream', buffer: Buffer.from('not a project')});
    await imported.waitForFunction(() => /invalid\.mkcd/i.test(
        document.querySelector('[data-testid="bw-code-editor"]')?.getAttribute('data-code-operation-status') || ''));
    await typeIntoEditor(imported, 'DEVICE MICROBIT\n# visible edited draft\n');
    const zipSource = await JSZip.loadAsync(await download(imported, 'bw-export-makecode-source'));
    assert.equal(await zipSource.file('main.ts').async('string'), source);
    assert.match(await zipSource.file('BRICKWRIGHT-IMPORT.txt').async('string'), /changed since it was imported/);
    console.log('PASS a rejected import preserves the prior source and its ZIP describes subsequent edits');
} finally {
    await browser.close();
}
