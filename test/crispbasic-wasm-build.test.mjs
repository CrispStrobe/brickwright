// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {once} from 'node:events';
import test from 'node:test';
import {buildCrispBasicWasm} from '../overlay/scratch-gui/src/lib/crispbasic-wasm-build.js';
import {createCrispBasicWasmServer} from '../services/crispbasic-wasm/server.mjs';

const source = 'PRINT "hello"\nEND';
const target = 'wasm32-wasi';
const bytes = Uint8Array.of(0, 97, 115, 109, 1, 0, 0, 0);
const origin = 'http://127.0.0.1:18750';

test('CrispBASIC toolchain contract and artifact validation over HTTP', {timeout: 10000}, async t => {
    let calls = 0;
    let releaseBuild;
    let enteredBuild;
    const started = new Promise(resolve => { enteredBuild = resolve; });
    const pause = new Promise(resolve => { releaseBuild = resolve; });
    const server = createCrispBasicWasmServer({origins: [origin], build: async input => {
        assert.deepEqual(input, {source, target});
        calls++;
        if (calls === 1) {
            enteredBuild();
            await pause;
        }
        return bytes;
    }});
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    t.after(() => new Promise(resolve => {
        releaseBuild();
        server.close(resolve);
    }));
    const endpointURL = `http://127.0.0.1:${server.address().port}/compile`;
    const post = (body, headers = {}) => fetch(endpointURL, {
        method: 'POST', headers: {'Content-Type': 'application/json', ...headers}, body: JSON.stringify(body)
    });
    const validateArtifact = async (result, abi) => {
        assert.equal(abi, target);
        assert.equal(WebAssembly.validate(result), true);
    };
    const accepted = buildCrispBasicWasm(source, target, {endpointURL, validateArtifact});
    await started;
    try {
        assert.equal((await post({source, target})).status, 429);
    } finally { releaseBuild(); }
    assert.deepEqual((await accepted).bytes, bytes);
    const preflight = await fetch(endpointURL, {method: 'OPTIONS', headers: {Origin: origin}});
    assert.equal(preflight.status, 204);
    assert.equal(preflight.headers.get('access-control-allow-origin'), origin);
    assert.equal((await post({source, target}, {Origin: 'https://unrelated.example'})).status, 403);
    assert.equal((await post({source, target, flags: []})).status, 400);
    assert.equal((await post({source, target: 'native'})).status, 400);
    assert.equal((await post({source: 'x'.repeat(131073), target})).status, 400);
    assert.equal(calls, 1);

    const changeHeader = (key, value) => async (url, options) => {
        const response = await fetch(url, options);
        const headers = new Headers(response.headers);
        headers.set(key, value);
        return new Response(response.body, {status: response.status, headers});
    };
    await assert.rejects(buildCrispBasicWasm(source, target, {endpointURL, validateArtifact,
        fetcher: changeHeader('X-Source-SHA256', 'wrong')}), /did not match/);
    await assert.rejects(buildCrispBasicWasm(source, target, {endpointURL, validateArtifact,
        fetcher: changeHeader('X-Artifact-SHA256', 'wrong')}), /SHA-256 mismatch/);
    await assert.rejects(buildCrispBasicWasm(source, target, {endpointURL, validateArtifact,
        signal: AbortSignal.abort()}), {name: 'AbortError'});
    await assert.rejects(buildCrispBasicWasm(source, target, {endpointURL: 'http://unrelated.example/compile',
        validateArtifact}), /must use HTTPS/);
});
