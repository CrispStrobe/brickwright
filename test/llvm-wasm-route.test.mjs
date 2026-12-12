import {test} from 'node:test';
import assert from 'node:assert/strict';
import {LLVM_FILENAME, LLVM_PRODUCER, llvmBuildRequest, llvmProblemValue, llvmProfile, llvmProfileForRoute, runLlvmExport}
    from '../overlay/scratch-gui/src/lib/llvm-wasm/llvm-route.js';
import {codeLanguageRoutes} from '../overlay/scratch-gui/src/lib/bw-matrix/code-languages.js';
import {examplesForCode, matchesCodeExampleScope} from '../overlay/scratch-gui/src/lib/code-example-library.js';
import {BASIC_LLVM_PROFILE} from '../overlay/scratch-gui/src/lib/llvm-wasm/llvm-basic.js';
import {normalizeCodeProblems} from '../overlay/scratch-gui/src/lib/code-problems.js';
import {requireLlvm, validateCodeDocumentShape} from '../overlay/scratch-gui/src/lib/code-source-document-record.js';
import {selectLlvmBuild, clearLlvmBuild} from '../overlay/scratch-gui/src/lib/code-source-document.js';

test('the freestanding profile declares one explicit export and no implicit run', () => {
    const request = llvmBuildRequest('int main(void){return 42;}', {documentId: 'doc-1', revision: 3,
        packageIdentity: {manifestSha256: 'c'.repeat(64)}});
    assert.deepEqual(request, {target: 'wasm32-unknown-unknown', opt: '-O0', units: [LLVM_FILENAME], exports: ['main'],
        files: {[LLVM_FILENAME]: 'int main(void){return 42;}'},
        sources: {[LLVM_FILENAME]: {documentId: 'doc-1', revision: 3}}, package: {manifestSha256: 'c'.repeat(64)}});
    assert.throws(() => llvmBuildRequest('', {profile: 'native-linux'}), /Unknown LLVM profile/);
});

test('the WASI console profile runs main via crt1 (no exports) and maps to its own route row', () => {
    const request = llvmBuildRequest('#include <stdio.h>\nint main(void){puts("hi");return 0;}', {profile: 'wasm32-wasi-console'});
    assert.equal(request.target, 'wasm32-wasi-console');
    assert.deepEqual(request.exports, []);
    assert.equal(llvmProfile('wasm32-wasi-console').kind, 'wasi');
    assert.equal(llvmProfileForRoute('llvm-wasi').id, 'wasm32-wasi-console');
    assert.equal(llvmProfileForRoute('llvm-wasm').id, 'wasm32-freestanding');
    assert.equal(llvmProfileForRoute('direct-c'), null);
});

test('the WASI C and compiled BASIC catalogs each offer twelve route-specific lessons', () => {
    const {route, action} = llvmProfile('wasm32-wasi-console');
    const specs = [
        {language: 'c', route, prefix: `c-${route}-`, runProfile: action},
        {language: 'basic', route: BASIC_LLVM_PROFILE, prefix: `basic-${BASIC_LLVM_PROFILE}-`,
            basicProfile: BASIC_LLVM_PROFILE}
    ];
    for (const {language, route, prefix, ...profile} of specs) {
        const scope = {machine: 'stage', language, ...profile};
        assert.ok(codeLanguageRoutes(language, null).some(option => option.id === route));
        const lessons = examplesForCode.filter(example => example.id.startsWith(prefix));
        assert.equal(new Set(lessons.map(({title}) => title.en)).size, 12);
        for (const lesson of lessons) {
            assert.ok(matchesCodeExampleScope(lesson, scope), lesson.id);
            assert.equal(matchesCodeExampleScope(lesson, {...scope, machine: 'arduino-uno'}), false, lesson.id);
            assert.equal(matchesCodeExampleScope(lesson, language === 'c' ?
                {...scope, runProfile: llvmProfile('wasm32-freestanding').action} :
                {...scope, basicProfile: 'crispbasic'}), false, lesson.id);
        }
    }
});

