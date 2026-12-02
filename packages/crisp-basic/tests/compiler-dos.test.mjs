// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {compileSource} from '../src/compiler/index.mjs';
import {buildCompiledC} from '../src/compiler-targets.mjs';
import {packDosAckOut, validateDosMz} from '../src/compiler-mz.mjs';

function linkedFixture() {
    const bytes = Buffer.alloc(106);
    bytes.writeUInt16LE(0x202); bytes.writeUInt16LE(4, 6); bytes.writeUInt32LE(6, 12);
    for (const [index, address, size, offset, fileSize] of [[0, 0x100, 2, 100, 2], [1, 0x102, 2, 102, 2],
        [2, 0x104, 2, 104, 2], [3, 0x106, 32, 106, 0]]) {
        const at = 20 + index * 20;
        [address, size, offset, fileSize, 2].forEach((value, field) => bytes.writeUInt32LE(value, at + field * 4));
    }
    bytes.set([0xc3, 0x90, 42, 0, 19, 0], 100);
    return bytes;
}

test('DOS MZ preserves the real PSP and reserves the stack independently of file size', () => {
    const result = packDosAckOut(linkedFixture());
    assert.equal(result.bytes.subarray(32).toString('hex'), 'c3902a001300');
    assert.equal(result.resources.bssBytes, 32);
    for (const loadSegment of [0x1010, 0x4321, 0x9010]) {
        const cs = (loadSegment + result.bytes.readUInt16LE(22)) & 0xffff;
        const ss = (loadSegment + result.bytes.readUInt16LE(14)) & 0xffff;
        assert.equal(cs, loadSegment - 16);
        assert.equal(ss, cs);
        assert.equal(cs * 16 + result.bytes.readUInt16LE(20), loadSegment * 16);
        assert.ok(ss * 16 + result.bytes.readUInt16LE(16) >= loadSegment * 16 + result.bytes.length);
    }
});

test('DOS conversion refuses unresolved, overlapping, truncated and oversized ACK input', () => {
    for (const alter of [bytes => bytes.writeUInt16LE(4, 4), bytes => bytes.writeUInt16LE(1, 8),
        bytes => bytes.writeUInt32LE(0x100, 40), bytes => bytes.writeUInt32LE(999, 28),
        bytes => bytes.writeUInt32LE(0xf000, 84)]) {
        const bytes = linkedFixture(); alter(bytes);
        assert.throws(() => packDosAckOut(bytes));
    }
    assert.throws(() => packDosAckOut(linkedFixture().subarray(0, 103)));
});

test('DOS validation rejects bad MZ loader fields before publication', () => {
    const {bytes} = packDosAckOut(linkedFixture());
    for (const [offset, value] of [[2, 39], [4, 2], [6, 1], [8, 1], [10, 0], [14, 0], [16, 0x100], [20, 0], [22, 0], [26, 1]]) {
        const changed = Buffer.from(bytes); changed.writeUInt16LE(value, offset);
        assert.throws(() => validateDosMz(changed));
    }
});

const ack = process.env.ACK || 'ack', emulator = process.env.DOS_EMULATOR || 'emu2';
const available = spawnSync(ack, ['-V'], {timeout: 10000}).error?.code !== 'ENOENT' &&
    spawnSync(emulator, ['--help'], {timeout: 10000}).error?.code !== 'ENOENT';
const options = {skip: !available && process.env.CRISPBASIC_REQUIRE_DOS !== '1' && 'ACK C and an independent DOS CPU emulator are required'};

test('real direct 8086 MZ executes signed arithmetic, arrays, formatting and exact CRLF bytes', options, async t => {
    assert.equal(available, true, 'Set ACK and DOS_EMULATOR to the real C compiler and CPU emulator');
    const directory = await mkdtemp(path.join(os.tmpdir(), 'crispbasic-dos-'));
    t.after(() => rm(directory, {recursive: true, force: true}));
    const sourcePath = path.join(directory, 'program.c'), output = path.join(directory, 'program.exe');
    const source = 'DIM a%(5)\na%()=0\na%()=0,a%(0),a%(1)\nFOR i%=0 TO DIM(a%(),1)\na%(i%)=i%*i%\nNEXT\n' +
        's%=0\nFOR i%=0 TO 5\ns%+=\\\n\\a%(i%)\nNEXT\n' +
        'PRINT "CrispBASIC DOS"\nPRINT ;SUM a%();",";-17 DIV 5;",";-17 MOD 5\n' +
        'PRINT ;2147483647;",";-2147483648\nPRINT ;1<<30;",";-1>>>1\n' +
        'PRINT "FMT";SPC2;TAB(8);"x";TAB(2);"y";TAB(65,66);COUNT\nEND\n';
    await writeFile(sourcePath, compileSource(source, {target: 'msdos'}).c);
    const built = await buildCompiledC({sourcePath, target: 'msdos', output, cc: ack});
    assert.equal(built.status, 'built');
    assert.equal(built.artifacts[0].format, 'mz');
    validateDosMz(await readFile(output));
    const run = spawnSync(emulator, [output], {encoding: 'utf8', timeout: 30000});
    assert.equal(run.status, 0, run.stderr);
    assert.equal(run.stdout, 'CrispBASIC DOS\r\n55,-3,-2\r\n2.14748365E9,-2.14748365E9\r\n1.07374182E9,2.14748365E9\r\nFMT     x\r\n  y\x1fAB3\r\n');
});
