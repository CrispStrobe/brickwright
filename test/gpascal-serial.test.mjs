// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {createGPascalSerial, gPascalSource} from '../overlay/scratch-gui/src/lib/bw-machines/gpascal.js';

const source = 'begin writeln(42) end.';
const prompt = '\n: ';
const banner = 'Running\n';
const completion = '\nRun finished - press a key ...';
const cancelled = new Error('Code run cancelled');

function monitor ({rejectByte, onRun = guest => guest.finish(), listDelay = 0} = {}) {
    let now = 0;
    let input = '';
    let mode = 'command';
    let listReady = Infinity;
    let listingFinishedAt;
    let steps = 0;
    let stepHook = () => {};
    const attempts = [];
    let sent = '';
    const events = [];
    const emit = text => {
        for (const character of text) serial.receive(character.charCodeAt(0));
    };
    const step = (ms = 8) => {
        if (++steps > 10000) throw new Error('test monitor exceeded its step budget');
        now += ms;
        if (now >= listReady) {
            events.push('listing complete');
            listingFinishedAt = now;
            listReady = Infinity;
            emit('1 begin end.\n' + prompt);
        }
        stepHook();
        serial.tick();
    };
    const sendByte = byte => {
        const character = String.fromCharCode(byte);
        attempts.push({character, now});
        if (rejectByte?.(character)) return false;
        sent += character;
        if (mode === 'load') {
            if (character === '\x1b') {
                mode = 'command';
                emit(prompt);
            }
        } else if (mode === 'finish') {
            mode = 'command';
            emit(prompt);
        } else if (mode === 'command') {
            if (character !== '\n') input += character;
            else {
                const command = input;
                input = '';
                events.push(command);
                switch (command) {
                case 'LIST ALL':
                    listReady = now + listDelay;
                    break;
                case 'DEL ALL':
                    emit('0 deleted.' + prompt);
                    break;
                case 'LOAD':
                    mode = 'load';
                    emit('Enter source, terminate with Esc\n');
                    break;
                case 'C':
                    emit('\nCompile finished: No errors.' + prompt);
                    break;
                case 'RU':
                    mode = 'running';
                    emit(banner);
                    onRun(guest);
                    break;
                default:
                    emit(prompt);
                }
            }
        }
        return true;
    };
    const serial = createGPascalSerial({sendByte, timeMs: () => now, atFinish: () => mode === 'finish', wait: step});
    const guest = {serial, step, emit, get sent () { return sent; }, get listingFinishedAt () { return listingFinishedAt; },
        attempts, events,
        beforeTick (hook) { stepHook = hook; },
        finish () { mode = 'finish'; emit(completion); }
    };
    emit(prompt);
    return guest;
}

function suspendedPort () {
    return createGPascalSerial({sendByte: assert.fail, timeMs: () => 0, atFinish: () => false,
        wait: () => new Promise(() => {})});
}

function resultBeforeNextTurn (promise) {
    return Promise.race([
        promise.then(() => null, error => error),
        new Promise(resolve => setImmediate(() => resolve('still pending')))
    ]);
}

test('G-Pascal source validation diagnoses non-text editor content', () => {
    assert.throws(() => gPascalSource(null), /Enter a G-Pascal program/);
});

test('a cancelled G-Pascal run does not validate stale editor source', async () => {
    await assert.rejects(monitor().serial.run(null, {signal: AbortSignal.abort(cancelled)}),
        error => error === cancelled);
});

test('an already cancelled G-Pascal run leaves pending console input intact', async () => {
    const guest = monitor();
    assert.ok(guest.serial.line('LIST ALL'));
    await assert.rejects(guest.serial.run(source, {signal: AbortSignal.abort(cancelled)}),
        error => error === cancelled);
    guest.step();
    assert.equal(guest.sent, 'L');
});

test('a G-Pascal run from a replaced document leaves pending console input intact', async () => {
    const guest = monitor();
    assert.ok(guest.serial.line('LIST ALL'));
    await assert.rejects(guest.serial.run(source, {isCurrent: () => false}), {name: 'AbortError'});
    guest.step();
    assert.equal(guest.sent, 'L');
});

test('G-Pascal waits for a queued Controller command before clearing the source', async () => {
    const guest = monitor();
    assert.ok(guest.serial.line('LIST ALL'));
    await guest.serial.run(source);
    assert.deepEqual(guest.events.slice(0, 3), ['LIST ALL', 'listing complete', 'DEL ALL']);
});

test('G-Pascal drains the rest of a partially sent Controller line before issuing DEL', async () => {
    const guest = monitor();
    guest.serial.line('LIST ALL');
    guest.step();
    assert.equal(guest.sent, 'L');
    await guest.serial.run(source);
    assert.match(guest.sent, /^LIST ALL\nDEL ALL\n/);
});

test('G-Pascal ignores an old monitor prompt while a manual command reply is pending', async () => {
    const guest = monitor({listDelay: 48});
    guest.serial.line('LIST ALL');
    for (let count = 0; count < 'LIST ALL\n'.length; count++) guest.step();
    await guest.serial.run(source);
    const firstDeleteByte = guest.attempts.find(({character}) => character === 'D');
    assert.ok(firstDeleteByte.now >= guest.listingFinishedAt);
});

