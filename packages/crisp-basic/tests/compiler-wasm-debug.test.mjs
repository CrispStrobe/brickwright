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

test('compiled WASI debugger steps, inspects, cancels and restarts in Node and browser workers', {timeout: 120000}, async t => {
    const directory = await mkdtemp(join(tmpdir(), 'crispbasic wasm debug '));
    t.after(() => rm(directory, {recursive: true, force: true}));
    await writeFile(join(directory, 'call.bas'), source);
    const cli = fileURLToPath(new URL('bin/crispbasic.mjs', root));
    const build = JSON.parse(execFileSync(process.execPath, [cli, 'compile', 'call.bas', '--target', 'wasi',
        '--debug', '--json'], {cwd: directory, encoding: 'utf8'}));
    assert.equal(build.metadata.debugProtocol, 1);
    const wasm = await readFile(join(directory, 'call.wasm'));
    await assert.rejects(runCompiledWasm(wasm), {code: 'missing-debug'});
    assert.deepEqual(await exerciseDebugger(wasm), expected);

    // Serve only the fixture and the package's actual portable modules. The
    // worker loads its normal module URL from the same isolated origin.
    const server = createServer(async (request, response) => {
        const path = request.url;
        const headers = {'Cross-Origin-Opener-Policy': 'same-origin', 'Cross-Origin-Embedder-Policy': 'require-corp'};
        if (path === '/') return response.writeHead(200, {...headers, 'Content-Type': 'text/html'}).end('<!doctype html>');
        if (path !== fixture && !/^\/src\/[a-z0-9-]+\.mjs$/.test(path)) return response.writeHead(404).end();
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
                const result = await page.evaluate(async ({fixture, bytes}) => {
                    const {exerciseDebugger} = await import(fixture);
                    return exerciseDebugger(Uint8Array.from(bytes));
                }, {fixture, bytes: [...wasm]});
                assert.deepEqual(result, expected);
                t.diagnostic(name + ' ' + browser.version());
            } finally {
                await browser.close();
            }
        });
    }
    t.diagnostic('Node ' + process.version + ', ' + wasm.length + ' bytes of WASM');
});
