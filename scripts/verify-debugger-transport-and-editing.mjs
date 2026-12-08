// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {openCodeDebugger} from './lib-code-actions.mjs';

const url = process.argv[2];
assert.ok(url, 'Pass the assembled Brickwright URL.');
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
try {
    const page = await browser.newPage({locale: 'en-US', viewport: {width: 1440, height: 900}, serviceWorkers: 'block'});
    page.setDefaultTimeout(45000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.addInitScript(() => {
        localStorage.setItem('bw-starter-v1-complete', '1');
        localStorage.setItem('bw-right-pane-hidden', '0');
    });
    const response = await page.goto(url, {waitUntil: 'domcontentloaded'});
    assert.ok(response?.ok());
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    await page.getByTestId('bw-device-select').selectOption('stc89c52rc');
    await openCodeDebugger(page);
    const panel = page.locator('[data-debug-panel]:visible').first();
    await panel.waitFor();
    const phase = value => panel.and(page.locator(`[data-debug-phase="${value}"]`)).waitFor();
    const speed = panel.locator('#bw-debug-speed');
    await speed.selectOption('4');
    const file = panel.locator('input[type=file]').first();
    async function firmware (name, contents) {
        await file.setInputFiles({name, mimeType: 'application/octet-stream', buffer: Buffer.from(contents)});
    }

    await firmware('empty.bin', '');
    await panel.getByText('The firmware file is empty.', {exact: true}).waitFor();
    assert.equal(await panel.locator('[data-firmware-chip]').count(), 0);
    await firmware('invalid.hex', 'not an Intel HEX record');
    await panel.getByText('Expected Intel HEX records in this firmware file.', {exact: true}).waitFor();
    // MOV DPTR,#3456h, followed by a self-loop at 0003h.
    await firmware('registers.hex', ':0500000090345680FE63\n:00000001FF\n');
    await panel.locator('[data-firmware-chip]').filter({hasText: 'registers.hex'}).waitFor();
    await phase('idle');
    console.log('PASS the firmware picker rejects empty and mislabeled files and retains a valid image');

    const transport = panel.locator('[data-debug-transport]');
    await transport.getByRole('button', {name: 'Step', exact: true}).click();
    await phase('paused');
    assert.equal(await speed.inputValue(), '4');
    await panel.getByRole('button', {name: 'Under the hood'}).click();
    const dptr = panel.getByRole('button', {name: /DPTR/});
    await dptr.filter({hasText: '3456'}).waitFor();
    console.log('PASS Step attaches the firmware paused and retires the first instruction');

    async function answer (invoke, text) {
        const prompt = page.waitForEvent('dialog');
        const click = invoke();
        const dialog = await prompt;
        assert.equal(dialog.type(), 'prompt');
        await dialog.accept(text);
        await click;
    }
    await answer(() => dptr.press('Enter'), '5A7C');
    await dptr.filter({hasText: '5A7C'}).waitFor();
    await answer(() => dptr.press('Enter'), '1234garbage');
    await panel.getByRole('alert').filter({hasText: /hexadecimal value/}).waitFor();
    await dptr.filter({hasText: '5A7C'}).waitFor();
    console.log('PASS keyboard DPTR editing writes both correct bytes and rejects malformed hex');

    const memory = panel.locator('[data-debug-detail="memory"]');
    await memory.locator('summary').click();
    const cells = memory.locator('[data-memory-byte^="iram:"]');
    const first = cells.first();
    await first.focus();
    await first.press('ArrowRight');
    const second = cells.nth(1);
    assert.equal(await second.evaluate(node => node === document.activeElement), true);
    await answer(() => second.press('Enter'), 'A5');
    await second.filter({hasText: 'A5'}).waitFor();
    console.log('PASS memory cells support keyboard navigation and a real RAM edit');

    await transport.getByRole('button', {name: 'Run', exact: true}).click();
    await phase('running');
    const machineStep = panel.getByRole('button', {name: 'Step instruction', exact: true});
    assert.equal(await machineStep.isDisabled(), true);
    assert.equal(await transport.getByRole('button', {name: 'Step', exact: true}).isDisabled(), true);
    await transport.getByRole('button', {name: 'Pause', exact: true}).click();
    await phase('paused');
    assert.equal(await machineStep.isEnabled(), true);
    console.log('PASS forward-step controls lock during Run and become available when paused');
    assert.deepEqual(errors, []);
} finally {
    await browser.close();
}
