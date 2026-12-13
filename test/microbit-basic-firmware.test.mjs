// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {once} from 'node:events';
import test from 'node:test';
import {basicFirmwareLineSites, buildMicrobitBasicFirmware, readMicrobitP0Output, validateMicrobitBasicHex}
    from '../overlay/scratch-gui/src/lib/bw-debug/microbit-basic-firmware.js';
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

test('the micro:bit route returns BASIC line sites only when asked, and only there', async t => {
    const origin = 'http://127.0.0.1:4197';
    const calls = [];
    const server = createPybadgeCompilerServer({origins: [origin],
        build: async () => Buffer.from('pybadge'),
        buildMicrobit: async request => {
            calls.push(request.lines);
            return request.lines ? {hex: valid, lines: [{start: 8, end: 10, line: 1}]} : valid;
        }}).listen(0, '127.0.0.1');
    await once(server, 'listening');
    t.after(() => new Promise(resolve => server.close(resolve)));
    const request = (path, body) => fetch(`http://127.0.0.1:${server.address().port}${path}`, {method: 'POST',
        headers: {origin, 'content-type': 'application/json'}, body: JSON.stringify(body)});
    assert.deepEqual(await (await request('/compile/microbit-v2', {contract: 1, source: 'PRINT 1', lines: true})).json(),
        {contract: 1, target: 'microbit-v2', hex: valid, lines: {file: 'editor.bas', sites: [{start: 8, end: 10, line: 1}]}});
    assert.equal((await request('/compile/microbit-v2', {contract: 1, source: 'PRINT 1', lines: false})).status, 400);
    assert.equal((await request('/compile', {contract: 1, source: 'PRINT 1', lines: true})).status, 400,
        'the PyBadge route takes no lines option');
    assert.deepEqual(calls, [true]);
});

test('Code asks the micro:bit service for lines and falls back when an older service refuses them', async () => {
    const bodies = [];
    const reply = (status, body) => ({ok: status < 300, status, json: async () => body});
    const old = async (url, {body}) => {
        bodies.push(JSON.parse(body));
        return bodies.length === 1 ? reply(400, {error: 'Expected non-empty CrispBASIC source and contract 1.'}) :
            reply(200, {contract: 1, target: 'microbit-v2', hex: valid});
    };
    const built = await buildMicrobitBasicFirmware('PRINT 1', new AbortController().signal,
        {lines: true, url: 'http://x/c', fetcher: old});
    assert.deepEqual(bodies.map(body => 'lines' in body), [true, false]);
    assert.deepEqual(built, {hex: valid, lines: null});
    const current = async () => reply(200, {contract: 1, target: 'microbit-v2', hex: valid,
        lines: {file: 'editor.bas', sites: [{start: 8, end: 10, line: 1}, {start: 0x90000, end: 0x90002, line: 2}]}});
    assert.deepEqual((await buildMicrobitBasicFirmware('PRINT 1', new AbortController().signal,
        {lines: true, url: 'http://x/c', fetcher: current})).lines, [{start: 8, end: 10, line: 1}],
    'a site outside the 512 KiB application flash is dropped');
    assert.equal(basicFirmwareLineSites({file: 'x.bas', sites: [{start: 8, end: 10, line: 1}]},
        {flashStart: 0, flashEnd: 0x80000}), null);
});

test('the external TFT route is independently enabled and returns a distinct firmware receipt', async t => {
    const origin = 'http://127.0.0.1:4197';
    const sites = [{start: 8, end: 10, line: 1}];
    const makeServer = async options => {
        const server = createPybadgeCompilerServer({origins: [origin], ...options}).listen(0, '127.0.0.1');
        await once(server, 'listening');
        t.after(() => new Promise(resolve => server.close(resolve)));
        return server;
    };
    const off = await makeServer({buildMicrobit: async () => valid});
    const on = await makeServer({buildMicrobitTft: async ({source, lines}) => {
        assert.equal(source, 'PRINT 42');
        return lines ? {hex: valid, lines: sites} : valid;
    }});
    const url = server => `http://127.0.0.1:${server.address().port}/compile/microbit-v2-tft`;
    const fetcher = (endpoint, request) => fetch(endpoint, {...request, headers: {...request.headers, origin}});
    const signal = new AbortController().signal;
    assert.deepEqual(await buildMicrobitBasicFirmware('PRINT 42', signal, {tft: true, lines: true, url: url(on), fetcher}),
        {hex: valid, lines: sites});
    await assert.rejects(buildMicrobitBasicFirmware('PRINT 42', signal, {url: url(on), fetcher}), /wrong firmware target/);
    await assert.rejects(buildMicrobitBasicFirmware('PRINT 42', signal, {tft: true, url: url(off), fetcher}), /Unknown compiler route/);
});

test('the wired micro:bit TFT firmware is independently enabled and cannot be substituted with SPI2 firmware', async t => {
    const origin = 'http://127.0.0.1:4197';
    const server = createPybadgeCompilerServer({origins: [origin],
        buildMicrobitTftWired: async ({source}) => {
            assert.equal(source, 'PRINT 42');
            return valid;
        }}).listen(0, '127.0.0.1');
    await once(server, 'listening');
    t.after(() => new Promise(resolve => server.close(resolve)));
    const url = `http://127.0.0.1:${server.address().port}/compile/microbit-v2-tft`;
    const fetcher = (endpoint, request) => fetch(endpoint, {...request, headers: {...request.headers, origin}});
    const signal = new AbortController().signal;
    assert.deepEqual(await buildMicrobitBasicFirmware('PRINT 42', signal, {tft: 'wired', url: url + '-wired', fetcher}),
        {hex: valid, lines: null});
    await assert.rejects(buildMicrobitBasicFirmware('PRINT 42', signal, {tft: true, url: url + '-wired', fetcher}),
        /wrong firmware target/);
    await assert.rejects(buildMicrobitBasicFirmware('PRINT 42', signal, {tft: true, url, fetcher}),
        /Unknown compiler route/);
});
