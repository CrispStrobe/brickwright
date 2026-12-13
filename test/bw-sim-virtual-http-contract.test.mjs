// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {installVirtualFetch, registerVirtualHttp} from '../overlay/scratch-gui/src/lib/bw-sim/transports/virtual-http.js';
import {createVirtualBleBridge} from '../overlay/scratch-gui/src/lib/bw-sim/transports/virtual-ble-bridge.js';
import {createVirtualEv3dev} from '../overlay/scratch-gui/src/lib/bw-sim/transports/virtual-ev3dev.js';

const url = 'http://localhost:49932/';
const server = (t, handle) => {
    const host = {fetch: (...args) => Promise.resolve({args})};
    const remove = registerVirtualHttp({port: 49932, handle});
    const restore = installVirtualFetch({host});
    t.after(() => { remove(); restore(); });
    return {host, remove, restore};
};

test('a Request retains its method, header list, URL, and body on the virtual route', async t => {
    const {host} = server(t, request => ({json: {
        method: request.method, payload: request.json(), authorization: request.headers.authorization,
        channel: request.query.get('channel')
    }}));
    const input = new Request(`${url}?channel=1`, {
        method: 'POST', headers: [['Authorization', 'simulated']], body: '{"step":2}'
    });
    assert.deepEqual(await (await host.fetch(input)).json(), {
        method: 'POST', payload: {step: 2}, authorization: 'simulated', channel: '1'
    });
});

test('virtual fetch applies init overrides and serializes URLSearchParams and blobs', async t => {
    const {host} = server(t, request => ({json: {
        method: request.method, body: request.body, contentType: request.headers['content-type'], value: request.headers.x
    }}));
    const request = new Request(url, {method: 'POST', headers: {x: 'old'}, body: 'old'});
    const options = {method: 'PUT', headers: [['X', 'new']], body: new URLSearchParams({text: 'ä'})};
    assert.deepEqual(await (await host.fetch(request, options)).json(), {
        method: 'PUT', body: 'text=%C3%A4', contentType: 'application/x-www-form-urlencoded;charset=UTF-8', value: 'new'
    });
    const blob = new Blob(['hello'], {type: 'text/plain'});
    assert.deepEqual(await (await host.fetch(url, {method: 'POST', body: blob})).json(), {
        method: 'POST', body: 'hello', contentType: 'text/plain'
    });
});

test('unrelated fetches preserve their original positional arguments', async t => {
    const {host} = server(t, () => assert.fail('must delegate'));
    const input = new Request('https://example.invalid');
    const delegated = await host.fetch(input);
    assert.deepEqual(delegated.args, [input]);
});

test('request-derived AbortSignal rejects a pending consumer and notifies its producer', async t => {
    const entered = Promise.withResolvers();
    const abort = new AbortController();
    const {host} = server(t, request => {
        entered.resolve(request.signal);
        return new Promise(() => {});
    });
    const response = host.fetch(new Request(url, {signal: abort.signal}));
    const reason = new Error('device changed');
    const signal = await entered.promise;
    abort.abort(reason);
    await assert.rejects(response, error => error === reason);
    assert.equal(signal.reason, reason);
});

test('removing the endpoint cancels a streaming upload before the handler receives it', async t => {
    const pulling = Promise.withResolvers();
    let cancelled;
    const upload = new ReadableStream({
        pull () { pulling.resolve(); return new Promise(() => {}); },
        cancel (reason) { cancelled = reason; }
    });
    const {host, remove} = server(t, () => assert.fail('a cancelled body must not reach the handler'));
    const input = new Request(url, {method: 'POST', body: upload, duplex: 'half'});
    const outcome = assert.rejects(host.fetch(input), {name: 'AbortError'});
    await pulling.promise;
    await new Promise(resolve => setImmediate(resolve));
    remove();
    await outcome;
    assert.equal(cancelled?.name, 'AbortError');
});

test('releasing the last virtual fetch lease aborts in-flight requests but releasing one of two does not', async t => {
    const entered = Promise.withResolvers();
    const {host, restore} = server(t, request => {
        entered.resolve(request.signal);
        return new Promise(() => {});
    });
    const last = installVirtualFetch({host});
    t.after(last);
    const outcome = assert.rejects(host.fetch(url), {name: 'AbortError'});
    const signal = await entered.promise;
    restore();
    assert.equal(signal.aborted, false);
    last();
    await outcome;
    assert.equal(signal.aborted, true);
});

