// SPDX-License-Identifier: BSD-3-Clause
// Compile-time refusals, run-time refusals and route boundaries for
// structure-member RETURN actuals, @fn%()/CALL, the OPT/NOP assembler,
// LOCAL DATA and library DATA. Parity: tests/compiler-ide-rest.test.mjs.
import assert from 'node:assert/strict';
import test from 'node:test';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {touchIDEDirectorySort} from '../validation/ide-e2e-20261204/touchide-directory-sort.mjs';
import {compileSource, CompileError} from '../src/compiler/index.mjs';
import {restCases, restCompileRefusals, restLibrary, restRuntimeRefusals} from './compiler-ide-rest-cases.mjs';
import {compiledRun} from './compiler-indirect-call-runner.mjs';

const library = (name, source) => ({[name + '.bbc']: {filename: name + '.bbc', source,
    sha256: createHash('sha256').update(source).digest('hex')}});

for (const fixture of restCompileRefusals)
    test(`ide rest / compile-time refusal: ${fixture.name}`, () => {
        const libraries = fixture.library ? library('restlib', fixture.librarySource) : undefined;
        assert.throws(() => compileSource(fixture.source, {filename: 'rest.bas', libraries}), error =>
            error instanceof CompileError && error.code === fixture.code && (fixture.line === undefined || error.line === fixture.line),
        fixture.name);
    });

for (const fixture of restRuntimeRefusals)
    test(`ide rest / run-time refusal: ${fixture.name}`, async t => {
        const result = await compiledRun(t, fixture.source);
        assert.equal(result.status, 1);
        assert.equal(result.stdout.toString('latin1'), fixture.stdout);
        if (typeof fixture.stderr === 'string') assert.equal(result.stderr.toString(), fixture.stderr);
        else assert.match(result.stderr.toString(), fixture.stderr);
    });

test('ide rest / native binary64 requires memory profile 1; WASM admits only its sort runtime', () => {
    for (const [source, line] of [['PRINT @fn%(14)\n', 1], ['DIM a%(2)\nCALL 0, a%(0)\n', 2], ['[OPT 0:nop:]\n', 1]])
        assert.throws(() => compileSource(source, {filename: 'rest.bas', numericProfile: 'binary64'}), error =>
            error instanceof CompileError && error.code === 'unsupported-memory-profile' && error.line === line);
    for (const target of ['wasm32-wasi', 'wasm32-brickwright']) {
        const {c, metadata} = compileSource('DIM a%(2)\nC%=3\nCALL @fn%(14), a%(0)\n', {target});
        assert.match(c, /cb_shellsort\(descending, c, p, count\)/);
        assert.match(c, /^#define CB_ARRAY_REFERENCES 1$/m);
        assert.doesNotMatch(c, /cb_raw_current|cb_asm_opt/);
        assert.equal(metadata.rawMemory, undefined);
        assert.equal(metadata.graphicsHostABI, undefined);
        assert.throws(() => compileSource('[OPT 0:nop:]\n', {target}), {code: 'unsupported-memory-profile'});
        assert.throws(() => compileSource('DIM a%(2)\nCALL @fn%(14), a%()\n', {target}), {code: 'unsupported-call'});
    }
});

test('ide rest / structure members given to RETURN compile on binary64 too (unbound structures)', () => {
    assert.doesNotThrow(() => compileSource('DIM s{a%}\nPROCi(s.a%)\nEND\nDEF PROCi(RETURN x%) : x% += 1 : ENDPROC\n',
        {filename: 'rest.bas', numericProfile: 'binary64'}));
});

test('ide rest / library DATA is linked only when the library restores into it', () => {
    const source = 'INSTALL "restlib"\nPROCloc(1)\n';
    const c = compileSource(source, {filename: 'rest.bas', libraries: library('restlib', restLibrary.source)}).c;
    assert.match(c, /"\\154\\061"/);
    assert.match(c, /static size_t cb_data_pos = SIZE_MAX;/);
    const quiet = compileSource('INSTALL "q"\nPROCq\nDATA 1\n', {filename: 'rest.bas',
        libraries: library('q', 'DEF PROCq : ENDPROC\nDATA "unused"\n')}).c;
    assert.doesNotMatch(quiet, /"\\165\\156\\165\\163\\145\\144"/);
    assert.match(quiet, /static size_t cb_data_pos = 0;/);
});

test('ide rest / programs without these forms carry no host-routine runtime', () => {
    assert.doesNotMatch(compileSource('PRINT 1\n').c, /cb_fn_entries|cb_shellsort/);
    assert.match(compileSource(restCases.find(c => /two-dimensional/.test(c.name)).source).c, /cb_shellsort/);
});

test('TouchIDE Linux x64 directory sort keeps the initializer and sorts only the declared slice', {
    skip: process.platform !== 'linux' || process.arch !== 'x64'
}, async t => {
    const fixture = await readFile(new URL('../validation/ide-e2e-20261204/fixtures/touchide-directory-sort.bas.txt', import.meta.url), 'utf8');
    const editorHash = 'f9b65fb3e93d5fb468de7a7ac5d872de9a1d39ffbce1dbdfd3fba1f74c065fa3';
    const libraryHash = 'e45ca1d66650025559ad24be27d1f4191d4bdaff4bfe51ae4a67a8fccb7bb7e5';
    const adapt = source => touchIDEDirectorySort(source, editorHash, libraryHash);
    const changed = adapt(fixture);
    assert.equal(changed.replace('CALL @fn%(14)', 'CALL Sort%%'), fixture);
    const tableInitializer = touchIDEDirectorySort(fixture, editorHash, libraryHash, {keepInitializer: false});
    assert.equal(tableInitializer.replace('Sort%% = @fn%(14)', 'Sort%% = FN_sortinit(0,0)'), fixture);
    for (const modified of [
        fixture.replace('FN_sortinit(0,0)', 'FN_sortinit(1,0)'),
        fixture.replace('C% = N%', 'C% = N%+1'),
        fixture.replace('type&(1), name$(1)', 'name$(1), type&(1)'),
        fixture.replace('N% = 6', 'Sort%% = 0\nN% = 6')
    ]) assert.throws(() => adapt(modified), /Unrecognized TouchIDE directory sort/);
    assert.throws(() => touchIDEDirectorySort(fixture, editorHash, '0'.repeat(64)), /Unrecognized/);
    assert.throws(() => touchIDEDirectorySort(fixture, '0'.repeat(64), libraryHash), /Unrecognized/);
    // The fixture runs as written on the pinned SDL interpreter. This unit
    // test supplies a stand-in initializer so the compiled replay can also
    // run before a checkout of the upstream libraries is available.
    const source = changed.replace('INSTALL @lib$+"sortlib"', 'REM standalone compiled replay') +
        'DEF FN_sortinit(d%,s%) = 1\n';
    const result = await compiledRun(t, source);
    assert.equal(result.status, 0, result.stderr.toString());
    // Independently recorded from the locked sortlib on Linux x64 SDL.
    assert.equal(result.stdout.toString('latin1'),
        '9/76/1\r\n1/200/1\r\n1/65/1\r\n1/97/1\r\n1/97/2\r\n2/112/1\r\n2/112/1\r\n8/82/1\r\n');
    assert.equal(result.stderr.length, 0);
});
