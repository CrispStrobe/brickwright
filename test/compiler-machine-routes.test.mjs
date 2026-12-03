import assert from 'node:assert/strict';
import test from 'node:test';
import {pathToFileURL} from 'node:url';
import {join} from 'node:path';
import {packageSourceRoot} from './helpers/package-source.mjs';
import {ackWasmBundle, loadAckCompiler} from './helpers/ack-wasm-package.mjs';
import {compileResponse} from '../services/pascal-ack-compiler/lib/compile-ack.js';
import {ackInAppRoutes, ackMachineConfig, ackRouteFor, ackUsesPackagedCompiler, compileAck} from '../overlay/scratch-gui/src/lib/bw-lang/ack.js';
import {cowgolTargetForDevice, compileCowgol} from '../overlay/scratch-gui/src/lib/bw-lang/cowgol-compile.js';
import {compilerMatrix} from '../overlay/scratch-gui/src/lib/bw-matrix/compiler-routes.js';
import {createCodeDocument, serializeCodeDocument} from '../overlay/scratch-gui/src/lib/code-source-document.js';
import {runMachineConfig} from '../overlay/scratch-gui/src/lib/bw-machines/run-machine.js';

test('packaged ACK gets a bounded initialization budget and forwards progress and cancellation', async () => {
    const route = ackRouteFor('c', 'z80', 'cpm');
    const signal = new AbortController().signal;
    const artifact = Uint8Array.of(0xc9);
    const events = [];
    let disposed = false;
    const progress = {event: 'start', stage: '/ack/lib/ack/cpp.ansi', index: 0};
    const bytes = await compileAck('int main(void) { return 0; }', route, {
        signal,
        onProgress: event => events.push(event),
        fetcher: () => assert.fail('packaged compilation is offline'),
        loadCompiler: async () => ({createCompiler: ({timeoutMs}) => {
            assert.equal(timeoutMs, 90000);
            return {
                compile: async (request, options) => {
                    assert.equal(request.target, 'cpm');
                    assert.equal(options.signal, signal);
                    options.onProgress(progress);
                    return {target: 'cpm', filename: 'program.com', language: 'c', artifact};
                },
                dispose: () => { disposed = true; }
            };
        }})
    });
    assert.equal(bytes, artifact);
    assert.deepEqual(events, [progress]);
    assert.equal(disposed, true);
});

test('ACK cancellation prevents loading and discards late packaged results', async () => {
    const route = ackRouteFor('c', 'z80', 'cpm');
    const source = 'int main(void) { return 0; }';
    const cancelled = new Error('ACK compile cancelled');
    const stopped = new AbortController();
    stopped.abort(cancelled);
    await assert.rejects(compileAck(source, route, {
        signal: stopped.signal,
        loadCompiler: () => assert.fail('an already cancelled compile loaded the compiler')
    }), error => error === cancelled);

    const running = new AbortController();
    let disposed = false;
    await assert.rejects(compileAck(source, route, {
        signal: running.signal,
        loadCompiler: async () => ({createCompiler: () => ({
            compile: async () => {
                running.abort(cancelled);
                return {target: 'cpm', filename: 'program.com', language: 'c', artifact: Uint8Array.of(0xc9)};
            },
            dispose: () => { disposed = true; }
        })})
    }), error => error === cancelled);
    assert.equal(disposed, true);
});

test('a hosted ACK response preserves cancellation during body decoding', async () => {
    const route = ackRouteFor('c', 'z80', 'cpm');
    for (const bodyFails of [false, true]) {
        const controller = new AbortController();
        const cancelled = new Error('ACK response cancelled');
        await assert.rejects(compileAck('int main(void) { return 0; }', route, {
            signal: controller.signal,
            url: 'http://127.0.0.1/compile',
            fetcher: async () => ({ok: true, status: 200, json: async () => {
                controller.abort(cancelled);
                if (bodyFails) throw new DOMException('Aborted', 'AbortError');
                return {success: true, language: 'c', platform: 'cpm', cpu: 'i8080', abi: 'cpm',
                    stage: 'compile', format: 'com', bytes: 1, base64: 'yQ=='};
            }})
        }), error => error === cancelled);
    }
});

