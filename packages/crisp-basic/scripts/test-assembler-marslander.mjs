// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {chromium} from 'playwright';

test('offline MARSLANDER compares both landings and traces an edited velocity through RAM', {timeout: 60000}, async t => {
    const browser = await chromium.launch({executablePath: process.env.CRISP_BASIC_CHROMIUM || undefined});
    t.after(() => browser.close());
    for (const [edition, language, crash, landed] of [
        ['Expanded', 'en', 'Crash', 'Landed'], ['Erweitert · DE', 'de', 'Absturz', 'Gelandet']
    ]) {
        const page = await browser.newPage({offline: true, viewport: {width: 1280, height: 800}});
        page.setDefaultTimeout(10000);
        const errors = [];
        page.on('pageerror', e => errors.push(e.message));
        page.on('request', r => { if (/^https?:/.test(r.url())) errors.push(r.url()); });
        const wait = (selector, part) => page.waitForFunction(([id, text]) =>
            document.querySelector(id).textContent.includes(text), [selector, part]);
        await page.goto(new URL('../.build/CrispBASIC-MARSLANDER.html', import.meta.url).href);
        assert.equal(await page.locator('#lesson option:checked').innerText(), 'MARSLANDER · Expanded');
        if (language === 'de') await page.selectOption('#lesson', {label: 'MARSLANDER · ' + edition});
        await page.click('#flightNotes');
        await page.locator('#' + language + 'Flight').waitFor();
        await page.click('#langToggle');
        await page.locator(language === 'en' ? '#deFlight' : '#enFlight').waitFor();
        await page.keyboard.press('Escape');
        await page.click('#live');
        await wait('#badge', 'Live');
        await page.keyboard.type('F');
        await wait('#output', '6502');
        await page.keyboard.type('1');
        await wait('#output', '51.84');
        assert.ok((await page.innerText('#output')).includes(crash));
        await page.keyboard.type('2');
        await wait('#output', '45.12');
        assert.ok((await page.innerText('#output')).includes(landed));
        await page.keyboard.type('Q');
        await wait('#badge', 'Finished');

        const source = await page.inputValue('#editor');
        const line = text => source.split('\n').indexOf(text) + 1;
        await page.getByRole('button', {name: 'Trace descent'}).click();
        await wait('#status', 'BASIC line ' + line('CALL flight%'));
        await wait('#fbas', '1212');
        await wait('#fcpu', '1200');
        await page.click('#step');
        await wait('#current', 'STA &7A');
        await page.locator('#editor').evaluate(node => {
            const index = node.value.indexOf('ADC #12') + 5;
            node.focus();
            node.setSelectionRange(index, index + 2);
        });
        await page.keyboard.insertText('6');
        await page.click('#patch');
        await wait('#status', 'Applied');
        await page.click('#live');
        await wait('#status', 'Write at &0074');
        await wait('#fbytes', '&74 B6');
        // BASIC has not read back the word yet. The display must already follow the CPU.
        await wait('#fcpu', '1206');
        await page.click('#live');
        await wait('#status', 'BASIC line ' + line('IF labDiff%=0 THEN'));
        assert.match(await page.innerText('#fbas'), /1212.*48[.,]48 m\/s/);
        assert.match(await page.innerText('#fcpu'), /1206.*48[.,]24 m\/s/);
        await page.click('#live');
        await wait('#output', '48.24');
        assert.ok((await page.innerText('#output')).includes('48.48'));
        assert.deepEqual(errors, []);
        await page.close();
    }
});
