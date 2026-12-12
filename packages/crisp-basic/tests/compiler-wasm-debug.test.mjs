// SPDX-License-Identifier: BSD-3-Clause
// This qualification requires the WASM C toolchain, the three Playwright browser engines.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFile, mkdtemp, rm, writeFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import test from 'node:test';
import {exerciseDebugger, source} from './fixtures/wasm-debug-call.mjs';
import {runCompiledWasm} from '../src/compiled-wasm.mjs';
import {runCompiledWasmInWorker} from '../src/compiled-wasm-session.mjs';
import {verifyCompiledWasm} from '../src/compiler-extended-targets.mjs';

const root = new URL('../', import.meta.url);
const fixture = '/tests/fixtures/wasm-debug-call.mjs';
const integer = (name, value) => ({name, kind: 'integer', value});
const expected = {
    stops: [['entry', 1, 10, 0], ['step', 2, 15, 0], ['step', 3, 20, 0], ['step', 7, 60, 1],
        ['step', 8, 70, 1], ['step', 9, 80, 1], ['step', 4, 30, 0]],
    snapshots: [[integer('n%%', '9007199254740995'), integer('arg%%', '9007199254740993')],
        [integer('n%%', '9007199254740993'), integer('arg%%', '17')]],
    stdout: [50, 13, 10, 48, 13, 10], stderr: [], exitCode: 0,
    breakpoints: [['entry', 1, 10, 0], ['breakpoint', 8, 70, 1], ['breakpoint', 9, 80, 1]],
    breakpointText: '2\r\n0\r\n', cancelStops: ['entry', 'breakpoint'], cancelled: 'cancelled',
    callbackAborted: true, restart: [['entry', 10, 0], [], ['step', 15, 0], ['step', 20, 0], ['step', 30, 0]],
    freshText: '2\r\n0\r\n', state: 'idle'
};

for (const target of ['wasm32-wasi', 'wasm32-brickwright']) {
    test(target + ' debugger steps, inspects, cancels and restarts in Node and browser workers',
        {timeout: 120000}, t => exerciseTarget(t, target));
}

async function exerciseTarget(t, target) {
    const directory = await mkdtemp(join(tmpdir(), 'crispbasic wasm debug '));
    t.after(() => rm(directory, {recursive: true, force: true}));
    await writeFile(join(directory, 'call.bas'), source);
    const cli = fileURLToPath(new URL('bin/crispbasic.mjs', root));
    const build = JSON.parse(execFileSync(process.execPath, [cli, 'compile', 'call.bas', '--target', target,
        '--debug', '--json'], {cwd: directory, encoding: 'utf8'}));
    assert.equal(build.metadata.target, target);
    assert.equal(build.metadata.debugProtocol, 1);
    const wasm = await readFile(join(directory, 'call.wasm'));
    await assert.rejects(runCompiledWasm(wasm), {code: 'missing-debug'});
    assert.deepEqual(await exerciseDebugger(wasm), expected);

    await writeFile(join(directory, 'electron.bas'), `10 MODE 0
20 DIM code% 7:P%=code%
30 [OPT 2
40 STA &3000
50 RTS
60 ]
70 A%=GET
80 CALL code%
90 PRINT ;?&3000
100 END`);
    execFileSync(process.execPath, [cli, 'compile', 'electron.bas', '--target', target,
        '--assembler', 'nmos6502', '--debug', '--json'], {cwd: directory, encoding: 'utf8'});
    const electron = await readFile(join(directory, 'electron.wasm'));

    // Serve only the fixture and the package's actual portable modules. The
    // worker loads its normal module URL from the same isolated origin.
    const server = createServer(async (request, response) => {
        const path = request.url;
        const headers = {'Cross-Origin-Opener-Policy': 'same-origin', 'Cross-Origin-Embedder-Policy': 'require-corp'};
        if (path === '/') return response.writeHead(200, {...headers, 'Content-Type': 'text/html'}).end('<!doctype html>');
        if (path === '/call.wasm' || path === '/electron.wasm')
            return response.writeHead(200, {...headers, 'Content-Type': 'application/wasm'})
                .end(path === '/call.wasm' ? wasm : electron);
        if (path !== fixture && !/^\/src\/(?:assembler\/(?:bw-board\/)?)?[a-z0-9-]+\.m?js$/.test(path))
            return response.writeHead(404).end();
        try {
            const content = await readFile(new URL('.' + path, root));
            response.writeHead(200, {...headers, 'Content-Type': 'text/javascript'}).end(content);
        } catch { response.writeHead(404).end(); }
    });
    await new Promise((resolve, reject) => { server.once('error', reject); server.listen(0, '127.0.0.1', resolve); });
    t.after(() => new Promise(resolve => { server.close(resolve); server.closeAllConnections(); }));
    const engines = await import(process.env.CRISP_BASIC_PLAYWRIGHT || 'playwright');
    const names = (process.env.CRISP_BASIC_DEBUG_BROWSERS ?? 'chromium,firefox,webkit').split(',');
    for (const name of names) {
        await t.test(name, async () => {
            const browser = await engines[name].launch({headless: true,
                executablePath: process.env['CRISP_BASIC_' + name.toUpperCase()]});
            try {
                const page = await browser.newPage();
                await page.goto('http://127.0.0.1:' + server.address().port);
                assert.equal(await page.evaluate(() => crossOriginIsolated), true);
                const result = await page.evaluate(async fixture => {
                    const {exerciseDebugger} = await import(fixture);
                    return exerciseDebugger(await (await fetch('/call.wasm')).arrayBuffer());
                }, fixture);
                assert.deepEqual(result, expected);
                // The browser main thread must still deliver a real keydown
                // while the worker is parked inside the compiled GET.
                await page.evaluate(async () => {
                    const bytes = await (await fetch('/electron.wasm')).arrayBuffer();
                    const {runCompiledWasmInWorker} = await import('/src/compiled-wasm-session.mjs');
                    const stops = [];
                    window.run = runCompiledWasmInWorker(bytes, {
                        assembler: 'nmos6502', machine: 'electron', timeoutMs: 15000,
                        onDebug(e) {
                            if (e.reason === 'entry') return {command: 'continue', lineKind: 'basic', breakpoints: [80]};
                            stops.push(e.basicLine);
                            return 'continue';
                        },
                        async onElectronStop(s) {
                            stops.push(s.reason);
                            if (s.reason === 'input') {
                                window.waiting = true;
                                const input = await new Promise(resolve =>
                                    addEventListener('keydown', e => resolve(e.key), {once: true}));
                                return {input, watches: [0x3000]};
                            }
                            if (s.reason === 'write') {
                                stops.push(s.lastStep.source.basicLine, s.memory[0x3000], ...s.electron.pixels.slice(0, 8));
                                return {command: 'step'};
                            }
                            return {};
                        }
                    }).then(r => ({stops, code: r.exitCode, text: r.text.slice(-4)}));
                });
                await page.waitForFunction(() => window.waiting, null, {timeout: 10000});
                await page.keyboard.press('a');
                assert.deepEqual(await page.evaluate(() => window.run), {
                    stops: ['entry', 'input', 80, 'write', 40, 97, 0, 7, 7, 0, 0, 0, 0, 7, 'cpu'],
                    code: 0, text: '97\r\n'
                });
                t.diagnostic(name + ' ' + browser.version());
            } finally {
                await browser.close();
            }
        });
    }
    t.diagnostic('Node ' + process.version + ', ' + wasm.length + ' bytes of WASM');
}

