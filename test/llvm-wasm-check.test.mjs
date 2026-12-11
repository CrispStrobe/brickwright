// SPDX-License-Identifier: BSD-3-Clause
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {scopeAfter} from './helpers/js-scope.mjs';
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
    assert.equal(record.version, '0.3.0');
    assert.equal(record.integrity.manifest.sha256, '527242d220700e02f58b95ba425cb378f1c2f15462532cc967e7326d32dddc4b');
    assert.equal(record.files.length, 282);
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
    const env = {...route, llvmPackRecord, llvmPackIdentity, pickLocale: () => 'en',
        inspectLlvmPack: async () => ({complete: installed})};
    const Editor = new Function(...Object.keys(env), `return class {
        async runCWithLlvm (profileId = DEFAULT_LLVM_PROFILE, checkOnly = false)
            ${scopeAfter(importer, 'async runCWithLlvm (profileId = DEFAULT_LLVM_PROFILE, checkOnly = false) {')}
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
