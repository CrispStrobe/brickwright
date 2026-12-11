// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {chromium} from 'playwright';
import './test-assembler-electron-audio.mjs';
import './test-assembler-electron-live.mjs';
import './test-assembler-electron-checkpoint.mjs';
import './test-assembler-electron-starter.mjs';

test('single file lab runs and debugs edited programs without a network', {timeout: 60000}, async t => {
    const browser = await chromium.launch({executablePath: process.env.CRISP_BASIC_CHROMIUM || undefined});
    t.after(() => browser.close());
    const page = await browser.newPage({offline: true, viewport: {width: 1280, height: 800}});
    page.setDefaultTimeout(5000);
    const errors = [], requests = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('request', r => { if (/^https?:/.test(r.url())) requests.push(r.url()); });
    const click = id => page.locator('#' + id).click();
    const wait = async label => {
        await page.waitForFunction(label => document.querySelector('#badge').innerText === label ||
            document.querySelector('#badge').innerText === 'Error', label);
        assert.equal(await page.innerText('#badge'), label, await page.innerText('#status'));
    };
    async function run(expected) {
        await click('run');
        await wait('Finished');
        assert.deepEqual((await page.innerText('#output')).trim().split(/\s+/), expected.split(' '));
    }
    await page.goto(new URL('../.build/CrispBASIC-6502-Lab.html', import.meta.url).href);
    await wait('Finished');
    const processor = page.getByRole('combobox', {name: 'Processor'});
    assert.equal(await processor.inputValue(), 'nmos6502');
    assert.equal(await page.locator('#listing .listingRow').count(), 9);
    assert.match(await page.innerText('#listing'), /69 09/);
    await click('tour');
    await wait('Paused');
    assert.match(await page.innerText('#status'), /line 22/);
    await click('step');
    await page.waitForFunction(() => document.querySelector('#current').textContent.includes('LDA'));
    assert.match(await page.innerText('#status'), /line 8/);
    await click('stack');
    assert.match(await page.innerText('#memory'), /01F8[\s\S]*FF\s*02/);
    await click('run');
    await page.waitForFunction(() => document.querySelector('#status').textContent.includes('Write at'));
    assert.match(await page.innerText('#write'), /201F.*2A/);
    assert.match(await page.innerText('#stats'), /63 cycles/);
    await click('next');
    await page.waitForFunction(() => document.querySelector('#status').textContent.includes('line 23'));
    assert.equal((await page.innerText('#output')).trim(), '42');
    await click('stop');
    await wait('Stopped');
    await click('reset');
    const src = await page.inputValue('#editor');
    const edited = src.replace('base%=7', 'base%=30');
    await page.fill('#editor', edited);
    await run('180 44 0 192 64 0');
    await page.locator('#listing .goto').first().click();
    assert.equal(await page.evaluate(() => window.getSelection().toString()), 'LDA #0');
    const file = page.waitForEvent('download');
    await click('save');
    const downloaded = await file;
    assert.equal(downloaded.suggestedFilename(), 'multiply.bas');
    assert.equal(await readFile(await downloaded.path(), 'utf8'), edited);
    await page.setInputFiles('#file', await downloaded.path());
    await page.waitForFunction(() => document.querySelector('#lesson').selectedIndex === 9);
    await run('180 44 0 192 64 0');

    const select = index => page.selectOption('#lesson', {index});
    await select(1);
    await page.fill('#watch', '&0700');
    await click('run');
    await wait('Paused');
    assert.match(await page.innerText('#write'), /0700.*2A/);
    await run('Sum: 42 42');
    await select(2);
    await run('7 42');
    assert.equal(await page.locator('#listing .changed').count(), 1);
    await page.locator('#listing .listingRow button').first().click();
    await click('run');
    await wait('Paused');
    assert.match(await page.innerText('#current'), /LDA #&07/);
    await click('run');
    await page.waitForFunction(() => document.querySelector('#current').textContent.includes('LDA #&2A'));
    assert.match(await page.innerText('#status'), /no matching source/);
    await select(3);
    await page.locator('#numbers button').nth(14).click();
    await click('run');
    await wait('Paused');
    assert.match(await page.innerText('#status'), /line 15/);
    await run('48');
    await select(4);
    await page.fill('#input', '255');
    await run('Value 0');
    const program = page.locator('#lesson');
    await program.selectOption({label: 'MOS · Cursor'});
    await page.fill('#watch', '0070');
    await click('run');
    await wait('Paused');
    assert.match(await page.innerText('#write'), /0070.*48/);
    assert.equal(await page.innerText('#output .caret'), 'H');
    await run('Hello First byte 72 Mode 7');
    assert.match(await page.innerText('#mosInfo'), /40×25.*13 MOS/);
    await click('stream');
    assert.match(await page.innerText('#output'), /^1F 05 02 48 65 6C 6C 6F 1F 05 02 0A 0D/);
    await click('stream');
    await page.fill('#watch', '');
    await page.fill('#editor', (await page.inputValue('#editor')).replace('Hello', 'World'));
    await run('World First byte 87 Mode 7');
    await program.selectOption({label: 'MOS · Read a line'});
    await page.fill('#input', 'Clara\n');
    await page.fill('#watch', '0710');
    await click('run');
    await wait('Paused');
    assert.match(await page.innerText('#current'), /FFF1.*OSWORD/);
    assert.match(await page.innerText('#write'), /0710.*43.*6 writes/);
    await run('Name? Clara Hello, Clara Length 5');
    await program.selectOption({label: 'Five-byte real'});
    await run('10.5 21 42');
    assert.equal(await page.isVisible('#stream'), false);

    await select(0);
    assert.equal(await page.inputValue('#editor'), edited);
    // Changing CPU closes the old worker and its stops, while keeping edits.
    const [oldWorker] = await Promise.all([page.waitForEvent('worker'), click('tour')]);
    await wait('Paused');
    await Promise.all([oldWorker.waitForEvent('close'), processor.selectOption('w65c02')]);
    await wait('Ready');
    assert.equal(await page.inputValue('#watch'), '');
    assert.equal(await page.locator('#numbers .break').count(), 0);
    assert.equal(await page.locator('#tour').isVisible(), false);
    const flag = (await readFile(new URL('../examples/assembler/w65c02/flag.bas', import.meta.url), 'utf8'))
        .replaceAll('\r\n', '\n');
    assert.equal(await page.inputValue('#editor'), flag);
    assert.equal(await page.locator('#paint .opcode').filter({hasText: 'SMB3'}).count(), 1);
    await run('42 42');
    assert.match(await page.innerText('#listing'), /64 70\s*STZ &70/);
    assert.match(await page.innerText('#listing'), /BF 70 04\s*BBS3 &70,&200B/);
    await page.locator('#listing .goto').filter({hasText: 'BBS3'}).click();
    assert.match(await page.innerText('#context'), /BBS3.*5–7/);
    await page.fill('#watch', '&0070');
    await click('run');
    await wait('Paused');
    assert.match(await page.innerText('#current'), /STZ &70/);
    await click('run');
    await page.waitForFunction(() => document.querySelector('#current').textContent.includes('SMB3'));
    assert.match(await page.innerText('#write'), /0070.*08/);
    await click('step');
    await page.waitForFunction(() => document.querySelector('#current').textContent.includes('BBS3'));
    assert.match(await page.innerText('#registers'), /200B/);
    await page.fill('#watch', '&203F');
    await click('run');
    await page.waitForFunction(() => document.querySelector('#write').textContent.includes('203F'));
    assert.match(await page.innerText('#write'), /203F.*2A/);
    assert.match(await page.innerText('#stats'), /22 cycles/);
    await run('42 42');
    await click('reset');
    const changed = flag.replace('SMB3', 'RMB3');
    await page.fill('#editor', changed);
    await run('0 0');
    const [cmosWorker] = await Promise.all([page.waitForEvent('worker'), click('step')]);
    await wait('Paused');
    await Promise.all([cmosWorker.waitForEvent('close'), processor.selectOption('nmos6502')]);
    assert.equal(await page.inputValue('#editor'), edited);
    await run('180 44 0 192 64 0');

    // The same listing cannot silently opt into WDC instructions.
    await select(5);
    assert.equal(await processor.inputValue(), 'nmos6502');
    assert.equal(await page.inputValue('#editor'), changed);
    await click('run');
    await wait('Error');
    assert.match(await page.innerText('#status'), /Line 6.*STZ/i);
    await select(0);
    await processor.selectOption('w65c02');
    assert.equal(await page.inputValue('#editor'), changed);
    await run('0 0');
    await page.fill('#editor', '[OPT 2:STZ');
    await page.press('#editor', 'Control+Space');
    await page.locator('#suggestions button').filter({hasText: /^STZ$/}).waitFor();
    await page.fill('#editor', '[OPT 2:WAI');
    assert.match(await page.innerText('#context'), /WAI.*Cannot run/);
    await page.fill('#editor', changed);
    await processor.selectOption('nmos6502');
    assert.equal(await page.inputValue('#editor'), edited);
    await page.fill('#editor', 'DIM c% 7\nP%=c%\n[OPT 2:STZ &20]');
    await click('run');
    await wait('Error');
    assert.match(await page.innerText('#status'), /Line 3/);
    await page.fill('#editor', 'DIM c% 7\nP%=c%\n[OPT 2:LD');
    await page.press('#editor', 'Control+Space');
    await page.locator('#suggestions button').first().waitFor();
    await page.press('#editor', 'Enter');
    assert.match(await page.inputValue('#editor'), /:LDA$/);
    await page.press('#editor', 'Control+z');
    assert.match(await page.inputValue('#editor'), /:LD$/);
    await page.fill('#editor', 'DIM c% 6\nP%=c%\n[OPT 2:.around RTS:BNE aro');
    await page.press('#editor', 'Control+Space');
    await page.locator('#suggestions button').first().click();
    assert.match(await page.inputValue('#editor'), /BNE around$/);
    for (const width of [1440, 1110, 900, 390]) {
        await page.setViewportSize({width, height: 820});
        assert.equal(await processor.isVisible(), true);
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
    }
    assert.deepEqual(errors, []);
    assert.deepEqual(requests, []);
});

test('offline Z80 lab follows both banks, the stack, indexed bits, CALL and an edited USR', {timeout: 60000}, async t => {
    const browser = await chromium.launch({executablePath: process.env.CRISP_BASIC_CHROMIUM || undefined});
    t.after(() => browser.close());
    const page = await browser.newPage({offline: true, viewport: {width: 1280, height: 800}});
    page.setDefaultTimeout(5000);
    const errors = [], requests = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('request', r => { if (/^https?:/.test(r.url())) requests.push(r.url()); });
    const processor = page.getByRole('combobox', {name: 'Processor'});
    const program = page.getByRole('combobox', {name: 'Program'});
    const register = name => page.innerText('[data-register="' + name + '"] strong');
    const wait = async label => {
        await page.waitForFunction(label => [label, 'Error'].includes(document.querySelector('#badge').innerText), label);
        assert.equal(await page.innerText('#badge'), label, await page.innerText('#status'));
    };
    const command = async (id, label = 'Paused') => {
        await page.click('#' + id);
        await wait(label);
    };
    const finish = async expected => {
        await command('run', 'Finished');
        assert.equal((await page.innerText('#output')).trim().replace(/\s+/g, ' '), expected);
    };
    const lesson = async name => (await readFile(new URL('../examples/assembler/z80/' + name + '.bas',
        import.meta.url), 'utf8')).replaceAll('\r\n', '\n');
    const [multiply, table] = await Promise.all([lesson('multiply'), lesson('table')]);
    await page.goto(new URL('../.build/CrispBASIC-6502-Lab.html', import.meta.url).href);
    await wait('Finished');
    await processor.selectOption('z80');
    assert.equal(await page.inputValue('#editor'), multiply);
    assert.ok(await page.locator('#paint .register').count());
    await command('tour');
    assert.match(await page.innerText('#status'), /line 12.*120/);
    assert.equal(await page.locator('#listing .break').innerText(), '200B');
    await command('step');
    assert.equal(await register('bc'), '0600');
    assert.equal(await register('sp'), 'FFFC');
    await page.click('#stack');
    assert.match(await page.innerText('#memory'), /FFF8[\s\S]*00\s+03/);
    assert.match(await page.locator('#memory .pointer').getAttribute('title'), /FFFC.*SP/);
    await command('run');
    assert.match(await page.innerText('#current'), /200B.*EXX/);
    assert.match(await page.innerText('#stats'), /16 instructions.*170 T/);
    assert.equal(await register('hl'), '0000');
    assert.equal(await register('hl_'), '002A');
    assert.equal(await register('de_'), '0007');
    await page.locator('#listing .goto').filter({hasText: 'DJNZ'}).click();
    assert.equal(await page.evaluate(() => window.getSelection().toString()), 'DJNZ again');
    assert.match(await page.innerText('#context'), /DJNZ.*10 e.*8–13/);
    await command('next');
    assert.equal((await page.innerText('#output')).trim(), '42');
    assert.equal(await register('sp'), 'FFFE');
    assert.match(await page.innerText('#stats'), /18 instructions.*190 T/);
    await finish('42');
    await page.click('#reset');
    const edited = multiply.replace('n%=6', 'n%=9');
    await page.fill('#editor', edited);
    await finish('63');
    await program.selectOption({label: 'Memory table'});
    assert.equal(await page.inputValue('#editor'), table);
    await page.fill('#watch', '2023');
    await command('run');
    assert.match(await page.innerText('#write'), /2023.*18/);
    assert.equal(await register('hl'), '2023');
    await finish('6 12 18 24 30 36 42 48');
    assert.match(await page.innerText('#stats'), /36 instructions.*290 T/);

    await program.selectOption({label: 'Indexed bits'});
    const bits = await page.inputValue('#editor');
    await page.fill('#watch', '203F');
    await command('run');
    assert.match(await page.innerText('#write'), /203F.*02/);
    await command('run');
    assert.equal(await register('ix'), '203E');
    assert.match(await page.innerText('#write'), /203F.*22/);
    assert.match(await page.innerText('#listing'), /DD CB 01 EE\s*SET 5,\(IX\+&01\)/);
    await page.locator('#listing .goto').filter({hasText: 'LD (IX'}).click();
    assert.match(await page.innerText('#context'), /LD \(IX\+d\),n.*DD 36 d n.*19/);
    await page.click('#forms');
    assert.ok(await page.locator('#formRows tr').count() > 90);
    assert.match(await page.innerText('#formRows .match'), /DD 36 d n/);
    await page.keyboard.press('Escape');
    await command('step');
    assert.match(await page.innerText('#current'), /BIT 5/);
    assert.equal(await page.locator('#flags .on', {hasText: /^Z$/}).count(), 0);
    await finish('34');
    await page.click('#reset');
    await page.fill('#editor', bits.replace('SET 5', 'RES 5'));
    await finish('2');
    assert.equal(await page.locator('#flags .on', {hasText: /^Z$/}).count(), 1);

    await program.selectOption({label: 'Stack and pairs'});
    await page.fill('#watch', 'FFFA');
    await command('run');
    await page.click('#stack');
    assert.equal(await register('sp'), 'FFFA');
    assert.equal(await page.innerText('#memory .pointer'), '34');
    await command('step');
    assert.equal(await register('de'), '1234');
    assert.match(await page.locator('#memory .pointer').getAttribute('title'), /FFFC/);
    await finish('52 18');
    await program.selectOption({label: 'Five-byte real'});
    await finish('10.5 21');
    await page.fill('#editor', '[OPT 2:HALT');
    assert.match(await page.innerText('#context'), /HALT.*Cannot run/);
    await page.fill('#editor', '[OPT 2:DJN');
    await page.press('#editor', 'Control+Space');
    await page.locator('#suggestions button').filter({hasText: 'DJNZ'}).click();
    assert.match(await page.inputValue('#editor'), /DJNZ$/);
    await program.selectOption({index: 0});
    assert.equal(await page.inputValue('#editor'), edited);
    const [worker] = await Promise.all([page.waitForEvent('worker'), command('tour')]);
    await Promise.all([worker.waitForEvent('close'), processor.selectOption('w65c02')]);
    assert.equal(await page.locator('#numbers .break').count(), 0);
    assert.equal(await page.locator('#registers .shadow').count(), 0);
    await finish('42 42');
    await processor.selectOption('z80');
    assert.equal(await page.inputValue('#editor'), edited);
    await finish('63');
    for (const width of [1440, 1110, 900, 390]) {
        await page.setViewportSize({width, height: 820});
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
        assert.equal(await page.evaluate(() => {
            const reg = document.getElementById('registers');
            return reg.scrollWidth <= reg.clientWidth;
        }), true);
    }
    assert.deepEqual(errors, []);
    assert.deepEqual(requests, []);
});

test('offline Electron lab traces a store, edits pixels, scans keys and steps out of an interrupt', {timeout: 60000}, async t => {
    const browser = await chromium.launch({executablePath: process.env.CRISP_BASIC_CHROMIUM || undefined});
    t.after(() => browser.close());
    const page = await browser.newPage({offline: true, viewport: {width: 1280, height: 800}});
    page.setDefaultTimeout(5000);
    const errors = [], requests = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('request', r => { if (/^https?:/.test(r.url())) requests.push(r.url()); });
    const wait = async expected => {
        await page.waitForFunction(label => [label, 'Error'].includes(document.querySelector('#badge').innerText), expected);
        assert.equal(await page.innerText('#badge'), expected, await page.innerText('#status'));
    };
    const command = async (button, expected = 'Paused') => {
        await page.click('#' + button);
        await wait(expected);
    };
    const output = async () => (await page.innerText('#output')).trim().replace(/\s+/g, ' ');
    const lesson = async (name, file) => {
        await page.selectOption('#lesson', {label: name});
        const source = await readFile(new URL('../examples/assembler/electron/' + file + '.bas', import.meta.url), 'utf8');
        assert.equal(await page.inputValue('#editor'), source.replaceAll('\r\n', '\n'));
        return source;
    };
    // Read the actual canvas rather than the interpreter's decoded values.
    const row = (x, y, count = 8) => page.evaluate(([x, y, count]) => {
        const bytes = document.querySelector('#display').getContext('2d').getImageData(x, y, count, 1).data;
        return Array.from({length: count}, (_, i) => {
            const p = i * 4;
            return (bytes[p] ? 1 : 0) + (bytes[p + 1] ? 2 : 0) + (bytes[p + 2] ? 4 : 0);
        });
    }, [x, y, count]);
    await page.goto(new URL('../.build/CrispBASIC-6502-Lab.html#electron', import.meta.url).href);
    await wait('Paused');
    assert.equal(await page.inputValue('#assembler'), 'electron');
    assert.match(await page.innerText('#current'), /STA &3000/);
    assert.match(await page.innerText('#mosInfo'), /Mode 0.*\(5,2\)/);
    assert.equal(await page.innerText('#byte'), '&3000 &FF');
    assert.equal(await page.innerText('#binary'), '11111111');
    assert.deepEqual(await row(0, 0, 9), [7, 7, 7, 7, 7, 7, 7, 7, 0]);
    assert.deepEqual(await row(0, 1), new Array(8).fill(0));
    await command('step');
    await command('step');
    assert.equal(await page.innerText('#byte'), '&3001 &81');
    assert.deepEqual(await row(0, 1), [7, 0, 0, 0, 0, 0, 0, 7]);
    await command('run', 'Finished');
    assert.equal(await output(), 'Cursor 5 2 Byte 255');
    const pixels = await lesson('Pixels', 'pixels');
    const edited = pixels.replace('LDA #&FF', 'LDA #&AA');
    await page.fill('#editor', edited);
    await command('tour');
    assert.deepEqual(await row(0, 0), [7, 0, 7, 0, 7, 0, 7, 0]);
    assert.equal(await page.innerText('#binary'), '10101010');
    // The same CPU in the portable profile has no mapped display.
    await page.selectOption('#assembler', 'nmos6502');
    assert.equal(await page.isVisible('#video'), false);
    assert.equal(await page.inputValue('#watch'), '');
    await page.selectOption('#assembler', 'electron');
    assert.equal(await page.inputValue('#editor'), edited.replaceAll('\r\n', '\n'));

    await lesson('Colour bands', 'colour');
    await command('run', 'Finished');
    const colours = [];
    for (let y = 0; y < 256; y += 32) colours.push(...await row(0, y, 1));
    assert.deepEqual(colours, [1, 3, 2, 6, 4, 5, 7, 0]);
    await page.click('#expand');
    const box = await page.locator('#largeDisplay').boundingBox();
    await page.mouse.click(box.x + box.width / 160, box.y + box.height * 32.5 / 256);
    assert.equal(await page.innerText('#byte'), '&3A00 &0F');
    await page.click('#byte');
    assert.equal(await page.inputValue('#watch'), '3A00');
    await command('run');
    assert.match(await page.innerText('#write'), /3A00.*0F/);
    assert.deepEqual(await row(0, 32, 4), [3, 3, 0, 0]);

    await lesson('String art', 'strings');
    await page.fill('#watch', '5940');
    await command('run');
    assert.equal(await page.innerText('#byte'), '&5940 &88');
    assert.deepEqual(await row(156, 128), [0, 0, 0, 7, 7, 0, 0, 0]);
    await command('run', 'Finished');
    assert.deepEqual(await row(156, 131), new Array(8).fill(7));

    await lesson('Held keys', 'keys');
    await page.click('#quickKeys button:text-is("Shift")');
    await page.click('#quickKeys button:text-is("A")');
    await page.fill('#watch', '0070');
    await command('run');
    assert.equal(await output(), 'BASIC -1 -1');
    assert.match(await page.innerText('#write'), /0070.*FF/);
    await page.click('#quickKeys button:text-is("A")');
    await command('run', 'Finished');
    assert.equal(await output(), 'BASIC -1 -1 MOS 255 0');
    await page.click('#allKeys');
    assert.equal(await page.innerText('#held'), 'Shift');
    await page.click('#release');
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('#quickKeys [aria-pressed=true]').count(), 0);
    // The complete on-screen keyboard must map to real matrix positions.
    await page.click('#allKeys');
    assert.equal(await page.locator('#keyList button').count(), 54);
    await page.locator('#keyList button').evaluateAll(keys => keys.forEach(key => key.click()));
    await page.keyboard.press('Escape');
    await page.fill('#watch', '');
    await command('run', 'Finished');
    assert.equal(await output(), 'BASIC -1 -1 MOS 255 255');

    const tone = await lesson('ULA tone', 'tone');
    await page.fill('#watch', 'FE07');
    await command('run');
    assert.match(await page.innerText('#write'), /FE07.*02/);
    assert.equal(await page.innerText('#tone'), '♪ 440 Hz');
    await page.evaluate(() => {
        const start = OscillatorNode.prototype.start;
        OscillatorNode.prototype.start = function (...args) {
            window.preview = [this.type, Math.round(this.frequency.value)];
            return start.apply(this, args);
        };
    });
    await page.click('#tone');
    await page.waitForFunction(() => window.preview);
    assert.deepEqual(await page.evaluate(() => window.preview), ['square', 440]);
    await command('run', 'Finished');
    assert.equal(await output(), 'Hz 440.140845');
    await page.fill('#editor', tone.replace('n%=70', 'n%=141'));
    await command('run');
    assert.equal(await page.innerText('#tone'), '♪ 220 Hz');

    await lesson('Clock interrupt', 'irq');
    assert.equal(await page.isDisabled('#tone'), true);
    await page.fill('#watch', '0072');
    await command('run');
    assert.match(await page.innerText('#current'), /INC &72/);
    await command('step');
    assert.match(await page.innerText('#current'), /PLA/);
    await command('step');
    assert.match(await page.innerText('#current'), /RTI/);
    await command('run', 'Finished');
    assert.equal(await output(), 'IRQ 1');
    for (const width of [1440, 1110, 900, 390, 360]) {
        await page.setViewportSize({width, height: 820});
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
        assert.equal(await page.evaluate(() => {
            const display = document.querySelector('#display').getBoundingClientRect();
            return display.width > 0 && display.top >= 0 && display.bottom <= innerHeight;
        }), true);
    }
    assert.deepEqual(requests, []);
    assert.deepEqual(errors, []);
});

