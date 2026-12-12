// SPDX-License-Identifier: BSD-3-Clause
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
import test from 'node:test';
import {createAssemblySession} from '../src/assembler/session.mjs';

const demo = await readFile(new URL('../examples/assembler/nmos6502/multiply.bas', import.meta.url), 'utf8');
async function open(t, source = demo, options) {
    const session = await createAssemblySession(source, options);
    t.after(() => session.stop());
    return session;
}
const values = state => state.text.trim().split(/\s+/).map(Number);

test('live source worker steps through USR, reports the real stack and resumes once', async t => {
    const session = await open(t);
    const atCall = await session.resume('continue', {lines: [22]});
    assert.equal(atCall.reason, 'breakpoint');
    assert.equal(atCall.event.line, 22);
    assert.equal(atCall.variables['X%'], 6);
    assert.equal(atCall.memory[0x2008], 7);
    assert.equal(atCall.instructions, 0);
    assert.deepEqual([...atCall.listing.find(row => row.pc === 0x2007).bytes], [0x69, 7]);
    atCall.memory[0x2008] = 255;
    const first = await session.resume('step');
    assert.equal(first.event.step.source.line, 8);
    assert.equal(first.lastStep.before.pc, 0x2000);
    assert.equal(first.lastStep.after.s, 0xfd);
    assert.deepEqual([...first.memory.slice(0x1fe, 0x200)], [0xff, 2]);
    assert.equal(first.memory[0x2008], 7);
    for (const sum of [7, 14]) {
        const step = await session.resume('continue', {addresses: [0x2007]});
        assert.equal(step.reason, 'address');
        assert.equal(step.lastStep.after.a, sum);
    }
    const store = await session.resume('continue', {watches: [0x201f]});
    assert.equal(store.reason, 'write');
    assert.equal(store.lastStep.source.line, 17);
    assert.equal(store.memory[0x201f], 42);
    assert.equal(store.cycles, 63);
    assert.equal(store.text, '');
    const next = await session.resume('basic');
    assert.equal(next.event.line, 23);
    assert.deepEqual(values(next), [42]);
    const end = await session.resume();
    assert.deepEqual(values(end), [42, 70, 0, 54, 90, 0]);
    assert.equal(end.memory[0x2008], 9);
    assert.equal(end.reason, 'end');
    await assert.rejects(session.resume(), /finished/);
});

test('worker runs edited source and reports changed code without a stale source line', async t => {
    const edited = await open(t, demo.replace('base%=7', 'base%=30'));
    assert.deepEqual(values(await edited.resume()), [180, 44, 0, 192, 64, 0]);
    const modified = await open(t, 'DIM c% 8\nP%=c%\n[OPT 2:LDA #1:RTS]\nc%?1=42\nPRINT USR(c%) AND 255');
    const paused = await modified.resume('continue', {addresses: [0x2000]});
    assert.equal(paused.lastStep.source, null);
    assert.equal(paused.listing[0].changed, true);
    assert.equal(paused.lastStep.after.a, 42);
    assert.deepEqual(values(await modified.resume()), [42]);
});

test('cancellation, errors, instruction and time limits all permit a clean restart', async t => {
    const loop = 'DIM c% 5\nP%=c%\n[OPT 2:JMP c%]\nCALL c%';
    const session = await open(t, loop);
    await assert.rejects(session.resume('step', {lines: [0]}), /line numbers/);
    await assert.rejects(session.resume('step', {addresses: [65536]}), /addresses/);
    const running = session.resume();
    await assert.rejects(session.resume(), /already running/);
    session.stop();
    await assert.rejects(running, {code: 'cancelled'});
    const bad = await open(t, '10 DIM c% 7\n20 [OPT 2:STZ &20]');
    await assert.rejects(bad.resume(), {code: 'ASM_MNEMONIC', line: 2, basicLine: 20});
    const limited = await open(t, loop, {maxInstructions: 5});
    await assert.rejects(limited.resume(), {code: 'LIMIT'});
    const timeout = await open(t, loop, {timeoutMs: 1, maxInstructions: 1000000});
    await assert.rejects(timeout.resume(), {code: 'timeout'});
    const fresh = await open(t, 'PRINT ?&2000');
    assert.deepEqual(values(await fresh.resume()), [0]);
});
