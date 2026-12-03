// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {ackWasmBundle, loadAckCompiler} from '../test/helpers/ack-wasm-package.mjs';
import {openCodeActions} from './lib-code-actions.mjs';
import {typeIntoEditor} from './lib/type-into-editor.mjs';

const url = process.argv[2];
assert.ok(url, 'Pass the assembled Brickwright URL.');
const {createCompiler} = await loadAckCompiler();
const compiler = createCompiler({baseURL: ackWasmBundle, timeoutMs: 90000});
const images = [];
try {
    for (const [platform, status] of [['em22', 0], ['em24', 17], ['em44', 42]]) {
        const message = `Linked ${platform.toUpperCase()} finished`;
        const source = `#include <stdio.h>\nint main(void) { puts("${message}"); return ${status}; }\n`;
        const result = await compiler.compile({language: 'c', target: platform, files: {'program.c': source}});
        images.push({platform, status, message, bytes: Buffer.from(result.artifact)});
    }
} finally {
    compiler.dispose();
}

const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
try {
    const page = await browser.newPage({locale: 'en-US', viewport: {width: 1600, height: 980}, serviceWorkers: 'block'});
    const errors = [];
    const compilerRequests = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('request', request => {
        const pathname = new URL(request.url()).pathname;
        if (pathname.endsWith('/ack-wasm-cpm/ack.mjs') || pathname.endsWith('/compile')) compilerRequests.push(pathname);
    });
    page.on('dialog', dialog => dialog.accept());
    await page.addInitScript(() => {
        localStorage.setItem('bw-starter-v1-complete', '1');
        localStorage.setItem('bw-right-pane-hidden', '1');
    });
    await page.goto(url, {waitUntil: 'domcontentloaded'});
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    const machine = page.getByTestId('bw-device-select');
    await machine.selectOption('z80');
    const editor = page.getByTestId('bw-code-editor');
    await typeIntoEditor(page, 'DEVICE Z80\nWHEN flag clicked:\n  say "Keep this draft"');
    const draft = await editor.locator('.cm-content').innerText();
    assert.match(draft, /Keep this draft/);

    const openImage = async (name, buffer) => {
        await openCodeActions(page);
        const [chooser] = await Promise.all([
            page.waitForEvent('filechooser'), page.getByTestId('bw-run-linked-ack-image').click()
        ]);
        await chooser.setFiles({name, mimeType: 'application/octet-stream', buffer});
    };
    const transcript = page.locator('[data-bw-stage-dock=controller]').getByTestId('bw-serial-console');
    const waitForStatus = text => page.waitForFunction(expected =>
        document.querySelector('[data-testid=bw-code-editor]')?.getAttribute('data-code-operation-status')?.includes(expected), text);
    const pane = page.locator('[data-right-pane-toggle]');
    if (await pane.getAttribute('aria-pressed') === 'true') await pane.click();
    assert.equal(await pane.getAttribute('aria-pressed'), 'false');
    await transcript.waitFor({state: 'hidden'});
    for (const {platform, status, message, bytes} of images) {
        const name = `${platform}.out`;
        await openImage(name, bytes);
        await transcript.getByText(message, {exact: false}).waitFor();
        await waitForStatus(`${name} exited with status ${status}`);
        assert.equal(await machine.inputValue(), 'z80');
        assert.equal(await editor.locator('.cm-content').innerText(), draft);
        console.log(`${platform} image opened Controller, returned ${status}, and preserved the Z80 draft.`);
    }
    await openImage('unlinked.out', Buffer.from([0xad, 0]));
    await waitForStatus('Link the compact EM module');
    await transcript.getByText(images.at(-1).message, {exact: false}).waitFor();
    assert.deepEqual(compilerRequests, []);
    assert.deepEqual(errors, []);
    console.log('The invalid image preserved the prior Controller transcript.');
} finally {
    await browser.close();
}
