// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {compileFixture, compilerProfiles, discoverCorpus, referenceRun, trackedFiles} from '../scripts/audit-corpus.mjs';
import {prepareSource} from '../src/source.mjs';
import {compileSource} from '../src/compiler/index.mjs';

test('every tracked BASIC file is included exactly once in the corpus audit', async () => {
    const files = (await trackedFiles()).filter(filename => /\.(?:bas|bbc)$/i.test(filename));
    const corpus = await discoverCorpus();
    const actual = corpus.filter(fixture => fixture.id.startsWith('file:')).map(fixture => fixture.sourcePath);
    assert.deepEqual(actual, files);
    assert.equal(new Set(corpus.map(fixture => fixture.id)).size, corpus.length);
    assert.ok(corpus.some(fixture => fixture.id.startsWith('compiler:')));
    assert.ok(corpus.some(fixture => fixture.id.startsWith('interpreter:')));
    assert.ok(corpus.some(fixture => fixture.id.startsWith('formatting:')));
});

test('all repository programs and reusable fixtures generate C or the reviewed source diagnostic', async () => {
    const corpus = await discoverCorpus();
    for (const fixture of corpus) {
        const prepared = prepareSource(fixture.source, {filename: fixture.filename});
        for (const profile of compilerProfiles) {
            const result = compileFixture(fixture, profile);
            if (result.status === 'emitted') assert.deepEqual(result.sourceMap, prepared.sourceMap, fixture.id);
            else assert.equal(result.status, 'expected-refusal', fixture.id);
        }
    }
});

test('the corpus gate does not turn a new unsupported construct into a passing refusal', () => {
    assert.throws(() => compileFixture({id: 'file:new.bas', filename: 'new.bas',
        source: '100 PRINT USR(6*7)\n200 END\n'}, compilerProfiles[0]),
    error => error.code === 'forbidden-feature' && error.line === 1 && error.basicLine === 100);
    assert.throws(() => compileFixture({id: 'interpreter:fixed line input and byte input', filename: 'changed.bas',
        source: 'END\n'}, compilerProfiles[0]), /refusal unexpectedly became accepted/);
});

test('the deliberate cancellation example retains C emission and identifies its required execution host', async () => {
    const fixture = (await discoverCorpus()).find(entry => entry.filename === 'examples/compiler/compiled-app-cancel.bas');
    assert.ok(fixture);
    for (const profile of compilerProfiles) assert.equal(compileFixture(fixture, profile).status, 'emitted', profile.id);
    for (const backend of ['native', 'binary64']) {
        const reference = await referenceRun(fixture, backend, {});
        assert.equal(reference.status, 'unavailable-host-feature');
        assert.match(reference.reason, /controlled direct C application entry/);
        assert.match(reference.reason, /compiled-app-cancellation-native\.test\.mjs/);
    }
});

test('function-key VDU status retains its reviewed census refusal and both WASM routes', async () => {
    const fixture = (await discoverCorpus()).find(entry => entry.filename === 'examples/compiler/interactive-function-key.bas');
    assert.ok(fixture);
    for (const profile of compilerProfiles) {
        const result = compileFixture(fixture, profile);
        assert.equal(result.status, 'expected-refusal', profile.id);
        const {code, line, column, basicLine} = result.diagnostics[0];
        assert.deepEqual({code, line, column, basicLine},
            {code: 'unsupported-system-variable', line: 3, column: 11, basicLine: 3}, profile.id);
        assert.throws(() => compileFixture({...fixture, source: '\n' + fixture.source}, profile), /changed refusal line/);
        assert.throws(() => compileFixture({...fixture, source: fixture.source.replace('k%=@vdu%', 'k%= @vdu%')}, profile),
            /changed refusal column/);
    }
    for (const backend of ['native', 'binary64']) {
        const reference = await referenceRun(fixture, backend, {});
        assert.equal(reference.status, 'unavailable-host-feature', backend);
        assert.match(reference.reason, /full SDL host/);
    }
    for (const target of ['wasm32-wasi', 'wasm32-brickwright']) {
        const options = {filename: fixture.filename, target};
        const output = compileSource(fixture.source, options);
        assert.deepEqual(output.sourceMap, prepareSource(fixture.source, options).sourceMap, target);
        assert.equal(output.metadata.graphicsRevision, 13, target);
    }
});

