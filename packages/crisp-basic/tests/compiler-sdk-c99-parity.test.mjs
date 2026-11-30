// SPDX-License-Identifier: BSD-3-Clause
// Validate generated C and the SDK ABI with a separate, explicit device mock.
// These are host linkage/semantics checks, never claims of firmware execution.
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {existsSync} from 'node:fs';
import {mkdtemp, rm, writeFile} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {compileSource} from '../src/compiler/index.mjs';
import {SDK_BOARDS} from '../src/compiler/sdk-platform.mjs';
import {createNativeSession} from '../src/native-session.mjs';

const mock = `#include <stdio.h>
#include <stdlib.h>
#include <stdint.h>
extern int crispbasic_sdk_main(void);
static unsigned long now = 4294967292UL;
static unsigned char levels[256];
void crispbasic_sdk_init(void) {}
void crispbasic_sdk_putchar(unsigned char byte) { putchar(byte); }
int crispbasic_sdk_getchar(void) { return getchar(); }
void crispbasic_sdk_mode(int pin,int mode,int latch) { if(mode==1)levels[pin]=(unsigned char)latch; }
void crispbasic_sdk_write(int pin,int value) { levels[pin]=(unsigned char)value; }
int crispbasic_sdk_read(int pin) { return levels[pin]; }
unsigned long crispbasic_sdk_millis(void) { return now; }
void crispbasic_sdk_delay(unsigned long ms) { now+=ms; }
void crispbasic_sdk_exit(int status) { exit(status); }
int main(void) { return crispbasic_sdk_main(); }
`;

async function runAdapter(t, target, source, input = '') {
    const directory = await mkdtemp(path.join(os.tmpdir(), 'crispbasic-sdk-c99-'));
    t.after(() => rm(directory, {recursive: true, force: true}));
    const program = path.join(directory, 'program.c'), host = path.join(directory, 'host.c'), binary = path.join(directory, 'program');
    const compiled = compileSource(source, {target});
    await writeFile(program, compiled.c); await writeFile(host, mock);
    const build = spawnSync(process.env.CRISP_BASIC_C99_CC || 'gcc', ['-std=c99', '-O2', program, host, '-lm', '-o', binary], {encoding: 'utf8', timeout: 30000});
    assert.equal(build.status, 0, `${target}: ${build.stderr}`);
    const run = spawnSync(binary, [], {input: Buffer.from(input, 'latin1'), encoding: 'buffer', timeout: 10000});
    assert.equal(run.signal, null, `${target}: ${run.stderr}`);
    assert.equal(run.stderr.length, 0, `${target}: ${run.stderr}`);
    return run;
}

const source = `DATA 3,5,7
DIM a%(2)
FOR i%=0 TO 2
READ a%(i%)
NEXT
INPUT "value";n%
PRINT ;a%(0)+a%(1)+a%(2);":";FNfactorial(n%)
PRINT FNdecorate("£é")
@%=0
PRINT 1.25;":";2147483647;":";LEFT$("abcdef",3)
PRINT CHR$(0);CHR$(255)
VDU 17,3
END
DEF FNfactorial(n%)
IF n%<=1 THEN =1
=n%*FNfactorial(n%-1)
DEF FNdecorate(s$)
LOCAL t$
t$="["+s$+"]"
=t$
`;

test('every SDK adapter preserves the full C99 program stdout against real native BBC BASIC',
    {skip: !existsSync('.build/crispbasic-native') && 'native interpreter unavailable'}, async t => {
        const session = createNativeSession({timeoutMs: 10000});
        t.after(() => session.dispose());
        const reference = await session.run(source, {input: '6\n'});
        assert.equal(reference.status, 'completed', JSON.stringify(reference));
        for (const target of Object.keys(SDK_BOARDS)) {
            const run = await runAdapter(t, target, source, '6\n');
            assert.equal(run.status, 0, target);
            assert.deepEqual(run.stdout, Buffer.from(reference.output), target);
        }
    });

test('each SDK adapter retains pin latches and elapsed milliseconds across a wrapping device clock', async t => {
    for (const [target, board] of Object.entries(SDK_BOARDS)) {
        const pin = board.outputPins[0];
        const run = await runAdapter(t, target, `PROCpinMode(${pin},"output")\nPROCdigitalWrite(${pin},1)\nPROCdelay(5)\nPROCdigitalToggle(${pin})\nPROCpinMode(${pin},"input")\nPROCpinMode(${pin},"output")\nPRINT ;FNdigitalRead(${pin});":";FNmillis\nEND\n`);
        assert.equal(run.status, 0, target);
        assert.equal(run.stdout.toString('latin1'), '0:5\r\n', target);
    }
});

test('SDK input-only and serial pins fail before the mock hardware API sees a write', async t => {
    for (const [target, pin, expected] of [['esp32', 34, 'input-only'], ['esp32', 1, 'unavailable or reserved'], ['esp8266', 16, 'internal pull-up']]) {
        const mode = target === 'esp8266' ? 'input-pullup' : 'output';
        const run = await runAdapter(t, target, `PROCpinMode(${pin},"${mode}")\nEND\n`);
        assert.equal(run.status, 1, target);
        assert.ok(run.stdout.toString('latin1').includes(expected), run.stdout.toString('latin1'));
    }
});
