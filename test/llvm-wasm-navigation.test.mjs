// SPDX-License-Identifier: BSD-3-Clause
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {scopeAfter} from './helpers/js-scope.mjs';
import {CodeLanguageServiceSession, codeLanguageCapabilities} from '../overlay/scratch-gui/src/lib/code-language-service.js';
import {readInspectionFiles} from '../overlay/scratch-gui/src/lib/code-inspection-files.js';
import {clangPosition, createCrispLlvmCProvider} from '../overlay/scratch-gui/src/lib/code-language-services/crispllvm-c.js';
import {clangRange} from '../overlay/scratch-gui/src/lib/llvm-wasm/llvm-navigation.js';
import {llvmPackRecord} from '../overlay/scratch-gui/src/lib/llvm-wasm/llvm-pack.js';
import * as route from '../overlay/scratch-gui/src/lib/llvm-wasm/llvm-route.js';

const preview = {...llvmPackRecord(), adapterVersion: '0.8.0'};
const pin = preview.integrity.manifest.sha256;
const source = '#include "calc.h"\n/* 🧭 */ int main(void) { return scale(6); }';
const position = source.indexOf('scale') + 2;
const files = Object.freeze({'calc.h': 'int scale(int);',
    'calc.c': '#include "calc.h"\n/* ä 🏁 */ int scale(int n) { return n * 7; }'});
const context = {language: 'c', runtime: 'crispllvm', source, sourceIdentity: 'project:1', revision: 4,
    profile: 'wasm32-freestanding', llvmNavigation: true, llvmManifest: pin, inspectionFiles: files};
const location = (file, text) => ({file, ...clangPosition(text, text.indexOf('scale')), length: 5});
const makeSession = ({patch = () => {}, pack = preview, operations = ['hover', 'definition'],
    inspect = () => ({complete: true}), manifest = pin} = {}) => {
    const seen = [];
    const adapter = {ADAPTER_VERSION: pack.adapterVersion, requestDigest: async () => 'd'.repeat(64)};
    const compiler = {
        capabilities: async () => ({operations, adapter: adapter.ADAPTER_VERSION, package: {manifestSha256: manifest}}),
        submit: query => {
            seen.push(query);
            const result = {ok: true, jobId: 'job-1', adapter: adapter.ADAPTER_VERSION,
                operation: query.operation, stage: query.operation, at: {...query.at},
                request: {sources: structuredClone(query.sources), digest: 'd'.repeat(64)},
                symbol: {name: 'scale', type: 'int (int)', kind: 'FunctionDecl',
                    range: location('editor.c', source), declaration: location('calc.h', files['calc.h'])},
                definition: location('calc.c', files['calc.c']), ambiguous: false};
            patch(result);
            return {id: 'job-1', result: Promise.resolve(result), cancel () {}};
        }
    };
    const provider = createCrispLlvmCProvider({record: () => pack, inspect, compiler: async () => ({adapter, compiler})});
    const session = new CodeLanguageServiceSession({loadProvider: () => provider});
    session.update(context);
    return {seen, session};
};

const olderPack = () => ({...llvmPackRecord(), adapterVersion: '0.7.0'});

test('Code advertises navigation only with an eligible pin and no saved pack conflict', () => {
    const sourceCode = readFileSync(new URL('../overlay/scratch-gui/src/components/tw-pseudocode/pseudocode-importer.jsx',
        import.meta.url), 'utf8');
    const env = {...route, llvmPackRecord: () => pack};
    let pack = olderPack();
    const Editor = new Function(...Object.keys(env), 'return class { codeLanguageServiceContext () ' +
        scopeAfter(sourceCode, 'codeLanguageServiceContext () {') + '}')(...Object.values(env));
    const editor = new Editor();
    editor.state = {lang: 'c'};
    editor.codeDevice = () => null;
    editor.codeActionPreference = () => route.llvmProfile('wasm32-freestanding').action;
    const capabilities = () => codeLanguageCapabilities(editor.codeLanguageServiceContext());
    assert.deepEqual(capabilities(), ['completion', 'signature']);
    pack = llvmPackRecord();
    assert.deepEqual(capabilities(), ['completion', 'signature', 'hover', 'definition']);
    editor.state.codeDocument = {llvm: {manifestSha256: 'b'.repeat(64)}};
    assert.deepEqual(capabilities(), ['completion', 'signature']);
    editor.codeDevice = () => 'arduino-uno';
    assert.deepEqual(capabilities(), []);
    for (const v of ['0.7.0', '0.8.0-pre', '0.80', undefined]) {
        assert.equal(route.llvmNavigationAvailable({adapterVersion: v}), false);
    }
});

test('physical UTF-8 token columns become exact UTF-16 editor offsets, including CRLF, CR and astral characters', () => {
    const raw = 'a\r\nb\r/* ✚ */ 🧭é';
    const offset = raw.indexOf('🧭');
    assert.deepEqual(clangPosition(raw, offset), {line: 3, column: 11});
    assert.equal(clangPosition(raw, offset + 1), null);
    assert.equal(clangPosition(raw, 2), null);
    assert.equal(clangPosition(raw, -1), null);
    assert.deepEqual(clangRange(raw, {line: 3, column: 11, length: 6}), {from: offset - 1, to: offset + 2});
    for (const [line, column, length] of [[3, 12, 3], [3, 11, 5], [3, 11, 7], [3, 11, 0], [4, 1, 1]]) {
        assert.equal(clangRange(raw, {line, column, length}), null);
    }
});