test('virtual replies preserve headers and status text and suppress bodies for HEAD and null-body statuses', async t => {
    const {host} = server(t, request => ({
        status: request.path === '/empty' ? 204 : 202, statusText: 'Virtual reply',
        headers: {'x-virtual': 'ev3'}, json: {accepted: true}
    }));
    const response = await host.fetch(url);
    assert.equal(response.statusText, 'Virtual reply');
    assert.equal(response.headers.get('x-virtual'), 'ev3');
    assert.deepEqual(await response.json(), {accepted: true});
    assert.equal(await (await host.fetch(url, {method: 'HEAD'})).text(), '');
    const empty = await host.fetch(`${url}empty`);
    assert.equal(empty.status, 204);
    assert.equal(await empty.text(), '');
});

const request = (path, body = {}, method = 'POST') => ({
    method, path, json: () => body, query: new URLSearchParams({deviceId: 'hub'})
});
const device = (extra = {}) => ({
    id: 'hub', name: 'Virtual Hub', services: [{characteristics: [{uuid: 'notify'}]}],
    connect () {}, disconnect () {}, setNotificationSink () {}, ...extra
});

test('virtual BLE validates request shape and refuses invalid writes without touching the device', () => {
    const hub = device({onWrite: () => assert.fail('invalid packet must not be sent')});
    const bridge = createVirtualBleBridge(() => [hub]);
    assert.equal(bridge(request('/connect', [])).status, 400);
    assert.equal(bridge(request('/disconnect', null)).status, 400);
    assert.deepEqual(bridge(request('/connect', {deviceId: 'hub'})), {json: {}});
    assert.equal(bridge(request('/write', {deviceId: 'hub', data: []})).status, 400);
    assert.equal(bridge(request('/write', {deviceId: 'hub', characteristic: 'notify', data: Array(1)})).status, 400);
    bridge.dispose();
});

test('virtual BLE hides unavailable devices and permits a write-only device without a notification characteristic', () => {
    let present = true;
    const hub = device({services: [], isAvailable: () => present});
    const bridge = createVirtualBleBridge(() => [hub]);
    assert.deepEqual(bridge(request('/connect', {deviceId: 'hub'})), {json: {}});
    present = false;
    assert.deepEqual(bridge(request('/scan')).json, []);
    assert.equal(bridge(request('/notifications', {}, 'GET')).status, 404);
    bridge.dispose();
});

test('virtual BLE accepts no reentrant writes or duplicate connections during setup', () => {
    const target = {deviceId: 'hub'};
    const hub = device({
        connect () {
            assert.equal(bridge(request('/connect', target)).status, 409);
            assert.equal(bridge(request('/write', {...target, characteristic: 'notify', data: [1]})).status, 404);
        },
        onWrite () { assert.fail('connection is not ready'); }
    });
    const bridge = createVirtualBleBridge(() => [hub]);
    assert.deepEqual(bridge(request('/connect', target)), {json: {}});
    bridge.dispose();
});

test('virtual BLE closes owned state when its peripheral retires the transport', () => {
    let close, sink, releases = 0;
    const hub = device({setTransportClose: fn => { close = fn; }, setNotificationSink: fn => { sink = fn; },
        disconnect () { releases++; }});
    const bridge = createVirtualBleBridge(() => [hub]);
    bridge(request('/connect', {deviceId: 'hub'}));
    close();
    assert.equal(sink, null);
    assert.equal(close, null);
    assert.equal(releases, 1);
    assert.equal(bridge(request('/notifications', {}, 'GET')).status, 404);
    bridge.dispose();
});

test('virtual BLE limits unread notifications and snapshots view bytes', () => {
    let sink;
    const hub = device({setNotificationSink: fn => { sink = fn; }});
    const bridge = createVirtualBleBridge(() => [hub]);
    bridge(request('/connect', {deviceId: 'hub'}));
    for (let i = 0; i < 260; i++) sink('notify', Uint8Array.of(i));
    const bytes = Uint8Array.of(9, 8, 7);
    sink('notify', new DataView(bytes.buffer, 1, 1));
    bytes[1] = 0;
    const {json} = bridge(request('/notifications', {}, 'GET'));
    assert.equal(json.length, 256);
    assert.deepEqual(json[0].data, [5]);
    assert.deepEqual(json.at(-1), {characteristic: 'notify', data: [8]});
    bridge.dispose();
});

test('virtual ev3dev returns a client error for missing commands and malformed URL encoding', () => {
    const brick = createVirtualEv3dev(() => ({}), {onCommand: () => assert.fail('invalid command was observed')});
    for (const bad of [null, [], {cmd: 42}, {cmd: ' '}]) assert.equal(brick(request('/', bad)).status, 400);
    assert.equal(brick(request('/motor/speed/%ZZ', {}, 'GET')).status, 400);
});
