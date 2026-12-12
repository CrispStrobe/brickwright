// SPDX-License-Identifier: BSD-3-Clause
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import test from 'node:test';
import {chromium} from 'playwright';
import {comparisons} from '../examples/assembler/lab/comparisons.mjs';

const pageUrl = new URL('../.build/CrispBASIC-6502-Comparisons.html', import.meta.url).href;
for (const lang of ['en', 'de']) {
    test('offline comparison lab · ' + lang + ' · record, plot, land and restore three live edits', {timeout: 90000}, async t => {
        const browser = await chromium.launch({executablePath: process.env.CRISP_BASIC_CHROMIUM || undefined});
        t.after(() => browser.close());
        const page = await browser.newPage({offline: true, viewport: {width: 1280, height: 800}});
        page.setDefaultTimeout(10000);
        const errors = [];
        page.on('pageerror', e => errors.push(e.message));
        page.on('request', r => { if (/^https?:/.test(r.url())) errors.push(r.url()); });
        const wait = async (selector, part) => {
            await page.waitForFunction(([id, text]) => document.querySelector('#badge').innerText === 'Error' ||
                document.querySelector(id).textContent.includes(text), [selector, part]);
            assert.notEqual(await page.innerText('#badge'), 'Error', await page.innerText('#status'));
        };
        const de = lang === 'de';
        const runs = [
            ['dodgems', 'STA &7A', '&02', 101, 82, 63, '3F', [['C1', de ? 'Gleiches Feld' : 'Same cell'],
                ['2', de ? 'Platztausch' : 'Swap'], ['3', '164'], ['RWDNP', 'WDN']]],
            ['biorhythms', 'LDX &76', '136', 128, 0, 136, '88', [['F1P', '93/93'], ['2P', '113/113'], ['3P', '133/133']]],
            ['terrain', 'STA &8B', '&08', 544, 575, 552, '28', [['FT1', de ? 'Hang' : 'Slope'], ['2', '4090'], ['3', de ? 'Hang' : 'Slope']]]
        ];
        for (const [id, first, edit, reference, start, answer, byte, samples] of runs) {
            const tour = comparisons[id], name = id === 'terrain' ? 'marslander' : id;
            await page.goto(pageUrl);
            assert.equal(await page.innerText('#lesson option:checked'), 'DODGEMS · Expanded');
            if (de || name !== 'dodgems')
                await page.selectOption('#labs', {label: name.toUpperCase() + ' · ' + lang.toUpperCase()});
            await page.click('#flightNotes');
            await page.locator('#' + lang + tour.notes).waitFor();
            await page.click('#langToggle');
            await page.locator('#' + (de ? 'en' : 'de') + tour.notes).waitFor();
            await page.keyboard.press('Escape');
            await page.click('#live');
            await wait('#badge', 'Live');
            if (id === 'biorhythms') await page.keyboard.press('Enter');
            for (const [keys, output] of samples) {
                await page.keyboard.type(keys);
                await wait('#output', output);
            }
            await page.keyboard.type('Q');
            await wait('#badge', 'Finished');
            const listing = await page.inputValue('#editor');
            const line = text => listing.split('\n').indexOf(text) + 1;
            await page.getByRole('button', {name: tour.title, exact: true}).click();
            await wait('#status', 'BASIC line ' + line(tour.call));
            await wait('#fbas', String(reference));
            await wait('#fcpu', String(start));
            await page.click('#step');
            await wait('#current', first);
            await page.click('#editJump');
            await page.keyboard.insertText(edit);
            assert.ok((await page.inputValue('#editor')).includes(tour.edit.split('#')[0] + '#' + edit + '\n'));
            await page.click('#patch');
            await wait('#status', 'Applied');
            const [download] = await Promise.all([page.waitForEvent('download'), page.click('#checkpoint')]);
            // No existing worker, draft or selected workshop can supply the recovered RAM bar.
            await page.reload();
            await page.locator('#file').setInputFiles({name: download.suggestedFilename(), mimeType: 'application/json',
                buffer: await readFile(await download.path())});
            await page.click('#restore');
            await wait('#status', 'State restored');
            await wait('#current', first);
            await wait('#fcpu', String(start));
            await page.click('#live');
            const address = tour.address.toString(16);
            await wait('#status', 'Write at &00' + address);
            await wait('#fbytes', '&' + address + ' ' + byte);
            await wait('#fcpu', String(answer));
            await page.click('#live');
            await wait('#status', 'BASIC line ' + line(tour.result));
            await wait('#fbas', String(reference));
            await wait('#fcpu', String(answer));
            assert.equal(await page.locator('#fcpu').getAttribute('class'), 'different');
            await page.click('#clearTrace');
            assert.equal(await page.inputValue('#watch'), '');
            assert.equal(await page.locator('#numbers .break').count(), 0);
            await page.click('#live');
            await wait('#badge', 'Live');
            if (id === 'terrain') {
                await page.keyboard.type('2');
                await wait('#output', '4370');
                await wait('#output', '4090');
            }
            await page.keyboard.type(id === 'terrain' ? 'TF' : id === 'dodgems' ? 'C' : 'F');
            await page.locator('#speeds').waitFor({state: 'hidden'});
            await page.keyboard.type('Q');
            await wait('#badge', 'Finished');
        }
        assert.deepEqual(errors, []);
    });
}
