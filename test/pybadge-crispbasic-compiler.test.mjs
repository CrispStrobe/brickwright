// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {once} from 'node:events';
import test from 'node:test';
import {createPybadgeCompilerServer} from '../services/pybadge-crispbasic/server.mjs';

const editor = 'http://127.0.0.1:4197';

test('PyBadge compiler accepts only the configured editor and BASIC contract', async t => {
    const received = [];
    const server = createPybadgeCompilerServer({origins: [editor], build: async ({source, tft = false}) => {
        received.push({source, tft});
        if (source === 'error') throw Object.assign(new Error('Invalid BASIC'), {line: 1, column: 3});
        return Buffer.from('firmware');
    }}).listen(0, '127.0.0.1');
    await once(server, 'listening');
    const url = `http://127.0.0.1:${server.address().port}/compile`;
    t.after(() => new Promise(resolve => server.close(resolve)));
    const submit = (body, origin = editor) => fetch(url, {method: 'POST', headers: {
        origin, 'content-type': 'application/json'
    }, body: JSON.stringify(body)});
    assert.equal((await submit({contract: 1, source: 'PRINT 42'}, 'https://other.invalid')).status, 403);
    const preflight = await fetch(url, {method: 'OPTIONS', headers: {origin: editor}});
    assert.equal(preflight.status, 204);
    assert.equal(preflight.headers.get('access-control-allow-origin'), editor);
    assert.equal((await submit({contract: 1, source: 'PRINT 42', flags: ['-x']})).status, 400);
    assert.equal((await submit({contract: 1, source: 'X'.repeat(65_536)})).status, 413);
    const good = await submit({contract: 1, source: 'PRINT 42'});
    assert.deepEqual(await good.json(), {contract: 1, elf: Buffer.from('firmware').toString('base64')});
    assert.equal((await submit({contract: 1, source: 'MODE 1', tft: true})).status, 200);
    assert.equal((await submit({contract: 1, source: 'MODE 1', tft: false})).status, 400);
    const refused = await submit({contract: 1, source: 'error'});
    assert.deepEqual(await refused.json(), {error: 'Invalid BASIC', line: 1, column: 3});
    assert.deepEqual(received, [
        {source: 'PRINT 42', tft: false}, {source: 'MODE 1', tft: true}, {source: 'error', tft: false}
    ]);
});

test('an editor disconnect aborts its build and frees the compiler for a later request', async t => {
    let entered, cancelled;
    const started = new Promise(resolve => { entered = resolve; });
    const aborted = new Promise(resolve => { cancelled = resolve; });
    const server = createPybadgeCompilerServer({origins: [editor], build: ({source, signal}) => {
        if (source !== 'PRINT 1') return Buffer.from('next');
        return new Promise((resolve, reject) => {
            signal.addEventListener('abort', () => { cancelled(); reject(signal.reason); }, {once: true});
            entered();
        });
    }}).listen(0, '127.0.0.1');
    await once(server, 'listening');
    t.after(() => new Promise(resolve => server.close(resolve)));
    const url = `http://127.0.0.1:${server.address().port}/compile`;
    const submit = (source, signal) => fetch(url, {method: 'POST', headers: {
        origin: editor, 'content-type': 'application/json'
    }, body: JSON.stringify({source, contract: 1}), signal});
    const controller = new AbortController();
    const rejected = assert.rejects(submit('PRINT 1', controller.signal), {name: 'AbortError'});
    await started;
    assert.equal((await submit('PRINT 2')).status, 409);
    controller.abort();
    await Promise.all([rejected, aborted]);
    let response;
    for (let attempt = 0; attempt < 20; attempt++) {
        response = await submit('PRINT 2');
        if (response.status !== 409) break;
        await response.text();
        await new Promise(resolve => setTimeout(resolve, 10));
    }
    assert.equal(response.status, 200);
});

test('the AVR BASIC compiler binds source and HEX receipts to the requested board', async t => {
    const received = [];
    const hex = ':020000000000FE\n:00000001FF\n';
    const server = createPybadgeCompilerServer({origins: [editor], buildAvr: async ({source, target}) => {
        received.push({source, target});
        return hex;
    }}).listen(0, '127.0.0.1');
    await once(server, 'listening');
    t.after(() => new Promise(resolve => server.close(resolve)));
    const build = (target, source) => fetch(`http://127.0.0.1:${server.address().port}/compile/avr/${target}`, {
        method: 'POST', headers: {origin: editor, 'content-type': 'application/json'},
        body: JSON.stringify({source, contract: 1})
    });
    for (const [target, source] of [['arduino-nano', 'PRINT 1'], ['arduino-mega', 'PRINT 2'], ['atmega168p', 'PRINT 3']]) {
        const response = await build(target, source);
        assert.equal(response.status, 200);
        assert.deepEqual(await response.json(), {contract: 1, target, hex});
    }
    assert.equal((await build('arduino-uno', 'PRINT 4')).status, 404);
    assert.deepEqual(received, [
        {source: 'PRINT 1', target: 'arduino-nano'},
        {source: 'PRINT 2', target: 'arduino-mega'},
        {source: 'PRINT 3', target: 'atmega168p'}
    ]);
});

test('ESP8266 BASIC returns an open-runtime receipt and accepts only BASIC source', async t => {
    const received = [];
    const image = Buffer.from([0xe9, 0, 0, 0, 0, 0, 0, 0]);
    const server = createPybadgeCompilerServer({origins: [editor], buildEsp8266: async ({source}) => {
        received.push(source);
        return image;
    }}).listen(0, '127.0.0.1');
    await once(server, 'listening');
    t.after(() => new Promise(resolve => server.close(resolve)));
    const build = body => fetch(`http://127.0.0.1:${server.address().port}/compile/esp8266-simulator`, {
        method: 'POST', headers: {origin: editor, 'content-type': 'application/json'}, body: JSON.stringify(body)
    });
    const good = await build({source: 'PRINT 42', contract: 1});
    assert.equal(good.status, 200);
    assert.deepEqual(await good.json(), {contract: 1, target: 'esp8266',
        bootFormat: 'esp8266-open-runtime', image: image.toString('base64')});
    assert.equal((await build({image: image.toString('base64'), contract: 1})).status, 400);
    assert.deepEqual(received, ['PRINT 42']);
});
