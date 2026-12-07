// SPDX-License-Identifier: BSD-3-Clause
// node compare-defaults.mjs PR89_CHECKOUT PR90_CHECKOUT CANDIDATE_CHECKOUT
// Reference commits: #89 3b33a68e694d64a6dc2abe3317181ae8e86594f4,
// #90 d24aa29c593e991edc8cb0c153744ed5e9cb34c4. JSON goes to stdout.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {isDeepStrictEqual} from 'node:util';

const paths = process.argv.slice(2);
assert.equal(paths.length, 3, 'Expected PR89_CHECKOUT PR90_CHECKOUT CANDIDATE_CHECKOUT');
async function loadCheckout(path) {
    const git = (...args) => execFileSync('git', ['-C', path, ...args], {encoding: 'utf8'});
    // Fixture bytes come directly from HEAD. Check the on-disk compiler before importing it.
    git('diff', '--quiet', 'HEAD', '--', 'src', 'compiler-platforms');
    const load = file => import(pathToFileURL(resolve(path, file)));
    const {compileSource} = await load('src/compiler/index.mjs');
    const {SourceError} = await load('src/source.mjs');
    const {listCompilerTargets} = await load('src/compiler-target-catalog.mjs');
    return {identity: {commit: git('rev-parse', 'HEAD').trim(), srcTree: git('rev-parse', 'HEAD:src').trim()},
        targets: listCompilerTargets().map(t => t.id), source: file => git('show', 'HEAD:' + file),
        compileSource, SourceError};
}

function outcome(checkout, source, filename, target) {
    try {
        return {kind: 'emitted', ...checkout.compileSource(source, {filename, target})};
    } catch (error) {
        if (!(error instanceof checkout.SourceError)) throw error;
        // Preserve every mapped diagnostic field. Error.stack contains checkout-specific paths.
        return {kind: 'refused', type: error.constructor.name, message: error.message, ...error};
    }
}

function compare(reference, candidate, fixture, targets) {
    const source = reference.source(fixture);
    assert.equal(candidate.source(fixture), source, 'Changed input fixture: ' + fixture);
    const counts = {fixture, emitted: 0, refused: 0};
    for (const target of targets) {
        const previous = outcome(reference, source, fixture, target);
        const current = outcome(candidate, source, fixture, target);
        // Compare the entire C string, metadata, source map and diagnostics, or the entire refusal.
        const keys = new Set([...Object.keys(previous), ...Object.keys(current)]);
        const changed = [...keys].filter(key => !isDeepStrictEqual(previous[key], current[key]));
        assert.deepEqual(changed, [], `${fixture} on ${target}: changed ${changed.join(', ')}`);
        counts[current.kind]++;
    }
    return counts;
}

const [ide, boards, candidate] = await Promise.all(paths.map(loadCheckout));
assert.equal(ide.identity.commit, '3b33a68e694d64a6dc2abe3317181ae8e86594f4');
assert.equal(boards.identity.commit, 'd24aa29c593e991edc8cb0c153744ed5e9cb34c4');
assert.ok(ide.targets.every(target => candidate.targets.includes(target)), 'Candidate lost a #89 target');
assert.ok([boards, candidate].every(c => c.targets.includes('zx-spectrum-rom')), 'Spectrum target is missing');
const compact = 'examples/compiler/targets/compact.bas';
const fixtures = [compact, 'examples/compiler/targets/portable.bas', 'examples/compiler/array-parameters.bas',
    'examples/compiler/return-parameters.bas', 'examples/compiler/graphics.bas', 'examples/runtime-error.bas',
    'examples/compiler/interactive-escape-trapped.bas'];
const shared = fixtures.map(fixture => compare(ide, candidate, fixture, ide.targets));
const spectrum = compare(boards, candidate, compact, ['zx-spectrum-rom']);
const results = [...shared, spectrum];
console.log(JSON.stringify({node: process.version, references: {ide: ide.identity, boards: boards.identity},
    candidate: candidate.identity, sharedTargetCount: ide.targets.length, shared, spectrum,
    totals: {emitted: results.reduce((n, row) => n + row.emitted, 0), refused: results.reduce((n, row) => n + row.refused, 0)}}, null, 2));
