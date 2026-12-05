// SPDX-License-Identifier: BSD-3-Clause
// Routine addresses and indirect PROC/FN calls compared byte for byte with
// the native BBCSDL console reference (.build/crispbasic-native, whose
// @lib$ is .build/lib, byte-identical to ide/libraries.lock.json).
import assert from 'node:assert/strict';
import test from 'node:test';
import {dirname, join} from 'node:path';
import {createNativeSession} from '../src/native-session.mjs';
import {loadLockedLibraries} from '../src/library-lock.mjs';
import {executable, nativeOptions} from './native-test-target.mjs';
import {indirectCases, indirectLibraryCases, indirectRuntimeRefusals} from './compiler-indirect-call-cases.mjs';
import {compiledRun} from './compiler-indirect-call-runner.mjs';

const libraries = loadLockedLibraries({directory: join(dirname(executable), 'lib')});
for (const fixture of [...indirectCases, ...indirectLibraryCases])
    test(`indirect calls / BBCSDL native: ${fixture.name}`, async t => {
        const session = createNativeSession(nativeOptions());
        t.after(() => session.dispose());
        const reference = await session.run(fixture.source, {filename: 'indirect.bas'});
        assert.equal(reference.status, 'completed', JSON.stringify(reference));
        const result = await compiledRun(t, fixture.source, {libraries});
        assert.equal(result.status, 0, result.stderr.toString());
        assert.deepEqual(result.stdout, Buffer.from(reference.output),
            `compiled=${JSON.stringify(result.stdout.toString('latin1'))}\nBBCSDL=${JSON.stringify(reference.text)}`);
        assert.equal(result.stderr.length, 0);
    });

// Where the compiled program refuses, the reference first prints the same
// bytes (the refusal stops at the point where the behaviours part).
for (const fixture of indirectRuntimeRefusals)
    test(`indirect calls / BBCSDL native shares the prefix of a refusal: ${fixture.name}`, async t => {
        const session = createNativeSession(nativeOptions());
        t.after(() => session.dispose());
        const reference = await session.run(fixture.source, {filename: 'indirect.bas'});
        assert.ok(Buffer.from(reference.output).toString('latin1').startsWith(fixture.stdout), JSON.stringify(reference.text));
    });
