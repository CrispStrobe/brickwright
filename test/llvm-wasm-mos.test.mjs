// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {EATER6502} from 'bw-board/m6502-machine.js';
import {balancedFrom, scopeAfter} from './helpers/js-scope.mjs';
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
    const detail = await mosEaterDetail(built);
    assert.equal(detail.machineConfig6502, EATER6502);
    assert.deepEqual(detail, {target: 'eater6502', profile: 'eater', origin: 0x8000, rom, listing: null,
        machineConfig6502: EATER6502});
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
        await assert.rejects(mosEaterDetail({rom}), /ROM/);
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

// Exercise the component methods used by the Code toolbar, including its own
// route and VM lifetime checks. Only browser effects and the Worker are replaced.
const importer = readFileSync(new URL('../overlay/scratch-gui/src/components/tw-pseudocode/pseudocode-importer.jsx',
    import.meta.url), 'utf8');
function eaterEditor (compile, inspect = installed) {
    const env = {compileMosWithLlvm: compile, mosEaterDetail, mosPackRecord, inspectLlvmPack: inspect,
        pickLocale: () => 'en', showDebuggerOnStage: () => {}};
    const signature = 'beginCodeBuild (readSource, {running = false, allowLanguageSwitch = false} = {}) ';
    const at = importer.indexOf(signature);
    assert.ok(at >= 0 && importer.lastIndexOf(signature) === at);
    const Editor = Function(...Object.keys(env), `return class Editor {
        async runCOnEaterWithLlvm () ${scopeAfter(importer, 'async runCOnEaterWithLlvm () {')}
        beginCodeCBuild (readSource = () => this.state.buffers.c || '', options)
            ${scopeAfter(importer, 'beginCodeCBuild (readSource = () =>')}
        ${signature}${balancedFrom(importer, at + signature.length, '{', '}')}
        _onExplicitStopCodeRun = () => ${scopeAfter(importer, '_onExplicitStopCodeRun = () => {')};
        refreshMosInstallation = async event => ${scopeAfter(importer, 'refreshMosInstallation = async event => {')};
    }`)(...Object.values(env));
    const editor = new Editor();
    editor.props = {locale: 'en', vm: {}};
    editor.state = {lang: 'c', buffers: {c: 'int main(void) { return 42; }'}};
    editor.L = {stError: message => message};
    editor._codeRunRoute = {lang: 'c', device: 'eater6502'};
    editor.codeDevice = () => editor._codeRunRoute.device;
    editor.setState = patch => Object.assign(editor.state, typeof patch === 'function' ? patch(editor.state) : patch);
    editor.arduboySourceMismatch = () => false;
    editor.delivered = [];
    editor.deliverAssembly = detail => editor.delivered.push(detail);
    editor.leaveCardiac = editor.cancelLibraryProgramRun = editor.stopCodeRun = () => {};
    return editor;
}

test('the Code route boots only the current Eater image and drops stale results and diagnostics', async () => {
    for (const change of ['none', 'source', 'device', 'vm', 'stop', 'error-after-stop']) {
        const result = Promise.withResolvers();
        let signal;
        const editor = eaterEditor((text, options) => {
            assert.equal(text, editor.state.buffers.c);
            signal = options.signal;
            return result.promise;
        });
        const job = editor.runCOnEaterWithLlvm();
        assert.ok(editor.state.busy);
        assert.equal(editor._codeBuild.stopOnCodeStop, true);
        if (change === 'source') editor.state.buffers.c += '\n';
        if (change === 'device') editor._codeRunRoute = {lang: 'c', device: 'arduino-uno'};
        if (change === 'vm') editor.props.vm = {};
        if (change.endsWith('stop')) {
            editor._onExplicitStopCodeRun();
            assert.equal(signal.aborted, true);
            editor.state.status = 'next request';
        }
        const rom = makeRom();
        if (change === 'error-after-stop') result.reject(new Error('old diagnostic'));
        else result.resolve({rom});
        await job;
        assert.equal(editor.delivered.length, change === 'none' ? 1 : 0, change);
        if (change === 'none') {
            assert.equal(editor.delivered[0].rom, rom);
            assert.equal(editor.delivered[0].codeRoute, editor._codeRunRoute);
            assert.equal(editor.delivered[0].machineConfig6502, EATER6502);
        } else assert.equal(editor.state.busy, false);
        if (change.endsWith('stop')) assert.equal(editor.state.status, 'next request');
    }
});

test('Eater selection and Toolchains refresh respect the latest install, removal and target', async () => {
    const pending = [];
    const editor = eaterEditor(null, async ({record}) => {
        assert.equal(record.id, 'crispllvm-mos-eater');
        const query = Promise.withResolvers();
        pending.push(query);
        return query.promise;
    });
    const event = {detail: {id: 'crispllvm-mos-eater'}};
    await editor.refreshMosInstallation({detail: {id: 'crispllvm-wasm'}});
    assert.equal(pending.length, 0);
    const slow = editor.refreshMosInstallation();
    const install = editor.refreshMosInstallation(event);
    pending[1].resolve({complete: true});
    await install;
    pending[0].resolve({complete: false});
    await slow;
    assert.equal(editor.state.mosPackInstalled, true);
    const removal = editor.refreshMosInstallation(event);
    pending[2].resolve({complete: false});
    await removal;
    assert.equal(editor.state.mosPackInstalled, false);
    const late = editor.refreshMosInstallation();
    editor._codeRunRoute = {lang: 'c', device: 'riscv32'};
    pending[3].resolve({complete: true});
    await late;
    assert.equal(editor.state.mosPackInstalled, false);
});
