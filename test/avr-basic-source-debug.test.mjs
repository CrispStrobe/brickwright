// SPDX-License-Identifier: BSD-3-Clause
// AVR board BASIC source debugging end to end: the compile service's lined
// avr-gcc build (-g over #line-marked C, through CrispBASIC's debugLines),
// its BASIC line sites, and source breakpoints and steps on avr8js through
// the controller and AVR machine the debug runner uses.
//
// Needs BW_TEST_AVR_BASIC=1 and an avr-gcc with 64-bit double (GCC 10 or
// newer; AVR_CC), plus avr-objdump (AVR_OBJDUMP).
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdir, mkdtemp, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import test from 'node:test';
import {packageSourceRoot} from './helpers/package-source.mjs';
import {avrCallLength, avrReturns} from '../overlay/scratch-gui/src/lib/bw-debug/avr-source-machine.js';

test('AVR call and return encodings', () => {
    assert.equal(avrCallLength(0x940e), 4, 'CALL');
    assert.equal(avrCallLength(0x940f), 4, 'CALL with k bit 16');
    assert.equal(avrCallLength(0xdffe), 2, 'RCALL');
    assert.equal(avrCallLength(0x9509), 2, 'ICALL');
    assert.equal(avrCallLength(0x9519), 2, 'EICALL');
    assert.equal(avrCallLength(0x940c), 0, 'JMP is not a call');
    assert.equal(avrCallLength(0xcffe), 0, 'RJMP is not a call');
    assert.ok(avrReturns(0x9508) && avrReturns(0x9518) && !avrReturns(0x9408));
});

test('the AVR board route returns line sites when asked; Code falls back for an older service', async t => {
    const {once} = await import('node:events');
    const {createPybadgeCompilerServer} = await import('../services/pybadge-crispbasic/server.mjs');
    const {buildAvrBasicFirmware} = await import('../overlay/scratch-gui/src/lib/bw-debug/avr-basic-firmware.js');
    const hex = ':020000000C945E\n:00000001FF\n';
    const origin = 'http://127.0.0.1:4197';
    const calls = [];
    const server = createPybadgeCompilerServer({origins: [origin], build: async () => Buffer.from('x'),
        buildAvr: async request => {
            calls.push([request.target, request.lines]);
            return request.lines ? {hex, lines: [{start: 0x10, end: 0x14, line: 1}]} : hex;
        }}).listen(0, '127.0.0.1');
    await once(server, 'listening');
    t.after(() => new Promise(done => server.close(done)));
    const base = `http://127.0.0.1:${server.address().port}/compile/avr`;
    const post = (url, body) => fetch(url, {method: 'POST', headers: {origin, 'content-type': 'application/json'},
        body: JSON.stringify(body)});
    assert.deepEqual(await (await post(`${base}/arduino-nano`, {contract: 1, source: 'PRINT 1', lines: true})).json(),
        {contract: 1, target: 'arduino-nano', hex, lines: {file: 'editor.bas', sites: [{start: 0x10, end: 0x14, line: 1}]}});
    assert.deepEqual(calls, [['arduino-nano', true]]);

    // Code's client, against the real route and against one that refuses `lines`.
    const signal = new AbortController().signal;
    const fetcher = (url, init) => fetch(url, {...init, headers: {...init.headers, origin}});
    const lined = await buildAvrBasicFirmware('PRINT 1', 'arduino-nano', signal, {lines: true, url: base, fetcher,
        available: () => true});
    assert.deepEqual(lined.lines, [{start: 0x10, end: 0x14, line: 1}]);
    assert.equal(lined.firmware.text, hex);
    const bodies = [];
    const old = async (url, {body}) => {
        bodies.push(JSON.parse(body));
        return bodies.length === 1 ? {ok: false, status: 400, json: async () => ({error: 'Expected contract 1.'})} :
            {ok: true, status: 200, json: async () => ({contract: 1, target: 'arduino-nano', hex})};
    };
    const fallback = await buildAvrBasicFirmware('PRINT 1', 'arduino-nano', signal, {lines: true, url: base,
        fetcher: old, available: () => true});
    assert.deepEqual(bodies.map(body => 'lines' in body), [true, false]);
    assert.equal(fallback.lines, null);
});

/** [__trampolines_start, __trampolines_end) from the ELF's symbol table. */
function trampolines (elf) {
    const table = execFileSync(process.env.AVR_OBJDUMP || 'avr-objdump', ['-t', elf], {encoding: 'utf8'});
    const at = name => Number.parseInt(new RegExp(`^([0-9a-f]+) .* ${name}$`, 'm').exec(table)?.[1], 16);
    const start = at('__trampolines_start');
    const end = at('__trampolines_end');
    return Number.isSafeInteger(start) && Number.isSafeInteger(end) ? {start, end} : null;
}

/** Every flashed byte as [address, value], skipping `range`. */
function flashOutside (hex, range) {
    const bytes = [];
    let upper = 0;
    for (const line of hex.split(/\r?\n/).filter(Boolean)) {
        const data = Buffer.from(line.slice(1), 'hex');
        const [count, high, low, type] = data;
        if (type === 2) upper = data.readUInt16BE(4) * 16;
        if (type === 4) upper = data.readUInt16BE(4) * 65536;
        if (type !== 0) continue;
        for (let i = 0; i < count; i++) {
            const address = upper + (high << 8 | low) + i;
            if (address < range.start || address >= range.end) bytes.push([address, data[4 + i]]);
        }
    }
    return bytes;
}