test('hosted ACK displays available diagnostics when the response schema varies', async () => {
    const route = ackRouteFor('c', 'z80', 'cpm');
    for (const [body, message] of [
        [{errors: [null, {line: 7, message: 'Unexpected token'}, {}, 'No output']}, 'Line 7: Unexpected token\nNo output'],
        [{errors: 'Compiler restarting'}, 'Compiler restarting'],
        [{errors: {retryAfter: 30}, error: 'Compiler busy'}, 'Compiler busy'],
        [{errors: {retryAfter: 30}, error: {status: 'unavailable'}}, 'ACK compiler HTTP 503']
    ]) {
        await assert.rejects(compileAck('int main(void) { return 0; }', route, {
            url: 'http://127.0.0.1/compile',
            fetcher: async () => ({ok: false, status: 503, json: async () => body})
        }), {message});
    }
});

test('ACK requests identify language and ABI and run exact bytes in their matching guest', async () => {
    for (const [device, platform, cpu, abi, kind] of [
        ['i8086', 'msdos86', 'i8086', 'dos', 'i8086'], ['z80', 'cpm', 'i8080', 'cpm', 'z80']
    ]) {
        const route = ackRouteFor('modula2', device);
        const response = {success: true, language: 'modula2', platform, cpu, abi, stage: 'compile',
            format: 'com', bytes: 2, base64: 'kMM='};
        const fetcher = async (_url, options) => {
            assert.deepEqual(JSON.parse(options.body), {source: 'source', language: 'modula2', platform});
            return {ok: true, json: async () => response};
        };
        const binary = await compileAck('source', route, {url: 'http://127.0.0.1/compile', fetcher});
        let detail;
        await runMachineConfig(ackMachineConfig(route), {fetcher: () => ({bytes: binary}), dispatch: result => {
            detail = result;
        }});
        assert.equal(detail.kind, kind);
        assert.equal(detail.slotId, 'com');
        assert.deepEqual(detail.bytes, Uint8Array.of(0x90, 0xc3));
        response.abi = platform === 'cpm' ? 'dos' : 'cpm';
        await assert.rejects(compileAck('source', route, {url: 'http://127.0.0.1/compile', fetcher}), /unexpected/);
    }
});

test('ACK Z80 Run boots the functional ROM with no circuit and publishes repeated latch writes', async () => {
    const {createDebugRunner} = await import('../overlay/scratch-gui/src/lib/bw-debug/debug-runner.js');
    const config = ackMachineConfig(ackRouteFor('c', 'z80', 'z80bench'));
    // LD A,'L'; OUT (0),A twice; HALT.
    const bytes = Uint8Array.of(0x3e, 0x4c, 0xd3, 0, 0xd3, 0, 0x76);
    const route = {};
    const {detail} = await runMachineConfig(config, {fetcher: () => ({bytes}), dispatch: () => {}, codeRoute: route});
    assert.equal(detail.codeRoute, route);
    const runner = createDebugRunner({targetKind: detail.kind, bootMedia: {
        slot: detail.slotId, bytes: detail.bytes, machineConfigZ80: detail.machineConfigZ80
    }});
    const oldRequest = Object.getOwnPropertyDescriptor(globalThis, 'requestAnimationFrame');
    const oldCancel = Object.getOwnPropertyDescriptor(globalThis, 'cancelAnimationFrame');
    let stepFrame;
    globalThis.requestAnimationFrame = callback => { stepFrame = callback; return 1; };
    globalThis.cancelAnimationFrame = () => { stepFrame = null; };
    try {
        await runner.start({paused: true});
        assert.equal(runner.state().phase, 'paused', runner.state().message);
        for (let instruction = 0; instruction < 4; instruction++) {
            runner.step('insn');
            stepFrame();
        }
        assert.equal(runner.state().serialOutput.join(''), 'LL');
        assert.equal(runner.terminalName, 'Z80 port 0');
        assert.equal(runner.sendSerial, undefined);
    } finally {
        runner.destroy();
        if (oldRequest) Object.defineProperty(globalThis, 'requestAnimationFrame', oldRequest);
        else delete globalThis.requestAnimationFrame;
        if (oldCancel) Object.defineProperty(globalThis, 'cancelAnimationFrame', oldCancel);
        else delete globalThis.cancelAnimationFrame;
    }
});

