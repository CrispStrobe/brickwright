// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';

test('offline expanded INTRO switches languages, PIANO saves in USR and a fresh page continues the edit',
    {timeout: 60000}, async t => {
        const browser = await chromium.launch({executablePath: process.env.CRISP_BASIC_CHROMIUM || undefined});
        t.after(() => browser.close());
        const errors = [];
        const open = async () => {
            const page = await browser.newPage({offline: true, viewport: {width: 1440, height: 900}});
            page.setDefaultTimeout(10000);
            page.on('pageerror', error => errors.push(error.message));
            page.on('request', req => { if (/^https?:/.test(req.url())) errors.push(req.url()); });
            await page.goto(new URL('../.build/CrispBASIC-6502-Lab.html#piano', import.meta.url).href);
            return page;
        };
        let page = await open();
        const active = title => page.waitForFunction(title =>
            document.querySelector('#lesson').selectedOptions[0].text === title &&
            document.querySelector('#badge').textContent === 'Live', title);
        const wait = (id, message) => page.locator('#' + id).filter({hasText: message}).waitFor();
        assert.equal(await page.locator('#lesson optgroup option').count(), 76);
        await page.selectOption('#lesson', {label: 'INTRO · Expanded'});
        await page.click('#live');
        await active('INTRO · Expanded');
        await page.keyboard.type('L 3');
        await page.keyboard.press('Enter');
        await active('PIANO · Erweitert · DE');
        await page.keyboard.press('a');
        await wait('variables', 'pianoTotal%');
        await page.keyboard.press('q');
        await active('INTRO · Erweitert · DE');
        await page.keyboard.type('19');
        await page.keyboard.press('Enter');
        await active('BYE · Erweitert · DE');
        await wait('output', '1 / 17');
        await page.click('#stop');
        await page.selectOption('#lesson', {label: 'PIANO · Expanded'});
        await page.fill('#watch', '0072');
        await page.click('#live');
        await active('PIANO · Expanded');
        await page.keyboard.press('a');
        await wait('status', 'Write at &0072');
        const source = (await page.inputValue('#editor')).replace('ADC #0', 'ADC #48');
        await page.locator('#editor').evaluate(editor => {
            const at = editor.value.indexOf('ADC #0') + 5;
            editor.focus();
            editor.setSelectionRange(at, at + 1);
        });
        await page.keyboard.insertText('48');
        assert.equal(await page.inputValue('#editor'), source);
        await page.click('#patch');
        await wait('status', 'Applied');
        await page.click('#step');
        await wait('current', 'CLC');
        const [file] = await Promise.all([page.waitForEvent('download'), page.click('#checkpoint')]);
        assert.equal(file.suggestedFilename(), 'piano-en-expanded-6502.electron.json');
        const original = page;
        page = await open();
        await page.setInputFiles('#file', {name: file.suggestedFilename(), mimeType: 'application/json',
            buffer: await readFile(await file.path())});
        await original.close();
        await page.waitForSelector('#restore');
        assert.equal(await page.inputValue('#editor'), source);
        assert.equal(await page.innerText('#badge'), 'Ready');
        await page.click('#restore');
        await wait('status', 'State restored');
        await wait('current', 'CLC');
        assert.equal(await page.inputValue('#watch'), '0072');
        await page.click('#step');
        await wait('current', 'ADC #&30');
        await page.click('#back');
        await wait('current', 'CLC');
        await page.fill('#watch', '0073');
        await page.click('#live');
        await wait('status', 'Write at &0073');
        await wait('write', '65');
        await page.fill('#watch', '');
        await page.click('#live');
        await page.waitForFunction(() => document.querySelector('#badge').textContent === 'Live');
        await page.keyboard.press('q');
        await wait('badge', 'Finished');
        // A patched imported checkpoint is a new draft. Loading it never
        // replaces the original workshop or puts its journal in the gallery.
        await page.selectOption('#lesson', {label: 'PIANO · Expanded'});
        assert.equal(await page.inputValue('#editor'), source.replace('ADC #48', 'ADC #0'));
        assert.equal(await page.isVisible('#restore'), false);
        assert.deepEqual(errors, []);
    });