test('minimal Electron listings keep the mixed ABI without inventing a stop for REM', async t => {
    const directory = await mkdtemp(join(tmpdir(), 'crispbasic debug minimal '));
    t.after(() => rm(directory, {recursive: true, force: true}));
    const cli = fileURLToPath(new URL('bin/crispbasic.mjs', root));
    for (const target of ['wasm32-wasi', 'wasm32-brickwright']) {
        for (const source of ['PRINT ;4', 'REM no statements']) {
            await writeFile(join(directory, 'minimal.bas'), source);
            execFileSync(process.execPath, [cli, 'compile', 'minimal.bas', '--target', target,
                '--assembler', 'nmos6502', '--debug'], {cwd: directory});
            const bytes = await readFile(join(directory, 'minimal.wasm'));
            const stops = [];
            const result = await runCompiledWasmInWorker(bytes, {
                assembler: 'nmos6502', machine: 'electron', mixedDebug: true,
                onElectronStop(frame) {
                    stops.push(frame.reason);
                    return {command: 'basic'};
                }
            });
            const executable = source.startsWith('PRINT');
            assert.deepEqual(stops, executable ? ['entry', 'basic'] : ['entry']);
            assert.equal(result.text, executable ? '4\r\n' : '');
            assert.equal(result.exitCode, 0);
        }
    }
});

test('Brickwright debugger preserves explicit simulation ownership and request limits', async t => {
    const directory = await mkdtemp(join(tmpdir(), 'crispbasic debug simulation '));
    t.after(() => rm(directory, {recursive: true, force: true}));
    await writeFile(join(directory, 'clock.bas'), '10 PROCdelay(37)\n20 t%=FNmillis\n30 PRINT ;t%\n40 END\n');
    execFileSync(process.execPath, [fileURLToPath(new URL('bin/crispbasic.mjs', root)),
        'compile', 'clock.bas', '--target', 'wasm-brickwright', '--debug'], {cwd: directory});
    const bytes = await readFile(join(directory, 'clock.wasm'));
    assert.throws(() => verifyCompiledWasm(bytes, 'wasm32-wasi'), /Unsupported WebAssembly import crispbasic\./);
    const simulation = {target: 'uno'};
    for (const run of [runCompiledWasm, runCompiledWasmInWorker]) {
        await assert.rejects(run(bytes, {onDebug: () => 'continue'}), {code: 'missing-simulation'});
        await assert.rejects(run(bytes, {simulation}), {code: 'missing-debug'});
        await assert.rejects(run(bytes, {simulation, maxSimulationRequests: 1, onDebug: () => 'continue'}),
            {code: 'simulation-limit'});
        const events = [];
        const result = await run(bytes, {simulation, onDebug(e) {
            events.push(e.event === 'variables' ? e.variables : e.basicLine);
            if (e.reason === 'entry') return {command: 'continue', lineKind: 'basic', breakpoints: [30]};
            return e.event === 'stopped' ? 'inspect' : 'continue';
        }});
        assert.deepEqual(events, [10, 30, [integer('t%', '37')]]);
        assert.equal(result.simulationTimeMs, 37);
        assert.equal(result.text, '37\r\n');
        assert.equal(result.exitCode, 0);
    }
});
