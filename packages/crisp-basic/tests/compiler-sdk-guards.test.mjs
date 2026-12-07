// SPDX-License-Identifier: BSD-3-Clause
// Execute BASIC through generated C and a recording SDK ABI. This validates the
// boundary before hardware calls; it is not a claim of firmware execution.
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtemp, rm, writeFile} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {compileSource} from '../src/compiler/index.mjs';
import {SDK_BOARDS} from '../src/compiler/sdk-platform.mjs';

const host = `
#include <stdio.h>
#include <stdlib.h>
extern int crispbasic_sdk_main(void);
static int modes, writes, reads, delays;
void crispbasic_sdk_init(void) {}
void crispbasic_sdk_putchar(unsigned char c) { putchar(c); }
int crispbasic_sdk_getchar(void) { return getchar(); }
void crispbasic_sdk_mode(int p,int m,int l) { (void)p;(void)m;(void)l;++modes; }
void crispbasic_sdk_write(int p,int l) { (void)p;(void)l;++writes; }
int crispbasic_sdk_read(int p) { (void)p;++reads;return 0; }
unsigned long crispbasic_sdk_millis(void) { return 0; }
void crispbasic_sdk_delay(unsigned long n) { (void)n;++delays; }
void crispbasic_sdk_exit(int status) {
    fprintf(stderr,"%d,%d,%d,%d\\n",modes,writes,reads,delays);exit(status);
}
int main(void) { return crispbasic_sdk_main(); }
`;

for (const [target, board] of Object.entries({...SDK_BOARDS, 'calliope-mini-v1': {inputPins: [0, 1, 2, 3], outputPins: [0, 1, 2, 3]}})) {
    test(`${target}: SDK failures retain console messages and reject invalid hardware operations`, async t => {
        const directory = await mkdtemp(path.join(os.tmpdir(), 'crispbasic-sdk-guards-'));
        t.after(() => rm(directory, {recursive: true, force: true}));
        const pin = board.outputPins[0];
        const reserved = Array.from({length: 64}, (_, i) => i).find(i => !board.inputPins.includes(i));
        const cases = [
            [`PROCpinMode(-1,"output")`, 'nonnegative integers', '0,0,0,0'],
            [`PROCpinMode(${Math.max(...board.inputPins) + 1},"output")`, 'unavailable or reserved', '0,0,0,0'],
            [`PROCpinMode(${reserved},"output")`, 'unavailable or reserved', '0,0,0,0'],
            [`PRINT FNdigitalRead(${reserved})`, 'unavailable or reserved', '0,0,0,0'],
            [`PROCpinMode(${pin},"invalid")`, 'invalid pin mode', '0,0,0,0'],
            [`PROCdigitalWrite(${pin},1)`, 'not configured as an output', '0,0,0,0'],
            [`PROCdigitalToggle(${pin})`, 'not configured as an output', '0,0,0,0'],
            [`PROCpinMode(${pin},"output")\nPROCdigitalWrite(${pin},2)`, 'digital level must be 0 or 1', '1,0,0,0'],
            ['PROCdelay(-1)', 'nonnegative integers', '0,0,0,0'],
            ['ERROR 42,"SDK deliberate failure"', 'error 42: SDK deliberate failure', '0,0,0,0'],
        ];
        if (target === 'esp32') {
            cases.push(['PROCpinMode(34,"output")', 'input-only', '0,0,0,0'],
                ['PROCpinMode(34,"input-pullup")', 'internal pull-up', '0,0,0,0']);
        }
        if (target === 'calliope-mini-v1') {
            for (const rawPin of [22, 24, 25])
                cases.push([`PROCpinMode(${rawPin},"output")`, 'unavailable or reserved', '0,0,0,0']);
        }
        if (target === 'esp8266') cases.push(['PROCpinMode(16,"input-pullup")', 'internal pull-up', '0,0,0,0']);
        const source = 'INPUT case%\n' + cases.map(([body], i) => `IF case%=${i} THEN\n${body}\nENDIF\n`).join('') + 'END\n';
        const c = path.join(directory, 'program.c'), h = path.join(directory, 'host.c'), executable = path.join(directory, 'program');
        await writeFile(c, compileSource(source, {target}).c);
        await writeFile(h, host);
        const build = spawnSync(process.env.CRISP_BASIC_C99_CC || 'gcc', ['-std=c99', '-O2', c, h, '-lm', '-o', executable], {encoding: 'utf8', timeout: 30000});
        assert.equal(build.status, 0, build.stderr);
        for (const [i, [, diagnostic, effects]] of cases.entries()) {
            const run = spawnSync(executable, [], {input: `${i}\n`, encoding: 'utf8', timeout: 3000});
            assert.equal(run.status, 1, `${target} case ${i}: ${run.stdout} ${run.stderr}`);
            assert.ok(run.stdout.includes(diagnostic), `${target} case ${i}: ${run.stdout}`);
            assert.equal(run.stderr, effects + '\n', `${target} case ${i} must not touch hardware after rejection`);
        }
    });
}