test('Clang diagnostics become located Problems on editor.c; link errors stay unlocated', () => {
    const source = '#include "nope.h"\nint main(void) { return 42 }\n';
    const value = llvmProblemValue({ok: false, stage: 'compile', diagnostics: [
        {stage: 'compile', severity: 'error', code: 'missing-include', file: 'editor.c', line: 1, column: 10, message: "'nope.h' file not found"},
        {stage: 'compile', severity: 'error', code: 'compile-error', file: 'editor.c', line: 2, column: 27, message: "expected ';' after return statement"},
        {stage: 'compile', severity: 'note', file: 'editor.c', line: 2, column: 1, message: 'ignored note'},
        {stage: 'link', severity: 'error', code: 'undefined-symbol', symbol: 'helper', message: 'undefined symbol: helper'}
    ]});
    const context = {sourceIdentity: 'ed', source, language: 'c', filename: 'editor.c', revision: 1};
    const rows = normalizeCodeProblems(value, context, {producer: LLVM_PRODUCER, sourceKind: 'authored'});
    assert.equal(rows.length, 3, 'notes are not Problems');
    assert.deepEqual(rows.slice(0, 2).map(r => [r.code, r.locationKind, r.from]), [
        ['missing-include', 'point', 9], ['compile-error', 'point', source.indexOf('42 }') + 2]]);
    assert.equal(rows[2].code, 'undefined-symbol');
    assert.equal(rows[2].locationKind, null);
    assert.equal(rows[2].filename, 'link');
    // Another language's producer never gets editor offsets from these rows.
    const foreign = normalizeCodeProblems(value, {...context, language: 'basic'}, {producer: LLVM_PRODUCER, sourceKind: 'authored'});
    assert.ok(foreign.every(r => r.from === null));
});

const fakeWorker = behaviour => () => {
    const worker = {terminated: false, terminate () { this.terminated = true; },
        postMessage (data) { behaviour(worker, data); }};
    return {worker, release: () => { worker.released = true; }};
};

test('runLlvmExport returns the value, refuses missing artifacts, stops and times out', async () => {
    assert.throws(() => runLlvmExport(null, 'main'), /refusing to run/);
    let made;
    const ok = runLlvmExport(new Uint8Array([0, 97, 115, 109]), 'main', {createWorker: () => {
        made = fakeWorker((w, data) => setTimeout(() => w.onmessage({data: {ok: true, value: data.entry === 'main' ? 42 : 0}})))();
        return made;
    }});
    assert.deepEqual(await ok.result, {value: 42});
    assert.equal(made.worker.terminated, true);
    assert.equal(made.worker.released, true);

    const hung = runLlvmExport(new Uint8Array([1]), 'main', {createWorker: fakeWorker(() => {})});
    hung.stop();
    await assert.rejects(hung.result, e => e.code === 'stopped');
    const slow = runLlvmExport(new Uint8Array([1]), 'main', {timeoutMs: 20, createWorker: fakeWorker(() => {})});
    await assert.rejects(slow.result, e => e.code === 'timeout');
    const failing = runLlvmExport(new Uint8Array([1]), 'main', {createWorker: fakeWorker(w =>
        setTimeout(() => w.onmessage({data: {ok: false, message: 'module requires undeclared imports: env.puts'}})))});
    await assert.rejects(failing.result, e => e.code === 'failed' && /undeclared imports/.test(e.message));
});

