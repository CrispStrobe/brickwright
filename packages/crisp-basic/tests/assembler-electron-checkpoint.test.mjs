// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {createAssemblySession} from '../src/assembler/session.mjs';

async function session(t, source, options = {}) {
    const worker = await createAssemblySession(source, {machine: 'electron', live: true, ...options});
    t.after(() => worker.stop());
    return worker;
}

async function reopen(t, original, source, stop) {
    const {checkpoint} = await original.resume('checkpoint');
    assert.equal(typeof checkpoint, 'string');
    const copy = await session(t, source);
    const restored = await copy.resume('restore', {checkpoint: JSON.parse(JSON.stringify(checkpoint))});
    assert.deepEqual(restored, {...stop, reason: 'restored'});
    return copy;
}

test('restore at a nested input wait and after a patch, preserve the rewind floor and pending input', async t => {
    const source = `MODE 0:DIM code% 63:P%=code%
[OPT 2
INC &70:JSR &FFE0:STA &71
LDA #5
STA &3000:RTS
]
DIM x%(3):x%(2)=RND(20)
SOUND 1,-12,94,10:CALL code%:answer$=GET$:PRINT answer$`;
    const run = await session(t, source, {starterVisits: 27, keys: [-66]});
    const wait = await run.resume();
    assert.equal(wait.event.mode, 'key');
    assert.equal(wait.lastStep.after.pc, 0xffe0);
    assert.equal(wait.variables['S%'], 27);
    const again = await reopen(t, run, source, wait);
    const key = {input: 'AB', elapsedCs: 7, watches: [0x71]};
    assert.deepEqual(await again.resume('continue', key), await run.resume('continue', key));
    const edited = source.replace('LDA #5', 'LDA #128');
    const patch = await again.resume('patch', {source: edited});
    assert.equal(patch.reason, 'patch');
    const patched = await reopen(t, again, edited, patch);
    assert.equal((await patched.resume('back')).reason, 'rejected');
    const write = await patched.resume('continue', {watches: [0x3000]});
    assert.equal(write.electron.pixels[0], 7);
    assert.equal(write.memory[0x70], 1);
    const last = await reopen(t, patched, edited, write);
    assert.deepEqual(await last.resume('back'), await patched.resume('back'));
    const end = await last.resume();
    assert.equal(end.variables['answer$'], 'B');
    assert.deepEqual(end, await patched.resume());
});

test('reopen inside INPUT and after a timed wait, including a backtracked history branch', async t => {
    const src = 'INPUT LINE name$:WAIT 10:a%=GET:b%=TIME:PRINT name$';
    const worker = await session(t, src, {input: 'Ad'});
    const line = await worker.resume('continue', {input: 'x\x7f'});
    assert.equal(line.event.mode, 'line');
    const typing = await reopen(t, worker, src, line);
    await typing.resume('continue', {input: 'a\r'});
    const waiting = await typing.resume('continue', {input: 'K', elapsedCs: 4, keys: [-1]});
    assert.equal(waiting.event.remainingCs, 6);
    const copy = await reopen(t, typing, src, waiting);
    await copy.resume('basic', {elapsedCs: 6});
    const back = await copy.resume('back');
    const branch = await reopen(t, copy, src, back);
    const end = await branch.resume('continue', {input: 'Y', elapsedCs: 10});
    assert.equal(end.variables['name$'], 'Ada');
    assert.deepEqual(end, await copy.resume('continue', {input: 'Y', elapsedCs: 10}));
});

test('checkpoint refusal keeps the running machine intact and refuses wrong source, version or corrupted records', async t => {
    const src = 'a%=GET:PRINT a%';
    const run = await session(t, src);
    await assert.rejects(run.resume('checkpoint'), /Pause/);
    await run.resume();
    const {checkpoint} = await run.resume('checkpoint');
    await assert.rejects(run.resume('restore', {checkpoint}), /fresh live/);
    for (const [source, value] of [[src + ':END', checkpoint], [src, '{}'], [src, 'x'],
        [src, checkpoint.replace('"version":1', '"version":2')], [src, checkpoint.replace(/\[\[\d+,0,/, '[[2001,0,')],
        [src, checkpoint.replace(/"checksum":\d+/, '"checksum":-1')]]) {
        const fresh = await session(t, source);
        await assert.rejects(fresh.resume('restore', {checkpoint: value}), {code: 'checkpoint-invalid'});
    }
    assert.equal((await run.resume('continue', {input: 'A'})).variables['a%'], 65);
});

test('journal exhaustion refuses only the checkpoint, never stops the live session', async t => {
    const src = 'REPEAT:k%=GET:UNTIL k%=81';
    const worker = await session(t, src);
    // Exercise the event allowance with a tight CPU loop.
    const poll = await session(t, `DIM c% 31:P%=c%
[OPT 2
LDA #8:STA &FE05
.wait LDA &AFFF:AND #4:BEQ wait
RTS
]
CALL c%`);
    let stop;
    for (let n = 0; n < 126; n++) stop = await poll.resume();
    assert.equal(stop.canCheckpoint, false);
    assert.equal((await poll.resume('checkpoint')).reason, 'rejected');
    assert.equal((await poll.resume('continue', {keys: [-66]})).reason, 'end');
    assert.equal((await worker.resume('continue', {input: 'Q'})).canCheckpoint, false);
});

test('a live Starter port belongs to one worker and replays only with the matching input', async t => {
    const source = 'a%=!&FC00:!&FC00=a%:k%=GET:!&FC00=!&FC00+k%';
    const starterData = Int32Array.of(-7, 88);
    const worker = await session(t, source, {starterData});
    starterData.fill(0);
    const frame = await worker.resume();
    assert.equal(frame.reason, 'input');
    assert.deepEqual(frame.electron.starter.output, Int32Array.of(-7));
    frame.electron.starter.output[0] = 99;
    const {checkpoint} = await worker.resume('checkpoint');
    const wrong = await session(t, source, {starterData: Int32Array.of(-7, 89)});
    await assert.rejects(wrong.resume('restore', {checkpoint}), /diverged/);
    const copy = await session(t, source, {starterData: Int32Array.of(-7, 88)});
    assert.equal((await copy.resume('restore', {checkpoint})).reason, 'restored');
    const stop = await copy.resume('continue', {input: 'A'});
    assert.equal(stop.reason, 'end');
    assert.deepEqual(stop.electron.starter.output, Int32Array.of(-7, 153));
    assert.equal(stop.electron.starter.index, 2);
});

test('Starter transfers reject malformed, exhausted and oversized buffers', async t => {
    for (const starterData of [null, [0], new Uint32Array(2), new Int32Array(16385)])
        await assert.rejects(session(t, 'END', {starterData}), /Starter/);
    await assert.rejects(createAssemblySession('END', {machine: 'electron', starterData: Int32Array.of(1)}), /Starter/);
    const empty = await session(t, 'a%=!&FC00', {starterData: new Int32Array()});
    await assert.rejects(empty.resume(), /exhausted/);
    const full = await session(t, 'FOR i%=0 TO 16384:!&FC00=i%:NEXT', {starterData: new Int32Array()});
    await assert.rejects(async () => {
        let stop;
        do { stop = await full.resume(); } while (stop.reason === 'slice');
    }, /exceeds 16384/);
    const ordinary = await session(t, 'a%=!&FC00:!&FC00=2');
    assert.equal((await ordinary.resume()).electron.starter, undefined);
});
