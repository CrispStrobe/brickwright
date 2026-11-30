// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {compileSource} from '../src/compiler/index.mjs';
import {listCompilerTargets, resolveCompilerTarget} from '../src/compiler-targets.mjs';

const reference = JSON.parse(await readFile(new URL('../compiler-platforms/target-reference.json', import.meta.url)));
const source = await readFile(new URL('../examples/compiler/targets/compact.bas', import.meta.url), 'utf8');

test('every pinned reference application target resolves to an independent CrispBASIC compiler route', () => {
    assert.equal(reference.applicationTargets.length, 34);
    const targets = listCompilerTargets(), matched = new Set();
    assert.equal(new Set(targets.map(target => target.id)).size, targets.length);
    for (const name of reference.applicationTargets) {
        const target = resolveCompilerTarget(name);
        assert.ok(['crispbasic-c99', 'crispbasic-c89'].includes(target.backend));
        assert.ok(target.toolchain && target.format && typeof target.extension === 'string');
        matched.add(target.id);
    }
    assert.equal(matched.size, 33); // Two historical host routes share native C.
    assert.deepEqual(targets.filter(target => !matched.has(target.id)).map(target => target.id), reference.additionalCrispBasicTargets);
    assert.throws(() => resolveCompilerTarget('wasm-tools'), /Unknown compiler target/);
});

test('all 34 canonical routes compile the same BASIC source through the existing parser and own C generators', () => {
    for (const target of listCompilerTargets()) {
        const result = compileSource(source, {filename: 'target-coverage.bas', target: target.id});
        assert.equal(result.metadata.independentImplementation, true, target.id);
        assert.equal(result.metadata.interpreterEmbedded, false, target.id);
        assert.equal(result.metadata.numericProfile, target.numericProfile, target.id);
        assert.doesNotMatch(result.c, /cowfe|cowbe|cowlink|#include.*cowgol/i, target.id);
        assert.match(result.c, /CrispBASIC/);
    }
});
