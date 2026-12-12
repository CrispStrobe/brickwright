import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {scopeAfter} from './helpers/js-scope.mjs';
import {compileStm32WithLlvm, llvmStm32Available, LlvmStm32Error, disposeStm32LlvmCompiler, stm32LabwiredDetail,
    STM32_LLVM_TARGET, STM32_LABWIRED_CHIP} from '../overlay/scratch-gui/src/lib/llvm-wasm/llvm-stm32.js';
import {LABWIRED_CATALOG} from '../node_modules/bw-board/src/labwired-catalog.js';

// CrispLLVM fixtures/stm32 (main.c + calc.c), stm32f103-console profile at -O2,
// linked with the CrispLLVM STM32F103 runtime (vectors/reset, USART1 console,
// compiler-rt arm EABI builtins); on LabWired it prints the console lines and exits 42.
const elf = new Uint8Array(readFileSync(new URL('fixtures/llvm/stm32-console-fixture.elf', import.meta.url)));

test('the fixture is an ARM ELF whose vector table sits at the F103 flash base', () => {
    const dv = new DataView(elf.buffer, elf.byteOffset, elf.byteLength);
    assert.equal(dv.getUint16(18, true), 40, 'EM_ARM');
    const phoff = dv.getUint32(28, true);
    const first = {vaddr: dv.getUint32(phoff + 8, true), offset: dv.getUint32(phoff + 4, true)};
    assert.equal(first.vaddr, 0x08000000);
    assert.equal(dv.getUint32(first.offset, true), 0x20005000, 'initial SP = top of the 20 KiB SRAM');
    assert.equal(dv.getUint32(first.offset + 4, true) & 1, 1, 'reset vector is a Thumb address');
    assert.ok(elf.length < 16384, 'no segment padding');
});

test('the LabWired detail uses the catalog chip the Debug panel boots', () => {
    assert.ok(LABWIRED_CATALOG[STM32_LABWIRED_CHIP], 'stm32f103 is a LabWired catalog chip');
    const detail = stm32LabwiredDetail(elf, 'route-1');
    assert.equal(detail.kind, 'labwired');
    assert.equal(detail.labwiredChip, 'stm32f103');
    assert.equal(detail.firmware.bytes, elf);
    assert.equal(detail.firmware.focusController, true);
    assert.equal(detail.codeRoute, 'route-1');
});

