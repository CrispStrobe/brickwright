import {test} from 'node:test';
import assert from 'node:assert/strict';
import {clangPosition, completionInstallation, completionOptions, createCrispLlvmCProvider, COMPLETION_ADAPTER}
    from '../overlay/scratch-gui/src/lib/code-language-services/crispllvm-c.js';
import {codeLanguageCapabilities} from '../overlay/scratch-gui/src/lib/code-language-service.js';

const record = {cacheName: 'bw-llvm-wasm-v1', targets: ['wasm32-unknown-unknown', 'wasm32-wasi-console', 'stm32f103-console'],
    integrity: {manifest: {sha256: 'e'.repeat(64)}}, version: '0.3.0', id: 'crispllvm-wasm'};
const items = [
    {name: 'scale', signature: 'int scale(int v)', returnType: 'int', params: ['int v'], kind: 'function'},
    {name: 'FACTOR', signature: 'FACTOR', returnType: null, params: [], kind: 'macro'}
];

test('Clang positions are 1-based lines and UTF-8 byte columns', () => {
    assert.deepEqual(clangPosition('int a;\n  sc', 11), {line: 2, column: 5});
    // "ä" is two UTF-8 bytes: the byte column moves past it by two.
    assert.deepEqual(clangPosition('/* ä */ sc', 10), {line: 1, column: 12});
});

test('Clang items map to completion options', () => {
    assert.deepEqual(completionOptions(items), [
        {label: 'scale', type: 'function', detail: 'int scale(int v)'},
        {label: 'FACTOR', type: 'constant', detail: ''}
    ]);
});

const harness = ({installed = true, adapterVersion = COMPLETION_ADAPTER, result = {ok: true, items}} = {}) => {
    const seen = [];
    let cancelled = 0;
    const provider = createCrispLlvmCProvider({
        record: () => record,
        inspect: async () => ({complete: installed}),
        compiler: async () => ({adapter: {ADAPTER_VERSION: adapterVersion}, compiler: {submit: request => {
            seen.push(request);
            return {cancel: () => { cancelled++; }, result: Promise.resolve(result)};
        }}})
    });
    return {provider, seen, cancelled: () => cancelled};
};
const context = {language: 'c', runtime: 'crispllvm', profile: 'wasm32-wasi-console',
    source: '#include "calc.h"\nint main(void) {\n  sca\n}\n'};
const position = context.source.indexOf('sca') + 3;

test('completion submits the profile build with operation complete at the cursor', async () => {
    const {provider, seen} = harness();
    const reply = await provider.completion(context, {position});
    assert.equal(seen[0].operation, 'complete');
    assert.equal(seen[0].target, 'wasm32-wasi-console');
    assert.deepEqual(seen[0].at, {file: 'editor.c', line: 3, column: 6});
    assert.equal(seen[0].package.manifestSha256, 'e'.repeat(64));
    assert.deepEqual(reply, {from: position - 3, to: position, options: completionOptions(items)});
});

test('nothing is offered without an installed pack, or with an adapter older than completion', async () => {
    assert.equal(await harness({installed: false}).provider.completion(context, {position}), null);
    assert.equal(await harness({adapterVersion: '0.4.0'}).provider.completion(context, {position}), null);
    assert.equal(await harness().provider.completion({...context, profile: 'riscv32-console'}, {position}), null);
});

test('an aborted request cancels the compiler job and yields nothing', async () => {
    const controller = new AbortController();
    const h = harness({result: new Promise(() => {})});
    const pending = h.provider.completion(context, {position, signal: controller.signal});
    await new Promise(resolve => setTimeout(resolve, 0));
    controller.abort();
    assert.equal(h.cancelled(), 1);
    void pending;
});

test('the capability is declared only for C on a Clang profile', () => {
    assert.deepEqual([...codeLanguageCapabilities({language: 'c', runtime: 'crispllvm', profile: 'wasm32-freestanding'})], ['completion']);
    assert.deepEqual([...codeLanguageCapabilities({language: 'c', runtime: null, profile: 'wasm32-freestanding'})], []);
    assert.deepEqual([...codeLanguageCapabilities({language: 'c', runtime: 'crispllvm', profile: 'stm32f103-console'})], ['completion']);
    assert.deepEqual([...codeLanguageCapabilities({language: 'javascript', runtime: 'crispllvm', profile: 'wasm32-freestanding'})], []);
});

