// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {createAssemblySession} from '../src/assembler/session.mjs';
import {electronKey} from '../src/assembler/electron-keys.mjs';
import {measureLive} from '../qualification/assembler-electron/compare.mjs';
import rows from '../qualification/assembler-electron/elkjs.json' with {type: 'json'};

async function live(t, source, options = {}) {
    const session = await createAssemblySession(source, {machine: 'electron', live: true, ...options});
    t.after(() => session.stop());
    return (request = {}, command = 'continue') => session.resume(command, request);
}

test('GET, GET$, INKEY, INKEY$ and INPUT wait on one live keyboard and clock', async t => {
    const run = await live(t, 'a%=GET:b$=GET$:c%=INKEY(5):d$=INKEY$(10):e%=INKEY(0):INPUT LINE f$:g%=TIME');
    assert.equal((await run()).event.mode, 'key');
    assert.equal((await run({input: 'Z'})).variables['a%'], 90);
    assert.equal((await run({input: 'y'})).event.remainingCs, 5);
    assert.equal((await run({elapsedCs: 3})).event.remainingCs, 2);
    const timeout = await run({elapsedCs: 2});
    assert.equal(timeout.variables['c%'], -1);
    assert.equal(timeout.electron.cycles, 100000);
    assert.equal((await run({elapsedCs: 1, input: 'xAB'})).event.mode, 'line');
    const end = await run({input: '\x7fda\n'});
    assert.equal(end.reason, 'end');
    assert.deepEqual(end.variables, {'a%': 90, 'b$': 'y', 'c%': -1, 'd$': 'x', 'e%': 65, 'f$': 'da', 'g%': 6});
});

test('the CPU waits inside nested OSRDCH and OSBYTE without consuming a return or replaying the prefix', async t => {
    const run = await live(t, `DIM code% 63:P%=code%
[OPT 2
INC &70:JSR &FFE0:STA &71
LDA #129:LDX #4:LDY #0:JSR &FFF4
STY &72
LDX #190:LDY #255:LDA #129:JSR &FFF4
STX &73
RTS
]
CALL code%:s%=INKEY(-1):a%=INKEY(-66)`);
    const stop = await run();
    assert.equal(stop.event.mode, 'key');
    assert.equal(stop.lastStep.after.pc, 0xffe0);
    assert.equal(stop.lastStep.after.s, 0xfb);
    const after = await run({input: 'X', keys: [-66], elapsedCs: 20});
    assert.equal(after.memory[0x71], 88);
    assert.equal(after.event.remainingCs, 4);
    const wait = await run({elapsedCs: 3, keys: []});
    assert.equal(wait.event.remainingCs, 1);
    const result = await run({elapsedCs: 1, keys: [-66, -1]});
    assert.deepEqual([...result.memory.slice(0x70, 0x74)], [1, 88, 255, 255]);
    assert.deepEqual([result.variables['s%'], result.variables['a%']], [-1, -1]);
    assert.equal(result.screen.calls, 3);
    assert.equal(result.lastStep.after.s, 255);
});

test('OSWORD waits for Return and echoes line editing once', async t => {
    const run = await live(t, await readFile(new URL('../examples/assembler/nmos6502/line.bas', import.meta.url), 'utf8'));
    assert.equal((await run()).event.mode, 'line');
    const wait = await run({input: 'Ax'});
    assert.equal(wait.screen.calls, 0);
    const end = await run({input: '\x7fda\r'});
    assert.match(end.text, /^Name\? Ax\x7fda\n\rHello, Ada/);
    assert.equal(end.memory[0x70], 3);
    assert.equal(end.screen.calls, 1);
});

test('a spinning machine-code loop sees a two-key chord on the next slice, then releases it', async t => {
    const run = await live(t, `DIM code% 31:P%=code%
[OPT 2
LDA #8:STA &FE05
.loop LDA &AFFF:AND #4:BEQ loop
LDA &9FFF:STA &72
RTS
]
CALL code%:s%=INKEY(-1)`);
    const first = await run();
    assert.equal(first.reason, 'slice');
    // Cross the original 100,000-instruction call limit. No RAM reset,
    // repeated JSR, or forced return to BASIC is allowed between slices.
    for (let n = 0; n < 50; n++) assert.equal((await run()).reason, 'slice');
    const second = await run({keys: [-1,-66], watches: [0x72]});
    assert.ok(second.instructions > 100000);
    assert.equal(second.reason, 'write');
    assert.equal(second.memory[0x72], 8);
    assert.equal((await run({keys: []})).variables['s%'], 0);
});

