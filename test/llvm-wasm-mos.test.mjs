// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {compileMosWithLlvm, llvmMosAvailable, mosEaterDetail, mosPackRecord}
    from '../overlay/scratch-gui/src/lib/llvm-wasm/llvm-mos.js';

const record = {id: 'crispllvm-mos-eater', version: '0.1.0', targets: ['mos-eater-w65c02'],
    cacheName: 'test-eater', integrity: {status: 'manifest-pinned', manifest: {sha256: 'a'.repeat(64)}}};
const installed = async () => ({complete: true});
const makeRom = () => {
    // Include a non-zero view offset. The vector checks must use only the ROM.
    const rom = new Uint8Array(32771).subarray(3);
    rom.set([6, 128, 0, 128, 7, 128], 0x7ffa);
    return rom;
};
const mock = (compile, onDispose = () => {}) => async input => {
    assert.equal(input.record, record);
    assert.equal(input.limits.timeLimitMs, 60000);
    return {compiler: {compile, dispose: onDispose}};
};

test('the optional MOS package is independent and only enables the Eater W65C02', () => {
    const general = {...record, id: 'crispllvm-wasm'};
    assert.equal(mosPackRecord({packages: [general]}), null);
    assert.equal(mosPackRecord({packages: [general, record]}), record);
    assert.equal(llvmMosAvailable('eater6502', record), true);
    for (const device of ['6502', 'w65c02', 'bbc-electron', 'gpascal', 'arduino-uno', 'riscv32']) {
        assert.equal(llvmMosAvailable(device, record), false);
    }
    for (const missing of [null, general, {...record, targets: []}, {...record, targets: 'mos-eater-w65c02'}]) {
        assert.equal(llvmMosAvailable('eater6502', missing), false);
    }
});

test('editor text and multi-file projects keep their build modes and hand off the exact ROM', async () => {
    const text = 'int main(void) { return 42; }';
    const project = {'src/main.c': '#include "lib.h"\n' + text, 'lib.h': '/* é */'};
    const rom = makeRom();
    const stats = [{tool: 'clang'}, {tool: 'lld'}];
    const calls = [];
    let disposed = 0;
    const createCompiler = mock(async (files, mode) => {
        calls.push({files, mode});
        return {rom, stats};
    }, () => disposed++);
    const options = {record, inspect: installed, createCompiler};
    const built = await compileMosWithLlvm(text, options);
    assert.equal(built.rom, rom);
    assert.equal(built.stats, stats);
    assert.equal(built.compiler, 'LLVM-MOS 0.1.0');
    assert.equal(built.bytes, 32768);
    assert.deepEqual(mosEaterDetail(built), {target: 'eater6502', profile: 'eater', origin: 0x8000, rom, listing: null});
    await compileMosWithLlvm(project, {...options, opt: '-O0'});
    await compileMosWithLlvm(project, {...options, lto: true});
    assert.deepEqual(calls, [
        {files: {'editor.c': text}, mode: {opt: '-Os', lto: false}},
        {files: project, mode: {opt: '-O0', lto: false}},
        {files: project, mode: {opt: '-Os', lto: true}}
    ]);
    assert.equal(disposed, 3);
});

test('reject unavailable, incomplete and unsupported requests before creating a Worker', async () => {
    const options = {record, inspect: installed, createCompiler: () => assert.fail('unexpected compiler')};
    await assert.rejects(compileMosWithLlvm('x', {...options, record: null}), /unavailable/i);
    await assert.rejects(compileMosWithLlvm('x', {...options, inspect: async () => ({complete: false})}), /install/i);
    for (const bad of [{opt: '-O2'}, {opt: '-O0', lto: true}, {lto: 'true'}]) {
        await assert.rejects(compileMosWithLlvm('x', {...options, ...bad}), /mode/i);
    }
    await assert.rejects(compileMosWithLlvm('x', {...options, signal: AbortSignal.abort()}), {name: 'AbortError'});
});

test('both compilation and debugger handoff reject invalid ROM lengths, types and all three bad vectors', async () => {
    const bad = [new Uint8Array(32767), new Uint8Array(32769), new ArrayBuffer(32768)];
    for (const vector of [0x7ffa, 0x7ffc, 0x7ffe]) {
        for (const addr of [0x7fff, 0xfffa]) {
            const rom = makeRom();
            rom.set([addr & 0xff, addr >> 8], vector);
            bad.push(rom);
        }
    }
    let disposed = 0;
    for (const rom of bad) {
        assert.throws(() => mosEaterDetail({rom}), /ROM/);
        await assert.rejects(compileMosWithLlvm('x', {record, inspect: installed,
            createCompiler: mock(async () => ({rom}), () => disposed++)}), /ROM/);
    }
    assert.equal(disposed, bad.length);
});

test('Stop during setup or compilation suppresses late ROMs and disposes each Worker once', async () => {
    for (const phase of ['setup', 'compile']) {
        const controller = new AbortController();
        let disposed = 0;
        const factory = mock(async () => {
            assert.equal(phase, 'compile');
            controller.abort();
            return {rom: makeRom()};
        }, () => disposed++);
        const createCompiler = async opts => {
            if (phase === 'setup') controller.abort();
            return factory(opts);
        };
        await assert.rejects(compileMosWithLlvm('x', {record, inspect: installed, createCompiler,
            signal: controller.signal}), {name: 'AbortError'});
        assert.equal(disposed, 1);
    }
});

test('preserve a Clang diagnostic and release the failed Worker', async () => {
    let disposed = 0;
    const createCompiler = mock(async () => { throw new Error('editor.c:1:4: bad input'); }, () => disposed++);
    await assert.rejects(compileMosWithLlvm('x', {record, inspect: installed, createCompiler}), /editor.c:1:4: bad input/);
    assert.equal(disposed, 1);
});
