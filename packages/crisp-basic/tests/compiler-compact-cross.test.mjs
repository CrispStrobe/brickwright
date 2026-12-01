// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {closeSync, existsSync, openSync} from 'node:fs';
import {mkdir, mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import path from 'node:path';
import test, {after} from 'node:test';
import {parseCompilerSource} from '../src/compiler/index.mjs';
import {generateCompactC} from '../src/compiler/compact.mjs';
import {buildCompactC, resolveCompactCompilerTarget} from '../src/compiler-compact-targets.mjs';

const required = process.env.CRISPBASIC_REQUIRE_COMPACT_CROSS === '1';
const emulatorRoot = process.env.CRISPBASIC_COMPACT_EMULATORS;
const source = await readFile(new URL('fixtures/compact-cross.bas', import.meta.url), 'utf8');
const expected = Buffer.from('ARRAY 42,0\r\nQUERY 1,3,42\r\nARITH -12,-22,-85,-3,-2\r\nMUL -2.14540314E9,2.14540314E9\r\n7FFFFFFF\r\n80000000\r\nSHIFT -2\r\nLOOP 6\r\nFMT     x\r\n  y\x1fAB3\r\n');
const cases = [
    ['cpm8080', 'emulatecpm'], ['cpmz80', 'emulatecpm'],
    ['bbct', 'emulate6502', 'bbc'], ['bbctiny', 'emulate6502', 'bbc'],
    ['bbct6502', 'emulate6502', 'bbc'], ['eater6502', 'emulate6502', 'eater'],
    ['fuzix6303', 'emulate6303'], ['stc89c52rc', 'ucsim']
];
const receipts = [];
after(async () => {
    if (!process.env.CRISPBASIC_COMPACT_REPORT) return;
    const filename = path.resolve(process.env.CRISPBASIC_COMPACT_REPORT);
    await mkdir(path.dirname(filename), {recursive: true});
    await writeFile(filename, JSON.stringify({schemaVersion: 1,
        scope: 'Independent direct C89 cross builds and CPU plus console ABI execution',
        compiler: 'CrispBASIC', numericProfile: 'portable-integer',
        fixture: 'tests/fixtures/compact-cross.bas', expectedOutputHex: expected.toString('hex'),
        hardware: 'not-run', required, selected: cases.map(item => item[0]),
        counts: {selected: cases.length, executed: receipts.length,
            passed: receipts.filter(item => item.status === 'passed').length,
            failed: receipts.filter(item => item.status === 'failed').length},
        results: receipts}, null, 2) + '\n');
});

for (const [target, emulator, mode] of cases) {
    test(`direct compact ${target}: exact arithmetic, static arrays, bit shifts and console bytes`,
        {skip: !required && !emulatorRoot && 'set CRISPBASIC_COMPACT_EMULATORS to enable actual CPU execution'}, async t => {
            const receipt = {target, status: 'failed'};
            receipts.push(receipt);
            const parent = path.resolve('.build/compact-cross-tests');
            await mkdir(parent, {recursive: true});
            const work = await mkdtemp(path.join(parent, target + '-'));
            t.after(() => rm(work, {recursive: true, force: true}));
            try {
                const descriptor = resolveCompactCompilerTarget(target), cfile = path.join(work, 'program.c');
                await writeFile(cfile, generateCompactC({...parseCompilerSource(source,
                    {filename: 'compact-cross.bas'}), target}).c);
                const binary = path.join(work, 'program' + descriptor.extension);
                const built = await buildCompactC({sourcePath: cfile, target, output: binary});
                receipt.artifact = {...built.artifacts[0], path: path.basename(binary)};
                let stdout, run;
                if (emulator === 'ucsim') {
                    const uartFile = path.join(work, 'uart.txt');
                    // Node child stdin is a socket; uCsim treats queued socket input
                    // as a stop key. A regular command file selects its batch path.
                    const commandsFile = path.join(work, 'commands.txt');
                    await writeFile(commandsFile, 'step 3000000\nstate\nquit\n');
                    const input = openSync(commandsFile, 'r');
                    try {
                        run = spawnSync(process.env.CRISPBASIC_UCSIM51 || 'ucsim_51',
                            ['-b', '-t', 'C52', '-X', '11.0592M', '-S', 'out=' + uartFile,
                                '-c', '-', binary],
                            {stdio: [input, 'pipe', 'pipe'], encoding: 'utf8', timeout: 30000, maxBuffer: 1024 * 1024});
                    } finally { closeSync(input); }
                    assert.equal(run.error, undefined, String(run.error));
                    assert.equal(run.status, 0, run.stderr);
                    assert.equal(run.signal, null);
                    assert.match(run.stdout, /CPU state= OK/);
                    assert.match(run.stdout, /Inst= 3000000\b/);
                    stdout = await readFile(uartFile);
                    receipt.execution = {kind: 'uCsim C52 UART', clockHz: 11059200,
                        instructions: 3000000, guestExit: 'bare-metal-idle', hardware: 'not-run'};
                } else {
                    assert.ok(emulatorRoot, 'CRISPBASIC_COMPACT_EMULATORS is required');
                    const runner = path.resolve(emulatorRoot, emulator);
                    assert.ok(existsSync(runner), 'Missing CPU test harness: ' + runner);
                    run = spawnSync(runner, [...mode ? [mode] : [], binary],
                        {timeout: 30000, maxBuffer: 1024 * 1024});
                    assert.equal(run.error, undefined, String(run.error));
                    assert.equal(run.status, 0, String(run.stderr));
                    assert.equal(run.signal, null);
                    assert.equal(run.stderr.length, 0, String(run.stderr));
                    stdout = run.stdout;
                    receipt.execution = {kind: 'CPU plus minimal OS console ABI', emulator,
                        exitCode: run.status, hardware: 'not-run'};
                }
                assert.deepEqual(stdout, expected, target + ' changed exact console bytes');
                receipt.stdoutHex = stdout.toString('hex');
                receipt.status = 'passed';
            } catch (error) {
                receipt.error = error.message;
                throw error;
            }
        });
}
