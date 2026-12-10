// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {chromium} from 'playwright';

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

// A lab build needs only esbuild. With a C toolchain explicitly selected,
// also run the compiled lessons against the regular browser host and worker.
if (process.env.WASI_CC || process.env.EMCC || process.env.WASI_SDK_PATH) {
    test('compiled MOS, 6502 and Z80 lessons run in a browser and module workers on both targets', {timeout: 90000}, async t => {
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
        const [multiply, parameters, flag, z80, table, line, real, z80Real] = await Promise.all([
            lesson('nmos6502/multiply'), lesson('nmos6502/parameters'), lesson('w65c02/flag'),
            lesson('z80/multiply'), lesson('z80/table'), lesson('nmos6502/line'), lesson('nmos6502/real'), lesson('z80/real')
        ]);
        for (const target of ['wasm32-wasi', 'wasm32-brickwright']) {
            for (const [assembler, source, expected, watched, input = ''] of [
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
                const result = await page.evaluate(async ({encoded, assembler, watched, input}) => {
                    const {runCompiledWasm, runCompiledWasmInWorker} = await import('/browser.mjs');
                    const bytes = Uint8Array.from(atob(encoded), c => c.charCodeAt(0));
                    const writes = [];
                    const direct = await runCompiledWasm(bytes, {assembler, input, onGuestStep(step) {
                        if (watched === null && step.text === 'EXX') writes.push([step.after.hl_, step.after.cycles]);
                        for (const {address, value} of step.writes) {
                            if (address === watched) writes.push([value, step.after.cycles, step.source?.line]);
                        }
                    }});
                    const worker = await runCompiledWasmInWorker(bytes, {assembler, input});
                    return {direct: direct.text, worker: worker.text, writes, codes: [direct.exitCode, worker.exitCode]};
                }, {encoded: (await readFile(output)).toString('base64'), assembler, watched, input});
                assert.deepEqual(result.codes, [0, 0]);
                assert.equal(result.direct, result.worker);
                assert.deepEqual(result.direct.trim().split(/\s+/), expected.split(' '));
                assert.ok(result.writes.length > 0);
                if (watched === null) assert.equal(result.writes[0][0], Number(expected));
                if (assembler === 'w65c02' && watched === 0x203f) assert.deepEqual(result.writes, [[parseInt(expected, 10), 22, 13]]);
            }
        }
    });
}
