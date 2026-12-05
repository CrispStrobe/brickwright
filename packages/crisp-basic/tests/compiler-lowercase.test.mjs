// SPDX-License-Identifier: BSD-3-Clause
// *LOWERCASE: live comparison with the pinned native console interpreter.
// Each fixture runs in the reference and as a compiled program on every
// numeric profile it lists; both must equal the recorded bytes.
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import test from 'node:test';
import {createNativeSession} from '../index.mjs';
import {executable, nativeOptions} from './native-test-target.mjs';
import {lowercaseCases, runLowercase} from './compiler-lowercase-cases.mjs';

const available = {skip: !existsSync(executable) && 'native console interpreter not built (npm run build:native)', timeout: 240000};
for (const fixture of lowercaseCases)
    test(`compiler *LOWERCASE / native: ${fixture.name}`, available, async t => {
        const session = createNativeSession(nativeOptions());
        t.after(() => session.dispose());
        const reference = await session.run(fixture.source, {filename: 'lower.bas', input: fixture.input ?? ''});
        assert.equal(reference.status, 'completed', JSON.stringify(reference));
        assert.equal(Buffer.from(reference.output).toString('latin1'), fixture.output);
        for (const numericProfile of fixture.profiles) {
            const compiled = await runLowercase(t, fixture.source, {numericProfile, input: fixture.input, sanitize: []});
            assert.equal(compiled.status, 0, compiled.stderr);
            assert.equal(compiled.stdout, fixture.output, numericProfile);
        }
    });
