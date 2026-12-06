// SPDX-License-Identifier: BSD-3-Clause
// Source debugging for C and CrispBASIC on the RV32 console: the RISC-V call
// and return encodings, line sites from a real GCC 8.3 line table (the
// binutils 2.32 spelling stc-compiler's bundle prints), source breakpoints
// and steps on bw-board's riscv32 target through the controller and machine
// the debug runner uses, the `lines` request of the compile contract, and
// (with a RISC-V GCC installed) the reference service's lined build.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import test from 'node:test';
import {packageSourceRoot} from './helpers/package-source.mjs';
import {createRiscvSourceMachine, riscvCallLength, riscvImageText, riscvReturns}
    from '../overlay/scratch-gui/src/lib/bw-debug/riscv-source-machine.js';
import {lineSitesFromDecodedLines} from '../overlay/scratch-gui/src/lib/dwarf-line-sites.js';

const FIXTURE = new URL('./fixtures/riscv-basic-gcc8/', import.meta.url);
const word = w => [w & 0xffff, w >>> 0];

test('RISC-V call and return encodings', () => {
    assert.equal(riscvCallLength(...word(0x0f0000ef)), 4, 'jal ra');
    assert.equal(riscvCallLength(...word(0x000002ef)), 4, 'jal t0');
    assert.equal(riscvCallLength(...word(0x0000006f)), 0, 'j (jal x0) is a jump');
    assert.equal(riscvCallLength(...word(0x000780e7)), 4, 'jalr ra, 0(a5)');
    assert.equal(riscvCallLength(...word(0x00078067)), 0, 'jr a5');
    assert.equal(riscvCallLength(0x3965, null), 2, 'c.jal');
    assert.equal(riscvCallLength(0x9782, null), 2, 'c.jalr a5');
    assert.equal(riscvCallLength(0x9002, null), 0, 'c.ebreak');
    assert.equal(riscvCallLength(0xbf25, null), 0, 'c.j');
    assert.ok(riscvReturns(...word(0x00008067)), 'ret');
    assert.ok(riscvReturns(...word(0x00028067)), 'jr t0');
    assert.ok(riscvReturns(0x8082, null), 'c.jr ra');
    assert.ok(!riscvReturns(0x8782, null), 'c.jr a5');
    assert.ok(!riscvReturns(...word(0x00078067)), 'jr a5');
});

const fixture = () => {
    const image = JSON.parse(readFileSync(new URL('image.json', FIXTURE), 'utf8'));
    image.segments = image.segments.map(({addr, bytes}) => ({addr, bytes: Uint8Array.from(Buffer.from(bytes, 'base64'))}));
    const sites = lineSitesFromDecodedLines(readFileSync(new URL('decodedline.txt', FIXTURE), 'utf8'),
        {file: 'editor.bas', segments: image.segments.map(({addr, bytes}) => ({addr, data: bytes}))});
    return {image, sites};
};

test('a GCC 8.3 line table gives one statement entry per BASIC line', () => {
    const {sites} = fixture();
    // GCC hoists line 2's first instructions out of the loop (0x16ce) and moves
    // its value formatting out of line (0x17c0): both locate the PC on line 2,
    // but each pass enters the statement at 0x16d6, the is_stmt row.
    assert.deepEqual(sites.map(({start, end, line, entry}) => [start.toString(16), end.toString(16), line, entry ?? true]), [
        ['161c', '1698', 1, true],
        ['16ce', '16d6', 2, false],
        ['16d6', '1712', 2, true],
        ['1712', '1728', 3, true],
        ['17c0', '17e4', 2, false],
        ['1988', '198c', 3, false],
        ['198c', '1994', 4, true]]);
});

