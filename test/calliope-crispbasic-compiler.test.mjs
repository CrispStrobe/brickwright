// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {once} from 'node:events';
import {mkdtemp, rm, stat, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {createCalliopeCompilerServer} from '../services/calliope-crispbasic/server.mjs';

const origin = 'http://127.0.0.1:4198';
const target = 'calliope-mini-v1';
const hex = ':00000001FF\n';

async function serverFixture (t, options) {
    const directory = await mkdtemp(join(tmpdir(), 'bw-calliope-test-'));
    const compilerEntry = join(directory, 'compiler.mjs');
    await writeFile(compilerEntry, `
        export function compileSource(source, {target}) {
            if (source === 'error') throw Object.assign(new Error('Invalid BASIC'), {line: 2, column: 3});
            if (source === 'stall') for (;;) {}
            return {c: target + ': ' + source};
        }`);
    const server = createCalliopeCompilerServer({origins: [origin], compilerEntry, ...options}).listen(0, '127.0.0.1');
    await once(server, 'listening');
    t.after(async () => {
        await new Promise(resolve => server.close(resolve));
        await rm(directory, {recursive: true, force: true});
    });
    const url = `http://127.0.0.1:${server.address().port}/compile/${target}`;
    const submit = (body, options = {}) => fetch(url, {method: 'POST', body: JSON.stringify(body),
        ...options, headers: {origin, 'content-type': 'application/json', ...options.headers}});
    return {url, submit};
}

test('Calliope compiler accepts only allowlisted origins and BASIC requests for mini 1.x', async t => {
    const received = [];
    let workspace;
    const {url, submit} = await serverFixture(t, {build: async ({c, work}) => {
        received.push(c);
        workspace = work;
        return {hex};
    }});
    const body = {contract: 1, source: 'PRINT 42'};
    assert.equal((await submit(body, {headers: {origin: 'https://other.invalid'}})).status, 403);
    assert.equal((await submit(body, {headers: {origin: 'tauri://localhost'}})).status, 403);
    assert.equal((await fetch(url.replace(target, 'microbit-v2'), {headers: {origin}})).status, 404);
    const preflight = await fetch(url, {method: 'OPTIONS', headers: {origin}});
    assert.equal(preflight.status, 204);
    assert.equal(preflight.headers.get('access-control-allow-origin'), origin);
    assert.equal(preflight.headers.get('access-control-allow-methods'), 'POST');
    assert.equal((await submit({...body, cc: 'custom'})).status, 400);
    assert.equal((await submit({...body, contract: 2})).status, 400);
    assert.equal((await submit({...body, source: 'é'.repeat(32_768)})).status, 413);
    async function* longBody () {
        yield '{"contract":1,"source":"';
        yield 'x'.repeat(65_536) + '"}';
    }
    const chunked = await fetch(url, {method: 'POST', headers: {origin, 'content-type': 'application/json'},
        duplex: 'half', body: longBody()});
    assert.equal(chunked.status, 413);
    const success = await submit(body);
    assert.equal(success.status, 200);
    assert.deepEqual(await success.json(), {contract: 1, target, hex});
    await assert.rejects(stat(workspace), {code: 'ENOENT'});
    const invalid = await submit({...body, source: 'error'});
    assert.equal(invalid.status, 422);
    assert.deepEqual(await invalid.json(), {error: 'Invalid BASIC', line: 2, column: 3});
    assert.deepEqual(received, [`${target}: PRINT 42`]);
});

test('the configured macOS app origin can preflight and compile', async t => {
    const nativeOrigin = 'tauri://localhost';
    const {url, submit} = await serverFixture(t, {origins: [nativeOrigin], build: () => ({hex})});
    const headers = {origin: nativeOrigin};
    const preflight = await fetch(url, {method: 'OPTIONS', headers});
    assert.equal(preflight.status, 204);
    assert.equal(preflight.headers.get('access-control-allow-origin'), nativeOrigin);
    const response = await submit({contract: 1, source: 'PRINT 42'}, {headers});
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('access-control-allow-origin'), nativeOrigin);
    assert.deepEqual(await response.json(), {contract: 1, target, hex});
    assert.equal((await fetch(url, {method: 'OPTIONS', headers: {origin: 'null'}})).status, 403);
});

test('Calliope compiler rejects wildcard, opaque and malformed configuration', () => {
    for (const origin of ['*', 'null', 'https://', 'https://editor.invalid/path', 'tauri://elsewhere']) {
        assert.throws(() => createCalliopeCompilerServer({origins: [origin]}), /explicit editor origins/);
    }
});

test('disconnecting an editor aborts its Calliope build and releases the compiler', async t => {
    const started = Promise.withResolvers();
    const cancelled = Promise.withResolvers();
    let workspace;
    const {submit} = await serverFixture(t, {build: ({c, signal, work}) => {
        if (!c.endsWith('PRINT 1')) return {hex};
        workspace = work;
        started.resolve();
        return new Promise((resolve, reject) => {
            signal.addEventListener('abort', () => {
                cancelled.resolve();
                reject(signal.reason);
            }, {once: true});
        });
    }});
    const controller = new AbortController();
    const request = assert.rejects(submit({contract: 1, source: 'PRINT 1'}, {signal: controller.signal}), {name: 'AbortError'});
    await started.promise;
    assert.equal((await submit({contract: 1, source: 'PRINT 2'})).status, 409);
    controller.abort();
    await Promise.all([request, cancelled.promise]);
    let response;
    for (let attempt = 0; attempt < 30; attempt++) {
        response = await submit({contract: 1, source: 'PRINT 2'});
        if (response.status !== 409) break;
        await response.text();
        await new Promise(resolve => setTimeout(resolve, 10));
    }
    assert.equal(response.status, 200);
    await assert.rejects(stat(workspace), {code: 'ENOENT'});
});

test('a stalled BASIC parse times out without blocking the next Calliope compile', async t => {
    const {submit} = await serverFixture(t, {buildTimeoutMs: 500, build: () => ({hex})});
    const stalled = await submit({contract: 1, source: 'stall'});
    assert.equal(stalled.status, 504);
    assert.match((await stalled.json()).error, /timed out/);
    const next = await submit({contract: 1, source: 'PRINT 42'});
    assert.equal(next.status, 200);
    assert.deepEqual(await next.json(), {contract: 1, target, hex});
});