test('restored INTRO launches an activity and its saved child returns to the right edition and language',
    {timeout: 60000}, async t => {
        const browser = await chromium.launch({executablePath: process.env.CRISP_BASIC_CHROMIUM || undefined});
        t.after(() => browser.close());
        const page = await browser.newPage({offline: true, viewport: {width: 1280, height: 800}});
        const errors = [];
        page.setDefaultTimeout(12000);
        page.on('pageerror', error => errors.push(error.message));
        page.on('request', req => { if (/^https?:/.test(req.url())) errors.push(req.url()); });
        const url = new URL('../.build/CrispBASIC-6502-Lab.html#piano', import.meta.url).href;
        const wait = (id, message) => page.locator('#' + id).filter({hasText: message}).waitFor();
        const active = title => page.waitForFunction(title =>
            document.querySelector('#lesson').selectedOptions[0].text === title &&
            document.querySelector('#badge').textContent === 'Live', title);
        const save = async () => {
            const [file] = await Promise.all([page.waitForEvent('download'), page.click('#checkpoint')]);
            return JSON.parse(await readFile(await file.path(), 'utf8'));
        };
        const open = record => page.setInputFiles('#file', {name: 'pause.json', mimeType: 'application/json',
            buffer: Buffer.from(JSON.stringify(record))});
        const restore = async record => {
            await page.reload();
            await open(record);
            await page.waitForSelector('#restore');
            assert.equal(await page.innerText('#badge'), 'Ready');
            await page.click('#restore');
            await wait('status', 'State restored');
            await page.click('#live');
            await active('pause.json');
        };
        await page.goto(url);
        for (const expanded of [true, false]) {
            const title = expanded ? 'INTRO · Expanded' : 'INTRO';
            const piano = expanded ? 'PIANO · Erweitert · DE' : 'PIANO';
            const back = expanded ? 'INTRO · Erweitert · DE' : title;
            await page.selectOption('#lesson', {label: title});
            await page.click('#live');
            await active(title);
            // Pause in the same browser task as the keypress. This character
            // has not reached the worker and therefore is absent from its journal.
            await page.evaluate(key => {
                document.querySelector('#display').dispatchEvent(new KeyboardEvent('keydown', {key}));
                document.querySelector('#live').click();
            }, expanded ? 'L' : ' ');
            const intro = await save();
            assert.equal(intro.pending, expanded ? 'L' : ' ');
            assert.equal(intro.workshop, expanded ? 'intro-en-expanded-6502.bas' : 'intro-6502.bas');
            assert.equal(intro.launcher, undefined);
            await restore(intro);
            await page.keyboard.type(expanded ? ' 3' : '3');
            await page.keyboard.press('Enter');
            await active(piano);
            await page.click('#live');
            const child = await save();
            assert.equal(child.workshop, expanded ? 'piano-de-expanded-6502.bas' : 'piano-6502.bas');
            assert.equal(child.launcher, intro.workshop);
            await restore(child);
            await page.keyboard.press('q');
            await active(back);
            await page.click('#stop');
            const preserved = await page.inputValue('#editor');
            const reject = async (changes, message) => {
                // Each refused import must leave the active draft intact.
                await page.selectOption('#lesson', {label: back});
                await wait('badge', 'Ready');
                await open({...child, ...changes});
                await wait('status', message);
                assert.equal(await page.inputValue('#editor'), preserved);
            };
            await reject({launcher: child.workshop}, 'Invalid Electron workshop or launcher');
            await reject({workshop: 'local-file.bas'}, 'Invalid Electron workshop or launcher');
            await reject({launcher: expanded ? 'intro-6502.bas' : 'intro-en-expanded-6502.bas'},
                'Invalid Electron workshop or launcher');
            await reject({pending: 'X'.repeat(1025)}, 'Invalid Electron state file');
            delete child.workshop;
            delete child.launcher;
            await restore(child); // original v1 state without navigation metadata
            await page.keyboard.press('q');
            await wait('badge', 'Finished');
        }
        assert.deepEqual(errors, []);
    });

test('send Tab returns expanded KEYBOARD to its menu in both display sizes', {timeout: 30000}, async t => {
    const browser = await chromium.launch({executablePath: process.env.CRISP_BASIC_CHROMIUM || undefined});
    t.after(() => browser.close());
    const page = await browser.newPage({offline: true, viewport: {width: 1280, height: 800}});
    page.setDefaultTimeout(10000);
    await page.goto(new URL('../.build/CrispBASIC-6502-Lab.html#piano', import.meta.url).href);
    await page.selectOption('#lesson', {label: 'KEYBOARD · Expanded'});
    await page.click('#live');
    const screen = text => page.waitForFunction(text => document.querySelector('#output').textContent.includes(text), text);
    for (const large of [false, true]) {
        await screen('Find the keys');
        await page.keyboard.press('1');
        await screen('Home row and digits');
        if (large) await page.click('#expand');
        await page.click(large ? '#largeTab' : '#sendTab');
        assert.equal(await page.evaluate(() => document.activeElement.id), large ? 'largeDisplay' : 'display');
        await screen('Find the keys');
        if (large) await page.click('#largeScreen form button:not(#largeTab)');
    }
    await page.keyboard.press('q');
    await page.waitForFunction(() => document.querySelector('#badge').textContent === 'Finished');
});
