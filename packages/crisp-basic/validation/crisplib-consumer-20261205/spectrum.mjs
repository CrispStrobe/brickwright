// SPDX-License-Identifier: BSD-3-Clause
// Link the pinned SDK objects with the regular Spectrum builder and boot its ROM.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {buildCompiledC} from '../../src/compiler-targets.mjs';

const [sdkArg, boardArg, option] = process.argv.slice(2);
if (!sdkArg || !boardArg || (option && option !== '--sort') || process.argv.length > 5)
    throw new Error('Usage: node spectrum.mjs CRISPLIB_SDK BW_BOARD [--sort]');
const withSort = option === '--sort';
const sdkPin = withSort ? '08c26a51778de3a2a2a24c6f5822eb4b8474a530' : '942ab904cd0d10dc0ec537fba107e38b28bbd953';
const sdk = resolve(sdkArg), board = resolve(boardArg);
for (const [checkout, pin] of [[sdk, sdkPin],
    [board, 'b63701e58f47b949503a0779eb8453bab3262c91']]) {
    assert.equal(execFileSync('git', ['-C', checkout, 'rev-parse', 'HEAD'], {encoding: 'utf8'}).trim(), pin);
}
const {Z80Machine} = await import(pathToFileURL(join(board, 'src/z80-machine.js')));
const target = 'zx-spectrum-rom', cc = process.env.SDCC || 'sdcc';
const cli = fileURLToPath(new URL('../../bin/crispbasic.mjs', import.meta.url));
const work = await mkdtemp(join(tmpdir(), 'crispbasic-spectrum-sdk-'));
try {
    const source = join(work, 'lookup.bas'), generated = join(work, 'lookup.c'), output = join(work, 'lookup.bin');
    const caller = withSort ? `10 c%=65535:FOR i%=49 TO 57:c%=FNclcrc16(c%,i%):NEXT
20 DIM cldata%(3):cldata%()=32767,-3,-32768,-3
30 cln%=4:clfirst%=0:cllimit%=4:GOSUB 62000
40 PRINT ;c%;" ";clstatus%
50 PRINT ;cldata%(0);" ";cldata%(1);" ";cldata%(2);" ";cldata%(3)
60 clkey%=-3:GOSUB 64000:PRINT ;clindex%;clfound%;" ";
70 clkey%=20:GOSUB 64000:PRINT ;clindex%;clfound%
80 END
` : `10 c%=65535:FOR i%=49 TO 57:c%=FNclcrc16(c%,i%):NEXT
20 PRINT ;c%;" ";
30 DIM cldata%(3):cldata%(0)=-32768:cldata%(1)=-3:cldata%(2)=-3:cldata%(3)=32767
40 cln%=4:clkey%=-3:GOSUB 64000:PRINT ;clindex%;clfound%;" ";
50 clkey%=20:GOSUB 64000:PRINT ;clindex%;clfound%;" ";
60 PRINT ;FNclcrc16(65536,0);
70 END
`;
    const bindings = join(sdk, 'bindings/basic');
    const modules = withSort ? ['crc16', 'search', 'sort'] : ['crc16', 'search'];
    const routines = withSort ? ['sort', 'search'] : ['search'];
    const basic = [];
    for (const routine of routines) {
        for (const name of [routine + '.bas', routine + '-compiled.bas'])
            basic.push(await readFile(join(bindings, name), 'utf8'));
    }
    await writeFile(source, caller + basic.join(''));
    execFileSync(process.execPath, [cli, 'compile', source, '--target', target, '--emit-c',
        ...modules.map(name => '--allow-crisplib-' + name), '-o', generated]);
    const includes = ['-I' + sdk, '-I' + join(sdk, 'include')], objects = [];
    for (const module of modules) {
        const object = join(work, module + '.rel');
        execFileSync(cc, ['-mz80', '--std-c89', '--opt-code-size', ...includes, '-c',
            join(sdk, 'c/core', module + '.c'), '-o', object], {cwd: work});
        objects.push(object);
    }

    // buildCompiledC owns the ROM layout, reset, RAM and image checks. Its
    // documented cc override supplies just the external headers and objects.
    const wrapper = join(work, 'link-sdk.mjs');
    await writeFile(wrapper, `#!/usr/bin/env node
import {execFileSync} from 'node:child_process';
execFileSync(${JSON.stringify(cc)}, [...${JSON.stringify(includes)}, ...process.argv.slice(2),
    ...${JSON.stringify(objects)}], {stdio: 'inherit'});
`, {mode: 0o755});
    await buildCompiledC({sourcePath: generated, target, cc: wrapper, output, timeoutMs: 600000});

    // "123456789" has CRC 0x29b1. The first -3 is index 1; 20 inserts at
    // index 3. Seed 65536 is invalid even on a target with a 16-bit int.
    const expected = withSort ? ['10673 0', '-32768 -3 -3 32767', '11 30'] : ['10673 11 30 -1'];
    const glyphs = {
        ' ': '0000000000000000', '-': '0000007e00000000', '0': '3c666e7666663c00',
        '1': '1838181818187e00', '3': '3c66061c06663c00', '6': '1c30607c66663c00',
        '7': '7e06060c18181800', '2': '3c660c1830607e00', '8': '3c66663c66663c00'
    };
    const rom = await readFile(output);
    const machine = new Z80Machine({clockHz: 3500000,
        regions: [{kind: 'rom', start: 0, end: 0x3fff}], ula: true});
    machine.mem.fill(0xa5, 0x4000, 0x5b00);
    machine.load(rom, 0);
    machine.advanceToMs(3000);
    assert.ok(machine.cpu.halted, 'the guest must execute END');
    const bitmap = Buffer.alloc(6144);
    for (const [row, line] of expected.entries()) {
        for (const [column, character] of [...line].entries()) {
            assert.ok(glyphs[character], 'missing expected glyph for ' + character);
            Buffer.from(glyphs[character], 'hex').forEach((byte, scan) => {
                bitmap[row * 32 + column + scan * 256] = byte;
            });
        }
    }
    assert.deepEqual(Buffer.from(machine.mem.subarray(0x4000, 0x5800)), bitmap);
    assert.deepEqual(Buffer.from(machine.mem.subarray(0x5800, 0x5b00)), Buffer.alloc(768, 0x47));
    console.log(JSON.stringify({target, sdkPin, modules, output: expected.join('\n'), bytes: rom.length,
        sha256: createHash('sha256').update(rom).digest('hex')}));
} finally {
    await rm(work, {recursive: true, force: true});
}
