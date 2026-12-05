// SPDX-License-Identifier: BSD-3-Clause
// Structure-member RETURN actuals, @fn%()/CALL/the shell sort, the OPT/NOP
// assembler, LOCAL DATA, library DATA and the locked sortlib, compared byte
// for byte with the native BBCSDL console reference (.build/crispbasic-native,
// whose @lib$ is .build/lib). Test libraries are tokenised by the reference
// itself (it writes its own program records) so that INSTALL loads them.
import assert from 'node:assert/strict';
import test from 'node:test';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {dirname, join} from 'node:path';
import {createNativeSession} from '../src/native-session.mjs';
import {loadLockedLibraries} from '../src/library-lock.mjs';
import {executable, nativeOptions, target} from './native-test-target.mjs';
import {restCases, restLibrary, restLibraryCases, restRuntimeRefusals, restSortlibSource} from './compiler-ide-rest-cases.mjs';
import {compiledRun} from './compiler-indirect-call-runner.mjs';
import {workspace} from './compiler-regression-helpers.mjs';

const libraries = loadLockedLibraries({directory: join(dirname(executable), 'lib')});

for (const fixture of restCases)
    test(`ide rest / BBCSDL native: ${fixture.name}`, async t => {
        const session = createNativeSession(nativeOptions());
        t.after(() => session.dispose());
        const reference = await session.run(fixture.source, {filename: 'rest.bas'});
        const result = await compiledRun(t, fixture.source, {libraries});
        if (target.architecture === 'arm' && fixture.armv7Refusal) {
            const {line, prefix} = fixture.armv7Refusal;
            assert.equal(reference.status, 'completed', JSON.stringify(reference.error));
            assert.ok(reference.text.startsWith(prefix), JSON.stringify(reference.text));
            assert.equal(result.stdout.toString('latin1'), prefix);
            assert.equal(result.status, 1, result.stderr.toString());
            assert.match(result.stderr.toString(), new RegExp(
                `^BASIC line ${line}: unsupported-memory-access: the inline assembler is compiled for AArch64 and x86-64 hosts only \\(address &[0-9A-Fa-f]+\\)\\n$`));
            return;
        }
        assert.deepEqual(result.stdout, Buffer.from(reference.output),
            `compiled=${JSON.stringify(result.stdout.toString('latin1'))}\nBBCSDL=${JSON.stringify(reference.text)}`);
        if (reference.status === 'completed') {
            assert.equal(result.status, 0, result.stderr.toString());
            assert.equal(result.stderr.length, 0);
        } else {
            assert.equal(reference.status, 'error', JSON.stringify(reference));
            assert.equal(result.status, 1);
        }
    });

test('ide rest / BBCSDL native: the locked sortlib selects and executes the host sort', async t => {
    const session = createNativeSession(nativeOptions());
    t.after(() => session.dispose());
    const reference = await session.run(restSortlibSource, {filename: 'rest.bas'});
    assert.equal(reference.status, 'completed', JSON.stringify(reference.error));
    const [first, selection, second] = reference.text.split('\r\n');
    assert.equal(first, 'one');
    assert.equal(second, 'two', 'FN_sortinit restores the caller’s DATA cursor');
    const result = await compiledRun(t, restSortlibSource, {libraries});
    if (selection === '        -1        -1        48') {
        // Both returned addresses name the built-in ascending and descending routines.
        assert.equal(result.status, 0, result.stderr.toString());
        assert.equal(result.stderr.length, 0);
        assert.deepEqual(result.stdout, Buffer.from(reference.output));
        return;
    }

    assert.equal(selection, '         0         0        48');
    assert.equal(result.status, 1);
    if (target.architecture === 'arm') {
        // The 32-bit machine-code branch reaches its unsupported NOP in the library.
        assert.equal(result.stdout.toString('latin1'), 'one\r\n');
        assert.match(result.stderr.toString(), /^BASIC line 0: unsupported-memory-access: the inline assembler is compiled for AArch64 and x86-64 hosts only \(address &[0-9A-Fa-f]+\)\n$/);
    } else {
        assert.equal(result.stdout.toString('latin1'), [first, selection, second, ''].join('\r\n'));
        assert.match(result.stderr.toString(), /^BASIC line 9: unsupported-memory-access: CALL executes the machine code at its address \(address &[0-9A-Fa-f]+\)\n$/);
    }

    // Substitute only the two initializers. The same calls and array slices
    // must produce the same ordering as the interpreter's native machine code.
    const bounded = restSortlibSource.replace('FN_sortinit(0,0)', '@fn%(14)').replace('FN_sortinit(1,0)', '@fn%(15)');
    const sorted = await compiledRun(t, bounded, {libraries});
    assert.equal(sorted.status, 0, sorted.stderr.toString());
    assert.equal(sorted.stderr.length, 0);
    assert.equal(sorted.stdout.toString('latin1'), reference.text.replace(selection, '        -1        -1        48'));
});