test('offline Electron Starter workshops execute their editable 6502 routines inside the activity', {timeout: 90000}, async t => {
    const {byeSource, starterWorkshops, withAssembly} = await import('../examples/assembler/electron-starter.mjs');
    const {workshopChecks} = await import('../tests/helpers/assembler-workshops.mjs');
    const browser = await chromium.launch({executablePath: process.env.CRISP_BASIC_CHROMIUM || undefined});
    t.after(() => browser.close());
    const page = await browser.newPage({offline: true, viewport: {width: 1280, height: 800}});
    page.setDefaultTimeout(12000);
    const errors = [], requests = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('request', r => { if (/^https?:/.test(r.url())) requests.push(r.url()); });
    async function wait(label) {
        await page.waitForFunction(label => [label, 'Error'].includes(document.querySelector('#badge').innerText), label);
        assert.equal(await page.innerText('#badge'), label, await page.innerText('#status'));
    }
    const url = new URL('../.build/CrispBASIC-6502-Lab.html#electron', import.meta.url);
    await page.goto(url.href);
    await wait('Paused');
    const menu = page.locator('#lesson optgroup[label="Electron Starter"] option');
    const names = Object.keys(workshopChecks).map(id => id.toUpperCase());
    assert.deepEqual(await menu.allTextContents(), [...names, ...names.map(name => name + ' · DE')]);
    const sources = await Promise.all(starterWorkshops.map(({id}) => id === 'bye' ? byeSource :
        readFile(new URL('../examples/electron-starter/' + id + '.bas', import.meta.url), 'utf8')));
    for (const [i, {id, title, input, lang}] of starterWorkshops.entries()) {
        const [byte, en, de] = workshopChecks[id];
        await page.selectOption('#lesson', {label: title});
        assert.equal(await page.inputValue('#editor'), withAssembly(id, sources[i], lang));
        assert.equal(await page.inputValue('#input'), input);
        assert.equal(await page.innerText('#tour'), 'Trace 6502');
        await page.click('#tour');
        await wait('Paused');
        assert.match(await page.innerText('#current'), /STA &72/);
        assert.equal(await page.innerText('#memory .written'), byte.toString(16).toUpperCase().padStart(2, '0'));
        await page.click('#run');
        await wait('Finished');
        assert.ok((await page.innerText('#output')).includes(lang === 'de' ? de : en), title);
        if (id === 'clock') assert.match(await page.innerText('#output'), /10:09:35/);
        if (id === 'greeter') {
            assert.match(await page.innerText('#output'), /Ada!/);
            await page.fill('#input', 'grace\nGS3Q');
            await page.fill('#editor', (await page.inputValue('#editor')).replace('AND #&DF', 'AND #&FF'));
            await page.fill('#watch', '');
            await page.click('#run');
            await wait('Finished');
            assert.match(await page.innerText('#output'), /grace!/);
        }
    }
    await page.selectOption('#assembler', 'z80');
    assert.equal(await menu.count(), 0);
    assert.deepEqual(errors, []);
    assert.deepEqual(requests, []);
});