test('a saved C document keeps the exact pack identity and profile', () => {
    const identity = {packageId: 'crispllvm-wasm', version: '0.1.0', manifestSha256: 'd'.repeat(64)};
    const base = {version: 1, lang: 'c', selectedLang: 'c', code: 'int main(void){return 48;}', revision: 2, target: null,
        runtime: null, generationOptions: {}, execution: null, projections: {}};
    const saved = selectLlvmBuild(validateCodeDocumentShape(base), identity, llvmProfile('wasm32-freestanding').id);
    const reopened = JSON.parse(JSON.stringify(saved));
    assert.deepEqual(validateCodeDocumentShape(reopened).llvm, {...identity, profile: 'wasm32-freestanding'});
    assert.equal(reopened.code, base.code);
    // Choosing another C route drops only the pack selection.
    const cleared = clearLlvmBuild(reopened);
    assert.equal(Object.hasOwn(cleared, 'llvm'), false);
    assert.deepEqual({...cleared}, {...base});
    assert.equal(clearLlvmBuild(base), base);
    for (const bad of [{...identity, profile: 'x', extra: 1}, {...identity, manifestSha256: 'D'.repeat(64), profile: 'p'},
        {...identity, packageId: 'sdcc-wasm', profile: 'p'}]) {
        assert.throws(() => requireLlvm(bad), /invalid LLVM pack selection/);
    }
});

test('every LLVM profile names the Run button the Code toolbar keys its choice by', async () => {
    const {readFileSync} = await import('node:fs');
    const importer = readFileSync(new URL('../overlay/scratch-gui/src/components/tw-pseudocode/pseudocode-importer.jsx',
        import.meta.url), 'utf8');
    const {LLVM_PROFILES} = await import('../overlay/scratch-gui/src/lib/llvm-wasm/llvm-route.js');
    for (const profile of Object.values(LLVM_PROFILES)) {
        assert.match(profile.action, /^bw-run-c-llvm/);
        assert.ok(importer.includes(`data-testid={menu ? '${profile.action}-menu' : '${profile.action}'}`),
            `${profile.id}: no Run button with test id ${profile.action}`);
    }
    // A saved document reopens on that button: the preference is the action, never the matrix route id.
    const preference = importer.slice(importer.indexOf('    codeActionPreference (key) {'),
        importer.indexOf('    setCodeActionPreference (key, selected) {'));
    assert.match(preference, /llvmProfile\(this\.state\.codeDocument\.llvm\.profile\)[^\n]*\.action/);
    assert.doesNotMatch(preference, /return LLVM_ROUTE_ID/);
});

test('the remaining LLVM and MikeOS galleries have twelve profile-specific titles', async () => {
    const {examplesForCode, matchesCodeExampleScope} = await import('../overlay/scratch-gui/src/lib/code-example-library.js');
    const scopes = [
        ['stage', 'wasm'], ['stage', 'cxx'], ['stage', 'libcxx'], ['stage', 'stm32'],
        ['arduino-uno', 'avr'], ['arduino-nano', 'avr'], ['atmega328p', 'avr'], ['eater6502', 'mos']
    ];
    for (const [machine, route] of scopes) {
        const runProfile = route === 'wasm' ? 'bw-run-c-llvm' : `bw-run-c-llvm-${route}`;
        const examples = examplesForCode.filter(example => example.runProfile === runProfile &&
            matchesCodeExampleScope(example, {machine, language: 'c', runProfile}));
        assert.equal(new Set(examples.map(example => example.title.en)).size, 12, `${machine}/${route}`);
        assert.ok(examples.every(example => example.routes.includes('llvm-' + route)));
        assert.ok(examples.every(example => !matchesCodeExampleScope(example,
            {machine, language: 'c', runProfile: 'bw-ack-run'})));
    }
    const examples = examplesForCode.filter(example => example.profile === 'mikeos-basic' &&
        matchesCodeExampleScope(example, {machine: 'i80386', language: 'basic', basicProfile: 'mikeos-basic'}));
    assert.equal(new Set(examples.map(example => example.title.en)).size, 12);
    assert.ok(examples.every(example => !matchesCodeExampleScope(example,
        {machine: 'i80386', language: 'basic', basicProfile: 'gwbasic-dos'})));
});