const skip = process.env.BW_TEST_AVR_BASIC === '1' ? false : 'requires BW_TEST_AVR_BASIC=1 and avr-gcc 10+ (AVR_CC)';

for (const device of ['arduino-nano', 'arduino-mega']) {
    test(`${device} BASIC stops before each PRINT and steps by statement, with an unchanged HEX`, {skip}, async t => {
        const {buildAvrFirmware} = await import('../services/pybadge-crispbasic/build.mjs');
        const {firmwareLineDebugInfo, sourceDigest} = await import('../overlay/scratch-gui/src/lib/code-debug-info.js');
        const {createSourceDebugController} =
            await import('../overlay/scratch-gui/src/lib/bw-debug/source-debug-controller.js');
        const {createAvrSourceMachine} = await import('../overlay/scratch-gui/src/lib/bw-debug/avr-source-machine.js');
        const {sketchBoardFor} = await import('../overlay/scratch-gui/src/lib/bw-debug/arduino-sketch.js');
        const BW_BOARD = packageSourceRoot('bw-board');
        const bw = await import(pathToFileURL(join(BW_BOARD, 'index.js')).href);
        (await import(pathToFileURL(join(BW_BOARD, 'register-all.js')).href)).registerAllDevices();

        const source = '10 FOR I = 1 TO 3\n20 PRINT I\n30 NEXT I\n40 END\n';
        const root = await mkdtemp(join(tmpdir(), `${device}-basic-debug-`));
        t.after(() => rm(root, {recursive: true, force: true}));
        await mkdir(join(root, 'plain'));
        await mkdir(join(root, 'lined'));
        const plain = await buildAvrFirmware({source, target: device, work: join(root, 'plain')});
        const {hex, lines} = await buildAvrFirmware({source, target: device, work: join(root, 'lined'), lines: true});
        if (!lines.length) {
            // The vendored CrispBASIC predates debugLines (CrispStrobe/crispbasic#130): the
            // option is ignored, the image is the plain one, and Code runs it without stops.
            assert.equal(hex, plain);
            t.skip('the vendored CrispBASIC has no debugLines build option yet (crispbasic#130)');
            return;
        }
        if (device === 'arduino-mega') {
            // Over 128 KiB, avr-gcc reaches far code through linker trampolines,
            // and -g changes the ORDER of those stubs. Every other byte (vectors,
            // code, data) is identical; the image Code runs is the lined one.
            const range = trampolines(join(root, 'lined', 'program.elf'));
            assert.ok(range && range.end - range.start <= 0x100, 'the trampoline table is found and small');
            assert.deepEqual(flashOutside(hex, range), flashOutside(plain, range),
                '-g and #line change no flashed byte outside the trampoline table');
        } else {
            assert.equal(hex, plain, '-g and #line change no flashed byte');
        }
        const info = firmwareLineDebugInfo(lines, {source: {id: 'basic-source:test', digest: sourceDigest(source)},
            imageText: hex, architecture: 'avr', producer: 'avr-gcc-dwarf'});
        assert.deepEqual(info.lines, [1, 2, 3, 4]);

        const board = new bw.BoardImpl();
        board.setNetlist([{id: 'u1', kind: 'mcu', terminals: ['gnd']}, {id: 'g1', kind: 'gnd', terminals: ['gnd']}],
            [{id: 'n1', terminals: [{part: 'u1', terminal: 'gnd'}, {part: 'g1', terminal: 'gnd'}]}]);
        board.setPower(true);
        const {kind, clockHz} = sketchBoardFor(device);
        const {target, adapter} = await bw.createDebugTarget(kind, {board, hex, symbols: null, clockHz});
        let serial = '';
        adapter.onSerial(byte => { serial += String.fromCharCode(byte); });
        const printed = () => serial.split('\n').map(line => line.trim()).filter(Boolean).join(',');
        const controller = createSourceDebugController({info, target,
            machine: createAvrSourceMachine(target, {pcBytes: kind === 'atmega2560' ? 3 : 2}),
            schedule: callback => setImmediate(callback)});
        const runToHalt = () => {
            target.run();
            for (let n = 0; n < 4000 && target.state() === 'running'; n++) target.runFor(2_000_000);
        };
        assert.equal(controller.setBreakpoints([2])[0].addresses.length, 1);
        const hits = [];
        for (let pass = 0; pass < 3; pass++) {
            runToHalt();
            hits.push([controller.location().line, printed()]);
        }
        assert.deepEqual(hits, [[2, ''], [2, '1'], [2, '1,2']]);
        controller.setBreakpoints([]);
        const steps = [];
        for (let k = 0; k < 2; k++) {
            controller.step('statement');
            const until = Date.now() + 30_000;
            while (controller.busy && Date.now() < until) await new Promise(done => setImmediate(done));
            assert.equal(controller.busy, false);
            steps.push(controller.location().line);
        }
        assert.deepEqual(steps, [3, 4]);
        assert.equal(printed(), '1,2,3');
    });
}
