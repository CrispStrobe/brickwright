#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {compileSource} from '../packages/crisp-basic/src/compiler/index.mjs';
import {runBoards} from './lib/makecode-run-boards.mjs';

const output = process.argv[2];
assert.ok(output, 'Pass a new directory for the qualification outputs');
const work = resolve(output);
await mkdir(work);
const fixture = fileURLToPath(new URL('./fixtures/calliope-basic/', import.meta.url));
const prefix = process.env.ARM_GNU_PREFIX || 'arm-none-eabi-';
const source = `FOR I% = 1 TO 3
PRINT "CALLIOPE "; I%
NEXT I%
START% = FNmillis
PROCdelay(50)
PRINT ;"Elapsed ms: "; FNmillis - START%
PRINT 4.25
INPUT LINE "Type a line";A$
PRINT "RECEIVED ";A$
END
`;

// Both experiments use the same serial/timing SDK ABI. This compilation is a
// probe of the Calliope firmware host, with no logical pin operations.
const listing = join(work, 'program.bas');
const generated = join(work, 'program.c');
const elf = join(work, 'program.elf');
const hexPath = join(work, 'program.hex');
await writeFile(listing, source);
await writeFile(generated, compileSource(source, {target: 'microbit-v2', filename: 'program.bas'}).c);
const toolchain = execFileSync(prefix + 'gcc', ['--version'], {encoding: 'utf8'}).split('\n')[0];
execFileSync(prefix + 'gcc', ['-mcpu=cortex-m0', '-mthumb', '-Os', '-ffunction-sections', '-fdata-sections', '-nostartfiles',
    '--specs=nano.specs', '--specs=nosys.specs', '-Wl,--gc-sections,-u,_printf_float', '-T', join(fixture, 'model.ld'),
    join(fixture, 'host.c'), generated, '-lm', '-o', elf], {stdio: ['ignore', 'ignore', 'pipe'], timeout: 60_000});
execFileSync(prefix + 'objcopy', ['-O', 'ihex', elf, hexPath], {timeout: 30_000});

const hex = await readFile(hexPath, 'utf8');
const {boards: [result]} = await runBoards({
    boards: [{name: 'BASIC', target: 'calliopemini', hex,
        serialInput: {fromMs: 100, bytes: new TextEncoder().encode('Calliope mini 1.x\r')}}],
    seconds: 0.2,
    sliceMs: 5,
    sharedAir: false
});
assert.equal(result.model, 'calliope-mini-v1');
assert.equal(result.fault, null);
const [first, second, third, timing, real, ...remaining] = result.serial.trim().split(/\r?\n/).map(line => line.trim());
assert.deepEqual([first, second, third, real, ...remaining], ['CALLIOPE 1', 'CALLIOPE 2', 'CALLIOPE 3', '4.25',
    'Type a line?', 'RECEIVED Calliope mini 1.x']);
assert.match(timing, /^Elapsed ms: \d+$/);
const delayMs = Number(timing.split(': ')[1]);
assert.ok(delayMs >= 45 && delayMs <= 60, `50 ms guest delay measured as ${delayMs} ms`);

const receipt = {
    toolchain, board: result.model, serial: result.serial, delayMs, fault: result.fault,
    hexSha256: createHash('sha256').update(hex).digest('hex')
};
await writeFile(join(work, 'qualification.json'), JSON.stringify(receipt, null, 2) + '\n');
console.log(JSON.stringify(receipt, null, 2));
