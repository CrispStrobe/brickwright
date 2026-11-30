// SPDX-License-Identifier: BSD-3-Clause
// Real static target executables, checked through the matching QEMU user CPU.
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {compileSource} from '../src/compiler/index.mjs';
import {buildCompiledC} from '../src/compiler-targets.mjs';
import {inspectCompiledElf} from '../src/compiler-freestanding-targets.mjs';

const targets = [
    ['lx386', 'i686-linux-gnu-gcc', 'qemu-i386'],
    ['lxthumb2', 'arm-linux-gnueabihf-gcc', 'qemu-arm'],
    ['lxppc', 'powerpc-linux-gnu-gcc', 'qemu-ppc'],
    ['lx68k', 'm68k-linux-gnu-gcc', 'qemu-m68k']
];
const required = process.env.CRISPBASIC_REQUIRE_LINUX_CROSS === '1';
const installed = command => spawnSync(command, ['--version'], {stdio: 'ignore'}).status === 0;
const source = `INPUT N
PRINT N*1.5
PRINT SQR(N)
PRINT 0.1+0.2
PRINT FNcalc(N)
PRINT -7 DIV 2
PRINT -7 MOD 2
PRINT -2147483648
DIM A%(2)
FOR I%=0 TO 2
A%(I%)=I%*11
NEXT
FOR I%=0 TO 2
PRINT A%(I%)
NEXT
A$="direct compiler"
PRINT MID$(A$,8,4)
END
DEF FNcalc(X)=SIN(X)+COS(X)
`;

async function temporary(callback) {
    const directory = await mkdtemp(path.join(os.tmpdir(), 'crispbasic-linux-cross-'));
    try { return await callback(directory); }
    finally { await rm(directory, {recursive: true, force: true}); }
}

async function build(directory, name, target, basic, cc) {
    const result = compileSource(basic, {target, numericProfile: 'binary64'});
    assert.equal(result.metadata.compiler, 'crispbasic-c99');
    assert.equal(result.metadata.independentImplementation, true);
    const sourcePath = path.join(directory, name + '.c');
    const output = path.join(directory, name + (target === 'native' ? '' : '.elf'));
    await writeFile(sourcePath, result.c);
    await buildCompiledC({sourcePath, output, target, cc});
    return output;
}

for (const [target, compiler, emulator] of targets) {
    const available = installed(compiler) && installed(emulator);
    test(`${target}: real C99 executable matches host output for input, math, strings and arrays`,
        {skip: !available && !required}, async () => temporary(async directory => {
            assert.ok(available, `${compiler} and ${emulator} are required`);
            const host = await build(directory, 'host', 'native', source);
            const reference = spawnSync(host, [], {input: '2\r', encoding: 'utf8', timeout: 30000});
            assert.equal(reference.status, 0, reference.stderr);
            const binary = await build(directory, target, target, source, compiler);
            const metadata = inspectCompiledElf(await readFile(binary), target);
            assert.ok(metadata.segments.some(segment => segment.flags & 1));
            const actual = spawnSync(emulator, [binary], {input: '2\r', encoding: 'utf8', timeout: 30000});
            assert.equal(actual.signal, null, actual.stderr);
            assert.equal(actual.status, 0, actual.stderr);
            assert.equal(actual.stdout, reference.stdout);
        }));

    test(`${target}: guest runtime errors produce nonzero process status`,
        {skip: !available && !required}, async () => temporary(async directory => {
            assert.ok(available, `${compiler} and ${emulator} are required`);
            const binary = await build(directory, target, target, 'DIM A(1)\nPRINT A(2)\nEND', compiler);
            const actual = spawnSync(emulator, [binary], {encoding: 'utf8', timeout: 30000});
            assert.equal(actual.signal, null, actual.stderr);
            assert.notEqual(actual.status, 0);
            assert.match(actual.stderr, /array.*(bound|range|subscript)/i);
        }));
}
