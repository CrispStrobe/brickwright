// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {openCodeActions, selectCodeLanguage} from './lib-code-actions.mjs';
import {examplesForCode} from '../overlay/scratch-gui/src/lib/code-example-library.js';
import {llvmPackRecord} from '../overlay/scratch-gui/src/lib/llvm-wasm/llvm-pack.js';
import {llvmProfile} from '../overlay/scratch-gui/src/lib/llvm-wasm/llvm-route.js';
import {BASIC_LLVM_PROFILE} from '../overlay/scratch-gui/src/lib/llvm-wasm/llvm-basic.js';

const url = process.argv[2];
assert.ok(url, 'Pass the URL of a packaged Brickwright build');
const pack = llvmPackRecord();
assert.ok(pack?.targets.includes('wasm32-wasi-console'), 'The build must pin the WASI console pack');
const wasi = llvmProfile('wasm32-wasi-console');
const expected = new Map([
    ['greeting', 'HELLO, BRICKWRIGHT!'],
    ['rectangle-area', '42'],
    ['count-up', '1 2 3 4 5'],
    ['count-down', '5 4 3 2 1 GO!'],
    ['choose-message', 'LEVEL COMPLETE'],
    ['sum', '15'],
    ['squares', '1 4 9 16 25'],
    ['coordinates', '11 12 13 21 22 23'],
    ['powers-of-two', '1 2 4 8 16 32'],
    ['swap', '25 14'],
    ['reading-average', '24'],
    ['account-balance', '39 37 34 30']
]);

const browser = await chromium.launch({headless: true, executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
try {
    const page = await browser.newPage({viewport: {width: 2000, height: 1100}, locale: 'en-US', serviceWorkers: 'block'});
    page.setDefaultTimeout(45000);
    page.on('dialog', dialog => dialog.accept());
    await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
    const requests = [];
    page.on('request', request => { if (request.url().startsWith(pack.origin)) requests.push(request.url()); });
    await page.goto(url, {waitUntil: 'domcontentloaded'});
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    await selectCodeLanguage(page, '🔧 C');
    const cProfile = page.getByTestId('bw-c-profile');
    const freestanding = llvmProfile('wasm32-freestanding').action;
    await cProfile.selectOption(freestanding);
    assert.deepEqual(requests, [], 'Showing the profile does not download the pack');
    const waitForStatus = (text, timeout) => page.waitForFunction(value =>
        document.querySelector('[data-testid=bw-code-editor]')?.dataset.codeOperationStatus?.includes(value),
    text, {timeout});
    const editor = page.locator('.cm-content').first();
    await editor.click();
    await page.keyboard.press('ControlOrMeta+A');
    await page.keyboard.insertText('int main(void) { return 0; }');
    await page.getByTestId(freestanding).click();
    await waitForStatus('not installed', 60000);

    const options = page.getByTestId('bw-code-primary-download-options');
    if (await options.isVisible()) {
        await options.selectOption('bw-install-llvm-pack');
        await page.getByTestId('bw-code-primary-download').click();
    } else {
        await openCodeActions(page);
        await page.getByTestId('bw-code-download-menu-bw-install-llvm-pack').click();
    }
    await waitForStatus('installed and verified', 600000);
    assert.ok(requests.some(request => request.endsWith('/manifest.json')));
    const installedRequests = requests.length;
    console.log('Installed and verified CrispLLVM ' + pack.version);
    await cProfile.selectOption(wasi.action);

    const picker = page.getByTestId('bw-code-examples-picker');
    const load = async id => {
        const example = examplesForCode.find(item => item.id === id);
        assert.ok(example, id);
        await page.getByTestId('bw-code-examples-trigger').click();
        await picker.getByTestId('bw-catalog-search').fill(id);
        await picker.locator(`[data-testid=bw-catalog-item][title="${id}"]`).click();
        await picker.waitFor({state: 'hidden'});
        await page.waitForFunction(source => document.querySelector('.cm-content')?.cmTile?.root?.view.state.doc.toString() === source,
            example.source);
        assert.equal(await editor.evaluate(node => node.cmTile.root.view.state.doc.toString()), example.source);
    };
    for (const [prefix, profile, selection, run, output, status] of [
        [`c-${wasi.route}-`, cProfile, wasi.action, wasi.action, 'bw-code-output', 'exited with code 0'],
        [`basic-${BASIC_LLVM_PROFILE}-`, page.getByTestId('bw-basic-profile'), BASIC_LLVM_PROFILE,
            'bw-basic-run', 'bw-basic-output', 'Program finished (code 0)']
    ]) {
        if (selection === BASIC_LLVM_PROFILE) {
            // End the C editing session with no source to convert.
            await editor.click();
            await page.keyboard.press('ControlOrMeta+A');
            await page.keyboard.press('Delete');
            await selectCodeLanguage(page, '📺 BAS');
            await profile.selectOption(selection);
        }
        for (const [lesson, answer] of expected) {
            const id = prefix + lesson;
            await load(id);
            assert.equal(await profile.inputValue(), selection, id);
            await page.getByTestId(run).click();
            await waitForStatus(status, 120000);
            const text = await page.getByTestId(output).innerText();
            const stdout = output === 'bw-code-output' ? text.split('\nProgram exited with code 0\n', 1)[0] : text;
            const rendered = stdout.trim().replace(/\s+/g, ' ').toUpperCase();
            // BASIC PRINT A; B joins the two values without a separator.
            const expectedOutput = selection === BASIC_LLVM_PROFILE && lesson === 'swap' ? '2514' : answer;
            assert.equal(rendered, expectedOutput, id);
            console.log(`PASS ${id}`);
        }
    }
    assert.equal(requests.length, installedRequests, 'Gallery runs use the installed pack');
} finally { await browser.close(); }
