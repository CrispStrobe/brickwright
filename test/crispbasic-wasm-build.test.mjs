// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {once} from 'node:events';
import test from 'node:test';
import {buildCrispBasicWasm} from '../overlay/scratch-gui/src/lib/crispbasic-wasm-build.js';
import {createCrispBasicWasmServer} from '../services/crispbasic-wasm/server.mjs';
import {compiledSessionFixture} from '../packages/crisp-basic/tests/fixtures/compiled-wasm-session-fixtures.mjs';
import {graphicsWasm} from '../packages/crisp-basic/tests/fixtures/compiled-graphics-wasm.mjs';
import {runCompiledWasmInWorker} from '../packages/crisp-basic/src/compiled-wasm-session.mjs';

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
    assert.match(preflight.headers.get('access-control-expose-headers'), /X-Wasm-Assembler/);
    assert.equal((await post({source, target}, {Origin: 'https://unrelated.example'})).status, 403);
    assert.equal((await post({source, target, flags: []})).status, 400);
    assert.equal((await post({source, target, assembler: 'z80'})).status, 400);
    assert.equal((await post({source, target, assembler: null})).status, 400);
    assert.equal((await post({source, target, assembler: 'nmos6502', flags: []})).status, 400);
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
    await assert.rejects(buildCrispBasicWasm(source, target, {endpointURL,
        fetcher: changeHeader('X-Wasm-Assembler', 'nmos6502')}), /did not match/);
    await assert.rejects(buildCrispBasicWasm(source, target, {endpointURL, validateArtifact,
        signal: AbortSignal.abort()}), {name: 'AbortError'});
    await assert.rejects(buildCrispBasicWasm(source, target, {endpointURL: 'http://unrelated.example/compile',
        validateArtifact}), /must use HTTPS/);
});

const assembler = 'nmos6502';
const mixed = `10 MODE 0
20 DIM code% 7:P%=code%
30 [OPT 2
40 STA &3000
50 RTS
60 ]
70 A%=GET
80 CALL code%
90 PRINT ;?&3000
100 END`;

test('Electron requires isolation before uploading and restricts builds to its guest and display', async t => {
    const requests = [];
    let artifact = compiledSessionFixture('assembler');
    const server = createCrispBasicWasmServer({build: async body => {
        requests.push(body);
        return artifact;
    }});
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    t.after(() => server.close());
    const endpointURL = `http://127.0.0.1:${server.address().port}/compile`;
    const build = options => buildCrispBasicWasm(mixed, target, {endpointURL, assembler, ...options});
    const isolated = Object.getOwnPropertyDescriptor(globalThis, 'crossOriginIsolated');
    try {
        Object.defineProperty(globalThis, 'crossOriginIsolated', {value: false, configurable: true});
        await assert.rejects(build(), /isolation/);
    } finally {
        if (isolated) Object.defineProperty(globalThis, 'crossOriginIsolated', isolated);
        else delete globalThis.crossOriginIsolated;
    }
    await assert.rejects(build({assembler: 'w65c02'}), /Unsupported Wasm assembler/);
    await assert.rejects(build({signal: AbortSignal.abort()}), {name: 'AbortError'});
    assert.deepEqual(requests, []);
    assert.deepEqual((await build()).bytes, artifact);
    assert.deepEqual(requests, [{source: mixed, target, assembler}]);
    await assert.rejects(build({fetcher: async (...args) => {
        const response = await fetch(...args);
        const headers = new Headers(response.headers);
        headers.delete('X-Wasm-Assembler');
        return new Response(response.body, {headers});
    }}), /did not match/);
    await assert.rejects(build({assembler: undefined}), /unsupported module: crispbasic_6502/);
    artifact = graphicsWasm();
    assert.deepEqual((await build()).bytes, artifact);
    await assert.rejects(build({assembler: undefined}), /unsupported module: crispbasic_graphics/);
    artifact = compiledSessionFixture('workspace');
    await assert.rejects(build(), /unsupported module: crispbasic_file/);
});

test('Electron HTTP builds run in a real worker on both Wasm targets', {
    skip: !process.env.WASI_SDK_PATH && !process.env.WASI_CC && !process.env.EMCC,
    timeout: 60000
}, async t => {
    const server = createCrispBasicWasmServer();
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    t.after(() => server.close());
    const endpointURL = `http://127.0.0.1:${server.address().port}/compile`;
    for (const abi of ['wasm32-wasi', 'wasm32-brickwright']) {
        const built = await buildCrispBasicWasm(mixed, abi, {endpointURL, assembler});
        const stops = [];
        const result = await runCompiledWasmInWorker(built.bytes, {machine: 'electron', assembler,
            onElectronStop (frame) {
                stops.push(frame.reason);
                if (frame.reason === 'input') return {input: 'a', watches: [0x3000]};
                if (frame.reason === 'write') {
                    // PRINT later overwrites this byte of display RAM.
                    assert.equal(frame.memory[0x3000], 97);
                    return {command: 'step'};
                }
                return {};
            }});
        assert.deepEqual(stops, ['entry', 'input', 'write', 'cpu']);
        assert.equal(result.exitCode, 0);
        assert.match(result.text, /97/);
    }
});