test('G-Pascal retries exactly the refused compiler byte after the serial gap', async () => {
    let refused = false;
    const guest = monitor({rejectByte: char => {
        if (char !== 'E' || refused) return false;
        refused = true;
        return true;
    }});
    await guest.serial.run(source);
    assert.match(guest.sent, /^DEL ALL\nLOAD\n/);
    const [first, retry] = guest.attempts.filter(attempt => attempt.character === 'E');
    assert.ok(retry.now - first.now >= 7);
    assert.equal(guest.attempts[2].character, 'E');
});

test('G-Pascal retries refused manual input without dropping bytes or throwing from the frame', () => {
    let refused = false;
    const guest = monitor({rejectByte: () => { const first = !refused; refused = true; return first; }});
    guest.serial.line('LIST ALL');
    guest.step();
    guest.step(1);
    assert.equal(guest.attempts.length, 1);
    guest.step(6);
    assert.equal(guest.sent, 'L');
    assert.deepEqual(guest.attempts.map(({character}) => character), ['L', 'L']);
});

test('G-Pascal Stop interrupts a serial wait that never completes', async () => {
    const controller = new AbortController();
    const pending = suspendedPort().run(source, {signal: controller.signal});
    controller.abort(cancelled);
    assert.equal(await resultBeforeNextTurn(pending), cancelled);
});

test('G-Pascal reset interrupts a serial wait that never completes', async () => {
    const serial = suspendedPort();
    const pending = serial.run(source);
    serial.reset();
    assert.equal((await resultBeforeNextTurn(pending))?.name, 'AbortError');
});

test('G-Pascal honours an abort reported by a serial send that refuses the byte', async () => {
    const controller = new AbortController();
    const serial = createGPascalSerial({sendByte: () => { controller.abort(cancelled); return false; },
        timeMs: () => 0, atFinish: () => false, wait: () => new Promise(() => {})});
    for (const character of prompt) serial.receive(character.charCodeAt(0));
    assert.equal(await resultBeforeNextTurn(serial.run(source, {signal: controller.signal})), cancelled);
});

test('G-Pascal remembers its run banner after a burst exceeds the transcript window', async () => {
    const guest = monitor({onRun: running => {
        running.emit('X'.repeat(5000));
        running.finish();
    }});
    await guest.serial.run(source);
    assert.match(guest.sent, /RU\n $/);
});

test('G-Pascal does not leak queued program input into the completion acknowledgement', async () => {
    const guest = monitor({onRun: running => {
        running.beforeTick(() => {
            if (!running.serial.line('extra')) return;
            running.finish();
            running.beforeTick(() => {});
        });
    }});
    await guest.serial.run(source);
    assert.match(guest.sent, /RU\n $/);
});

test('G-Pascal rejects extra manual input at the resident completion prompt', async () => {
    let atFinish;
    const guest = monitor({onRun: running => {
        running.beforeTick(() => {
            if (!running.serial.line('queued')) return;
            running.finish();
            atFinish = running.serial.line('extra');
            running.beforeTick(() => {});
        });
    }});
    await guest.serial.run(source);
    assert.equal(atFinish, false);
});

test('stopping a G-Pascal program discards unread input belonging to that program', async () => {
    const controller = new AbortController();
    const guest = monitor({onRun: running => {
        running.beforeTick(() => {
            if (!running.serial.line('extra')) return;
            controller.abort(cancelled);
            running.beforeTick(() => {});
        });
    }});
    await assert.rejects(guest.serial.run(source, {signal: controller.signal}), error => error === cancelled);
    guest.step();
    assert.match(guest.sent, /RU\n$/);
});

test('G-Pascal console rejects non-text values without queuing a coerced command', () => {
    const {serial} = monitor();
    assert.equal(serial.line(null), false);
    assert.equal(serial.line(['LIST ALL']), false);
});

test('G-Pascal caps total unsent manual input at the resident source capacity', () => {
    const {serial} = monitor();
    assert.ok(serial.line('A'.repeat(8192)));
    assert.equal(serial.line('B'.repeat(8192)), false);
});

test('G-Pascal ignores invalid serial values without corrupting the current prompt', async () => {
    const guest = monitor();
    guest.serial.receive('A');
    guest.serial.receive(256);
    guest.serial.receive(-1);
    await guest.serial.run(source);
    assert.match(guest.sent, /RU\n $/);
});

test('a replaced G-Pascal document stops queued program input before the next frame', async () => {
    let current = true;
    const guest = monitor({onRun: running => {
        running.beforeTick(() => {
            if (!running.serial.line('extra')) return;
            current = false;
            running.beforeTick(() => {});
        });
    }});
    await assert.rejects(guest.serial.run(source, {isCurrent: () => current}), {name: 'AbortError'});
    assert.match(guest.sent, /RU\n$/);
});
