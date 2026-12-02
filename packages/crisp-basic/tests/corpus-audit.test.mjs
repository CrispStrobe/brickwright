// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {compileFixture, compilerProfiles, discoverCorpus, trackedFiles} from '../scripts/audit-corpus.mjs';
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
        source: '100 PRINT EVAL("6*7")\n200 END\n'}, compilerProfiles[0]),
    error => error.code === 'forbidden-feature' && error.line === 1 && error.basicLine === 100);
    assert.throws(() => compileFixture({id: 'interpreter:fixed line input and byte input', filename: 'changed.bas',
        source: 'END\n'}, compilerProfiles[0]), /refusal unexpectedly became accepted/);
});
