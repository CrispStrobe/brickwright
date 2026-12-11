// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {runCompiledWasm} from '../src/compiled-wasm.mjs';
import {createCompiledWasmSession, runCompiledWasmInWorker} from '../src/compiled-wasm-session.mjs';
import {compiledSessionFixture} from './fixtures/compiled-wasm-session-fixtures.mjs';

test('guest RAM starts fresh and assembler selection lasts for exactly one worker run', async t => {
    const session = createCompiledWasmSession();
    t.after(() => session.dispose());
    const bytes = compiledSessionFixture('assembler');
    const module = await WebAssembly.compile(bytes);
    for (const application of [bytes, module]) {
        const options = {assembler: 'nmos6502'};
        const pending = session.run(application, options);
        options.assembler = 'unknown'; // already snapshotted
        const result = await pending;
        assert.equal(result.exitCode, 0);
        assert.equal(result.stdout.length, 0);
        assert.equal(result.stderr.length, 0);
        await assert.rejects(session.run(application), {code: 'missing-assembler'});
        assert.equal(session.state, 'idle');
    }
});

test('direct and one-shot worker hosts require the same assembler opt-in', async () => {
    const application = compiledSessionFixture('assembler');
    for (const run of [runCompiledWasm, runCompiledWasmInWorker]) {
        await assert.rejects(run(application), {code: 'missing-assembler'});
        assert.equal((await run(application, {assembler: 'nmos6502'})).exitCode, 0);
    }
});
