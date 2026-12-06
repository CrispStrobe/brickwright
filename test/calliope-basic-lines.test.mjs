// SPDX-License-Identifier: BSD-3-Clause
// BASIC line sites for the Calliope mini 1.x firmware route: the GCC line
// table read back to the editor's lines, the compile service's `lines`
// request, and (with a configured compiler and ARM toolchain) a real build.
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {mkdtemp, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import test from 'node:test';
import {basicSitesFromDecodedLines} from '../services/basic-firmware-lines.mjs';
import {createCalliopeCompilerServer} from '../services/calliope-crispbasic/server.mjs';
import {withBasicLineMarkers} from '../overlay/scratch-gui/src/lib/basic-source-lines.js';

// Shaped like arm-none-eabi-objdump 2.43 --dwarf=decodedline (measured 2026-12-06).
const TABLE = `
CU: host.c:
File name                        Line number    Starting address    View    Stmt
host.c                                     8             0x18010               x
host.c                                     -             0x18014

host.c                                    11                0x20               x
host.c                                     -                0x34
CU: ./program.c:
File name                        Line number    Starting address    View    Stmt
./editor.bas:[++]
editor.bas                                 1             0x188d4       1       x
program.c                               2683             0x188d6
editor.bas                                 1             0x188d8
editor.bas                                 1             0x188dc
program.c                                516             0x18900
editor.bas                                 2             0x1896c               x
editor.bas                                 3             0x18970               x
editor.bas                                 1             0x18978
editor.bas                                 4             0x18978       1       x
editor.bas                                 -             0x18980
editor.bas                                 7                0x10               x
editor.bas                                 -                0x18
`;

test('BASIC sites come from the BASIC rows inside the image, one site per statement run', () => {
    const segments = [{addr: 0x18000, data: {length: 0x1000}}];
    assert.deepEqual(basicSitesFromDecodedLines(TABLE, {segments}), [
        {start: 0x188d4, end: 0x18900, line: 1}, // one site across the inlined program.c gap
        {start: 0x1896c, end: 0x18970, line: 2},
        {start: 0x18970, end: 0x18978, line: 3},
        {start: 0x18978, end: 0x18980, line: 4}]);
    assert.ok(basicSitesFromDecodedLines(TABLE).some(site => site.line === 7),
        'without segments a gc-dropped sequence is not recognised');
});

test('the line lowering accepts the Calliope C99 statement markers, with or without UL', () => {
    const c = 'static void cb_program(void) {\n    {\n        cb_line = 1;\n        f();\n    }\n' +
        '    {\n        cb_line = 2UL;\n        g();\n    }\n}\n';
    const lowered = withBasicLineMarkers(c, {basicPath: 'editor.bas', cPath: 'program.c', stride: 0});
    assert.match(lowered, /#line 1 "editor\.bas"\n {8}f\(\);/);
    assert.match(lowered, /#line 2 "editor\.bas"\n {8}g\(\);/);
});

async function serverFixture (t, build) {
    const origin = 'http://127.0.0.1:4198';
    const directory = await mkdtemp(join(tmpdir(), 'bw-calliope-lines-'));
    const compilerEntry = join(directory, 'compiler.mjs');
    await writeFile(compilerEntry, `
        export function compileSource(source) {
            return {c: 'static void cb_program(void) {\\n    {\\n        cb_line = 1;\\n        go();\\n    }\\n}\\n'};
        }`);
    const server = createCalliopeCompilerServer({origins: [origin], compilerEntry, build}).listen(0, '127.0.0.1');
    await once(server, 'listening');
    t.after(async () => {
        await new Promise(done => server.close(done));
        await rm(directory, {recursive: true, force: true});
    });
    const url = `http://127.0.0.1:${server.address().port}/compile/calliope-mini-v1`;
    return body => fetch(url, {method: 'POST', body: JSON.stringify(body),
        headers: {origin, 'content-type': 'application/json'}});
}

test('the compile service returns line sites only when asked, from #line-lowered C', async t => {
    const calls = [];
    const submit = await serverFixture(t, async options => {
        calls.push(options);
        return {hex: ':00000001FF\n', ...(options.lines ? {lines: [{start: 2, end: 4, line: 1}]} : {})};
    });
    const plain = await submit({contract: 1, source: 'PRINT 1'});
    assert.deepEqual(await plain.json(), {contract: 1, target: 'calliope-mini-v1', hex: ':00000001FF\n'});
    assert.equal(calls[0].lines, undefined);
    assert.doesNotMatch(calls[0].c, /#line/, 'a plain build compiles the C unchanged');

    const lined = await submit({contract: 1, source: 'PRINT 1', lines: true});
    assert.deepEqual(await lined.json(), {contract: 1, target: 'calliope-mini-v1', hex: ':00000001FF\n',
        lines: {file: 'editor.bas', sites: [{start: 2, end: 4, line: 1}]}});
    assert.equal(calls[1].lines, true);
    assert.equal(calls[1].basicFile, 'editor.bas');
    assert.match(calls[1].c, /#line 1 "editor\.bas"\n {8}go\(\);/);

    for (const body of [{contract: 1, source: 'PRINT 1', lines: false}, {contract: 1, source: 'PRINT 1', lines: 1},
        {contract: 1, source: 'PRINT 1', other: true}]) {
        assert.equal((await submit(body)).status, 400, JSON.stringify(body));
    }
    assert.equal(calls.length, 2);
});

const compilerEntry = process.env.BW_TEST_CALLIOPE_COMPILER_ENTRY;
test('a real Calliope build maps every BASIC statement and leaves the flashed image unchanged',
    {skip: compilerEntry ? false : 'requires BW_TEST_CALLIOPE_COMPILER_ENTRY and ARM GNU GCC with newlib-nano'}, async t => {
        const {buildCalliopeMiniV1} = await import('../services/calliope-crispbasic/build.mjs');
        const {compileSource} = await import(pathToFileURL(resolve(compilerEntry)).href);
        const source = '10 FOR I = 1 TO 3\n20 PRINT I\n30 NEXT I\n40 END\n';
        const c = compileSource(source, {target: 'calliope-mini-v1', filename: 'editor.bas'}).c;
        const dir = await mkdtemp(join(tmpdir(), 'calliope-basic-lines-'));
        t.after(() => rm(dir, {recursive: true, force: true}));
        await Promise.all(['plain', 'lined'].map(name => import('node:fs/promises').then(fs => fs.mkdir(join(dir, name)))));
        const plain = await buildCalliopeMiniV1({c, work: join(dir, 'plain')});
        const lined = await buildCalliopeMiniV1({c: withBasicLineMarkers(c, {basicPath: 'editor.bas', cPath: 'program.c',
            stride: 0}), work: join(dir, 'lined'), lines: true});
        assert.equal(lined.hex, plain.hex, '-g and #line change no flashed byte');
        assert.deepEqual([...new Set(lined.lines.map(site => site.line))].sort(), [1, 2, 3, 4]);
        for (const site of lined.lines) assert.ok(site.start >= 0x18000 && site.end <= 0x3c000 && site.start < site.end);
    });

test('Code asks for lines and falls back to a plain build when an older service refuses the key', async () => {
    const {buildCalliopeBasicFirmware, calliopeLineSites} =
        await import('../overlay/scratch-gui/src/lib/bw-debug/calliope-basic-firmware.js');
    // Two records: the S110 application base (0x18000) and EOF, enough for the validator's vector checks.
    const vectors = new Uint8Array(16);
    new DataView(vectors.buffer).setUint32(0, 0x20004000, true);
    new DataView(vectors.buffer).setUint32(4, 0x18009, true);
    const record = (address, type, data) => {
        const bytes = [data.length, address >> 8, address & 0xff, type, ...data];
        const sum = (0x100 - bytes.reduce((a, b) => a + b, 0) % 0x100) % 0x100;
        return ':' + [...bytes, sum].map(b => b.toString(16).padStart(2, '0').toUpperCase()).join('');
    };
    const hex = [record(0, 4, [0, 1]), record(0x8000, 0, [...vectors]), record(0, 1, [])].join('\n') + '\n';
    const bodies = [];
    const reply = (status, body) => ({ok: status < 300, status, json: async () => body});
    const old = async (url, {body}) => {
        bodies.push(JSON.parse(body));
        return bodies.length === 1 ? reply(400, {error: 'Expected non-empty CrispBASIC source and contract 1.'}) :
            reply(200, {contract: 1, target: 'calliope-mini-v1', hex});
    };
    const signal = new AbortController().signal;
    let built;
    try {
        built = await buildCalliopeBasicFirmware('PRINT 1', signal, {lines: true, url: 'http://x/c', fetcher: old});
    } catch (error) {
        // The validator's own image rules are not this test's subject.
        assert.fail(`the plain retry must succeed: ${error.message}`);
    }
    assert.deepEqual(bodies.map(body => 'lines' in body), [true, false]);
    assert.equal(built.lines, null);
    assert.equal(calliopeLineSites({file: 'editor.bas', sites: [{start: 0x18100, end: 0x18104, line: 2},
        {start: 0x100, end: 0x104, line: 1}, {start: 0x18200, end: 0x18200, line: 3}]}).length, 1,
    'sites outside the application flash or empty are dropped');
    assert.equal(calliopeLineSites({file: 'other.bas', sites: []}), null);
});