// The reference writes the records that follow its marker line, with line
// number 0 as INSTALLed libraries have, and the terminator.
async function tokenisedLibrary(t, {name, source}) {
    const directory = await workspace(t);
    const session = createNativeSession(nativeOptions({cwd: directory}));
    t.after(() => session.dispose());
    const generator = [
        `F% = OPENOUT("${directory}/${name}.bbc")`, 'Q%% = PAGE : S% = 0',
        'REPEAT L% = ?Q%% : IF L% = 0 THEN EXIT REPEAT',
        'IF S% THEN BPUT#F%, L% : BPUT#F%, 0 : BPUT#F%, 0 : FOR I% = 3 TO L%-1 : BPUT#F%, Q%%?I% : NEXT',
        'IF INSTR($$(Q%%+3), "LIB"+"START") THEN S% = 1', 'Q%% += L% : UNTIL FALSE',
        'BPUT#F%, 0 : BPUT#F%, &FF : BPUT#F%, &FF : CLOSE#F% : PRINT "made"', 'END', 'REM LIBSTART'].join('\n') + '\n' + source;
    const made = await session.run(generator, {filename: 'make.bas'});
    assert.match(made.text, /^made\r?\n$/, JSON.stringify(made));
    await readFile(join(directory, name + '.bbc'));
    return directory;
}

for (const fixture of restLibraryCases)
    test(`ide rest / BBCSDL native library DATA: ${fixture.name}`, async t => {
        const directory = await tokenisedLibrary(t, restLibrary);
        const session = createNativeSession(nativeOptions({cwd: directory}));
        t.after(() => session.dispose());
        const reference = await session.run(fixture.source, {filename: 'rest.bas'});
        const linked = {...libraries, [restLibrary.name + '.bbc']: {filename: restLibrary.name + '.bbc', source: restLibrary.source,
            sha256: createHash('sha256').update(restLibrary.source).digest('hex')}};
        const result = await compiledRun(t, fixture.source, {libraries: linked});
        assert.deepEqual(result.stdout, Buffer.from(reference.output),
            `compiled=${JSON.stringify(result.stdout.toString('latin1'))}\nBBCSDL=${JSON.stringify(reference.text)}`);
        assert.equal(result.status, reference.status === 'completed' ? 0 : 1, result.stderr.toString());
    });

// Where the compiled program refuses, the reference first prints the same bytes.
for (const fixture of restRuntimeRefusals)
    test(`ide rest / BBCSDL native shares the prefix of a refusal: ${fixture.name}`, async t => {
        const session = createNativeSession(nativeOptions());
        t.after(() => session.dispose());
        const reference = await session.run(fixture.source, {filename: 'rest.bas'});
        assert.ok(Buffer.from(reference.output ?? []).toString('latin1').startsWith(fixture.stdout), JSON.stringify(reference.text));
    });