test('STM32 completion uses the ARM headers and keeps prefix matches ahead of the editor limit', async () => {
    const macros = Array.from({length: 300}, (_, index) => ({name: 'MACRO_' + index, kind: 'macro'}));
    const {provider, seen} = harness({result: {ok: true, items: [...macros, ...items]}});
    const result = await provider.completion({...context, profile: 'stm32f103-console'}, {position});
    assert.equal(result.options[0].label, 'scale');
    assert.equal(seen[0].target, 'stm32f103-console');
    assert.deepEqual(seen[0].exports, []);
    const bad = createCrispLlvmCProvider({record: () => ({...record, targets: []}),
        inspect: async () => assert.fail('unsupported target must not inspect storage')});
    assert.equal(await bad.completion(context, {position}), null);
});

test('completion checks the active pin without rereading the compiler payload on every edit', async () => {
    for (const match of [true, false]) {
        let closes = 0;
        const open = async name => {
            assert.equal(name, record.cacheName);
            return {record: {manifestSha256: match ? record.integrity.manifest.sha256 : 'old'},
                read: () => assert.fail('availability check must not read binaries'), close: () => { closes++; }};
        };
        assert.equal((await completionInstallation({record, open})).complete, match);
        assert.equal(closes, 1);
    }
    assert.equal((await completionInstallation({record, open: async () => null})).complete, false);
    const {provider, seen} = harness();
    assert.equal(await provider.completion(context, {position: position - 2, explicit: false}), null);
    assert.equal(seen.length, 0);
    assert.ok(await provider.completion(context, {position: position - 2, explicit: true}));
});

test('C++ completion and overload help use editor.cpp and the exact requested library', async () => {
    const target = 'wasm32-wasi-console';
    const source = 'int scale(int, int);\nint main() { return scale(6, ';
    const label = 'int scale(int, int)';
    const from = label.lastIndexOf('int');
    const result = {items, signatures: [{signature: label, activeRange: [from, from + 3], activeParameter: 'int'},
        {signature: 'int scale(int, short)'}]};
    const seen = [];
    let support = false;
    const provider = createCrispLlvmCProvider({
        record: () => record, inspect: async () => ({complete: true}),
        compiler: async () => ({adapter: {ADAPTER_VERSION: '0.7.0'},
            manifest: {targets: {[target]: {libcxx: {request: {cxxLibrary: 'libc++'}}}}},
            compiler: {capabilities: async () => ({cxxLibraries: {[target]: support ? ['libc++'] : []}}),
                submit: req => { seen.push(req); return {result, cancel () {}}; }}})
    });
    const ctx = {...context, profile: 'wasm32-wasi-libcxx', source, llvmSignature: true};
    assert.deepEqual([...codeLanguageCapabilities(ctx)], ['completion', 'signature']);
    const cursor = {position: source.length, explicit: true};
    assert.equal(await provider.completion(ctx, cursor), null);
    assert.equal(await provider.signature(ctx, cursor), null);
    assert.deepEqual(seen, []);
    support = true;
    assert.ok(await provider.completion(ctx, cursor));
    const {CodeLanguageServiceSession} = await import('../overlay/scratch-gui/src/lib/code-language-service.js');
    const session = new CodeLanguageServiceSession({loadProvider: async () => provider});
    session.update({...ctx, sourceIdentity: 'cpp'});
    const reply = await session.request('signature', cursor);
    assert.equal(reply.value.label, label);
    assert.deepEqual(reply.value.activeRange, {from, to: from + 3});
    assert.equal(reply.value.text, 'int scale(int, short)');
    assert.equal(seen.length, 2);
    for (const req of seen) {
        assert.equal(req.cxxLibrary, 'libc++');
        assert.deepEqual(req.units, ['editor.cpp']);
        assert.equal(req.at.file, 'editor.cpp');
        assert.equal(req.operation, 'complete');
    }
    session.update({...ctx, profile: 'wasm32-wasi-cxx', sourceIdentity: 'cpp'});
    assert.equal(session.isCurrent(reply), false);
    assert.ok(await session.request('signature', cursor));
    assert.equal(Object.hasOwn(seen.at(-1), 'cxxLibrary'), false);
    session.dispose();
});

test('signature help rejects legacy adapters and never guesses a callback parameter span', async () => {
    const {provider, seen} = harness();
    assert.equal(await provider.signature(context, {position}), null);
    assert.deepEqual(seen, []);
    const {signatureHelp} = await import('../overlay/scratch-gui/src/lib/code-language-services/crispllvm-c.js');
    const callback = 'void (*fn)(int, int)';
    const label = `void apply(${callback}, int)`;
    const start = label.indexOf(callback);
    const item = {signature: label, activeParameter: callback, activeRange: [start, start + callback.length]};
    assert.deepEqual(signatureHelp([item], position).activeRange, {from: start, to: start + callback.length});
    for (const bad of [[0, 3], [-1, 2], null, [0, 100000], [1, 1]]) {
        assert.equal(signatureHelp([{...item, activeRange: bad}], position).activeRange, undefined);
    }
    assert.equal(signatureHelp([], position), null);
});
