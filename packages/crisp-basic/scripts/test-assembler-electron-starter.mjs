// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {chromium} from 'playwright';
import {starterWorkshops} from '../examples/assembler/electron-starter.mjs';
import {menuIds} from '../tests/helpers/assembler-workshops.mjs';

test('live INTRO launches every local workshop, returns and counts visits in both languages', {timeout: 120000}, async t => {
    const browser = await chromium.launch({executablePath: process.env.CRISP_BASIC_CHROMIUM || undefined});
    t.after(() => browser.close());
    const page = await browser.newPage({offline: true, viewport: {width: 1280, height: 800}});
    page.setDefaultTimeout(12000);
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('request', r => { if (/^https?:/.test(r.url())) errors.push(r.url()); });
    async function active(title) {
        await page.waitForFunction(name => {
            const badge = document.querySelector('#badge').innerText;
            return badge === 'Error' || (badge === 'Live' && document.querySelector('#lesson').selectedOptions[0].text === name);
        }, title);
        assert.equal(await page.innerText('#badge'), 'Live', title + ' · ' + await page.innerText('#status'));
    }
    for (const lang of ['en', 'de']) {
        // Fresh page for each language. The second count cannot inherit
        // visits made during the first pass.
        await page.goto(new URL('../.build/CrispBASIC-6502-Lab.html?lang=' + lang + '#piano', import.meta.url).href);
        const title = lang === 'en' ? 'INTRO' : 'INTRO · DE';
        await page.selectOption('#lesson', {label: title});
        await page.click('#live');
        await active(title);
        for (const [i, id] of menuIds.entries()) {
            const lesson = starterWorkshops.find(row => row.id === id && row.lang === lang);
            await page.keyboard.type(' ' + (i + 1));
            await page.keyboard.press('Enter');
            await active(lesson.title);
            if (id === 'bye') assert.match(await page.innerText('#output'), /17 \/ 17/);
            for (const c of lesson.input) {
                if (c === '\n') await page.keyboard.press('Enter');
                else await page.keyboard.type(c);
            }
            await active(title);
        }
        await page.keyboard.press('q');
        await page.waitForFunction(() => document.querySelector('#badge').innerText === 'Finished');
    }
    assert.deepEqual(errors, []);
});
