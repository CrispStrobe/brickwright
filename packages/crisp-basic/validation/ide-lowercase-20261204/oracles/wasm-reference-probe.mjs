#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
// The WASM reference interpreter on the same fixtures, plus the OFF-only
// DATA case. It links no OSCLI and no memory indirection, so every fixture
// that sets the flag stops there: it is an oracle only for the OFF state.
import {createWasmSession} from '../../../index.mjs';
import {lowercaseCases} from '../../../tests/compiler-lowercase-cases.mjs';
const session = createWasmSession();
const results = [];
try {
    for (const fixture of lowercaseCases) {
        const r = await session.run(fixture.source, {filename: 'lower.bas', input: fixture.input ?? ''});
        results.push({name: fixture.name, status: r.status, output: Buffer.from(r.output ?? '').toString('latin1'),
            ...(r.error ? {error: r.error.message} : {}), matchesNativeReference: Buffer.from(r.output ?? '').toString('latin1') === fixture.output});
    }
} finally { session.dispose(); }
console.log(JSON.stringify({schemaVersion: 1, results}, null, 1));