const z80BenchUsesWasm = ackUsesPackagedCompiler(ackRouteFor('c', 'z80', 'z80bench'));

test('the Z80 bench route boots ACK ROMs and preserves all four languages on the port-0 latch', {
    skip: !z80BenchUsesWasm && process.env.BW_VERIFY_ACK_Z80BENCH !== '1'
}, async t => {
    const programs = {
        c: '#include <stdio.h>\nint main(void) { puts("C OK"); return 0; }\n',
        pascal: "program hello(output); begin writeln('PAS OK') end.\n",
        modula2: "MODULE hello; FROM InOut IMPORT WriteString, WriteLn; BEGIN WriteString('MOD OK'); WriteLn END hello.\n",
        'ack-basic': '10 PRINT "BAS OK"\n20 END\n'
    };
    const want = ['C OK', 'PAS OK', 'MOD OK', 'BAS OK'];
    const boardRoot = packageSourceRoot('bw-board');
    const {createZ80Adapter} = await import(pathToFileURL(join(boardRoot, 'z80-adapter.js')).href);
    for (const [index, [lang, source]] of Object.entries(programs).entries()) {
        await t.test(lang, async () => {
            const route = ackRouteFor(lang, 'z80', 'z80bench');
            const options = z80BenchUsesWasm ? {
                loadCompiler: loadAckCompiler,
                fetcher: () => assert.fail('the packaged bench compiler must run offline')
            } : {
                url: 'http://127.0.0.1/compile',
                fetcher: async (_url, request) => {
                    const {status, body} = await compileResponse(JSON.parse(request.body));
                    assert.equal(status, 200, JSON.stringify(body));
                    assert.equal(body.success, true, JSON.stringify(body));
                    return {ok: true, json: async () => body};
                }
            };
            const binary = await compileAck(source, route, options);
            const config = ackMachineConfig(route);
            const launch = await runMachineConfig(config, {fetcher: () => ({bytes: binary}), dispatch: () => {}});
            assert.equal(launch.detail.slotId, 'rom');
            const adapter = createZ80Adapter({config: config.machineConfig, rom: launch.detail.bytes});
            const latch = adapter.machine.chips.latch1;
            const originalWrite = latch.write.bind(latch);
            const output = [];
            latch.write = (register, byte) => {
                output.push(byte);
                originalWrite(register, byte);
            };
            adapter.advanceNs(100_000_000);
            assert.match(Buffer.from(output).toString('latin1'), new RegExp(want[index]));
        });
    }
});

test('packaged ACK WASM compiles and runs its four CP/M source languages offline', async t => {
    const {runCpmProgram} = await import('../overlay/scratch-gui/src/lib/bw-debug/cpm-compile.js');
    const {createCpmRunner} = await import(new URL('cpm.mjs', ackWasmBundle).href);
    for (const [language, source, output] of [
        ['c', '#include <stdio.h>\nint main(void) { puts("OFFLINE C"); return 0; }\n', 'OFFLINE C'],
        ['pascal', "program hello(output); begin writeln('OFFLINE PASCAL') end.", 'OFFLINE PASCAL'],
        ['modula2', "MODULE hello; FROM InOut IMPORT WriteString, WriteLn; BEGIN WriteString('OFFLINE MODULA'); WriteLn END hello.", 'OFFLINE MODULA'],
        ['ack-basic', '10 CLEAR 500\n20 GO SUB 50\n30 GO TO 70\n50 PRINT "OFFLINE BASIC"\n60 RETURN\n70 END', 'OFFLINE BASIC']
    ]) {
        await t.test(language, async () => {
            const route = ackRouteFor(language, 'z80', 'cpm');
            assert.deepEqual(ackInAppRoutes(language)[0], route);
            const bytes = await compileAck(source, route, {
                loadCompiler: loadAckCompiler,
                fetcher: () => assert.fail('the packaged route must never send source to the service')
            });
            const result = await runCpmProgram({bytes, maxSteps: 8_000_000});
            assert.equal(result.terminated, true);
            assert.equal(result.exitCode, 0);
            assert.equal(result.screen.trim(), output);
            const runner = createCpmRunner();
            try {
                const nativeGuest = await runner.run({artifact: bytes});
                assert.equal(nativeGuest.exitCode, 0);
                assert.equal(new TextDecoder().decode(nativeGuest.stdout).trim(), output);
            } finally { runner.dispose(); }
        });
    }
});

