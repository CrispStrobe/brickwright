// SPDX-License-Identifier: BSD-3-Clause
// Fixture generated with CrispLLVM main e0f6f4d (Clang 23.1.7), rv32-debug.c
// as editor.c, riscv32-console, opt -O0, debug true. The browser consumer
// check also compiles a relocated frame from source with the installed pack.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compileRiscvWithLlvm, disposeRiscvLlvmCompiler} from '../overlay/scratch-gui/src/lib/llvm-wasm/llvm-rv32.js';
import {rv32ElfToImage} from '../overlay/scratch-gui/src/lib/llvm-wasm/elf32-image.js';
import {sourceDigest} from '../overlay/scratch-gui/src/lib/code-debug-info.js';
import {riscvLlvmDebugInfo} from '../overlay/scratch-gui/src/lib/bw-debug/riscv-llvm-source.js';
import {createDebugRunner} from '../overlay/scratch-gui/src/lib/bw-debug/debug-runner.js';
import {createCodeDebugAdapter} from '../overlay/scratch-gui/src/lib/code-ide-debug-adapter.js';

const fixture = name => readFileSync(new URL('./fixtures/llvm/' + name, import.meta.url));
const elf = new Uint8Array(fixture('rv32-debug.elf'));
const source = fixture('rv32-debug.c').toString();
const identity = {id: 'c-source:test', digest: sourceDigest(source)};
const profile = 'riscv32-console';
const record = {id: 'crispllvm-wasm', targets: [profile], adapterVersion: '0.7.0',
    integrity: {manifest: {sha256: 'c'.repeat(64)}}};
const manifest = {adapter: '0.7.0', targets: {[profile]: {debug: 'DWARF 4 at -O0 only, frame pointers retained, sources under /src'}}};
const submit = async (pack, requests, debug = true) => {
    disposeRiscvLlvmCompiler();
    try {
        return await compileRiscvWithLlvm(source, {debug, record, inspect: async () => ({complete: true}),
            createCompiler: async () => ({manifest: pack, compiler: {dispose () {}, submit (req) {
                requests.push(req);
                return {result: Promise.resolve({ok: true, artifact: elf, diagnostics: []})};
            }}})});
    } finally {
        disposeRiscvLlvmCompiler();
    }
};

test('the installed manifest gates RV32 source debugging and the compiler job binds the exact text', async () => {
    const requests = [];
    const out = await submit(manifest, requests);
    assert.equal(requests[0].debug, true);
    assert.equal(requests[0].opt, '-O0');
    assert.equal(requests[0].files['editor.c'], source);
    assert.deepEqual(requests[0].package, {manifestSha256: record.integrity.manifest.sha256});
    await assert.rejects(out.debugInfoFor({...identity, digest: sourceDigest(source + ' ')}), /source changed/);
    const info = await out.debugInfoFor(identity);
    assert.equal(info.producer, 'clang-dwarf');
    assert.equal(info.source.path, 'editor.c');
    assert.equal(info.describes(identity), true);
    assert.ok(!info.lines.includes(2), 'function prologue is not a stop');
    for (const [pack, debug] of [[{adapter: '0.5.0', targets: {[profile]: {}}}, true],
        [{...manifest, adapter: '0.5.0'}, true], [manifest, false]]) {
        const plain = await submit(pack, requests, debug);
        assert.equal(plain.debugInfoFor, null);
        assert.equal(requests.at(-1).opt, '-O2');
        assert.ok(!('debug' in requests.at(-1)));
    }
});

test('a plain executable, other compilation directory or bad section table supplies no guessed locations', () => {
    const read = bytes => riscvLlvmDebugInfo(bytes, rv32ElfToImage(bytes), source, identity);
    assert.equal(read(new Uint8Array(fixture('rv32-console-fixture.elf'))), null);
    const changed = elf.slice();
    const dir = Buffer.from(changed).indexOf('/src\0');
    assert.ok(dir >= 0);
    changed[dir + 1] = 120;
    assert.throws(() => read(changed), /DWARF/);
    const truncated = elf.slice();
    new DataView(truncated.buffer).setUint32(32, truncated.length - 1, true);
    assert.throws(() => read(truncated), /DWARF/);
});

