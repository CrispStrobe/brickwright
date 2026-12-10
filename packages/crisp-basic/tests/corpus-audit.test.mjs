// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {compileFixture, compilerProfiles, discoverCorpus, referenceRun, trackedFiles} from '../scripts/audit-corpus.mjs';
import {prepareSource} from '../src/source.mjs';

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
