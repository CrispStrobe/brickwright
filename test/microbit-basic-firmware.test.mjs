// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {once} from 'node:events';
import test from 'node:test';
import {readMicrobitP0Output, validateMicrobitBasicHex} from '../overlay/scratch-gui/src/lib/bw-debug/microbit-basic-firmware.js';
import {readCalliopeOutputs, validateCalliopeBasicHex} from '../overlay/scratch-gui/src/lib/bw-debug/calliope-basic-firmware.js';
import {createPybadgeCompilerServer} from '../services/pybadge-crispbasic/server.mjs';

function record (address, type, data = []) {
    const bytes = [data.length, address >>> 8, address & 255, type, ...data];
    const checksum = -bytes.reduce((sum, octet) => sum + octet, 0) & 255;
    return ':' + Buffer.from([...bytes, checksum]).toString('hex');
}
const vector = record(0, 0, [0, 0, 2, 0x20, 9, 0, 0, 0]);
const code = record(8, 0, [0xfe, 0xe7]);
const end = record(0, 1);
const valid = [vector, code, record(0, 3, [0, 0, 0, 9]), end].join('\n');

test('the edge connector P0 indicator reads the V2 SDK pin from direction and output', () => {
    const bytes = new Uint8Array(24).subarray(4);
    const sim = {read_memory (address, length) {
        assert.equal(address, 0x50000504);
        assert.equal(length, 20);
        return bytes;
    }};
    bytes[0] = 4;
    bytes[16] = 1;
    assert.equal(readMicrobitP0Output(sim), null);
    bytes[16] = 4;
    assert.equal(readMicrobitP0Output(sim), true);
    bytes[0] = 1;
    assert.equal(readMicrobitP0Output(sim), false);
});

test('the HEX gate checks reset vectors, target bounds, checksums and EOF', () => {
    assert.equal(validateMicrobitBasicHex(valid), valid);
    for (const bad of [
        [vector, code],
        [vector, end],
        [vector, code, code, end],
        [vector, code, record(0, 4, [0, 8]), record(0, 0, [1]), end],
        [vector, code.slice(0, -2) + '00', end],
        [record(0, 0, [0, 0, 3, 0x20, 9, 0, 0, 0]), code, end],
        [vector, code, end, code]
    ]) assert.throws(() => validateMicrobitBasicHex(bad.join('\n')), /valid micro:bit V2 Intel HEX/);
});

test('Calliope accepts only nRF51 application HEX in its own flash and RAM ranges', () => {
    const upper = record(0, 4, [0, 1]);
    const calliopeVector = record(0x8000, 0, [0, 0x40, 0, 0x20, 9, 0x80, 1, 0]);
    const calliopeCode = record(0x8008, 0, [0xfe, 0xe7]);
    const hex = [upper, calliopeVector, calliopeCode, end].join('\n');
    assert.equal(validateCalliopeBasicHex(hex), hex);
    assert.throws(() => validateCalliopeBasicHex(valid), /valid Calliope mini/);
    assert.throws(() => validateMicrobitBasicHex(hex), /valid micro:bit V2/);
    assert.throws(() => validateCalliopeBasicHex([upper, calliopeVector, calliopeCode, record(0, 4, [0, 3]), record(0xc000, 0, [0]), end].join('\n')),
        /valid Calliope mini/);
});

test('Calliope maps the four logical ring pads to GPIO 0, 1, 2 and 22', () => {
    const bytes = new Uint8Array(24).subarray(4);
    const registers = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    registers.setUint32(0, (1 << 22) | 2, true);
    registers.setUint32(16, (1 << 22) | 5, true);
    const sim = {read_memory (address, length) {
        assert.equal(address, 0x50000504);
        assert.equal(length, 20);
        return bytes;
    }};
    assert.deepEqual(readCalliopeOutputs(sim), {p0: false, p1: null, p2: false, p3: true});
});

test('the compile service separates the opt-in micro:bit HEX from the PyBadge ELF', async t => {
    const origin = 'http://127.0.0.1:4197';
    const server = createPybadgeCompilerServer({origins: [origin],
        build: async () => Buffer.from('pybadge'),
        buildMicrobit: async ({source}) => {
            assert.equal(source, 'PRINT 42');
            return valid;
        }}).listen(0, '127.0.0.1');
    await once(server, 'listening');
    t.after(() => new Promise(resolve => server.close(resolve)));
    const request = (path, body = {contract: 1, source: 'PRINT 42'}) =>
        fetch(`http://127.0.0.1:${server.address().port}${path}`, {method: 'POST', headers: {
            origin, 'content-type': 'application/json'
        }, body: JSON.stringify(body)});
    assert.deepEqual(await (await request('/compile/microbit-v2')).json(), {contract: 1, target: 'microbit-v2', hex: valid});
    assert.deepEqual(await (await request('/compile')).json(), {contract: 1, elf: Buffer.from('pybadge').toString('base64')});
    assert.equal((await request('/compile/calliope')).status, 404);
    assert.equal((await request('/compile/microbit-v2', {source: 'PRINT 42', contract: 1, target: 'calliope'})).status, 400);
});
