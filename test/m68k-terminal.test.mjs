// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {createM68kTerminal, m68kSerialDemo} from '../overlay/scratch-gui/src/lib/bw-machines/m68k-terminal.js';

async function fixture(t) {
    let worker;
    const setGlobal = (name, value) => {
        if (name in globalThis) t.mock.property(globalThis, name, value);
        else {
            globalThis[name] = value;
            t.after(() => { delete globalThis[name]; });
        }
    };
    setGlobal('document', {baseURI: 'https://brickwright.example/'});
    setGlobal('Worker', class {
        constructor () { worker = this; }
        input = [];
        stopped = 0;
        postMessage (message, transfer) {
            if (this.failure) throw this.failure;
            if (message.type === 'boot') queueMicrotask(() => this.emit('ready'));
            if (message.type === 'input') {
                const copied = structuredClone(message, {transfer});
                assert.equal(message.bytes.byteLength, 0);
                this.input.push([...copied.bytes]);
            }
        }
        emit (type, fields) { this.onmessage({data: {type, ...fields}}); }
        terminate () { this.stopped++; }
    });
    const session = await createM68kTerminal(m68kSerialDemo());
    t.after(() => session.dispose());
    return {worker, session};
}

test('68000 console rejects invalid input and sends valid bytes without exceeding the worker queue', async t => {
    const {worker, session} = await fixture(t);
    for (const malformed of [undefined, 'abc', [0x41, -1], [0.5], [256], Array(2)]) {
        assert.equal(session.raw.send(malformed), false);
    }
    assert.equal(session.raw.send([]), true);
    assert.deepEqual(worker.input, []);
    assert.equal(session.raw.send(Uint8Array.from({length: 1023}, () => 0x41)), true);
    assert.equal(session.raw.send([0x42, 0x43]), false);
    worker.emit('drained', {count: 1023});
    assert.equal(session.raw.send([0x42, 0x43]), true);
    assert.deepEqual(worker.input[1], [0x42, 0x43]);
});

test('68000 console reports a broken worker input once and refuses subsequent sends', async t => {
    const {worker, session} = await fixture(t);
    const messages = [];
    session.raw.subscribe(data => messages.push(Buffer.from(data).toString()));
    worker.failure = new Error('serial worker stopped accepting messages');
    assert.equal(session.raw.send([0x41]), false);
    worker.onerror({message: 'duplicate worker error'});
    assert.equal(session.raw.send([0x42]), false);
    assert.equal(session.reset(), false);
    assert.equal(worker.stopped, 1);
    assert.deepEqual(messages, ['\r\nserial worker stopped accepting messages\r\n']);
});

test('late 68000 worker errors after a user stop do not print into the retired console', async t => {
    const {worker, session} = await fixture(t);
    const messages = [];
    session.raw.subscribe(data => messages.push(Buffer.from(data).toString()));
    session.dispose();
    worker.onerror({message: 'late worker error'});
    worker.onmessageerror();
    worker.emit('serial', {bytes: [0x41]});
    assert.equal(worker.stopped, 1);
    assert.deepEqual(messages, []);
});
