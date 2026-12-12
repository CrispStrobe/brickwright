// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {once} from 'node:events';
import {mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {controlKim1Machine, createKim1Machine, stepKim1Machine} from 'bw-board/kim1-machine.js';
import {codeLanguageRoutes} from '../overlay/scratch-gui/src/lib/bw-matrix/code-languages.js';
import {examplesForCode, matchesCodeExampleScope} from '../overlay/scratch-gui/src/lib/code-example-library.js';
import {prepareCompiledBasic} from '../overlay/scratch-gui/src/lib/crispbasic-compiler.js';
import {buildKim1BasicHex, createKim1BasicTerminal, KIM1_BASIC_RUN_ACTION} from '../overlay/scratch-gui/src/lib/bw-machines/kim1-basic.js';
import {buildCompactC} from '../packages/crisp-basic/src/compiler-compact-targets.mjs';
import {compileSource} from '../packages/crisp-basic/src/compiler/index.mjs';
import {createKim1CompilerServer} from '../services/kim1-crispbasic/server.mjs';

const profile = 'source:kim1';
const lessons = examplesForCode.filter(example => matchesCodeExampleScope(example, {
    machine: 'kim1', language: 'basic', basicProfile: profile
}));
const expected = {
    banner: 'KIM-1 BASIC READY', sum: 'TOTAL 15', countdown: '6\r\n4\r\n2\r\n0', hex: '2000',
    bits: '1\r\n0', bytes: '35\r\n69', range: 'NEGATIVE\r\n7', repeat: '64',
    minimum: '-2', table: '1\r\n2\r\n4\r\n8\r\n16', bar: '#####', capacity: 'PAGES 4\r\nLEFT 1'
};
const compile = lesson => prepareCompiledBasic({source: lesson.source, device: 'kim1', filename: lesson.id + '.bas',
    baseURL: 'https://unused.invalid/', loadCompiler: () => ({compileSource})});

test('KIM-1 offers the BASIC source exporter alongside the trainer and scopes twelve lessons to it', async () => {
    assert.deepEqual(codeLanguageRoutes('basic', 'kim1', {remoteToolchains: false}), [{
        id: profile, label: 'CrispBASIC · Expanded KIM-1 (C89 source)', kind: 'export', runnable: false, available: true
    }, {
        id: KIM1_BASIC_RUN_ACTION, label: 'Run CrispBASIC on expanded KIM-1', kind: 'simulator', available: false,
        editorProfile: profile, runAction: KIM1_BASIC_RUN_ACTION
    }]);
    assert.ok(codeLanguageRoutes('kim1', 'kim1').some(route => route.available));
    assert.equal(lessons.length, 12);
    assert.equal(new Set(lessons.map(lesson => lesson.source)).size, 12);
    assert.deepEqual(new Set(lessons.map(lesson => lesson.id.slice('basic-kim1-'.length))), new Set(Object.keys(expected)));
    for (const lesson of lessons) {
        const result = await compile(lesson);
        assert.equal(result.target, 'kim1');
        assert.match(result.c, /^\/\* CrispBASIC C89 target: kim1 \*\//);
    }
});

const cl65 = process.env.CL65 || 'cl65';
test('KIM-1 terminal refuses non-Intel HEX, wrong address, gaps and out-of-range data', async () => {
    for (const hex of [
        '2000: EA', ':01200000EAF5', ':01200100EAF4\n:00000001FF',
        ':01200000EAF5\n:01200200EAF3\n:00000001FF',
        ':01200000EAF5\n:013C0000EAD9\n:00000001FF',
        ':01200000EAF5\n:0400000500002000D7\n:00000001FF'
    ]) await assert.rejects(createKim1BasicTerminal(hex), /contiguous KIM-1 Intel HEX/);
});

test('the KIM-1 client reports proxy failures and preserves BASIC diagnostic positions', async t => {
    const responses = [
        new Response('<html>Service unavailable</html>', {status: 503}),
        new Response('<html>Editor fallback</html>'),
        Response.json({error: 'Expected an integer', line: 2, column: 7}, {status: 422}),
        Response.json({contract: 1, target: 'kim1', hex: ':01200000EAF5\n:00000001FF'})
    ];
    t.mock.method(globalThis, 'fetch', async () => responses.shift());
    const compileHex = () => buildKim1BasicHex('END', new AbortController().signal);
    await assert.rejects(compileHex(), {message: 'KIM-1 compiler HTTP 503'});
    await assert.rejects(compileHex(), {message: 'The KIM-1 compiler returned an invalid response.'});
    await assert.rejects(compileHex(), {message: 'Expected an integer', line: 2, column: 7});
    assert.equal(await compileHex(), ':01200000EAF5\n:00000001FF');
});

test('the KIM-1 HTTP build runs edited source in the monitor and reports source errors', {
    skip: spawnSync(cl65, ['--version']).status !== 0 && 'cc65 toolchain unavailable', timeout: 15000
}, async t => {
    const origin = 'http://127.0.0.1:4198';
    const server = createKim1CompilerServer({origins: [origin]}).listen(0, '127.0.0.1');
    await once(server, 'listening');
    t.after(() => new Promise(resolve => server.close(resolve)));
    const url = `http://127.0.0.1:${server.address().port}/compile/kim1`;
    const request = (source, requestOrigin = origin) => fetch(url, {method: 'POST',
        headers: {'Content-Type': 'application/json', Origin: requestOrigin}, body: JSON.stringify({source, contract: 1})});
    assert.equal((await request('END', 'https://other.invalid')).status, 403);
    const invalid = await request('PRINT 1.25');
    assert.equal(invalid.status, 422);
    assert.equal((await invalid.json()).line, 1);
    const response = await request('PRINT "EDITED KIM-1"\nEND');
    assert.equal(response.status, 200);
    const {contract, target, hex} = await response.json();
    assert.deepEqual([contract, target], [1, 'kim1']);
    const session = await createKim1BasicTerminal(hex);
    t.after(() => session.dispose());
    let transcript;
    session.subscribe(text => { transcript = text; });
    await session.prepare();
    assert.match(transcript, /KIM>[\s\S]*EDITED KIM-1\r\n\r\nKIM>$/);
});

test('all twelve exported BASIC listings execute in the expanded KIM-1 monitor', {
    skip: spawnSync(cl65, ['--version']).status !== 0 && 'cc65 toolchain unavailable'
}, async t => {
    const directory = await mkdtemp(join(tmpdir(), 'bw-kim1-basic-'));
    t.after(() => rm(directory, {recursive: true, force: true}));
    for (const lesson of lessons) {
        const sourcePath = join(directory, lesson.id + '.c');
        const output = join(directory, lesson.id + '.hex');
        await writeFile(sourcePath, (await compile(lesson)).c);
        await buildCompactC({sourcePath, output, target: 'kim1', cc: cl65});
        const machine = createKim1Machine();
        const pump = (pattern, offset = 0) => {
            const deadline = machine.cpu.cycles + 8_000_000;
            while (machine.running && !machine.error && machine.cpu.cycles < deadline) {
                stepKim1Machine(machine);
                if (pattern.test(machine.ttyOutput.slice(offset))) return;
            }
            assert.fail(`${lesson.id}: ${machine.error || machine.ttyOutput}`);
        };
        controlKim1Machine(machine, 'useBrickwrightRom');
        controlKim1Machine(machine, 'setTty', {enabled: true, baud: 300});
        pump(/KIM>$/);
        assert.equal(controlKim1Machine(machine, 'loadProgram', await readFile(output, 'ascii')), true);
        const start = machine.ttyOutput.length;
        controlKim1Machine(machine, 'sendTty', '2000 G');
        pump(/\r\nKIM>$/, start);
        const name = lesson.id.slice('basic-kim1-'.length);
        assert.equal(machine.ttyOutput.slice(start), `2000 \r\n2000 D8G${expected[name]}\r\n\r\nKIM>`, lesson.id);
    }
});