// A lab build needs only esbuild. With a C toolchain explicitly selected,
// also run the compiled lessons against the regular browser host and worker.
if (process.env.WASI_CC || process.env.EMCC || process.env.WASI_SDK_PATH) {
    test('compiled Electron, MOS, 6502 and Z80 lessons run in a browser and module workers on both targets', {timeout: 90000}, async t => {
        const {compileSource} = await import('../src/compiler/index.mjs');
        const {buildCompiledC} = await import('../src/compiler-targets.mjs');
        const {mkdtemp, writeFile, rm} = await import('node:fs/promises');
        const {join} = await import('node:path');
        const {tmpdir} = await import('node:os');
        const dir = await mkdtemp(join(tmpdir(), 'guest-browser-'));
        t.after(() => rm(dir, {recursive: true, force: true}));
        const browser = await chromium.launch({executablePath: process.env.CRISP_BASIC_CHROMIUM || undefined});
        t.after(() => browser.close());
        const page = await browser.newPage();
        // Fulfil only this checkout's client modules in memory. No external server.
        const origin = 'https://crispbasic.invalid';
        await page.route('**/*', async route => {
            const url = new URL(route.request().url());
            if (url.origin !== origin) return route.abort();
            if (url.pathname === '/') return route.fulfill({contentType: 'text/html', body: '<title>CrispBASIC</title>'});
            if (!/^\/(?:browser\.mjs|src\/[\w/-]+\.(?:m?js|json))$/.test(url.pathname)) return route.abort();
            const body = await readFile(new URL('..' + url.pathname, import.meta.url));
            await route.fulfill({contentType: url.pathname.endsWith('.json') ? 'application/json' : 'text/javascript', body});
        });
        await page.goto(origin);
        const lesson = name => readFile(new URL('../examples/assembler/' + name + '.bas', import.meta.url), 'utf8');
        const [multiply, parameters, flag, z80, table, line, real, z80Real, pixels] = await Promise.all([
            lesson('nmos6502/multiply'), lesson('nmos6502/parameters'), lesson('w65c02/flag'),
            lesson('z80/multiply'), lesson('z80/table'), lesson('nmos6502/line'), lesson('nmos6502/real'), lesson('z80/real'), lesson('electron/pixels')
        ]);
        for (const target of ['wasm32-wasi', 'wasm32-brickwright']) {
            for (const [assembler, source, expected, watched, input = '', machine] of [
                ['nmos6502', pixels, 'Cursor 5 2 Byte 255', 0x3000, '', 'electron'],
                ['nmos6502', multiply, '42 70 0 54 90 0', 0x201f],
                ['nmos6502', parameters, 'Sum: 42 42', 0x700],
                ['w65c02', flag, '42 42', 0x203f],
                ['w65c02', flag.replace('SMB3', 'RMB3'), '0 0', 0x203f],
                ['nmos6502', line, 'Name? Ada Hello, Ada Length 3', 0x710, 'Ada\n'],
                ['w65c02', line, 'Name? Lina Hello, Lina Length 4', 0x710, 'Lina\n'],
                ['nmos6502', real, '10.5 21 42', 0x700],
                ['z80', z80, '42', null],
                ['z80', z80.replace('n%=6', 'n%=9'), '63', null],
                ['z80', table, '6 12 18 24 30 36 42 48', 0x2023],
                ['z80', z80Real, '10.5 21', 0x704]
            ]) {
                const sourcePath = join(dir, 'program.c'), output = join(dir, 'program.wasm');
                await writeFile(sourcePath, compileSource(source, {target, assembler}).c);
                await buildCompiledC({sourcePath, target, output});
                const result = await page.evaluate(async ({encoded, assembler, watched, input, machine}) => {
                    const {runCompiledWasm, runCompiledWasmInWorker} = await import('/browser.mjs');
                    const bytes = Uint8Array.from(atob(encoded), c => c.charCodeAt(0));
                    const writes = [];
                    const direct = await runCompiledWasm(bytes, {assembler, input, machine, onGuestStep(step) {
                        if (watched === null && step.text === 'EXX') writes.push([step.after.hl_, step.after.cycles]);
                        for (const {address, value} of step.writes) {
                            if (address === watched) writes.push([value, step.after.cycles, step.source?.line]);
                        }
                    }});
                    const worker = await runCompiledWasmInWorker(bytes, {assembler, input, machine});
                    const first = value => [...value.electron.pixels.slice(0, 9)];
                    return {direct: direct.text, worker: worker.text, writes,
                        samples: machine ? [first(direct), first(worker)] : [], codes: [direct.exitCode, worker.exitCode]};
                }, {encoded: (await readFile(output)).toString('base64'), assembler, watched, input, machine});
                assert.deepEqual(result.codes, [0, 0]);
                assert.equal(result.direct, result.worker);
                if (machine) {
                    const row = [7, 7, 7, 7, 7, 7, 7, 7, 0];
                    assert.deepEqual(result.samples, [row, row]);
                    assert.deepEqual(result.writes, [[255, 26, 12]]);
                    assert.equal(result.direct.slice(0, 5), '\x16\x00\x1f\x05\x02');
                }
                assert.deepEqual(result.direct.slice(machine ? 5 : 0).trim().split(/\s+/), expected.split(' '));
                assert.ok(result.writes.length > 0);
                if (watched === null) assert.equal(result.writes[0][0], Number(expected));
                if (assembler === 'w65c02' && watched === 0x203f) assert.deepEqual(result.writes, [[parseInt(expected, 10), 22, 13]]);
            }
        }
    });
}