test('the compiled soundboard keeps its precise console refusal and separate SDL execution gate', async () => {
    const fixture = (await discoverCorpus()).find(entry => entry.filename === 'examples/compiler/compiled-app-sound.bas');
    assert.ok(fixture);
    for (const profile of compilerProfiles) {
        const result = compileFixture(fixture, profile);
        assert.equal(result.status, 'expected-refusal', profile.id);
        const {code, line, column} = result.diagnostics[0];
        assert.deepEqual({code, line, column}, {code: 'unsupported-graphics-target', line: 3, column: 1});
        assert.throws(() => compileFixture({...fixture, source: '\n' + fixture.source}, profile), /changed refusal line/);
    }
    for (const backend of ['native', 'binary64']) {
        const reference = await referenceRun(fixture, backend, {});
        assert.equal(reference.status, 'unavailable-host-feature');
        assert.match(reference.reason, /compiled-app-sdl-audio\.test\.mjs/);
    }
});

test('six Electron lessons require the guest and compile on both explicit 6502 WebAssembly targets', async () => {
    const lessons = (await discoverCorpus()).filter(f => f.sourcePath.startsWith('examples/assembler/electron/'));
    assert.equal(lessons.length, 6);
    for (const lesson of lessons) {
        for (const profile of compilerProfiles) {
            const result = compileFixture(lesson, profile);
            assert.equal(result.status, 'expected-refusal', lesson.id);
            assert.equal(result.diagnostics[0].code, profile.numericProfile === 'native-bbcsdl'
                ? 'unsupported-assembler' : 'unsupported-memory-profile');
        }
        for (const backend of ['native', 'binary64']) {
            const result = await referenceRun(lesson, backend, {});
            assert.equal(result.status, 'unavailable-host-feature', lesson.id);
            assert.match(result.reason, /Electron memory map/);
        }
        for (const target of ['wasm32-wasi', 'wasm32-brickwright']) {
            const options = {filename: lesson.filename, assembler: 'nmos6502', target};
            const output = compileSource(lesson.source, options);
            assert.deepEqual(output.sourceMap, prepareSource(lesson.source, options).sourceMap, lesson.id);
        }
    }
});

test('all nineteen starter activities retain precise SDL boundaries in all census profiles', async () => {
    const fixtures = (await discoverCorpus()).filter(fixture => fixture.sourcePath.startsWith('examples/electron-starter/'));
    assert.equal(fixtures.length, 19);
    for (const fixture of fixtures) {
        for (const profile of compilerProfiles) {
            const result = compileFixture(fixture, profile);
            assert.equal(result.status, 'expected-refusal', `${fixture.id} ${profile.id}`);
            assert.equal(result.diagnostics[0].code,
                fixture.filename.endsWith('/intro.bas') ? 'unsupported-chain' : 'unsupported-graphics-target');
            assert.ok(result.diagnostics[0].line > 0);
            assert.ok(result.diagnostics[0].column > 0);
        }
        for (const backend of ['native', 'binary64']) {
            const reference = await referenceRun(fixture, backend, {});
            assert.equal(reference.status, 'unavailable-host-feature', `${fixture.id} ${backend}`);
            assert.match(reference.reason, /full SDL host/);
            assert.match(reference.reason, /electron-starter-sdl\.test\.mjs/);
            assert.match(reference.reason, /electron-starter-launch\.test\.mjs/);
            assert.match(reference.reason, /Compiler acceptance alone is not full runtime qualification/);
        }
    }
});

test('starter reviewed diagnostics reject moved source lines and columns', async () => {
    const fixture = (await discoverCorpus()).find(entry => entry.filename === 'examples/electron-starter/sketch.bas');
    assert.ok(fixture);
    assert.throws(() => compileFixture({...fixture, source: '\n' + fixture.source}, compilerProfiles[0]), /changed refusal line/);
    assert.throws(() => compileFixture({...fixture, source: fixture.source.replace('key$=FNsketchUpper$(INKEY$(5))',
        'key$=FNsketchUpper$( INKEY$(5))')}, compilerProfiles[0]), /changed refusal column/);
    assert.throws(() => compileFixture({...fixture, source: 'END\n'}, compilerProfiles[0]), /refusal unexpectedly became accepted/);
});
