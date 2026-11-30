import assert from 'node:assert/strict';
import test from 'node:test';
import {ackMachineConfig, ackRouteFor, compileAck} from '../overlay/scratch-gui/src/lib/bw-lang/ack.js';
import {cowgolTargetForDevice, compileCowgol} from '../overlay/scratch-gui/src/lib/bw-lang/cowgol-compile.js';
import {compilerMatrix} from '../overlay/scratch-gui/src/lib/bw-matrix/compiler-routes.js';
import {createCodeDocument, serializeCodeDocument} from '../overlay/scratch-gui/src/lib/code-source-document.js';
import {runMachineConfig} from '../overlay/scratch-gui/src/lib/bw-machines/run-machine.js';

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