test('RV32 BASIC stops before each PRINT and steps by statement on the riscv32 target', async () => {
    const {firmwareLineDebugInfo, sourceDigest} = await import('../overlay/scratch-gui/src/lib/code-debug-info.js');
    const {createSourceDebugController} = await import('../overlay/scratch-gui/src/lib/bw-debug/source-debug-controller.js');
    const BW_BOARD = packageSourceRoot('bw-board');
    const bw = await import(pathToFileURL(join(BW_BOARD, 'index.js')).href);
    const {image, sites} = fixture();
    const source = '10 FOR I = 1 TO 3\n20 PRINT I\n30 NEXT I\n40 END\n';
    const info = firmwareLineDebugInfo(sites, {source: {id: 'basic-source:test', digest: sourceDigest(source)},
        imageText: riscvImageText(image), architecture: 'riscv', imageFormat: 'riscv-image'});
    assert.deepEqual(info.lines, [1, 2, 3, 4]);

    const {target, adapter} = await bw.createDebugTarget('riscv32', {image, config: {ecallTraps: false}});
    let serial = '';
    adapter.onSerial(byte => { serial += String.fromCharCode(byte); });
    const printed = () => serial.split('\n').map(line => line.trim()).filter(Boolean).join(',');
    const controller = createSourceDebugController({info, target, machine: createRiscvSourceMachine(target),
        schedule: callback => setImmediate(callback)});
    const runToHalt = () => {
        // Until bw-board#851 is pinned, run() from a breakpoint re-hits it at once:
        // retire the instruction under it first, as Resume will then do itself.
        if (target.state() === 'halted') { target.step('insn', 1); target.runFor(10); }
        target.run();
        for (let n = 0; n < 4000 && target.state() === 'running'; n++) target.runFor(2_000_000);
    };
    assert.deepEqual(controller.setBreakpoints([2])[0].addresses, [0x16d6]);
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

test('the compile contract asks for lines only when told, and keeps only a well-formed table', async () => {
    const {compileRiscvC} = await import('../overlay/scratch-gui/src/lib/bw-debug/riscv-compile.js');
    const bodies = [];
    const reply = lines => async (url, {body}) => {
        bodies.push(JSON.parse(body));
        return {status: 200, json: async () => ({contract: 1, ok: true, lines,
            image: {entry: 0x1000, segments: [{addr: 0x1000, bytes: 'AQID'}]}})};
    };
    const plain = await compileRiscvC({source: 'int main(void){return 0;}', endpoint: 'http://x', fetchImpl: reply(undefined)});
    assert.equal(plain.lines, null);
    assert.equal('lines' in bodies[0], false);
    const table = {file: 'main.c', decodedLine: 'main.c  1  0x1000  x\n'};
    const lined = await compileRiscvC({source: 'int main(void){return 0;}', endpoint: 'http://x', lines: true,
        fetchImpl: reply(table)});
    assert.equal(bodies[1].lines, true);
    assert.deepEqual(lined.lines, table);
    const bad = await compileRiscvC({source: 'int main(void){return 0;}', endpoint: 'http://x', lines: true,
        fetchImpl: reply({file: 3})});
    assert.equal(bad.ok, true);
    assert.equal(bad.lines, null, 'a malformed table is no table, not a failure');
});

const riscvCc = process.env.RISCV_CC || 'riscv64-unknown-elf-gcc';
const haveRiscvCc = (() => {
    try { execFileSync(riscvCc, ['--version'], {stdio: 'ignore'}); return true; } catch { return false; }
})();
test('the reference service returns its line table without changing the image', {skip: haveRiscvCc ? false :
    'needs a RISC-V GCC (RISCV_CC, default riscv64-unknown-elf-gcc)'}, async () => {
    const {compile} = await import('../services/riscv-cc/server.mjs');
    const source = 'int printf(const char *, ...);\nint main(void) {\n    int total = 0;\n' +
        '    for (int i = 1; i <= 3; i++) total += i;\n    printf("%d\\n", total);\n    return 0;\n}\n';
    const plain = await compile(source);
    const lined = await compile(source, {lines: true});
    assert.equal(plain.ok && lined.ok, true, lined.reason);
    assert.deepEqual(lined.image, plain.image, '-g changes no loaded byte');
    assert.equal(lined.lines.file, 'prog.c');
    const sites = lineSitesFromDecodedLines(lined.lines.decodedLine, {file: 'prog.c'});
    assert.ok(sites.some(site => site.line === 5), 'the printf line has code');
    assert.equal((await compile(source, {lines: 'prog.c'})).code, 'bad-request');
});