test('only a bound F103 ELF requests the optional mapper before LabWired attachment', async () => {
    // Exercise the real firmware branch with a recording module loader and simulator factory.
    const runner = readFileSync(new URL('../overlay/scratch-gui/src/lib/bw-debug/debug-runner.js', import.meta.url), 'utf8');
    const body = scopeAfter(runner, 'async function attachLabwiredFirmwareOnly (').replace(/\bimport\s*\(/g, 'load(');
    const attach = new Function('labwiredChip', 'load', 'checkMediaLaunch', `
        let board, engineNotes;
        const CALLIOPE_BASIC_TARGET = 'calliope-mini-v1';
        const emit = () => {};
        const finishLabwiredAttach = (...args) => ({firmware: args.at(-1), sessionOptions: args.at(-2), engineNotes});
        return async (built, wasm, createDebugTarget, createDebugSession) => ${body};
    `);
    const events = [];
    let mapper;
    const load = async path => {
        if (path === 'bw-board/labwired-catalog.js') return {LABWIRED_CATALOG};
        events.push(path);
        if (mapper) return mapper;
        throw new Error('chunk unavailable');
    };
    const target = async () => { events.push('target'); return {adapter: {}}; };
    const bound = {format: 'elf', image: elf, stm32Debug: {}};
    for (const [chip, firmware] of [
        ['stm32f103', {...bound, stm32Debug: null}], ['stm32f103', {...bound, format: 'uf2'}], ['stm32f401', bound]
    ]) {
        const attached = await attach(chip, load, () => true)(firmware, {}, target);
        assert.deepEqual(attached.sessionOptions, chip === 'stm32f103' ?
            {wallBudgetMs: 6, maxQuantumNs: 250_000} : {});
        assert.deepEqual(events.splice(0), ['target']);
    }
    const result = await attach('stm32f103', load, () => true)(bound, {}, target);
    assert.deepEqual(events.splice(0), ['./stm32-llvm-source.js', 'target']);
    assert.equal(result.firmware, bound, 'missing mapper preserves machine debugging');
    assert.match(result.engineNotes.at(-1), /source locations unavailable/);
    assert.equal(await attach('stm32f103', load, () => !events.length)(bound, {}, target), null);
    assert.deepEqual(events.splice(0), ['./stm32-llvm-source.js'], 'a stale launch allocates no target');
    mapper = {stm32SourceMap: () => ({debugInfo: {lines: [2]}})};
    const mapped = await attach('stm32f103', load, () => true)(bound, {}, target);
    assert.deepEqual(mapped.firmware.debugInfo.lines, [2], 'session receives the map before reset');
});

const record = {cacheName: 'bw-llvm-wasm-v1', targets: ['wasm32-unknown-unknown', STM32_LLVM_TARGET],
    integrity: {manifest: {sha256: 'd'.repeat(64)}}, version: '0.3.0', id: 'crispllvm-wasm'};
const installed = async () => ({complete: true});
const compilerWith = (result, seen = []) => async () => ({compiler: {dispose () {}, submit: request => {
    seen.push(request);
    return {cancel () {}, result: Promise.resolve(result)};
}}});

test('availability follows the pinned pack targets', () => {
    assert.equal(llvmStm32Available(record), true);
    assert.equal(llvmStm32Available({...record, targets: ['wasm32-unknown-unknown']}), false);
    assert.equal(llvmStm32Available(null), false);
});

test('a successful build returns the ELF and submits the stm32f103-console profile', async () => {
    disposeStm32LlvmCompiler();
    const seen = [];
    const built = await compileStm32WithLlvm('int main(void){return 42;}', {record, inspect: installed,
        createCompiler: compilerWith({ok: true, artifact: elf, diagnostics: [], log: ''}, seen)});
    assert.equal(seen[0].target, 'stm32f103-console');
    assert.deepEqual(seen[0].exports, []);
    assert.equal(seen[0].package.manifestSha256, 'd'.repeat(64));
    assert.equal(built.elf, elf);
    assert.equal(built.bytes, elf.length);
});

test('a compile error is a source refusal naming the line; a non-ELF artifact is refused', async () => {
    disposeStm32LlvmCompiler();
    await assert.rejects(compileStm32WithLlvm('int main(void){return 42}', {record, inspect: installed,
        createCompiler: compilerWith({ok: false, log: "editor.c:1:26: error: expected ';'",
            diagnostics: [{severity: 'error', file: 'editor.c', line: 1, column: 26, message: "expected ';' after return statement"}]})}),
    e => e instanceof LlvmStm32Error && e.reason === 'source' && /editor\.c:1:26/.test(e.message));
    disposeStm32LlvmCompiler();
    await assert.rejects(compileStm32WithLlvm('int main(void){return 0;}', {record, inspect: installed,
        createCompiler: compilerWith({ok: true, artifact: new Uint8Array([0, 97, 115, 109]), diagnostics: []})}),
    e => e instanceof LlvmStm32Error && e.reason === 'transport');
    disposeStm32LlvmCompiler();
    await assert.rejects(compileStm32WithLlvm('x', {record, inspect: async () => ({complete: false})}),
        e => e.reason === 'transport' && /not installed/.test(e.message));
});

test('the debugger explicitly requests -O0 -g and a failed worker creation can be retried', async () => {
    disposeStm32LlvmCompiler();
    const seen = [];
    await assert.rejects(compileStm32WithLlvm('int main(void){}', {record, inspect: installed, debug: true,
        createCompiler: async () => { throw new Error('load failed'); }}), /load failed/);
    await compileStm32WithLlvm('int main(void){}', {record, inspect: installed, debug: true,
        createCompiler: compilerWith({ok: true, artifact: elf, diagnostics: []}, seen)});
    assert.equal(seen[0].debug, true);
    assert.equal(seen[0].opt, '-O0');
    disposeStm32LlvmCompiler();
});

test('bind only exact /src/editor.c statement PCs from the loaded ELF, never a stale image', async () => {
    const {stm32DebugBinding, stm32SourceMap} = await import('../overlay/scratch-gui/src/lib/bw-debug/stm32-llvm-source.js');
    const {sourceDigest} = await import('../overlay/scratch-gui/src/lib/code-debug-info.js');
    const source = 'int main(void) {\n    return 42;\n}\n';
    const identity = {id: 'c-source:1', digest: sourceDigest(source)};
    const binding = stm32DebugBinding(elf, source, identity);
    const pc = 0x08000200;
    const sim = {
        source_lines: () => new Uint32Array([1, 2, 3, 99]),
        source_line_to_pc: (file, line) => ({file: line === 1 ? '/other/editor.c' : file,
            line: line === 3 ? 2 : line, pcs: [pc, pc + 1, pc + 4, pc + 8, 0x20000000]}),
        source_location: addr => ({line: 2, file: addr === pc + 4 ? 'other.c' : '/src/editor.c'})
    };
    const {debugInfo, debugImageText} = stm32SourceMap(sim, elf, binding);
    assert.deepEqual(debugInfo.lines, [2]);
    assert.deepEqual(debugInfo.resolveLine(2).sites.map(site => site.start), [pc, pc + 8]);
    assert.equal(debugInfo.image.digest, sourceDigest(debugImageText));
    assert.equal(debugInfo.locate(pc + 2), null);
    assert.equal(debugInfo.source.id, identity.id);
    assert.equal(debugInfo.architecture, 'thumb');
    assert.equal(stm32SourceMap(sim, elf.subarray(1), binding), null);
    assert.equal(stm32SourceMap({}, elf, binding), null);
    assert.throws(() => stm32DebugBinding(elf, source + ' ', identity), /source changed/);
});
