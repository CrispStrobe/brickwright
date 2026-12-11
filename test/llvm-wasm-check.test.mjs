// SPDX-License-Identifier: BSD-3-Clause
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {scopeAfter} from './helpers/js-scope.mjs';
import {createCodeDocument, selectLlvmBuild} from '../overlay/scratch-gui/src/lib/code-source-document.js';
import * as route from '../overlay/scratch-gui/src/lib/llvm-wasm/llvm-route.js';
import {llvmPackIdentity, llvmPackRecord} from '../overlay/scratch-gui/src/lib/llvm-wasm/llvm-pack.js';
import {CodeProblemsSession, normalizeCodeProblems} from '../overlay/scratch-gui/src/lib/code-problems.js';

const importer = readFileSync(new URL('../overlay/scratch-gui/src/components/tw-pseudocode/pseudocode-importer.jsx',
    import.meta.url), 'utf8');
const options = {producer: route.LLVM_PRODUCER, sourceKind: 'authored'};
const source = '/* é 😀 */ int main(void) { return 42 }';
const context = {source, language: 'c', sourceIdentity: 'lesson', filename: 'editor.c'};
const point = source.indexOf('42') + 2;
const column = new TextEncoder().encode(source.slice(0, point)).length + 1;
const diagnostic = {file: 'editor.c', line: 1, column, severity: 'error', message: 'expected semicolon'};

test('the pin supplies the debug runtime and every analysis profile, without bundling the compiler', () => {
    const record = llvmPackRecord();
    assert.equal(record.version, '0.4.0');
    assert.equal(record.adapterVersion, '0.7.0');
    assert.equal(route.llvmSignatureAvailable(record), true);
    assert.ok(route.llvmCxxAvailable(record, route.llvmProfile('wasm32-wasi-libcxx')));
    assert.equal(record.integrity.manifest.sha256, 'a923bbc6d0b2973dea97632080d31050e5ca03d1e05309c1741fc7869ec08987');
    assert.equal(record.files.length, 287);
    assert.equal(record.bundled, false);
    for (const profile of Object.values(route.LLVM_PROFILES)) assert.ok(record.targets.includes(profile.target));
    assert.ok(record.files.includes('runtime/stm32f103-console/include/bw_console.h'));
});

test('UTF-8 byte locations become UTF-16 offsets, split characters and alien files stay unlocated', () => {
    const rows = normalizeCodeProblems(route.llvmProblemValue({diagnostics: [diagnostic, {...diagnostic, column: 5},
        {...diagnostic, file: 'foreign.h'}, {...diagnostic, column: 999}]}), context, options);
    assert.equal(rows[0].from, point);
    assert.equal(rows[0].column, point + 1);
    assert.deepEqual(rows.slice(1).map(row => row.from), [null, null, null]);
    assert.equal(rows[2].column, column);
});

// Run the actual importer method, with React state updates deliberately batched
// until after the worker request settles. All runner entry points are absent.
const fixture = (result, installed = true) => {
    const env = {...route, selectLlvmBuild, llvmPackRecord, llvmPackIdentity, pickLocale: () => 'en',
        inspectLlvmPack: async () => ({complete: installed})};
    const Editor = new Function(...Object.keys(env), `return class {
        async runCWithLlvm (profileId = DEFAULT_LLVM_PROFILE, checkOnly = false)
            ${scopeAfter(importer, 'async runCWithLlvm (profileId = DEFAULT_LLVM_PROFILE, checkOnly = false) {')}
        adoptCurrentLlvmPack () ${scopeAfter(importer, 'adoptCurrentLlvmPack () {')}
        cancelLlvmBuild () ${scopeAfter(importer, 'cancelLlvmBuild () {')}
    }`)(...Object.values(env));
    const editor = new Editor();
    const seen = [], queue = [];
    const codeDocument = {revision: 7};
    editor.props = {vm: {}, locale: 'en'};
    editor.state = {lang: 'c', buffers: {c: source}, codeDocument};
    editor.setState = patch => queue.push(patch);
    editor.flush = () => {
        for (const patch of queue) Object.assign(editor.state, typeof patch === 'function' ? patch(editor.state) : patch);
        queue.length = 0;
    };
    editor.activeCode = () => source;
    editor._codeProblems = new CodeProblemsSession();
    editor.beginCodeProblems = () => editor._codeProblems.begin(context);
    editor.codeProblemPatch = (ticket, error, opts) => ({batch: editor._codeProblems.publish(ticket, context, error, opts)});
    editor.llvmCompiler = async () => ({compiler: {submit: req => {
        seen.push(req);
        return {result: Promise.resolve(result), cancel: () => { editor.cancelled = true; }};
    }}});
    return {editor, seen, codeDocument};
};

