// SPDX-License-Identifier: BSD-3-Clause
// The lightweight interpreter still refuses routine addresses. Compiled
// WASM supports checked handles without the native memory profile.
import assert from 'node:assert/strict';
import test from 'node:test';
import {createWasmSession} from '../index.mjs';
import {compileSource, CompileError} from '../src/compiler/index.mjs';
import {indirectWasmForms} from './compiler-indirect-call-cases.mjs';

for (const fixture of indirectWasmForms)
    test(`indirect calls / BBCSDL WASM: ${fixture.name}`, async t => {
        const session = createWasmSession();
        t.after(() => session.dispose?.());
        const reference = await session.run(fixture.source, {filename: 'indirect.bas'});
        assert.equal(reference.status, 'completed', JSON.stringify(reference));
        assert.equal(reference.text, fixture.output);
        assert.throws(() => compileSource(fixture.source, {filename: 'indirect.bas', numericProfile: 'binary64'}), error =>
            error instanceof CompileError && error.code === 'unsupported-memory-profile');
        for (const target of ['wasm32-wasi', 'wasm32-brickwright']) {
            const {c} = compileSource(fixture.source, {filename: 'indirect.bas', target});
            assert.match(c, /^#define CB_HAS_ROUTINES/m);
            assert.doesNotMatch(c, /^#define CB_HAS_RAW_MEMORY/m);
        }
    });