test('file inspection admits flat UTF-8 snapshots within the Worker limits and rejects collisions before reading', async () => {
    const file = (name, text = 'int i;') => new File([text], name);
    const input = [file('calc.h'), file('calc.c', 'int n;\r\n')];
    const read = await readInspectionFiles(input, context);
    assert.ok(Object.isFrozen(read));
    assert.equal(read['calc.c'], 'int n;\n');
    for (const selection of [[file('../calc.c')], [file('editor.c')], [file('body.cpp')], [file('a.h', '\0')],
        [file('a.h'), file('a.h')], [file('a.c', new Uint8Array([255]))], [{name: 'a.c', size: 1048577}],
        Array.from({length: 8}, (_, i) => file('f' + i + '.c'))]) {
        await assert.rejects(readInspectionFiles(selection, context));
    }
    const cpp = {...context, profile: 'wasm32-wasi-cxx'};
    assert.ok(await readInspectionFiles([file('body.cpp')], cpp));
    await assert.rejects(readInspectionFiles([file('body.c'), file('body.cpp')], cpp));
});

test('hover and definition submit the current sources, pin, target and cursor and map a foreign body', async () => {
    const {session, seen} = makeSession();
    const hover = await session.request('hover', {position});
    const target = await session.request('definition', {position});
    assert.equal(hover.value.signature, 'scale · int (int)');
    assert.equal(hover.value.text, 'FunctionDecl · calc.h:1');
    assert.equal(source.slice(hover.value.from, hover.value.to), 'scale');
    assert.equal(target.value.file, 'calc.c');
    assert.equal(files['calc.c'].slice(target.value.from, target.value.to), 'scale');
    assert.equal(seen[0].target, 'wasm32-unknown-unknown');
    assert.deepEqual(seen[1].at, {file: 'editor.c', ...clangPosition(source, position)});
    assert.deepEqual(seen[1].units, ['editor.c', 'calc.c']);
    assert.deepEqual(seen[1].files, {'editor.c': source, ...files});
    assert.equal(seen[1].package.manifestSha256, pin);
    assert.equal(seen[1].sources['calc.h'].revision, 4);
    session.update({...context, inspectionFiles: Object.freeze({...files})});
    assert.ok(!session.isCurrent(target));
    assert.ok(!session.isCurrent(hover));
});

test('older adapters, absent capabilities and package mismatches send no requests', async () => {
    for (const settings of [{pack: olderPack()}, {operations: ['hover']}, {manifest: 'wrong'},
        {inspect: () => ({complete: false})}]) {
        const {session, seen} = makeSession(settings);
        assert.equal(await session.request('definition', {position}), null);
        assert.equal(seen.length, 0);
    }
    let count = 0;
    const removed = makeSession({inspect: () => ({complete: ++count === 1})});
    assert.equal(await removed.session.request('hover', {position}), null);
    assert.equal(removed.seen.length, 1);
});

test('mismatched query echoes, ambiguous bodies, foreign tokens and split spans never select source', async () => {
    for (const patch of [r => { r.at.column++; }, r => { r.operation = 'hover'; }, r => { r.stage = 'compile'; },
        r => { r.request.digest = 'bad'; }, r => { r.request.sources['calc.c'].revision++; }, r => { r.ok = false; },
        r => { r.jobId = 'job-2'; }, r => { r.ambiguous = true; }, r => { r.definition = null; },
        r => { r.definition.file = 'other.c'; }, r => { r.definition.column++; }, r => { r.symbol.range.length--; },
        r => { r.adapter = '0.7.0'; }, r => { r.symbol.declaration.file = 'stdlib.h'; }]) {
        const {session, seen} = makeSession({patch});
        assert.equal(await session.request('definition', {position}), null, String(patch));
        assert.equal(seen.length, 1);
    }
});

test('navigation qualification rejects unpublished, inconsistent or unknown release bytes before installation', async () => {
    const {navigationPack} = await import('../scripts/lib/llvm-navigation-pack.mjs');
    const seen = [];
    const record = structuredClone(llvmPackRecord());
    await assert.rejects(navigationPack(undefined, async url => {
        seen.push(url);
        return new Response('not published', {status: 404});
    }), /HTTP 404/);
    assert.equal(seen.length, 2);
    assert.ok(seen.some(url => new URL(url).hostname === 'github.com' && url.endsWith('/v0.5.0/manifest.json')));
    assert.ok(seen.some(url => new URL(url).hostname === 'crispstrobe.github.io' && url.endsWith('/0.5.0/manifest.json')));
    await assert.rejects(navigationPack(undefined, async url => new Response(url)), /manifests differ/);
    await assert.rejects(navigationPack(undefined, async () => new Response('{}')), /unexpected published manifest/);
    assert.deepEqual(llvmPackRecord(), record);
});

test('a wrong local candidate fails closed without contacting the public mirror', async t => {
    const {navigationPack} = await import('../scripts/lib/llvm-navigation-pack.mjs');
    const {mkdtemp, writeFile, rm} = await import('node:fs/promises');
    const {tmpdir} = await import('node:os');
    const {join} = await import('node:path');
    const dir = await mkdtemp(join(tmpdir(), 'llvm-navigation-'));
    t.after(() => rm(dir, {recursive: true, force: true}));
    await writeFile(join(dir, 'manifest.json'), JSON.stringify({version: '0.5.0', adapter: '0.8.0'}));
    await assert.rejects(navigationPack(dir, () => assert.fail('unexpected fetch')), /unexpected main build manifest/);
});