const waitFor = async test => {
    const deadline = Date.now() + 5000;
    while (!test()) {
        if (Date.now() >= deadline) assert.fail('RV32 debugger stop timed out');
        await new Promise(resolve => setTimeout(resolve, 5));
    }
};

async function withRunner (t, image, info) {
    const shims = {window: new EventTarget(), document: {baseURI: 'http://localhost/'},
        requestAnimationFrame: callback => setTimeout(() => callback(Date.now()), 5), cancelAnimationFrame: clearTimeout};
    const saved = Object.getOwnPropertyDescriptors(globalThis);
    Object.assign(globalThis, shims);
    const vm = {runtime: {stc: {device: 'riscv32', pins: []}, targets: [], on () {}, off () {}, emit () {}}};
    const runner = createDebugRunner({vm, targetKind: 'riscv32',
        bootMedia: {riscvImage: image, riscvDebugInfo: info, sourceBreakpoints: [9]}});
    t.after(() => {
        runner.destroy();
        for (const key of Object.keys(shims)) {
            if (saved[key]) Object.defineProperty(globalThis, key, saved[key]);
            else delete globalThis[key];
        }
    });
    await runner.start();
    return createCodeDebugAdapter({runner, source: identity.id, target: 'riscv32'});
}

test('Code adapter and debug runner stop on all iterations, enter square, return, run to line and print 19', async t => {
    const out = await submit(manifest, []);
    const adapter = await withRunner(t, out.image, await out.debugInfoFor(identity));
    let previous = 0;
    const stop = async (action, reason, line) => {
        if (action) adapter.execute(action);
        await waitFor(() => adapter.read().sourceDebug?.stop?.id > previous);
        const {stop, location} = adapter.read().sourceDebug;
        previous = stop.id;
        assert.equal(stop.reason, reason);
        assert.equal(location.line, line);
        const inspect = adapter.inspect();
        assert.equal(inspect.stopId, stop.id);
        return inspect.locals;
    };
    const values = frame => Object.fromEntries(frame.variables.map(v => [v.name, v.value]));
    const totals = [-11, -10, -6, 3];
    for (let i = 0; i < 4; i++) {
        const locals = await stop(i ? 'continue' : null, 'breakpoint', 9);
        assert.equal(locals.function, 'main');
        assert.deepEqual(values(locals), {seed: -11, total: totals[i], i: i + 1});
    }
    const inside = await stop('step:line', 'step', 3);
    assert.equal(inside.function, 'square');
    assert.deepEqual(values(inside), {n: 4});
    assert.equal(await stop('step:line-out', 'return', 9), undefined, 'inside caller expression');
    assert.equal(adapter.read().sourceDebug.location.exact, false);
    adapter.setBreakpoints([]);
    assert.equal(adapter.runToLine(11).accepted, true);
    assert.deepEqual(values(await stop(null, 'run-to', 11)), {seed: -11, total: 19}, 'loop counter left scope');
    // The current runner distinguishes a completed ECALL from a resumable pause.
    adapter.execute('continue');
    await waitFor(() => adapter.read().phase === 'exited');
    assert.equal(adapter.read().session.why.cause, 'exited');
    assert.equal(adapter.read().sourceDebug.stop, null);
    assert.equal(adapter.read().sourceDebug.location, null);
    assert.equal(adapter.read().serialOutput[0], '19');
});

test('the debug runner leaves a different loaded image unmapped', async t => {
    const out = await submit(manifest, []);
    const info = await out.debugInfoFor(identity);
    const changed = rv32ElfToImage(new Uint8Array(fixture('rv32-console-fixture.elf')));
    const adapter = await withRunner(t, changed, info);
    await waitFor(() => adapter.read().phase === 'exited');
    assert.ok(!adapter.read().sourceDebug);
    assert.ok(!adapter.inspect().locals);
});