test('an older pack identity blocks a C++ request until the user adopts the current one', async () => {
    const {editor, seen} = fixture({ok: true, stage: 'check', diagnostics: []});
    const profile = 'wasm32-wasi-cxx';
    const old = {packageId: 'crispllvm-wasm', version: '0.3.0',
        manifestSha256: '527242d220700e02f58b95ba425cb378f1c2f15462532cc967e7326d32dddc4b'};
    const code = 'int main() { return 42; }';
    const saved = selectLlvmBuild(createCodeDocument({lang: 'c', code}), old, profile);
    editor.state.buffers.c = code;
    editor.activeCode = () => code;
    editor.state.codeDocument = saved;
    await editor.runCWithLlvm(profile, true);
    editor.flush();
    assert.equal(seen.length, 0);
    assert.equal(editor.state.codeDocument, saved);
    assert.deepEqual(editor.state.llvmPackMismatch, saved.llvm);
    editor.adoptCurrentLlvmPack();
    editor.flush();
    assert.equal(editor.state.llvmPackMismatch, null);
    assert.deepEqual(editor.state.codeDocument, {...saved, llvm: {...llvmPackIdentity(llvmPackRecord()), profile}});
    await editor.runCWithLlvm(profile, true);
    editor.flush();
    assert.equal(seen.length, 1);
    assert.equal(seen[0].operation, 'check');
    assert.equal(editor.state.status, 'Syntax check passed.');
});

test('Check syntax reports errors, warnings or a clean result without running or changing the saved build', async () => {
    for (const level of ['error', 'warning', null]) {
        const {editor, seen, codeDocument} = fixture({ok: level !== 'error', stage: 'check', artifact: null,
            diagnostics: level ? [{...diagnostic, severity: level}] : []});
        await editor.runCWithLlvm('stm32f103-console', true);
        editor.flush();
        assert.equal(seen.length, 1);
        assert.equal(seen[0].operation, 'check');
        assert.equal(seen[0].target, 'stm32f103-console');
        assert.equal(editor.state.codeDocument, codeDocument);
        assert.equal(editor.state.running, false);
        assert.equal(editor.state.batch.problems.length, level ? 1 : 0);
        if (level) assert.equal(editor.state.batch.problems[0].from, point);
        else assert.equal(editor.state.status, 'Syntax check passed.');
    }
});

test('a missing pack, a cancellation or an edit cannot publish a syntax reply', async () => {
    const absent = fixture(null, false);
    await absent.editor.runCWithLlvm('wasm32-freestanding', true);
    assert.equal(absent.seen.length, 0);
    for (const action of ['cancel', 'edit']) {
        let finish;
        const {editor, seen} = fixture(new Promise(resolve => { finish = resolve; }));
        const pending = editor.runCWithLlvm('wasm32-wasi-console', true);
        await new Promise(resolve => setTimeout(resolve, 0));
        assert.equal(seen.length, 1);
        if (action === 'cancel') {
            editor.cancelLlvmBuild();
            assert.equal(editor.cancelled, true);
        } else editor.state.buffers = {c: source + ' '};
        finish({ok: false, diagnostics: [diagnostic]});
        await pending;
        editor.flush();
        assert.equal(editor.state.batch, undefined);
    }
});

const target = 'wasm32-wasi-console';
const standard = 'wasm32-wasi-libcxx';
const lite = 'wasm32-wasi-cxx';
const manifest = {targets: {[target]: {libcxx: {request: {cxxLibrary: 'libc++'}}}}};
const libraries = {cxxLibraries: {[target]: ['libc++']}};

