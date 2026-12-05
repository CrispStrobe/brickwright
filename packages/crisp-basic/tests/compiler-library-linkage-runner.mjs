// SPDX-License-Identifier: BSD-3-Clause
// Byte-for-byte comparisons of programs that INSTALL the pinned libraries:
// the reference loads them from @lib$ at run time, the compiled program
// links them from ide/libraries.lock.json at compile time.
import assert from 'node:assert/strict';
import test from 'node:test';
import {spawnSync} from 'node:child_process';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {compileSource, CompileError} from '../src/compiler/index.mjs';
import {resolveToolCommand} from '../src/toolchain-command.mjs';
import {workspace} from './compiler-regression-helpers.mjs';
import {binary64Cases, binary64Refusals, libraryCases, libraryErrorCases, libraryRefusals, textualLink} from './compiler-library-linkage-cases.mjs';

async function compiled(t, source, libraries, numericProfile) {
    const directory = await workspace(t), file = join(directory, 'linked.c'), binary = join(directory, 'linked');
    await writeFile(file, compileSource(source, {libraries, numericProfile, filename: 'linked.bas'}).c);
    const command = resolveToolCommand(process.env.CRISP_BASIC_C99_CC || process.env.CC || 'gcc', [
        '-std=c99', '-pedantic-errors', '-Werror=implicit-function-declaration', '-O2',
        ...(process.platform === 'win32' ? [] : ['-fsanitize=undefined', '-fno-sanitize-recover=all']),
        file, '-lm', '-o', binary]);
    const built = spawnSync(command.executable, command.args, {encoding: 'utf8', timeout: 60000});
    assert.ifError(built.error);
    assert.equal(built.status, 0, built.stderr);
    const result = spawnSync(binary, [], {encoding: 'buffer', timeout: 10000});
    assert.ifError(result.error);
    return result;
}

export function registerNativeLibraryLinkage({createSession, libraries}) {
    for (const fixture of libraryCases)
        test(`library linkage / BBCSDL native: ${fixture.name}`, async t => {
            const session = createSession();
            t.after(() => session.dispose());
            const reference = await session.run(fixture.source, {filename: 'linked.bas'});
            assert.equal(reference.status, 'completed', JSON.stringify(reference));
            const result = await compiled(t, fixture.source, libraries, 'native-bbcsdl');
            assert.equal(result.status, 0, result.stderr.toString());
            assert.deepEqual(result.stdout, Buffer.from(reference.output),
                `compiled=${JSON.stringify(result.stdout.toString('latin1'))}\nBBCSDL=${JSON.stringify(reference.text)}`);
            assert.equal(result.stderr.length, 0);
        });
    for (const fixture of libraryErrorCases)
        test(`library linkage error / BBCSDL native: ${fixture.name}`, async t => {
            const session = createSession();
            t.after(() => session.dispose());
            const reference = await session.run(fixture.source, {filename: 'linked.bas'});
            assert.equal(reference.status, 'error', JSON.stringify(reference));
            assert.equal(reference.error.code, fixture.error.code);
            assert.equal(reference.error.basicLine, fixture.error.basicLine);
            assert.equal(reference.text, fixture.output);
            const result = await compiled(t, fixture.source, libraries, 'native-bbcsdl');
            assert.equal(result.status, 1);
            assert.equal(result.stdout.toString('latin1'), fixture.output);
            assert.equal(result.stderr.toString(), fixture.stderr);
        });
    for (const fixture of libraryRefusals)
        test(`library linkage boundary / BBCSDL native: ${fixture.name}`, async t => {
            const session = createSession();
            t.after(() => session.dispose());
            const reference = await session.run(fixture.source, {filename: 'linked.bas'});
            assert.equal(reference.status, 'completed', JSON.stringify(reference));
            assert.equal(reference.text, fixture.output);
            assert.throws(() => compileSource(fixture.source, {libraries, filename: 'linked.bas'}), error =>
                error instanceof CompileError && error.code === fixture.code && error.filename === fixture.filename &&
                error.line === fixture.line);
        });
}

export function registerBinary64LibraryLinkage({createSession, libraries}) {
    for (const fixture of binary64Cases)
        test(`library linkage / BBCSDL binary64: ${fixture.name}`, async t => {
            const session = createSession();
            t.after(() => session.dispose());
            const linked = textualLink(fixture.source, libraries[`@lib$/${fixture.library}.bbc`].source);
            const reference = await session.run(linked, {filename: 'linked.bas'});
            assert.equal(reference.status, 'completed', JSON.stringify(reference));
            const result = await compiled(t, fixture.source, libraries, 'binary64');
            assert.equal(result.status, 0, result.stderr.toString());
            assert.deepEqual(result.stdout, Buffer.from(reference.output),
                `compiled=${JSON.stringify(result.stdout.toString('latin1'))}\nBBCSDL=${JSON.stringify(reference.text)}`);
            assert.equal(result.stderr.length, 0);
        });
    test('library linkage boundary / binary64: routines that need memory profile 1', () => {
        for (const fixture of binary64Refusals)
            assert.throws(() => compileSource(`INSTALL @lib$ + "${fixture.library}"\nPRINT ${fixture.call}\n`,
                {libraries, numericProfile: 'binary64'}), error => error instanceof CompileError &&
                error.code === fixture.code && error.filename === fixture.filename && error.line === fixture.line);
    });
}
