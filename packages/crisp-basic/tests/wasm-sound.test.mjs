// SPDX-License-Identifier: BSD-3-Clause
// SOUND, ENVELOPE and ADVAL(-5..-8) in the restricted WASM backend. Node has
// no audio device, so these runs also prove the headless path: notes are
// timed and reported as events, and nothing errors for lack of output.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {createWasmSession, WASM_CAPABILITIES} from '../browser.mjs';

const moduleURL = new URL('../.build/wasm/crispbasic.mjs', import.meta.url);
const starter = new URL('../examples/electron-starter/', import.meta.url);

async function run(t, source, {input = '', timeoutMs = 30000, sound} = {}) {
    const events = [];
    const session = createWasmSession({moduleURL, timeoutMs, maxOutputBytes: 16 << 20, ...(sound !== undefined ? {sound} : {}),
        onEvent: event => { if (event.type === 'sound') events.push(event.sound); }});
    t.after(() => session.dispose());
    const result = await session.run(source, {input});
    return {result, events, notes: events.filter(event => event.action === 'note')};
}
const relative = notes => notes.map(note => Math.round(note.at - notes[0].at));
const shape = ({at, ...note}) => note; // eslint-disable-line no-unused-vars

test('the WASM profile advertises sound output', () => {
    assert.equal(WASM_CAPABILITIES.output.sound, true);
});

test('bugzap fires one bolt with its SOUND and quits cleanly without an audio device', async t => {
    const source = await readFile(new URL('bugzap.bas', starter), 'latin1');
    // Fire, press fire again while the bolt is in flight (no new sound), quit.
    const {result, events, notes} = await run(t, source, {input: '   q'});
    assert.equal(result.status, 'completed', JSON.stringify(result.error));
    assert.match(result.text, /Bugzap signed off\./);
    assert.deepEqual(events.map(shape), [
        {action: 'note', channel: 1, amplitude: -9, pitch: 176, duration: 2, hold: false, sync: 0},
        {action: 'off'}
    ]);
    assert.ok(notes[0].at >= 0 && notes[0].at < 30000);
});

test('SOUND queues four notes per channel and then waits like BBC BASIC', async t => {
    const {result, notes} = await run(t, `T%=TIME
FOR I%=1 TO 6:SOUND 1,-15,53+I%*4,10:NEXT
E%=TIME-T%
PRINT ADVAL(-6);",";ADVAL(-5);",";ADVAL(-7);",";ADVAL(-8)
PRINT E%>=95
END
`);
    assert.equal(result.status, 'completed', JSON.stringify(result.error));
    // The fifth and sixth SOUNDs each wait for a half-second note to finish.
    assert.equal(result.text, '         0,16,16,16\r\n        -1\r\n');
    assert.deepEqual(notes.map(note => note.pitch), [57, 61, 65, 69, 73, 77]);
    assert.deepEqual(relative(notes), [0, 500, 1000, 1500, 2000, 2500]);
});

test('ENVELOPE, synchronisation, flush, hold and SOUND OFF reach the event stream', async t => {
    const {result, events} = await run(t, `ENVELOPE 1,2,4,-4,0,2,2,0,63,-10,0,-63,126,100
SOUND &101,1,100,4
SOUND &102,-10,69,4
SOUND 3,-15,53,255
SOUND &13,-12,61,20
SOUND &1003,0,0,3
SOUND &2001,-15,1,1
PRINT ADVAL(-8)
SOUND OFF
PRINT ADVAL(-6)
END
`);
    assert.equal(result.status, 'completed', JSON.stringify(result.error));
    assert.equal(result.text, '         8\r\n        16\r\n');
    assert.deepEqual(events.map(shape), [
        {action: 'note', channel: 1, amplitude: 1, pitch: 100, duration: 4, hold: false, sync: 1,
            envelope: [2, 4, -4, 0, 2, 2, 0, 63, -10, 0, -63, 126, 100]},
        {action: 'note', channel: 2, amplitude: -10, pitch: 69, duration: 4, hold: false, sync: 1},
        {action: 'note', channel: 3, amplitude: -15, pitch: 53, duration: 255, hold: false, sync: 0},
        {action: 'flush', channel: 3},
        {action: 'note', channel: 3, amplitude: -12, pitch: 61, duration: 20, hold: false, sync: 0},
        {action: 'note', channel: 3, amplitude: 0, pitch: 0, duration: 3, hold: true, sync: 0},
        {action: 'off'}
    ]);
    assert.equal(events[0].at, events[1].at, 'synchronised notes start together');
    assert.equal(events[5].at - events[4].at, 1000);
});

test('a supplied player receives each record; a failing player never stops BASIC', async t => {
    const received = [];
    const player = {handle: record => received.push(record)};
    const {result, notes} = await run(t, 'SOUND 0,-15,4,1\nSOUND 2,-1,200,1\nPRINT "ok"\n', {sound: player});
    assert.equal(result.status, 'completed', JSON.stringify(result.error));
    assert.deepEqual(received, notes);
    assert.equal(received.length, 2);
    const failing = await run(t, 'SOUND 1,-15,53,1\nSOUND 1,-15,57,1\nPRINT "ok"\n',
        {sound: {handle() { throw new Error('no speaker'); }}});
    assert.equal(failing.result.status, 'completed', JSON.stringify(failing.result.error));
    assert.equal(failing.result.text, 'ok\r\n');
    assert.equal(failing.notes.length, 2);
});

test('SOUND waiting on a never-ending note is bounded by the session timeout', async t => {
    const {result, notes} = await run(t, 'FOR I%=1 TO 5:SOUND 1,-15,53,255:NEXT\nPRINT "unreachable"\n', {timeoutMs: 1500});
    assert.equal(result.status, 'timeout');
    assert.equal(notes.length, 1);
});

test('every Electron starter program runs without an unavailable-feature stop', async t => {
    const manifest = JSON.parse(await readFile(new URL('manifest.json', starter), 'utf8'));
    for (const program of manifest.programs) {
        await t.test(program.id, async t => {
            const source = await readFile(new URL(program.file, starter), 'latin1');
            const {result} = await run(t, source, {input: '5\r3\r1\r2\r  wasd\x88\x89\x8a\x8b123 nNyY\rqQ\x1b', timeoutMs: 6000});
            // Programs may finish, run out of scripted input, or keep animating.
            assert.ok(['completed', 'error', 'timeout'].includes(result.status), JSON.stringify(result));
            if (result.status === 'error') {
                assert.doesNotMatch(result.error.message, /not available|unavailable/i, JSON.stringify(result.error));
                assert.equal(result.error.code, 254, JSON.stringify(result.error));
            }
        });
    }
});