test('the two C++ profiles differ only in the opt-in runtime and keep the .cpp unit throughout the request', () => {
    const tasks = [lite, standard].map(profile => route.llvmBuildRequest(source, {profile, documentId: 'lesson', revision: 3}));
    assert.deepEqual(tasks[0], {target, opt: '-O2', units: ['editor.cpp'], exports: [],
        files: {'editor.cpp': source}, sources: {'editor.cpp': {documentId: 'lesson', revision: 3}}});
    assert.deepEqual(tasks[1], {...tasks[0], cxxLibrary: 'libc++'});
    const record = {targets: [target], files: ['lib/libcxxrt-lite.a', 'libcxx/headers.bin', 'libcxx/lib/libc++.a',
        'libcxx/lib/libc++abi.a'].map(path => `runtime/${target}/${path}`)};
    for (const profile of [lite, standard]) {
        const selected = route.llvmProfile(profile);
        assert.ok(route.llvmCxxAvailable(record, selected));
        assert.equal(route.llvmCxxAvailable({...record, targets: []}, selected), false);
        for (const item of record.files) {
            const reduced = {...record, files: record.files.filter(file => file !== item)};
            assert.equal(route.llvmCxxAvailable(reduced, selected), item.includes('lite.a') === (profile === standard));
        }
    }
    assert.throws(() => route.llvmBuildRequest('bad', {profile: 'constructor'}), /Unknown LLVM profile/);
});

test('neither Run nor Check may silently substitute the lite runtime on an old or inconsistent adapter', async () => {
    for (const check of [true, false]) {
        for (const [metadata, caps] of [[{}, libraries], [manifest, {}], [manifest, {cxxLibraries: {[target]: 'libc++'}}]]) {
            const {editor, seen} = fixture(null);
            const handle = await editor.llvmCompiler();
            editor.llvmCompiler = async () => ({manifest: metadata, compiler: {...handle.compiler, capabilities: async () => caps}});
            await editor.runCWithLlvm(standard, check);
            editor.flush();
            assert.deepEqual(seen, []);
            assert.match(editor.state.status, /does not support libc\+\+/);
            assert.equal(editor.state.busy, false);
        }
    }
});

test('C++ syntax errors navigate to authored UTF-16 offsets, never to library headers', async () => {
    const {editor, seen} = fixture({ok: false, stage: 'check', diagnostics: [
        {...diagnostic, file: 'editor.cpp'}, {...diagnostic, file: 'vector'}]});
    const handle = await editor.llvmCompiler();
    editor.llvmCompiler = async () => ({manifest, compiler: {...handle.compiler, capabilities: async () => libraries}});
    const cpp = {...context, filename: 'editor.cpp'};
    editor.beginCodeProblems = () => editor._codeProblems.begin(cpp);
    editor.codeProblemPatch = (ticket, error, opts) => ({batch: editor._codeProblems.publish(ticket, cpp, error, opts)});
    await editor.runCWithLlvm(standard, true);
    editor.flush();
    assert.equal(seen[0].operation, 'check');
    assert.equal(seen[0].cxxLibrary, 'libc++');
    assert.deepEqual(editor.state.batch.problems.map(item => item.from), [point, null]);
});

test('an edit during capability discovery prevents submitting stale C++ source', async () => {
    const {editor, seen} = fixture(null);
    const handle = await editor.llvmCompiler();
    let release;
    editor.llvmCompiler = async () => ({manifest, compiler: {...handle.compiler,
        capabilities: () => new Promise(resolve => { release = resolve; })}});
    const pending = editor.runCWithLlvm(standard);
    await new Promise(resolve => setTimeout(resolve, 0));
    editor.state.buffers = {c: 'changed'};
    release(libraries);
    await pending;
    editor.flush();
    assert.deepEqual(seen, []);
    assert.equal(editor.state.running, false);
});

test('the Parameters control follows the adapter version recorded by the release pin', () => {
    for (const adapterVersion of [undefined, '0.5.0', '0.5.99', 'broken']) {
        assert.equal(route.llvmSignatureAvailable({adapterVersion}), false);
    }
    for (const adapterVersion of ['0.6.0', '0.7.0', '0.10.0', '1.0.0']) {
        assert.ok(route.llvmSignatureAvailable({adapterVersion}));
    }
});
