// SPDX-License-Identifier: BSD-3-Clause
// Default record interoperability, continued from original checkpoint 48bb900.
// Compare real files and cross-read them with the independent BBCSDL oracle.
import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {mkdir, mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import test from 'node:test';
import {promisify} from 'node:util';
import {createNativeSession} from '../index.mjs';
import {CompileError, compileSource} from '../src/compiler/index.mjs';
import {nativeOptions} from './native-test-target.mjs';

const exec = promisify(execFile);

async function directories(t) {
    const root = await mkdtemp(join(tmpdir(), 'crisp-file-records-'));
    t.after(() => rm(root, {recursive: true, force: true}));
    const reference = join(root, 'reference'), compiled = join(root, 'compiled');
    await mkdir(reference);
    await mkdir(compiled);
    return {root, reference, compiled};
}

async function build(root, source, name = 'program', numericProfile) {
    const cPath = join(root, `${name}.c`), binary = join(root, name);
    await writeFile(cPath, compileSource(source, {filename: `${name}.bas`, numericProfile, allowFileIO: true}).c);
    const sanitize = process.env.CRISP_BASIC_TEST_FILE_RECORD_SANITIZERS === '1';
    const flags = sanitize ? ['-g', '-fsanitize=address,undefined', '-fno-sanitize-recover=all'] : [];
    await exec(process.env.CRISP_BASIC_C99_CC || 'gcc',
        ['-std=c99', '-O1', ...flags, cPath, '-lm', '-o', binary],
        {timeout: 30000, maxBuffer: 8 << 20});
    return binary;
}

async function interpreted(source, cwd) {
    const session = createNativeSession(nativeOptions({timeoutMs: 5000}));
    try { return await session.run(source, {filename: 'file-records.bas', cwd}); }
    finally { await session.dispose(); }
}

async function generated(binary, cwd) {
    try {
        return {status: 0, ...await exec(binary, [],
            {cwd, encoding: 'buffer', timeout: 5000, maxBuffer: 1 << 20,
                env: {...process.env, ASAN_OPTIONS: 'detect_leaks=0'}})};
    } catch (error) {
        if (!Number.isInteger(error.code)) throw error;
        return {status: error.code, stdout: error.stdout, stderr: error.stderr};
    }
}

function sameSuccessfulOutput(reference, compiled) {
    assert.equal(reference.status, 'completed', JSON.stringify(reference));
    assert.equal(compiled.status, 0, compiled.stderr.toString());
    assert.deepEqual(compiled.stdout, Buffer.from(reference.output));
    assert.equal(compiled.stderr.length, 0);
}

async function compare(t, source, {initial, numericProfile, errorLine} = {}) {
    const paths = await directories(t);
    if (initial !== undefined) {
        await writeFile(join(paths.reference, 'test.dat'), initial);
        await writeFile(join(paths.compiled, 'test.dat'), initial);
    }
    const binary = await build(paths.root, source, 'program', numericProfile);
    const reference = await interpreted(source, paths.reference);
    const compiled = await generated(binary, paths.compiled);
    if (errorLine) {
        assert.equal(reference.status, 'error', JSON.stringify(reference));
        assert.equal(reference.error.code, 20);
        assert.equal(reference.error.line, errorLine);
        assert.equal(compiled.status, 1);
        assert.deepEqual(compiled.stdout, Buffer.from(reference.output));
        assert.match(compiled.stderr.toString(), new RegExp(`BASIC line ${errorLine}: .*Number too big`));
    } else sameSuccessfulOutput(reference, compiled);
    const expected = await readFile(join(paths.reference, 'test.dat'));
    const actual = await readFile(join(paths.compiled, 'test.dat'));
    assert.deepEqual(actual, expected,
        `BBCSDL file=${expected.toString('hex')}\ncompiled file=${actual.toString('hex')}`);
    return {paths, reference, compiled, bytes: expected};
}

test('native file records match BBCSDL bytes and both implementations cross-read them', async t => {
    const writer = 'f%=OPENOUT("test.dat"):PRINT#f%,"hello",123:BPUT#f%,65:CLOSE#f%:END\n';
    const {paths, bytes} = await compare(t, writer);
    assert.equal(bytes.toString('hex'), '68656c6c6f0d000000768641');
    const reader = `DIM words$(1), values%(1)
f%=OPENIN("test.dat")
INPUT#f%,words$(1),values%(1)
PRINT words$(1);":";values%(1);":";BGET#f%;":";PTR#f%;":";EXT#f%;":";EOF#f%
PTR#f%=0
INPUT#f%,again$
PRINT again$
CLOSE#f%
END
`;
    const binary = await build(paths.root, reader, 'reader');
    const ownReference = await interpreted(reader, paths.reference);
    sameSuccessfulOutput(ownReference, await generated(binary, paths.compiled));
    sameSuccessfulOutput(await interpreted(reader, paths.compiled),
        await generated(binary, paths.reference));
});

test('native read/write updates exchange mixed byte and record files in both directions', async t => {
    const writer = `f%=OPENOUT("test.dat")
BPUT#f%,255
PRINT#f%,"one",123
BPUT#f%,0
PRINT#f%,"two"
CLOSE#f%
END
`;
    const {paths, bytes} = await compare(t, writer);
    assert.equal(bytes.toString('hex'), 'ff6f6e650d00000076860074776f0d');

    const updater = `f%=OPENUP("test.dat")
head%=BGET#f%
INPUT#f%,a$,n%
marker%=BGET#f%
INPUT#f%,b$
PRINT head%;":";a$;":";n%;":";marker%;":";b$;":";PTR#f%;":";EXT#f%
PTR#f%=0
BPUT#f%,42
PTR#f%=EXT#f%
BPUT#f%,128
PRINT#f%,"added"
CLOSE#f%
END
`;
    const updateBinary = await build(paths.root, updater, 'updater');
    const referenceUpdate = await interpreted(updater, paths.compiled);
    sameSuccessfulOutput(referenceUpdate, await generated(updateBinary, paths.reference));
    assert.equal(Buffer.from(referenceUpdate.output).toString().trim(), '255:one:123:0:two:15:15');
    for (const dir of [paths.reference, paths.compiled]) {
        const updated = await readFile(join(dir, 'test.dat'));
        assert.equal(updated.toString('hex'), '2a6f6e650d00000076860074776f0d8061646465640d');
    }

    const reader = `f%=OPENIN("test.dat")
head%=BGET#f%
PTR#f%=15
tail%=BGET#f%
INPUT#f%,text$
PRINT head%;":";tail%;":";text$;":";PTR#f%;":";EOF#f%
CLOSE#f%
END
`;
    const readBinary = await build(paths.root, reader, 'mixed-reader');
    const referenceRead = await interpreted(reader, paths.reference);
    sameSuccessfulOutput(referenceRead, await generated(readBinary, paths.compiled));
    assert.equal(Buffer.from(referenceRead.output).toString().trim(), '42:128:added:22:-1');
});

for (const numericProfile of ['native-bbcsdl', 'binary64']) {
    test(`native numeric file records cover rounding and exponent boundaries (${numericProfile})`, async t => {
        const values = [
            '0', '-0.0', '1', '-1', '123', '1/3', 'PI',
            '2147483647', '-2147483648', '4294967295', '4294967296',
            '9007199254740993',
            '1+2^-32-2^-52', '1+2^-32', '1+2^-32+2^-52',
            '-(1+2^-32-2^-52)', '-(1+2^-32)', '-(1+2^-32+2^-52)',
            '2-2^-32-2^-52', '2-2^-32', '2-2^-32+2^-52',
            '1+2^-32-2^-60', '-(1+2^-32-2^-60)', '2-2^-32-2^-60',
            '2^-127', '2^-128', '-2^-128', '2^-129',
            '2^-127*(1-2^-33)', '2^-127*(1-2^-32)',
            '2^128-2^96', '-(2^128-2^96)'
        ];
        const source = 'f%=OPENOUT("test.dat")\n' +
            values.map(value => `PRINT#f%,${value}\n`).join('') +
            'CLOSE#f%\nEND\n';
        const {paths, bytes} = await compare(t, source, {numericProfile});
        assert.equal(bytes.length, 5 * values.length);
        const reader = `f%=OPENIN("test.dat")
FOR i%=1 TO ${values.length}
INPUT#f%,n
PRINT n
NEXT
CLOSE#f%
END
`;
        const binary = await build(paths.root, reader, 'reader', numericProfile);
        sameSuccessfulOutput(await interpreted(reader, paths.compiled),
            await generated(binary, paths.reference));
    });
}

test('native string records preserve LF, NUL and high bytes and stop only at CR', async t => {
    const source = `f%=OPENOUT("test.dat")
PRINT#f%,"",CHR$(0)+CHR$(10)+CHR$(255),"left"+CHR$(13)+"right",STRING$(300,"z")
CLOSE#f%
f%=OPENIN("test.dat")
INPUT#f%,empty$,bytes$,left$,right$,long$
PRINT LEN(empty$);":";LEN(bytes$);":";ASC(bytes$);":";ASC(MID$(bytes$,2,1));":";ASC(RIGHT$(bytes$,1))
PRINT left$;":";right$;":";LEN(long$);":";PTR#f%;":";EOF#f%
CLOSE#f%
END
`;
    await compare(t, source);
});

test('INPUT# accepts legacy signed integer records and zero-fills truncated numeric records', async t => {
    const initial = Buffer.from('0100000000ffffffff0000000080007b', 'hex');
    const source = `f%=OPENIN("test.dat")
INPUT#f%,a%,b%,c%,short%,past%,empty$
PRINT a%;":";b%;":";c%;":";short%;":";past%;":";LEN(empty$);":";PTR#f%;":";EOF#f%
CLOSE#f%
END
`;
    await compare(t, source, {initial});
});

test('INPUT# consumes CR only and preserves a following LF and unterminated trailing bytes', async t => {
    const initial = Buffer.from([65, 13, 10, 0, 255]);
    const source = `f%=OPENIN("test.dat")
INPUT#f%,a$,b$,empty$
PRINT a$;":";LEN(b$);":";ASC(b$);":";ASC(MID$(b$,2,1));":";ASC(RIGHT$(b$,1));":";LEN(empty$)
PRINT PTR#f%;":";EOF#f%;":";BGET#f%
CLOSE#f%
END
`;
    await compare(t, source, {initial});
});

test('BPUT# string writes its default LF while numeric writes retain one-byte truncation', async t => {
    const source = `f%=OPENOUT("test.dat")
BPUT#f%,"line"
BPUT#f%,""
BPUT#f%,CHR$(0)+CHR$(255)
BPUT#f%,255.9
BPUT#f%,-1
CLOSE#0
END
`;
    const {bytes} = await compare(t, source);
    assert.equal(bytes.toString('hex'), '6c696e650a0a00ff0affff');
});

test('OPENUP and PTR# preserve binary record offsets during replacement', async t => {
    const source = `f%=OPENOUT("test.dat")
PRINT#f%,123,456,"end"
CLOSE#f%
f%=OPENUP("test.dat")
PTR#f%=5
PRINT#f%,-7
PRINT PTR#f%;":";EXT#f%;":";EOF#f%
PTR#f%=0
INPUT#f%,a%,b%,s$
PRINT a%;":";b%;":";s$;":";EOF#f%
CLOSE#f%
END
`;
    await compare(t, source);
});

for (const value of ['2^128', '-2^128', '2^128-2^95']) {
    test(`numeric file record overflow reports the source line (${value})`, async t => {
        const source = `f%=OPENOUT("test.dat")
PRINT#f%,"prefix",${value}
CLOSE#f%
PRINT "unreachable"
END
`;
        await compare(t, source, {errorLine: 2});
    });
}

