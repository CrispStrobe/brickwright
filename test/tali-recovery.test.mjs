// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {libraryMedia, readTaliRecovery} from '../overlay/scratch-gui/src/lib/bw-machines/library-media.js';
import {sha256Hex} from '../overlay/scratch-gui/src/lib/bw-machines/activate.js';
import {parseTaliRecovery, runTaliRecovery} from '../overlay/scratch-gui/src/lib/bw-machines/tali-recovery.js';

test('Tali recovery reads the pinned worksheet and preserves command order and receipts', async t => {
    const item = libraryMedia.find(row => row.id === 'tali-forth-65c02');
    const text = '\\ comment\r\n\\ expect: Data stack underflow\r\n99 +\r\ndepth drop\n';
    const sha256 = await sha256Hex(new TextEncoder().encode(text));
    t.mock.method(globalThis, 'fetch', async url => {
        const ref = new URL(url);
        assert.equal(ref.hostname, 'raw.githubusercontent.com');
        assert.equal(ref.pathname,
            '/CrispStrobe/brickwright-media-lab/8bb4288034e4ceeb0a7ace60c368d0fc5ac9170c/projects/tali-forth-65c02/samples/recovery.fs');
        return new Response(text);
    });
    const parsed = await readTaliRecovery({...item, taliRecovery: {...item.taliRecovery, sha256}});
    assert.deepEqual(parsed, [
        {number: 3, line: '99 +', expected: 'Data stack underflow'},
        {number: 4, line: 'depth drop', expected: 'ok'}
    ]);
    await assert.rejects(readTaliRecovery(item), /sha256 mismatch/);
});

test('Tali recovery rejects unpaired receipts and out-of-range commands', () => {
    assert.throws(() => parseTaliRecovery('drop\n\\ expect: error'), /incomplete command/);
    assert.throws(() => parseTaliRecovery('\\ expect: a\n\\ expect: b\nbye'), /one receipt/);
    assert.throws(() => parseTaliRecovery('x'.repeat(80)), /79 printable/);
    assert.throws(() => parseTaliRecovery('Guten Tag, Grüße'), /ASCII/);
});

test('Tali recovery sends each line only after its own complete guest reply', async () => {
    const program = parseTaliRecovery('\\ expect: Data stack underflow\n99 +\nanchor drop');
    const serialOutput = ["Type 'bye' to exit", '99 + Data stack underflow', ''];
    const sent = [];
    let prompted = false;
    const runner = {
        state: () => ({phase: 'running', serialOutput}),
        sendSerial (bytes) {
            sent.push(bytes);
            if (sent.length === 1) {
                serialOutput[2] = '99 + Data stack underflow';
                setTimeout(() => {
                    prompted = true;
                    serialOutput.push('');
                }, 30);
            } else {
                assert.ok(prompted, 'old receipt and partial line must never release the next command');
                serialOutput[3] = 'anchor drop  ok';
                serialOutput.push('');
            }
            return true;
        }
    };
    assert.equal(await runTaliRecovery(runner, program, () => true), true);
    assert.deepEqual(sent, ['99 +\r', 'anchor drop\r']);
});

test('Tali recovery stops sending if the run loses ownership', async () => {
    const commands = parseTaliRecovery('depth drop\nbye');
    const sent = [];
    let current = true;
    const runner = {
        state: () => ({phase: 'running', serialOutput: ["Type 'bye' to exit", '']}),
        sendSerial (bytes) {
            sent.push(bytes);
            current = false;
        }
    };
    assert.equal(await runTaliRecovery(runner, commands, () => current), false);
    assert.deepEqual(sent, ['depth drop\r']);
});
