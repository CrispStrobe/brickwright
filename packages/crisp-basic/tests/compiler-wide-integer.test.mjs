// SPDX-License-Identifier: BSD-3-Clause
// Native-profile compiled C against the native console reference.
import assert from 'node:assert/strict';
import test from 'node:test';
import {build, execute, workspace} from './compiler-regression-helpers.mjs';
import {createNativeSession} from '../index.mjs';
import {nativeOptions, target} from './native-test-target.mjs';
import {registerWideIntegerParity, restoredBindingCases, wideIntegerCases} from './compiler-wide-integer-cases.mjs';
// The fixed anchors were observed on binary64 hosts (WASM, native ARM64).
// An x87 host keeps the parity check against its own reference only.
const remainder = wideIntegerCases.find(fixture => fixture.id === 'minimum-mod-negative-one');
const linuxX64 = target.name === 'linux-x64';
const nativeFixtures = linuxX64 ? wideIntegerCases.filter(fixture => fixture !== remainder) : wideIntegerCases;
registerWideIntegerParity({name: 'native', createSession: () => createNativeSession(nativeOptions()),
    fixtures: [...nativeFixtures, ...restoredBindingCases], anchored: target.architecture !== 'x64'});

// The pinned x86-64 interpreter executes signed hardware division for MOD.
// Its quotient overflows for INT64_MIN / -1 even though the remainder is zero.
if (linuxX64) {
    test('compiler %% / Linux x64: minimum MOD -1 has a defined compiled result', async t => {
        const session = createNativeSession(nativeOptions());
        t.after(() => session.dispose());
        // Allow a busy host to deliver the intentional SIGFPE and reap the child.
        const reference = await session.run(remainder.source, {
            filename: 'minimum-mod-negative-one.bas', timeoutMs: 20000
        });
        assert.equal(reference.status, 'host-error', JSON.stringify({
            status: reference.status, signal: reference.signal, text: reference.text, error: reference.error
        }));
        assert.equal(reference.signal, 'SIGFPE');
        assert.equal(reference.text, 'remainder=');

        const result = await execute(await build(await workspace(t), remainder.source));
        assert.equal(result.status, 0, result.stderr.toString());
        assert.deepEqual(result.stdout, Buffer.from(remainder.output, 'latin1'));
        assert.equal(result.stderr.length, 0);
    });
}
