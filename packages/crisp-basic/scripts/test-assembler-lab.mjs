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
    await page.waitForFunction(() => document.querySelector('#lesson').selectedIndex === 5);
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

    await select(0);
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
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
    }
    assert.deepEqual(errors, []);
    assert.deepEqual(requests, []);
});

// A lab build needs only esbuild. With a C toolchain explicitly selected,
// also run the compiled lessons against the regular browser host and worker.
if (process.env.WASI_CC || process.env.EMCC || process.env.WASI_SDK_PATH) {
    test('compiled 6502 lessons run in a browser and module workers on both targets', {timeout: 90000}, async t => {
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
        for (const target of ['wasm32-wasi', 'wasm32-brickwright']) {
            for (const lesson of ['multiply', 'parameters']) {
                const source = await readFile(new URL('../examples/assembler/nmos6502/' + lesson + '.bas', import.meta.url), 'utf8');
                const sourcePath = join(dir, 'program.c'), output = join(dir, 'program.wasm');
                await writeFile(sourcePath, compileSource(source, {target, assembler: 'nmos6502'}).c);
                await buildCompiledC({sourcePath, target, output});
                const result = await page.evaluate(async encoded => {
                    const {runCompiledWasm, runCompiledWasmInWorker} = await import('/browser.mjs');
                    const bytes = Uint8Array.from(atob(encoded), c => c.charCodeAt(0));
                    const assembler = 'nmos6502', writes = [];
                    const direct = await runCompiledWasm(bytes, {assembler,
                        onGuestStep: step => { for (const write of step.writes) writes.push(write.address); }});
                    const worker = await runCompiledWasmInWorker(bytes, {assembler});
                    return {direct: direct.text, worker: worker.text, writes, codes: [direct.exitCode, worker.exitCode]};
                }, (await readFile(output)).toString('base64'));
                assert.deepEqual(result.codes, [0, 0]);
                assert.equal(result.direct, result.worker);
                assert.deepEqual(result.direct.trim().split(/\s+/), lesson === 'multiply' ?
                    ['42', '70', '0', '54', '90', '0'] : ['Sum:', '42', '42']);
                assert.ok(result.writes.includes(lesson === 'multiply' ? 0x201f : 0x700));
            }
        }
    });
}
