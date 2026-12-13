// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {setImmediate} from 'node:timers/promises';
import test from 'node:test';

const source = readFileSync(new URL('../overlay/scratch-gui/static/crispbasic-sdl/firmware-vdu.mjs', import.meta.url),
    'utf8');
const bootPage = new Function('document', 'navigator', 'parent', 'location', 'addEventListener', 'loadSdlStream',
    'loadRuntime', source.replace("import('../crispbasic/src/sdl-stream.mjs')", 'loadSdlStream()')
        .replace("import('./display-runtime.mjs').then(module => module.loadDisplayRuntime())", 'loadRuntime()'));

async function openPage (createSDLStream) {
    const parent = {};
    const origin = 'https://brickwright.test';
    const start = {disabled: true, hidden: false};
    const status = {textContent: ''};
    const canvas = {getContext () {}};
    const window = new EventTarget();
    const document = {querySelector: selector => ({button: start, '[role=status]': status, canvas})[selector]};
    const messages = [];
    let closed = 0;
    const port = {postMessage: message => messages.push(message), close () { closed++; }};
    bootPage(document, {language: 'en'}, parent, {origin}, window.addEventListener.bind(window),
        async () => ({createSDLStream}), async () => ({}));
    window.dispatchEvent(Object.assign(new Event('message'), {
        source: parent, origin, data: {type: 'brickwright-firmware-vdu'}, ports: [port]
    }));
    await setImmediate();
    assert.deepEqual(messages, [{type: 'status', value: 'ready'}]);
    assert.equal(start.disabled, false);
    return {start, status, port, messages, closed: () => closed, hide: () => window.dispatchEvent(new Event('pagehide'))};
}

test('the iframe disposes an SDL runtime that finishes opening after pagehide', async () => {
    let finish;
    let disposed = 0;
    let options;
    const page = await openPage(config => {
        options = config;
        return new Promise(resolve => { finish = resolve; });
    });
    const starting = page.start.onclick();
    page.hide();
    assert.equal(options.signal.aborted, true);
    finish({dispose: async () => { disposed++; }});
    await starting;
    assert.equal(disposed, 1);
    assert.equal(page.closed(), 1);
    assert.equal(page.messages.length, 1);
});

test('the iframe ignores duplicate chunks while SDL is writing and keeps the final frame on overflow', async () => {
    let finishWrite;
    let closes = 0;
    let disposed = 0;
    const writes = [];
    const page = await openPage(async () => ({
        write: bytes => {
            writes.push([...bytes]);
            return new Promise(resolve => { finishWrite = resolve; });
        },
        close: async () => { closes++; },
        dispose: async () => { disposed++; }
    }));
    await page.start.onclick();
    const chunk = {bytes: Uint8Array.of(22, 1, 255), overflow: false};
    const writing = page.port.onmessage({data: chunk});
    const duplicate = page.port.onmessage({data: chunk});
    assert.deepEqual(writes, [[22, 1, 255]]);
    finishWrite();
    await Promise.all([writing, duplicate]);
    assert.deepEqual(page.messages.filter(message => message.type === 'read'), [
        {type: 'read', offset: 0}, {type: 'read', offset: 3}
    ]);
    await page.port.onmessage({data: {bytes: new Uint8Array(), overflow: true}});
    assert.equal(closes, 1);
    assert.equal(disposed, 0);
    assert.match(page.status.textContent, /capture is full/);
    page.hide();
    assert.equal(disposed, 1);
});

test('a chunk queued before pagehide cannot write or request data afterward', async () => {
    let writes = 0;
    const page = await openPage(async () => ({
        write: async () => { writes++; }, dispose: async () => {}
    }));
    await page.start.onclick();
    const queued = page.port.onmessage;
    page.hide();
    await queued({data: {bytes: Uint8Array.of(11), overflow: false}});
    assert.equal(page.port.onmessage, null);
    assert.equal(writes, 0);
    assert.equal(page.messages.length, 2);
});

test('invalid chunks stop the iframe stream once and notify the parent to fall back', async () => {
    let writes = 0;
    let disposed = 0;
    const page = await openPage(async () => ({
        write: async () => { writes++; }, dispose: async () => { disposed++; }
    }));
    await page.start.onclick();
    const receive = page.port.onmessage;
    await receive({data: {bytes: [22, 1], overflow: false}});
    await receive({data: {bytes: Uint8Array.of(255), overflow: false}});
    page.hide();
    assert.equal(writes, 0);
    assert.equal(disposed, 1);
    assert.deepEqual(page.messages, [
        {type: 'status', value: 'ready'}, {type: 'read', offset: 0}, {type: 'status', value: 'failed'}
    ]);
});
