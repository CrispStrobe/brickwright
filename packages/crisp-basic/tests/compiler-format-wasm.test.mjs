// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {createWasmSession} from '../index.mjs';
import {registerCompilerParity} from './compiler-parity-runner.mjs';
import {workspace, build, execute} from './compiler-regression-helpers.mjs';
import {compilerFormatFixtures} from './compiler-format-fixtures.mjs';

registerCompilerParity({name: 'binary64 numeric format', numericProfile: 'binary64',
    createSession: () => createWasmSession(), fixtures: compilerFormatFixtures});

for (const fixture of compilerFormatFixtures) {
    test(`independent AVR decimal formatter / BBCSDL binary64: ${fixture.name}`, async t => {
        const directory = await workspace(t);
        const session = createWasmSession();
        t.after(() => session.dispose());
        const reference = await session.run(fixture.source, {filename: 'format.bas'});
        assert.equal(reference.status, 'completed', JSON.stringify(reference));
        const compiled = await execute(await build(directory, fixture.source, ['-DCB_TEST_AVR_DECIMAL=1'], 'binary64'));
        assert.equal(compiled.status, 0, compiled.stderr.toString());
        assert.deepEqual(compiled.stdout, Buffer.from(reference.output));
        assert.equal(compiled.stderr.length, 0);
    });
}
