// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {chromium} from 'playwright';

test('play PIANO, reverse a step, patch the suspended CPU and round-trip INTRO offline', {timeout: 45000}, async t => {
    const browser = await chromium.launch({executablePath: process.env.CRISP_BASIC_CHROMIUM || undefined});
    t.after(() => browser.close());
    const page = await browser.newPage({offline: true, viewport: {width: 1280, height: 800}});
    page.setDefaultTimeout(6000);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('request', r => { if (/^https?:/.test(r.url())) errors.push(r.url()); });
    const click = id => page.click('#' + id);
    const wait = (selector, part) => page.waitForFunction(([selector, part]) =>
        document.querySelector(selector).innerText.includes(part), ['#' + selector, part]);
    const active = title => page.waitForFunction(title =>
        document.querySelector('#lesson').selectedOptions[0].text === title &&
        document.querySelector('#badge').textContent === 'Live', title);
    await page.goto(new URL('../.build/CrispBASIC-6502-Lab.html#piano', import.meta.url).href);
    await click('live');
    await active('PIANO');
    await page.keyboard.press('a');
    await wait('status', 'Write at &0072');
    await wait('variables', '100');
    await click('step');
    await wait('current', 'CLC');
    await click('back');
    await wait('current', 'STA &72');
    const src = await page.inputValue('#editor');
    async function editByte(text) {
        await page.locator('#editor').evaluate(editor => {
            const operand = editor.value.indexOf('ADC #0') + 5;
            editor.focus();
            editor.setSelectionRange(operand, operand + 1);
        });
        await page.keyboard.insertText(text);
        assert.equal(await page.inputValue('#editor'), src.replace('ADC #0', 'ADC #' + text));
    }
    await editByte('256');
    await click('patch');
    await wait('badge', 'Edit refused');
    await click('revert');
    assert.equal(await page.inputValue('#editor'), src);
    await editByte('48');
    await click('patch');
    await wait('status', 'Applied');
    await wait('listing', '69 30');
    await page.fill('#watch', '');
    await click('live');
    await wait('output', 'Pitch 148');
    await click('mute');
    assert.equal(await page.innerText('#mute'), 'Unmute');
    await page.keyboard.press('s');
    await wait('output', 'Pitch 156');
    await click('live');
    await wait('badge', 'Paused');
    await click('history');
    assert.equal(await page.locator('#heat button').count(), 80);
    assert.ok(await page.locator('#heat button[class]:not([class=""])').count());
    await page.locator('#monitor button').first().click();
    await click('live');
    await active('PIANO');
    await page.keyboard.press('q');
    await wait('badge', 'Finished');
    for (const suffix of ['', ' · DE']) {
        await page.selectOption('#lesson', {label: 'INTRO' + suffix});
        await click('live');
        await active('INTRO' + suffix);
        await page.keyboard.type(' 3');
        await page.keyboard.press('Enter');
        await active('PIANO' + suffix);
        await page.keyboard.press('a');
        await wait('variables', 'playPitch%');
        await page.keyboard.press('q');
        await active('INTRO' + suffix);
        await page.keyboard.type(' 18');
        await page.keyboard.press('Enter');
        await active('BYE' + suffix);
        await wait('output', '1 / 17');
        await page.keyboard.press('q');
        await active('INTRO' + suffix);
        await page.keyboard.press('q');
        await wait('badge', 'Finished');
    }
    await page.selectOption('#lesson', {label: 'Clock interrupt'});
    await click('live');
    await wait('badge', 'Finished');
    await click('history');
    for (const label of ['IRQ', 'RTI', '&FE05', '&FE00']) await wait('events', label);
    assert.deepEqual(errors, []);
});
