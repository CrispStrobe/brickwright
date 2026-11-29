// SPDX-License-Identifier: BSD-3-Clause
// Exercise the actual vendored compiler through its locked browser package and
// production adapter. GCC executes the emitted native C; no compiler is injected.
import assert from 'node:assert/strict';
import {execFileSync, spawnSync} from 'node:child_process';
import {mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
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

async function executeGeneratedC(fixture, source, filename) {
    const compiled = await fixture.compile(source, filename);
    assert.equal(compiled.target, 'native');
    assert.equal(compiled.metadata.interpreterEmbedded, false);
    const input = path.join(fixture.directory, 'program.c');
    const output = path.join(fixture.directory, 'program');
    await writeFile(input, compiled.c);
    // A missing compiler or a nonzero build fails the test; no skip or fallback.
    execFileSync('gcc', ['-std=c99', '-O0', input, '-lm', '-o', output],
        {encoding: 'utf8', stdio: 'pipe', timeout: 30000});
    const result = spawnSync(output, [], {encoding: 'utf8', timeout: 3000});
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
