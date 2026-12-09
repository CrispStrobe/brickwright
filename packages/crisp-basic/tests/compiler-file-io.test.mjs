// SPDX-License-Identifier: BSD-3-Clause
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFile, symlink, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {CompileError, compileSource, parseCompilerSource} from '../src/compiler/index.mjs';
import {listCompilerTargets} from '../src/compiler-targets.mjs';
import {workspace} from './compiler-regression-helpers.mjs';

const sample = 'f% = OPENOUT("test.bin")\nBPUT#f%, 65\nCLOSE#f%\nEND\n';

const hostedFileTargets = new Set(['native', 'wasm32-wasi', 'wasm32-brickwright']);

test('opt-in allowFileIO emits on hosted targets and refuses cross targets', () => {
    for (const target of listCompilerTargets()) {
        const hosted = hostedFileTargets.has(target.id);
        if (hosted && target.numericProfile !== 'portable-integer') {
            const result = compileSource(sample, {target: target.id, allowFileIO: true});
            assert.match(result.c, /#define CB_HAS_FILE_IO 1/);
        } else {
            assert.throws(() => compileSource(sample, {target: target.id, allowFileIO: true, filename: 'fio.bas'}), error =>
                error instanceof CompileError && error.code === 'unsupported-file-io');
        }
    }
});

test('WASM DELETE selects the managed workspace only with file I/O enabled', () => {
    const source = 'name$="notes on menus"\nOSCLI "DELETE """ + name$ + """"\nEND\n';
    for (const target of ['wasm32-wasi', 'wasm32-brickwright']) {
        const managed = compileSource(source, {target, allowFileIO: true}).c;
        assert.match(managed, /^#define CB_WASM_FILE_IO 1$/m);
        assert.doesNotMatch(managed, /^#define CB_GRAPHICS_HOST 1$/m);
        const graphics = compileSource(source, {target}).c;
        assert.doesNotMatch(graphics, /^#define CB_WASM_FILE_IO 1$/m);
        assert.match(graphics, /^#define CB_GRAPHICS_HOST 1$/m);
    }
});

test('file I/O is opt-in on every compiler target', () => {
    for (const target of listCompilerTargets()) {
        assert.throws(() => compileSource(sample, {target: target.id, filename: 'fio.bas'}), error =>
            error instanceof CompileError && error.code === 'unsupported-file-io');
    }
});

test('file statements require parentheses around channel arithmetic', () => {
    for (const [statement, column] of [['BPUT#5+1,65', 9], ['CLOSE#5+1', 10],
        ['PRINT#5+1,65', 10], ['INPUT#5+1,n%', 10]]) {
        assert.throws(() => compileSource(`PRINT "before"\n  ${statement}\n`, {
            allowFileIO: true, filename: 'channel.bas'
        }), error => error instanceof CompileError && error.code === 'syntax' &&
            error.line === 2 && error.column === column);
    }
});

test('PRINT# and INPUT# records require file-I/O opt-in at their source location', () => {
    for (const statement of ['PRINT#1, 42, "hello", 3.5', 'INPUT#1, number%, text$']) {
        for (const target of listCompilerTargets()) {
            for (const allowFileIO of [false, true]) {
                if (allowFileIO && hostedFileTargets.has(target.id)) {
                    const result = compileSource(statement + '\nEND\n', {target: target.id, allowFileIO});
                    assert.match(result.c, /#define CB_HAS_FILE_IO 1/);
                    continue;
                }
                assert.throws(() => compileSource(`PRINT "before"\n  ${statement}\n`, {
                    target: target.id, allowFileIO, filename: 'records.bas'
                }), error => error instanceof CompileError && error.code === 'unsupported-file-io' &&
                    error.line === 2 && error.column === 3);
            }
        }
    }
    for (const statement of ['PRINT#1,42', 'INPUT#1,n%']) {
        assert.throws(() => compileSource(statement, {allowFileIO: true, numericProfile: 'portable-integer'}),
            error => error instanceof CompileError && error.code === 'unsupported-file-io');
    }
});

test('PRINT# and INPUT# match exact BBCSDL 40-bit float and CR-terminated string format', async t => {
    const directory = await workspace(t);
    const dataPath = join(directory, 'records.dat');
    const emptyPath = join(directory, 'empty.dat');
    await writeFile(emptyPath, Buffer.alloc(0));

    const source = [
        `f% = OPENOUT("${dataPath}")`,
        'PRINT#f%, 0, 42, -1, 2147483647, -2147483648, 1.5, -3.25, 1E-40, "", "hello", "a"+CHR$(10)+"b"',
        'CLOSE#f%',
        `g% = OPENIN("${dataPath}")`,
        'INPUT#g%, a%, b%, c%, d%, e%, r1, r2, r3, s1$, s2$, s3$',
        'CLOSE#g%',
        `h% = OPENIN("${emptyPath}")`,
        'INPUT#h%, eofn%, eofs$',
        'CLOSE#h%',
        'errcode% = 0',
        `PROCtest_overflow("${join(directory, 'ovf.dat')}")`,
        'PRINT ;a%;"|";b%;"|";c%;"|";(d%=2147483647);"|";(e%=-2147483648);"|";r1;"|";r2;"|";r3;"|";LEN(s1$);"|";s2$;"|";LEN(s3$);"|";ASC(MID$(s3$,2,1));"|";eofn%;"|";LEN(eofs$);"|";errcode%',
        'END',
        'DEF PROCtest_overflow(p$)',
        'LOCAL k%',
        'k% = OPENOUT(p$)',
        'ON ERROR LOCAL errcode% = ERR : CLOSE#k% : ENDPROC',
        'PRINT#k%, 1E39',
        'CLOSE#k%',
        'ENDPROC'
    ].join('\n') + '\n';

    for (const numericProfile of ['native-bbcsdl', 'binary64']) {
        const result = await buildAndRunFileSource(directory, source, {numericProfile});
        assert.equal(result.status, 0, result.stderr);
        assert.equal(result.stdout, '0|42|-1|-1|-1|1.5|-3.25|0|0|hello|3|10|0|0|20\r\n');
    }

    // Verify exact on-disk BBCSDL 40-bit float + CR string bytes.
    const expectedBytes = Buffer.from([
        0x00, 0x00, 0x00, 0x00, 0x00, // 0
        0x00, 0x00, 0x00, 0x28, 0x85, // 42
        0x00, 0x00, 0x00, 0x80, 0x80, // -1
        0xfe, 0xff, 0xff, 0x7f, 0x9e, // 2147483647
        0x00, 0x00, 0x00, 0x80, 0x9f, // -2147483648
        0x00, 0x00, 0x00, 0x40, 0x80, // 1.5
        0x00, 0x00, 0x00, 0xd0, 0x81, // -3.25
        0x00, 0x00, 0x00, 0x00, 0x00, // 1E-40 underflow
        0x0d,                         // ""
        0x68, 0x65, 0x6c, 0x6c, 0x6f, 0x0d, // "hello"
        0x61, 0x0a, 0x62, 0x0d        // "a"+CHR$(10)+"b"
    ]);
    assert.deepEqual(await readFile(dataPath), expectedBytes);
});

test('enabling hosted file I/O preserves console-only generated C', () => {
    const source = 'PRINT "console":END\n';
    assert.equal(compileSource(source).c, compileSource(source, {allowFileIO: true}).c);
});

test('filesystem access requires an explicit boolean option', () => {
    for (const allowFileIO of ['false', 'true', 0, 1, null, {}, [], () => true]) {
        assert.throws(() => compileSource(sample, {allowFileIO}), {name: 'TypeError', message: 'allowFileIO must be a boolean'});
        assert.throws(() => parseCompilerSource(sample, {allowFileIO}), {name: 'TypeError', message: 'allowFileIO must be a boolean'});
    }
});

async function buildAndRunFileSource(directory, source, {numericProfile = 'native-bbcsdl', instrument = ''} = {}) {
    const cFile = join(directory, 'file-io.c'), binary = join(directory, process.platform === 'win32' ? 'file-io.exe' : 'file-io');
    let c = compileSource(source, {allowFileIO: true, numericProfile}).c;
    if (instrument) {
        // Preserve the generated platform prologue, particularly MinGW's ANSI
        // stdio selection before the first libc header. Interpose allocations
        // only after those headers and before any generated runtime code.
        const runtimeStart = 'static unsigned long cb_line;';
        const mainStart = 'int main(void) {';
        assert.equal(c.split(runtimeStart).length, 2, 'expected one runtime start');
        assert.equal(c.split(mainStart).length, 2, 'expected one main entry');
        c = c.replace(runtimeStart, () => instrument + runtimeStart)
            .replace(mainStart, mainStart + ' atexit(allocation_report);');
    }
    await writeFile(cFile, c);
    const build = spawnSync(process.env.CRISP_BASIC_C99_CC || 'gcc',
        ['-std=c99', '-pedantic-errors', '-Werror=implicit-function-declaration', '-O1', cFile, '-lm', '-o', binary],
        {encoding: 'utf8', timeout: 30000});
    assert.ifError(build.error);
    assert.equal(build.status, 0, build.stderr);
    const result = spawnSync(binary, [], {encoding: 'utf8', timeout: 5000});
    assert.ifError(result.error);
    return result;
}

const allocationCounters = `#include <stdlib.h>
#include <stdio.h>
static size_t live_allocations;
static void *tracked_malloc(size_t n) { void *p=malloc(n); if(p)++live_allocations; return p; }
static void *tracked_realloc(void *p,size_t n) {
    int existed=p!=NULL;
    void *q=realloc(p,n);
    if(q&&!existed)++live_allocations;
    else if(existed&&!n&&!q)--live_allocations;
    return q;
}
static void tracked_free(void *p) { if(p)--live_allocations; free(p); }
static void allocation_report(void) { fprintf(stderr,"LIVE_ALLOCATIONS=%zu\\n",live_allocations); }
#define malloc tracked_malloc
#define realloc tracked_realloc
#define free tracked_free
`;

for (const numericProfile of ['native-bbcsdl', 'binary64']) {
    test(`${numericProfile}: repeated caught file errors release their owned temporaries`, async t => {
        const directory = await workspace(t), path = join(directory, 'readonly.bin');
        await writeFile(path, Buffer.alloc(1024, 120));
        const scenarios = [
            'BPUT#5,STRING$(1000,"x")',
            `f%=OPENIN("${path}")\nBPUT#f%,STRING$(1024,"x");`,
            `f%=OPENIN("${path}")\nBPUT#f%,65\ns$=GET$#f%`,
            'PTR#5=STRING$(1000,"x")',
            'PRINT#5,STRING$(1000,"x")',
            `f%=OPENIN("${path}")\nPRINT#f%,STRING$(1024,"x")`,
            'PRINT#5,2^128',
            `f%=OPENIN("${path}")\nINPUT#f%,s$\nERROR 100,"after read"`
        ];
        for (const body of scenarios) {
            const counts = [];
            for (const iterations of [1, 200]) {
                const source = `FOR i%=1 TO ${iterations}:PROCbad:NEXT\nEND\nDEF PROCbad\n` +
                    'LOCAL f%,s$\nf%=0\nON ERROR LOCAL CLOSE#f%:ENDPROC\n' + body + '\nCLOSE#f%\nENDPROC\n';
                const result = await buildAndRunFileSource(directory, source, {numericProfile, instrument: allocationCounters});
                assert.equal(result.status, 0, result.stderr);
                assert.equal(result.stdout, '');
                const match = /^LIVE_ALLOCATIONS=(\d+)\r?\n$/.exec(result.stderr);
                assert.ok(match, result.stderr);
                counts.push(Number(match[1]));
            }
            // The current error report, plus the global s$ that LOCAL created and
            // its return restored to a present empty string (as in BBC BASIC).
            assert.deepEqual(counts, [2, 2], 'only the current error report and the restored s$ remain reachable; calls must not accumulate temporaries');
        }
    });
}

test('a failed write channel remains closable but subsequent queries fail outside BASIC error trapping', async t => {
    const directory = await workspace(t), path = join(directory, 'readonly.bin');
    await writeFile(path, Buffer.from('ABC'));
    for (const query of ['PTR#f%', 'EXT#f%', 'EOF#f%', 'BGET#f%', 'GET$#f%']) {
        const source = `ON ERROR PRINT "caught":PRINT ${query}:END\nf%=OPENIN("${path}")\nBPUT#f%,65\nCLOSE#f%\nEND\n`;
        const result = await buildAndRunFileSource(directory, source);
        assert.equal(result.status, 1);
        assert.equal(result.stdout, 'caught\r\n');
        assert.match(result.stderr, /BASIC line \d+:.*failed.*write/i);
    }
});

test('out-of-int64 numeric BPUT is an explicit host boundary outside BASIC error trapping', async t => {
    const directory = await workspace(t), path = join(directory, 'numeric.bin');
    for (const numericProfile of ['native-bbcsdl', 'binary64']) {
        for (const expression of ['2^63', '-2^64', '1E30', '-1E30']) {
            const source = `ON ERROR PRINT "caught":END\nf%=OPENOUT("${path}")\n` +
                `BPUT#f%,${expression}\nPRINT "after"\nCLOSE#f%\nEND\n`;
            const result = await buildAndRunFileSource(directory, source, {numericProfile});
            assert.equal(result.status, 1, numericProfile + ': ' + expression);
            assert.equal(result.stdout, '');
            assert.match(result.stderr, /BASIC line 3: numeric BPUT values outside the signed 64-bit range/);
            assert.deepEqual(await readFile(path), Buffer.alloc(0));
        }
    }
});

test('regular-file checks follow symlinks and reject device aliases', {skip: process.platform === 'win32'}, async t => {
    const directory = await workspace(t), regular = join(directory, 'regular.bin'), alias = join(directory, 'alias.bin');
    await writeFile(regular, Buffer.from('ABC'));
    await symlink(regular, alias);
    const normal = await buildAndRunFileSource(directory, `f%=OPENIN("${alias}")\nPRINT ;f%;":";GET$#f%\nCLOSE#f%\nEND\n`);
    assert.equal(normal.status, 0, normal.stderr);
    assert.equal(normal.stdout, '5:ABC\r\n');
    const device = join(directory, 'device.bin');
    await symlink('/dev/zero', device);
    const rejected = await buildAndRunFileSource(directory, `ON ERROR PRINT "unexpected":END\nf%=OPENIN("${device}")\nPRINT "unexpected"\nEND\n`);
    assert.equal(rejected.status, 1);
    assert.equal(rejected.stdout, '');
    assert.match(rejected.stderr, /BASIC line 2:.*regular.file/i);
});
