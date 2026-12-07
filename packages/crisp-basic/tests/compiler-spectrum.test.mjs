// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import test from 'node:test';

const board = process.env.CRISPBASIC_SPECTRUM_BOARD;
const required = process.env.CRISPBASIC_REQUIRE_COMPACT_CROSS === '1';
const cli = fileURLToPath(new URL('../bin/crispbasic.mjs', import.meta.url));

test('Spectrum ROM boots, wraps and scrolls text through the Z80 and ULA', {
    skip: !required && !board && 'set CRISPBASIC_SPECTRUM_BOARD to the pinned bw-board checkout',
    timeout: 60000
}, async t => {
    assert.ok(board, 'CRISPBASIC_SPECTRUM_BOARD must name the pinned bw-board checkout');
    const {Z80Machine} = await import(pathToFileURL(path.resolve(board, 'src/z80-machine.js')));
    const work = await mkdtemp(path.join(tmpdir(), 'crispbasic-spectrum-'));
    t.after(() => rm(work, {recursive: true, force: true}));
    const input = path.join(work, 'scroll.bas'), image = path.join(work, 'scroll.bin');
    await writeFile(input, [
        '10 PRINT "discard"',
        '20 PRINT "' + ' '.repeat(31) + 'AB"',
        '30 FOR N%=1 TO 21', '40 PRINT', '50 NEXT', '60 PRINT ;7;', '70 END'
    ].join('\n') + '\n');
    const built = spawnSync(process.execPath, [cli, 'compile', input, '--target', 'zx-spectrum-rom',
        '--json', '-o', image], {encoding: 'utf8', timeout: 30000});
    assert.ifError(built.error);
    assert.equal(built.status, 0, built.stdout + built.stderr);
    const rom = await readFile(image);
    assert.equal(rom.length, 0x4000);

    // After a single scroll A is the last cell of the first row, B the first
    // of the next row, and the numeric result 7 the first of the bottom row.
    // These offsets are relative to $4000 in the Spectrum's interleaved bitmap.
    const bitmap = Buffer.alloc(6144);
    for (const [offset, rows] of [
        [31, [0x18, 0x3c, 0x66, 0x66, 0x7e, 0x66, 0x66, 0]],
        [32, [0x7c, 0x66, 0x66, 0x7c, 0x66, 0x66, 0x7c, 0]],
        [0x10e0, [0x7e, 0x06, 0x06, 0x0c, 0x18, 0x18, 0x18, 0]]
    ]) rows.forEach((byte, scan) => { bitmap[offset + 256 * scan] = byte; });

    for (const fill of [0, 0xa5]) {
        const machine = new Z80Machine({clockHz: 3500000,
            regions: [{kind: 'rom', start: 0, end: 0x3fff}], ula: true});
        machine.mem.fill(fill, 0x4000, 0x5b00);
        machine.load(rom, 0);
        machine.advanceToMs(2000);
        assert.ok(machine.cpu.halted, 'BASIC END must halt the Z80');
        assert.deepEqual(Buffer.from(machine.mem.subarray(0x4000, 0x5800)), bitmap);
        assert.deepEqual(Buffer.from(machine.mem.subarray(0x5800, 0x5b00)), Buffer.alloc(768, 0x47));
    }
    const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
    t.diagnostic(`ROM SHA-256 ${sha256(rom)}, final bitmap SHA-256 ${sha256(bitmap)}`);
});
