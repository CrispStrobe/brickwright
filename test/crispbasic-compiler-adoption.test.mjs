// SPDX-License-Identifier: BSD-3-Clause
// Exercise the actual vendored compiler through its locked browser package and
// production adapter. Positive controls execute the emitted native C with GCC.
import assert from 'node:assert/strict';
import {execFileSync, spawnSync} from 'node:child_process';
import {mkdir, mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import test from 'node:test';
import {packageCrispBasicCompiler} from '../scripts/package-crispbasic-compiler.mjs';
import {prepareCompiledBasic} from '../overlay/scratch-gui/src/lib/crispbasic-compiler.js';

const root = path.resolve(import.meta.dirname, '..');

async function actualCompiler(t) {
    const directory = await mkdtemp(path.join(tmpdir(), 'crispbasic-adoption-'));
    t.after(() => rm(directory, {recursive: true, force: true}));
    const destination = path.join(directory, 'compiler');
    const manifest = await packageCrispBasicCompiler({
        packageRoot: path.join(root, 'packages/crisp-basic'), destination
    });
    const pins = JSON.parse(await readFile(path.join(root, 'vendor-pins.json'), 'utf8'));
    assert.equal(manifest.source.commit, pins.crispbasic,
        'the packaged compiler and whole vendored package must use the same immutable revision');
    return {directory, compile: (source, filename) => prepareCompiledBasic({
        source, filename, device: 'native', baseURL: pathToFileURL(destination + path.sep).href
    })};
}

async function executeGeneratedC(fixture, source, filename, {gccEnv = process.env, input: stdin = ''} = {}) {
    const compiled = await fixture.compile(source, filename);
    assert.equal(compiled.target, 'native');
    assert.equal(compiled.metadata.interpreterEmbedded, false);
    const input = path.join(fixture.directory, 'program.c');
    const output = path.join(fixture.directory, 'program');
    await writeFile(input, compiled.c);
    // gate-shapes-allow: missing/nonzero GCC controls below prove refusal; this external C99 oracle's host version remains unpinned.
    execFileSync('gcc', ['-std=c99', '-O0', input, '-lm', '-o', output],
        {encoding: 'utf8', stdio: 'pipe', timeout: 30000, env: gccEnv});
    const result = spawnSync(output, [], {encoding: 'utf8', timeout: 3000, input: stdin});
    assert.equal(result.error, undefined);
    assert.equal(result.signal, null);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(result.stderr, '');
    return result.stdout;
}

test('the adopted packaged compiler executes negative STRING$ repetition as an empty string', async t => {
    const fixture = await actualCompiler(t);
    assert.equal(await executeGeneratedC(fixture,
        'PRINT "[";STRING$(-1,"x");"]"\nEND\n', 'negative-string-repeat.bas'), '[]\r\n');
});

test('the adopted packaged compiler preserves numeric FN-dollar expression boundaries', async t => {
    const fixture = await actualCompiler(t);
    assert.equal(await executeGeneratedC(fixture,
        'PRINT FNvalue$-1\nEND\nDEF FNvalue$=5\nEND\n', 'numeric-fn-dollar.bas'), '         4\r\n');
});

test('the real compiler adapter preserves the mixed-result boundary diagnostic and source lines', async t => {
    const fixture = await actualCompiler(t);
    const source = '10 PRINT "before"\n20 PRINT FNmixed$(1)-1\n30 END\n' +
        '40 DEF FNmixed$(n%)\n50 IF n% THEN ="a"\n60 =5\n';
    await assert.rejects(fixture.compile(source, 'mixed-result-boundary.bas'), error => {
        assert.equal(error.code, 'ambiguous-function-boundary');
        assert.equal(error.line, 2);
        assert.equal(error.basicLine, 20);
        return true;
    });
});

test('the packaged compiler preserves PRINT tabulation and the current column', async t => {
    const fixture = await actualCompiler(t);
    const source = 'PRINT "ab";TAB(2);"c";TAB(1);"d";TAB(4);"e"\nEND\n';
    assert.equal(await executeGeneratedC(fixture, source, 'print-tabulation.bas'), 'abc\r\n d  e\r\n');
});

test('the packaged compiler catches a user error in the program handler', async t => {
    const fixture = await actualCompiler(t);
    const source = 'ON ERROR PRINT REPORT$ : END\nERROR 100, "deliberate"\n';
    assert.equal(await executeGeneratedC(fixture, source, 'error-handler.bas'), 'deliberate\r\n');
});

test('the packaged compiler executes matrix and matrix-vector products', async t => {
    const fixture = await actualCompiler(t);
    const source = [
        'DIM a%(1,2),b%(2,1),c%(1,1),v%(2),r%(1)',
        'a%()=1,2,3,4,5,6 : b%()=7,8,9,10,11,12 : v%()=10,20,30',
        'c%()=a%().b%() : r%()=a%().v%()',
        'PRINT ;c%(0,0);"|";c%(1,1);"|";r%(0);"|";r%(1)',
        'END',
        ''
    ].join('\n');
    assert.equal(await executeGeneratedC(fixture, source, 'matrix-products.bas'), '58|154|140|320\r\n');
});

test('the packaged compiler handles a matrix product written back to its input', async t => {
    const fixture = await actualCompiler(t);
    const source = [
        'DIM a%(1,1)',
        'a%()=1,2,3,4 : a%()=a%().a%()',
        'PRINT ;a%(0,0);"|";a%(0,1);"|";a%(1,0);"|";a%(1,1)',
        'END',
        ''
    ].join('\n');
    assert.equal(await executeGeneratedC(fixture, source, 'in-place-matrix-product.bas'), '7|10|15|22\r\n');
});

test('the packaged compiler writes a vector dot product into a one-element matrix', async t => {
    const fixture = await actualCompiler(t);
    const source = [
        'DIM left%(2),right%(2),out%(0,0)',
        'left%()=2:right%()=3',
        'out%()=left%().right%()',
        'PRINT ;out%(0,0)',
        'END',
        ''
    ].join('\n');
    assert.equal(await executeGeneratedC(fixture, source, 'vector-dot-matrix-destination.bas'), '18\r\n');
});

test('the adopted compiler composes continued DIM, structure-array parameters and shared INPUT prompts', async t => {
    const fixture = await actualCompiler(t);
    const source = [
        'DIM rows{(1) qty%,\\', '\\tag$}',
        'PROCread(rows{()})',
        'PRINT ;DIM(rows{()});":";rows{(1)}.qty%;":";rows{(1)}.tag$',
        'END', 'DEF PROCread(items{()})',
        'INPUT "Qty";items{(1)}.qty%," Tag"items{(1)}.tag$', 'ENDPROC', ''
    ].join('\n');
    assert.equal(await executeGeneratedC(fixture, source, 'combined-supplier.bas', {input: '12,blue\n'}),
        'Qty? \r\n Tag1:12:blue\r\n');
});

test('the adopted compiler maps invalid whole structure-array expressions back to authored source', async t => {
    const fixture = await actualCompiler(t);
    await assert.rejects(fixture.compile(
        '10 DIM rows{(1) value%}\n20 PRINT rows{()}\n30 END\n', 'invalid-structure-expression.bas'), error => {
        assert.equal(error.code, 'forbidden-feature');
        assert.equal(error.line, 2);
        assert.equal(error.basicLine, 20);
        return true;
    });
});

test('missing GCC fails the actual adoption path without a skip or fallback', async t => {
    const fixture = await actualCompiler(t);
    const emptyPath = path.join(fixture.directory, 'empty-path');
    await mkdir(emptyPath);
    await assert.rejects(executeGeneratedC(fixture,
        'PRINT "must not run"\nEND\n', 'missing-gcc.bas',
        {gccEnv: {...process.env, PATH: emptyPath}}), error => {
        assert.equal(error.code, 'ENOENT');
        assert.equal(error.path, 'gcc');
        return true;
    });
});

test('nonzero GCC fails the actual adoption path with its exit status and stderr', async t => {
    const fixture = await actualCompiler(t);
    const failingPath = path.join(fixture.directory, 'failing-gcc');
    await mkdir(failingPath);
    const stderr = 'controlled GCC failure for the adoption refusal\n';
    await writeFile(path.join(failingPath, 'gcc'),
        `#!${process.execPath}\nprocess.stderr.write(${JSON.stringify(stderr)});\nprocess.exit(73);\n`,
        {mode: 0o755});
    await assert.rejects(executeGeneratedC(fixture,
        'PRINT "must not run"\nEND\n', 'nonzero-gcc.bas',
        {gccEnv: {...process.env, PATH: failingPath}}), error => {
        assert.equal(error.status, 73);
        assert.equal(error.stderr, stderr);
        return true;
    });
});
