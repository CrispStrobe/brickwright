// SPDX-License-Identifier: BSD-3-Clause
// The WASM reference has no routine addresses: every form is error 255
// there, and the compiled binary64 routes refuse the forms at compile time.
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
        for (const options of [{numericProfile: 'binary64'}, {target: 'wasm32-wasi'}])
            assert.throws(() => compileSource(fixture.source, {filename: 'indirect.bas', ...options}), error =>
                error instanceof CompileError && error.code === 'unsupported-memory-profile');
    });
