// SPDX-License-Identifier: BSD-3-Clause
// Routine addresses and indirect PROC/FN calls (P20-C3): compile-time
// refusals, run-time refusals and route boundaries. The parity cases are in
// tests/compiler-indirect-call.test.mjs (native reference) and
// tests/compiler-indirect-call-wasm.test.mjs (WASM reference).
import assert from 'node:assert/strict';
import test from 'node:test';
import {compileSource, CompileError} from '../src/compiler/index.mjs';
import {indirectCases, indirectCompileRefusals, indirectRuntimeRefusals} from './compiler-indirect-call-cases.mjs';
import {compiledRun} from './compiler-indirect-call-runner.mjs';

for (const fixture of indirectCompileRefusals)
    test(`indirect calls / compile-time refusal: ${fixture.name}`, () => {
        assert.throws(() => compileSource(fixture.source, {filename: 'indirect.bas'}), error =>
            error instanceof CompileError && error.code === fixture.code && error.line === fixture.line);
    });

for (const fixture of indirectRuntimeRefusals)
    test(`indirect calls / run-time refusal: ${fixture.name}`, async t => {
        const result = await compiledRun(t, fixture.source);
        assert.equal(result.status, 1);
        assert.equal(result.stdout.toString('latin1'), fixture.stdout);
        if (typeof fixture.stderr === 'string') assert.equal(result.stderr.toString(), fixture.stderr);
        else assert.match(result.stderr.toString(), fixture.stderr);
    });

test('indirect calls / routes without memory profile 1 refuse every form', () => {
    for (const [source, line] of [[indirectCases[0].source, 3], ['PROC(^h%%)\nEND\n', 1],
        ['PROCr(FNb())\nEND\nDEF PROCr(RETURN f%%) : ENDPROC\nDEF FNb(x) = x\n', 1]])
        for (const options of [{numericProfile: 'binary64'}, {target: 'wasm32-wasi'}])
            assert.throws(() => compileSource(source, {filename: 'indirect.bas', ...options}), error =>
                error instanceof CompileError && error.code === 'unsupported-memory-profile' && error.line === line);
});

test('indirect calls / programs without routine addresses carry no routine runtime', () => {
    const plain = compileSource('PROCa\nEND\nDEF PROCa : PRINT 1 : ENDPROC\n').c;
    assert.doesNotMatch(plain, /#define CB_HAS_ROUTINES|cb_routine_scanned = 1/);
    const used = compileSource(indirectCases[0].source).c;
    assert.match(used, /#define CB_ROUTINE_COUNT 4\n/);
    assert.match(used, /cb_routine_names\[CB_ROUTINE_COUNT\] = \{"PROCa", "PROCb", "FNc\(", "FNd"\}/);
});