test('reverse a watched store including timing, pixels, variables, sound and CPU, then resume deterministically', async t => {
    const src = `MODE 0:DIM c% 31:P%=c%
[OPT 2
LDA #&AA
STA &3000
LDA #1
STA &3001
RTS
]
k$=GET$:SOUND 1,-10,100,2:CALL c%:PRINT k$`;
    const run = await live(t, src);
    await run();
    const stop = await run({input: 'M', elapsedCs: 11, watches: [0x3000]});
    const before = await run({}, 'back');
    assert.equal(before.lastStep.text, 'LDA #$AA');
    assert.equal(before.memory[0x3000], 0);
    assert.equal(before.electron.heat[0], 0);
    assert.equal(before.electron.pixels[0], 0);
    const again = await run({watches: [0x3000]});
    assert.deepEqual(again, stop);
    const edit = src.replace('LDA #1', 'LDA #9');
    for (const bad of [edit.replace('MODE 0','MODE 1'), edit.replace('LDA #&AA','LDA #300'),
        edit.replace('RTS','NOP'), edit + '\nEND']) {
        const rejected = await run({source: bad}, 'patch');
        assert.equal(rejected.reason, 'rejected');
        assert.deepEqual(rejected.memory, stop.memory);
    }
    const accepted = await run({source: edit}, 'patch');
    assert.equal(accepted.canBack, false);
    assert.equal((await run({}, 'back')).reason, 'rejected');
    assert.equal((await run({}, 'step')).lastStep.after.a, 9);
    assert.equal((await run({}, 'step')).memory[0x3001], 9);
    const previous = await run({}, 'back');
    assert.equal(previous.memory[0x3001], 0);
    assert.equal(previous.lastStep.source.bytes[1], 9);
    assert.equal((await run()).text.endsWith('M\r\n'), true);
});

test('a multi-line patch refuses stale bytes atomically and accepted edits survive later assembly passes', async t => {
    const src = `DIM c% 31:FOR i%=1 TO 2:P%=c%
[OPT 2
LDA #10
ADC #1
RTS
]
k%=GET:?&72=USR(c%) AND 255:NEXT`;
    const run = await live(t, src);
    const initial = await run();
    assert.equal(initial.reason, 'input');
    const edit = src.replace('#10','#20').replace('#1','#3');
    assert.equal((await run({source: edit}, 'patch')).reason, 'patch');
    assert.equal((await run({input: 'a'})).memory[0x72], 23);
    assert.equal((await run({input: 'b'})).memory[0x72], 23);
    const stale = await live(t, src.replace('k%=GET', 'c%?3=77:k%=GET'));
    const original = await stale();
    const rejected = await stale({source: edit.replace('k%=GET', 'c%?3=77:k%=GET')}, 'patch');
    assert.equal(rejected.reason, 'rejected');
    assert.deepEqual(rejected.memory, original.memory);
});

test('WAIT does not consume a queued key, and the flashing phase changes the palette only', async t => {
    const run = await live(t, 'MODE 0:COLOUR 1,9:?&3000=128:WAIT 100:a%=GET');
    const one = await run();
    assert.equal(one.electron.pixels[0], 1);
    const two = await run({input: 'c', elapsedCs: 50});
    assert.equal(two.event.mode, 'wait');
    assert.equal(two.electron.pixels[0], 6);
    assert.equal(two.memory[0x3000], one.memory[0x3000]);
    const end = await run({elapsedCs: 50});
    assert.equal(end.electron.pixels[0], 1);
    assert.equal(end.variables['a%'], 99);
});

test('live mode has bounded buffers and preserves explicit limits and profile checks', async t => {
    await assert.rejects(createAssemblySession('END', {live: true}), /Electron/);
    const run = await live(t, 'a%=GET');
    await assert.rejects(run({input: '♩'}), /input/);
    await assert.rejects(run({elapsedCs: -1}), /elapsed/);
    assert.equal((await run({input: 'a'})).variables['a%'], 97);
    const short = await live(t, 'REPEAT:UNTIL FALSE', {maxStatements: 5});
    await assert.rejects(short(), {code: 'asm-statement-limit'});
    const print = await live(t, 'FOR i%=1 TO 301:PRINT STRING$(230,"x");:NEXT:k%=GET');
    assert.equal((await print()).text.length, 65536);
});

test('physical switch and typed character are independent', () => {
    assert.deepEqual(electronKey({key: 'A', code: 'KeyA'}), {code: -66, input: 'A'});
    assert.deepEqual(electronKey({key: 'Shift'}), {code: -1, input: ''});
    assert.deepEqual(electronKey({key: 'Enter'}), {code: -74, input: '\r'});
    assert.deepEqual(electronKey({key: 'ArrowLeft'}), {code: -26, input: '\x88'});
    assert.deepEqual(electronKey({key: '!', code: 'Digit1'}), {code: -49, input: '!'});
    assert.equal(electronKey({key: 'A', metaKey: true}), null);
});

test('live RAM timing matches sampled ElkJS bus counts and timer acknowledgement in all seven modes', () => {
    for (const reference of rows) assert.deepEqual(measureLive(reference.mode), reference);
});
