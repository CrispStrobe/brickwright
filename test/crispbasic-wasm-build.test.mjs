// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {once} from 'node:events';
import test from 'node:test';
import {buildCrispBasicWasm} from '../overlay/scratch-gui/src/lib/crispbasic-wasm-build.js';
import {createCrispBasicWasmServer} from '../services/crispbasic-wasm/server.mjs';
import {compiledSessionFixture} from '../packages/crisp-basic/tests/fixtures/compiled-wasm-session-fixtures.mjs';
import {graphicsWasm} from '../packages/crisp-basic/tests/fixtures/compiled-graphics-wasm.mjs';
import {runCompiledWasmInWorker} from '../packages/crisp-basic/src/compiled-wasm-session.mjs';
import {createCompiledElectronSession} from '../packages/crisp-basic/src/assembler/compiled-session.mjs';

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
    assert.match(preflight.headers.get('access-control-expose-headers'), /X-Wasm-Debug/);
    assert.match(preflight.headers.get('access-control-expose-headers'), /X-CrispBASIC-Revision/);
    assert.equal((await post({source, target}, {Origin: 'https://unrelated.example'})).status, 403);
    assert.equal((await post({source, target, flags: []})).status, 400);
    assert.equal((await post({source, target, assembler: 'z80'})).status, 400);
    assert.equal((await post({source, target, assembler: null})).status, 400);
    assert.equal((await post({source, target, assembler: 'nmos6502', flags: []})).status, 400);
    assert.equal((await post({source, target, debug: true})).status, 400);
    for (const debug of [false, null, 1, 'true']) {
        assert.equal((await post({source, target, assembler, debug})).status, 400);
    }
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
    await assert.rejects(buildCrispBasicWasm(source, target, {endpointURL,
        fetcher: changeHeader('X-Wasm-Debug', 'mixed-1')}), /did not match/);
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
        await assert.rejects(build({debug: true}), /isolation/);
    } finally {
        if (isolated) Object.defineProperty(globalThis, 'crossOriginIsolated', isolated);
        else delete globalThis.crossOriginIsolated;
    }
    await assert.rejects(build({assembler: 'w65c02'}), /Unsupported Wasm assembler/);
    await assert.rejects(build({assembler: undefined, debug: true}), /Mixed debugging needs/);
    await assert.rejects(build({debug: 'true'}), /Mixed debugging needs/);
    await assert.rejects(build({signal: AbortSignal.abort()}), {name: 'AbortError'});
    assert.deepEqual(requests, []);
    assert.deepEqual((await build()).bytes, artifact);
    assert.deepEqual(requests, [{source: mixed, target, assembler}]);
    const omit = name => async (...args) => {
        const response = await fetch(...args);
        const headers = new Headers(response.headers);
        headers.delete(name);
        return new Response(response.body, {headers});
    };
    await assert.rejects(build({fetcher: omit('X-Wasm-Assembler')}), /did not match/);
    await assert.rejects(build({debug: true, fetcher: omit('X-Wasm-Debug')}), /did not match/);
    // A matching header cannot turn a CPU-only worker into a mixed debugger.
    await assert.rejects(build({debug: true}), /did not return a mixed BASIC debug module/);
    assert.deepEqual(requests.at(-1), {source: mixed, target, assembler, debug: true});
    await assert.rejects(build({assembler: undefined}), /unsupported module: crispbasic_6502/);
    artifact = graphicsWasm();
    assert.deepEqual((await build()).bytes, artifact);
    // Compiled Electron Starter editions draw through the same graphics request
    // without an assembler (#2648); a renamed import is still refused
    // (crispbasic-electron-wasm.test.mjs).
    assert.deepEqual((await build({assembler: undefined})).bytes, artifact);
    artifact = compiledSessionFixture('workspace');
    await assert.rejects(build(), /unsupported module: crispbasic_file/);
});

const toolchain = {
    skip: !process.env.WASI_SDK_PATH && !process.env.WASI_CC && !process.env.EMCC,
    timeout: 60000
};

test('Electron HTTP builds run in a real worker on both Wasm targets', toolchain, async t => {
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

test('both HTTP debug builds stop at USR, inspect an array, step through the guest and return to BASIC', toolchain, async t => {
    const server = createCrispBasicWasmServer();
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    t.after(() => server.close());
    const endpointURL = `http://127.0.0.1:${server.address().port}/compile`;
    const program = `10 MODE 0
20 DIM code% 15,notes%(2,9):P%=code%
30 [OPT 2
40 CLC
50 ADC #3
60 STA &3000
70 RTS
80 ]
90 A%=GET:notes%(2,9)=A%
100 pitch%=USR(code%) AND 255
110 PRINT ;pitch%
120 END`;
    for (const abi of ['wasm32-wasi', 'wasm32-brickwright']) {
        const open = () => {
            const session = createCompiledElectronSession(program, {target: abi, debug: true,
                build: (listing, backend, options) => buildCrispBasicWasm(listing, backend, {...options, endpointURL})});
            t.after(() => session.stop());
            return session;
        };
        const session = open();
        const before = await session.resume('continue', {input: 'a', lines: [10]});
        assert.equal(before.reason, 'breakpoint');
        assert.equal(before.event.basicLine, 100);
        assert.equal(before.variables['A%'], '97');
        assert.deepEqual(before.arrays['notes%'].bounds, [2, 9]);
        assert.equal(before.arrays['notes%'].partial, true);
        const {checkpoint} = await session.resume('checkpoint');
        const element = {name: 'notes%', indices: [2, 9]};
        const inspected = await session.resume('inspect', {element});
        assert.deepEqual(inspected.arrayCell, {...element, value: '97'});
        assert.equal(inspected.instructions, 0);
        assert.equal((await session.resume('checkpoint')).checkpoint, checkpoint);
        session.stop();

        // A fresh service build must replay to the same statement and bindings.
        const reopened = open();
        const restored = await reopened.resume('restore', {checkpoint});
        assert.deepEqual(restored.event, before.event);
        assert.deepEqual(restored.variables, before.variables);
        assert.deepEqual(restored.arrays, before.arrays);
        const step = await reopened.resume('step');
        assert.equal(step.reason, 'cpu');
        assert.equal(step.lastStep.source.basicLine, 40);
        assert.equal(step.lastStep.after.a, 97);
        const store = await reopened.resume('continue', {watches: [0x3000]});
        assert.equal(store.reason, 'write');
        assert.equal(store.memory[0x3000], 100);
        assert.equal(store.lastStep.after.a, 100);
        const after = await reopened.resume('basic');
        assert.equal(after.reason, 'basic');
        assert.equal(after.event.basicLine, 110);
        assert.equal(after.lastStep.text, 'RTS');
        assert.equal(after.variables['pitch%'], '100');
        const result = await reopened.resume('continue');
        assert.equal(result.exitCode, 0);
        assert.match(result.text, /100\r\n$/);
    }
});