test('ACK BASIC terminates the final source line for the compiler without editing the document', async () => {
    const route = ackRouteFor('ack-basic', 'i8086');
    const source = '10 PRINT "Hello"\n20 END';
    for (const input of [source, source + '\n']) {
        await compileAck(input, route, {url: 'http://127.0.0.1/compile', fetcher: async (_url, options) => {
            assert.deepEqual(JSON.parse(options.body), {source: source + '\n', language: 'basic', platform: 'msdos86'});
            return {ok: true, json: async () => ({success: true, language: 'basic', platform: 'msdos86',
                cpu: 'i8086', abi: 'dos', stage: 'compile', format: 'com', bytes: 1, base64: 'yQ=='})};
        }});
    }
});

test('ACK source is retained by the Code document without changing the normal BASIC dialect', () => {
    for (const lang of ['pascal', 'modula2', 'ack-basic']) {
        assert.equal(JSON.parse(serializeCodeDocument(createCodeDocument({lang, code: 'source', target: 'z80'}))).lang, lang);
    }
    assert.equal(ackRouteFor('basic', 'z80'), null);
});

test('Cowgol machine selection retains its exact AVR profile and rejects a cross-ABI override', async () => {
    assert.equal(cowgolTargetForDevice('arduino-nano'), 'arduino-nano');
    assert.equal(cowgolTargetForDevice('atmega168p'), 'atmega168p');
    assert.equal(cowgolTargetForDevice('z80', 'i8080-cpm'), 'i8080-cpm');
    assert.equal(cowgolTargetForDevice('i8086', 'i8080-cpm'), null);
    assert.equal(cowgolTargetForDevice('pico'), null);
    const artifact = await compileCowgol('program', 'z80-cpm', {
        local: {
            supports: target => target === 'z80-cpm',
            compile: async request => ({success: true, toolchain: 'cowgol-cpmz', ...request,
                format: 'bin', artifact_kind: 'executable', base64: 'kMM=', bytes: 2, origin: 0x100})
        }
    });
    assert.equal(artifact.route, 'wasm');
    assert.deepEqual(artifact.bytes, Uint8Array.of(0x90, 0xc3));
});

test('the matrix labels native, interpreted and generated routes independently', () => {
    assert.ok(compilerMatrix.find(row => row.label === 'CrispBASIC' && row.device === 'pico').available({remoteImages: true}));
    assert.equal(compilerMatrix.find(row => row.label === 'CrispBASIC' && row.device === 'pico').available({remoteImages: false}), false);
    assert.ok(compilerMatrix.find(row => row.label === 'CrispBASIC → C99').execution.includes('Generate C'));
    assert.ok(compilerMatrix.find(row => row.label === 'Cowgol' && row.device === 'i80386'));
});

test('the packaged ACK fork accepts the documented C and Pascal profile extensions', async () => {
    const {createCompiler} = await loadAckCompiler();
    const {runCpmProgram} = await import('../overlay/scratch-gui/src/lib/bw-debug/cpm-compile.js');
    const compiler = createCompiler({timeoutMs: 90000});
    try {
        for (const [language, files, output] of [
            ['c', {'main.c': '// Line comment\n#ifndef __ACK\n#error __ACK missing\n#endif\n#ifndef _EM_WSIZE\n#error _EM_WSIZE missing\n#endif\n#include <stdio.h>\nvoid main(void) { puts("ACK extensions"); }\n'}, 'ACK extensions'],
            ['pascal', {'main.p': "program test(output); type ref=@integer; var p:ref; a: array (.1..2.) of integer; procedure check; extern; begin check; new(p); p@:=42; a(.1.):=p@; assert a[1]=42; writeln(a[1]); dispose(p) end.\n",
                'part.p': 'procedure check; begin end;\n'}, '42']
        ]) {
            const {artifact} = await compiler.compile({language, files, entrypoints: Object.keys(files), output: 'test.com'});
            const result = await runCpmProgram({bytes: artifact, maxSteps: 8_000_000});
            assert.equal(result.terminated, true);
            assert.equal(result.exitCode, 0);
            assert.equal(result.screen.trim(), output);
        }
    } finally { compiler.dispose(); }
});
