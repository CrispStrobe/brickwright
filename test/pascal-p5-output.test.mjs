// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {createP5OutputStream} from '../services/pascal-variants/p5/worker.mjs';

const header = 'P5 Pascal interpreter vs. 1.4\n\nAssembling/loading program\nRunning program\n\n';
const footer = '\nprogram complete\n';
const fault = '\n*** Runtime error [17]: ' + 'Value out of range'.padEnd(25) + '\n';

test('every byte split preserves literal P5 markers, NUL, high bytes and partial lines', () => {
    const guest = 'a' + footer + footer + '\x00\x80\xff' + fault + 'tail';
    const bytes = Buffer.from(header + guest + footer, 'latin1');
    for (let split = 0; split <= bytes.length; split++) {
        let seen = '';
        const stream = createP5OutputStream(text => { seen += text; });
        stream.write(bytes.subarray(0, split));
        stream.write(bytes.subarray(split));
        assert.ok(guest.startsWith(seen));
        stream.finish(guest);
        assert.equal(seen, guest, 'split ' + split);
    }
});

test('a real fault never reaches guest output and a plausible partial footer is released on mismatch', () => {
    let seen = '';
    const stream = createP5OutputStream(text => { seen += text; });
    for (const byte of Buffer.from(header + 'ready\nprogra', 'latin1')) stream.write(Uint8Array.of(byte));
    assert.equal(seen, 'ready');
    stream.write(Uint8Array.of(120));
    assert.equal(seen, 'ready\nprograx');
    for (const byte of Buffer.from(fault, 'latin1')) stream.write(Uint8Array.of(byte));
    assert.equal(seen, 'ready\nprograx');
    stream.finish('ready\nprograx');
    assert.equal(seen, 'ready\nprograx');
});

test('a user-written complete diagnostic line is released when ordinary output resumes', () => {
    let seen = '';
    const stream = createP5OutputStream(text => { seen += text; });
    stream.write(Buffer.from(header + fault, 'latin1'));
    assert.equal(seen, '');
    const tail = '\npc = ordinary user text\nready\n';
    for (const byte of Buffer.from(tail)) stream.write(Uint8Array.of(byte));
    assert.equal(seen, fault + tail.slice(0, -1));
});
