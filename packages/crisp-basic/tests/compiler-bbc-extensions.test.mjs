import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync, spawnSync} from 'node:child_process';
import {CompileError, compileSource} from '../src/compiler/index.mjs';
import {listCompilerTargets} from '../src/compiler-targets.mjs';

function compileAndRun(t, basicSource) {
    const {c} = compileSource(basicSource, {filename: 'ext.bas'});
    return (async () => {
        const dir = await mkdtemp(join(tmpdir(), 'crispbasic-ext-'));
        t.after(() => rm(dir, {recursive: true, force: true}));
        const exe = join(dir, 'prog');
        execFileSync('gcc', ['-std=c99', '-x', 'c', '-', '-lm', '-o', exe], {input: c});
        return execFileSync(exe, {encoding: 'utf8'});
    })();
}

test('compiler supports & byte variables and byte arrays with 8-bit wrap', async t => {
    const out = await compileAndRun(t, `
a& = 257
DIM b&(2)
b&(1) = 300
PRINT ;a&;",";b&(1)
END
`);
    assert.equal(out.trim(), '1,44');
});

test('compiler supports single-line IF without THEN', async t => {
    const out = await compileAndRun(t, `
x% = 10 + 20
IF x% = 30 PRINT ;x%
END
`);
    assert.equal(out.trim(), '30');
});

test('compiler refuses unpaired backslash continuations with source positions', () => {
    for (const source of ['x%=10+\n\\20\nEND\n', 'x%=10\\\nPRINT x%\nEND\n']) {
        assert.throws(() => compileSource(source, {filename:'continuation.bas'}), error => {
            assert.equal(error.code, 'unsupported-continuation');
            assert.equal(error.filename, 'continuation.bas');
            assert.ok(error.line === 1 || error.line === 2);
            return true;
        });
    }
});

test('compiler supports @% assignment and legal delimited keyword variable names', async t => {
    const out = await compileAndRun(t, `
@% = &90A
CLSx% = 7
OFFSET% = 3
PRINT ;CLSx%+OFFSET%
END
`);
    assert.equal(out.trim(), '10');
});

test('compiler supports SWAP and MID$/LEFT$/RIGHT$ assignment', async t => {
    const out = await compileAndRun(t, `
a% = 1 : b% = 2
SWAP a%, b%
s$ = "abcdef"
MID$(s$, 2, 3) = "XYZ"
LEFT$(s$, 1) = "Q"
RIGHT$(s$, 1) = "!"
PRINT ;a%;b%;s$
END
`);
    assert.equal(out.trim(), '21QXYZe!');
});

test('compiler supports DATA, READ, and RESTORE', async t => {
    const out = await compileAndRun(t, `
10 READ a%, s$, f
20 RESTORE 100
30 READ b%, t$
40 PRINT ;a%;":";s$;":";f;";";b%;":";t$
50 END
90 DATA 42, "hello", -3.5
100 DATA 99, world
`);
    assert.equal(out.trim(), '42:hello:-3.5;99:world');
});

const refusedFileForms = [
    ['OPENIN', 'f%=OPENIN("test.dat")'],
    ['OPENOUT', 'f%=OPENOUT("test.dat")'],
    ['OPENUP', 'f%=OPENUP("test.dat")'],
    ['BGET#', 'n%=BGET#1'],
    ['BPUT#', 'BPUT#1,65'],
    ['string BPUT#', 'BPUT#1,"text"'],
    ['PRINT#', 'PRINT#1,"hello",123'],
    ['INPUT#', 'INPUT#1,s$,n%'],
    ['CLOSE#', 'CLOSE#1'],
    ['CLOSE#0', 'CLOSE#0'],
    ['PTR# read', 'n%=PTR#1'],
    ['PTR# assignment', 'PTR#1=0'],
    ['EXT#', 'n%=EXT#1'],
    ['EOF#', 'n%=EOF#1']
];
for (const [name, statement] of refusedFileForms) {
    test(`compiler refuses ${name} with source diagnostics on every target`, () => {
        for (const target of ['native', 'pico', 'arduino-uno']) {
            for (const prefix of ['10 REM header', '10 END']) {
                assert.throws(() => compileSource(`${prefix}\n\n120 ${statement}\n`,
                    {filename: 'file-io.bas', target}), error => {
                    assert.ok(error instanceof CompileError);
                    assert.equal(error.code, 'unsupported-file-io');
                    assert.equal(error.filename, 'file-io.bas');
                    assert.equal(error.line, 3);
                    assert.equal(error.basicLine, 120);
                    assert.ok(error.column >= 1);
                    assert.match(error.message, /file-io\.bas:3:.*file I\/O is outside the compiled subset/);
                    assert.equal(error.diagnostics[0].code, 'unsupported-file-io');
                    return true;
                });
            }
        }
    });
}

test('file spellings in strings and comments preserve console PRINT and INPUT', () => {
    const result = compileSource(`REM OPENIN OPENOUT OPENUP PRINT# INPUT# BGET# BPUT# CLOSE# PTR# EXT# EOF#
PRINT "OPENOUT PRINT# INPUT#"
INPUT "" n%,s$
PRINT n%;s$
END
`);
    assert.equal(result.diagnostics.length, 0);
    assert.equal(result.metadata.interpreterEmbedded, false);
    assert.doesNotMatch(result.c, /cb_file_(?:open|print_item|input_item|bget|bput)/);
});

test('compiler emits raw VDU bytes for CLS, MODE, MOVE, DRAW, and VDU', async t => {
    const {c} = compileSource(`
MODE 7
CLS
MOVE 10, 20
DRAW 300, 400
VDU 65, 66;
END
`, {filename: 'vdu.bas'});
    const dir = await mkdtemp(join(tmpdir(), 'crispbasic-vdu-'));
    t.after(() => rm(dir, {recursive: true, force: true}));
    const exe = join(dir, 'prog');
    execFileSync('gcc', ['-std=c99', '-x', 'c', '-', '-lm', '-o', exe], {input: c});
    const buf = execFileSync(exe);
    assert.deepEqual(
        [...buf],
        [22, 7, 12, 25, 4, 10, 0, 20, 0, 25, 5, 44, 1, 144, 1, 65, 66, 0]
    );
});

test('bare IF expr without THEN evaluates side effects on both C99 and compact C89', async t => {
    const source = [
        'total% = 0',
        'FOR i% = 1 TO 4',
        '  IF FNbump(i%)',
        'NEXT',
        'PRINT ;total%',
        'END',
        'DEF FNbump(n%)',
        'total% += n%',
        '= 0'
    ].join('\n') + '\n';
    const dir = await mkdtemp(join(tmpdir(), 'crispbasic-bare-if-'));
    t.after(() => rm(dir, {recursive: true, force: true}));
    const exe = join(dir, 'prog');
    execFileSync('gcc', ['-std=c99', '-x', 'c', '-', '-lm', '-o', exe], {
        input: compileSource(source, {filename: 'bare-if.bas'}).c
    });
    assert.equal(execFileSync(exe, {encoding: 'latin1'}), '10\r\n');

    const compact = compileSource('x%=1\nIF x%\nPRINT ;x%\nEND\n', {
        target: 'native', numericProfile: 'portable-integer'
    });
    const compactExe = join(dir, 'compact');
    execFileSync(process.env.CRISP_BASIC_C99_CC || 'gcc',
        ['-std=c89', '-pedantic-errors', '-x', 'c', '-', '-o', compactExe], {input: compact.c});
    assert.equal(execFileSync(compactExe, {encoding: 'latin1'}), '1\r\n');
});

test('bare IF remains available on all targets while TIME$ has an explicit native C99 boundary', () => {
    for (const target of listCompilerTargets()) {
        const bare = compileSource('x%=1\nIF x%\nPRINT ;x%\nEND\n', {target: target.id});
        assert.equal(bare.metadata.numericProfile, target.numericProfile, target.id);
        if (target.id === 'native') continue;
        assert.throws(() => compileSource('PRINT "before"\nPRINT TIME$\nEND\n', {
            filename: 'clock-boundary.bas', target: target.id
        }), error => {
            assert.ok(error instanceof CompileError, target.id);
            assert.equal(error.filename, 'clock-boundary.bas', target.id);
            assert.equal(error.line, 2, target.id);
            assert.match(error.message, /TIME\$|time-string/, target.id);
            return true;
        });
    }
    for (const numericProfile of ['native-bbcsdl', 'binary64', 'extended']) {
        const result = compileSource('PRINT TIME$\nEND\n', {target: 'native', numericProfile});
        assert.equal(result.metadata.numericProfile, numericProfile);
    }
    assert.throws(() => compileSource('PRINT TIME$\nEND\n', {
        target: 'native', numericProfile: 'portable-integer'
    }), error => error instanceof CompileError && error.code === 'target-profile');
    assert.throws(() => compileSource('TIME$="Thu.01 Jan 1970,00:00:00"\nEND\n'),
        error => error instanceof CompileError);
});

test('TIME$ formats BBCSDL 24-character wall-clock strings on native and refuses non-native targets', async t => {
    const source = 't$ = TIME$\nPRINT ;LEN(t$);"|";t$\nEND\n';
    for (const opts of [
        {target: 'pico'},
        {target: 'arduino-uno'},
        {target: 'native', numericProfile: 'portable-integer'}
    ]) {
        assert.throws(() => compileSource(source, opts), err => err instanceof CompileError);
    }
    const dir = await mkdtemp(join(tmpdir(), 'crispbasic-time-str-'));
    t.after(() => rm(dir, {recursive: true, force: true}));
    const exe = join(dir, 'prog');
    execFileSync('gcc', ['-std=c99', '-x', 'c', '-', '-lm', '-o', exe], {
        input: compileSource(source, {filename: 'time-str.bas'}).c
    });
    const out = execFileSync(exe, {encoding: 'latin1'});
    assert.match(out, /^24\|(?:Sun|Mon|Tue|Wed|Thu|Fri|Sat)\.\d{2} (?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) \d{4},\d{2}:\d{2}:\d{2}\r\n$/);
});

test('caught bare string conditions release their owned temporaries under ASan/UBSan', async t => {
    const source = [
        'FOR i%=1 TO 1000', 'PROCcheck', 'NEXT', 'PRINT "clean"', 'END',
        'DEF PROCcheck', 'ON ERROR LOCAL ENDPROC', 'IF STRING$(64,"x")', 'ENDPROC'
    ].join('\n') + '\n';
    const directory = await mkdtemp(join(tmpdir(), 'crispbasic-condition-ownership-'));
    t.after(() => rm(directory, {recursive: true, force: true}));
    // Count live allocations independently of LeakSanitizer, which is not
    // available on every host. The last error report is intentionally rooted
    // in the runtime; all one thousand condition strings must be released.
    const prefix = '#include <stdlib.h>\nstatic void *tracked_malloc(size_t);\n' +
        'static void tracked_free(void *);\nstatic void tracked_exit(int);\n' +
        '#define malloc tracked_malloc\n#define free tracked_free\n#define exit tracked_exit\n';
    const suffix = `
#undef malloc
#undef free
#undef exit
static size_t live_allocations;
static void *tracked_malloc(size_t bytes) {
    void *result = malloc(bytes);
    if (result) ++live_allocations;
    return result;
}
static void tracked_free(void *pointer) {
    if (pointer) --live_allocations;
    free(pointer);
}
static void tracked_exit(int status) {
    if (!status && live_allocations != 1) {
        fprintf(stderr, "condition allocations: %zu\\n", live_allocations);
        exit(87);
    }
    exit(status);
}
`;
    for (const numericProfile of ['native-bbcsdl', 'binary64']) {
        const cPath = join(directory, `${numericProfile}.c`), binary = join(directory, numericProfile);
        await writeFile(cPath, prefix + compileSource(source, {numericProfile}).c + suffix);
        const built = spawnSync(process.env.CRISP_BASIC_C99_CC || 'gcc',
            ['-std=c99', '-pedantic-errors', '-O1', '-g', '-fsanitize=address,undefined',
                '-fno-sanitize-recover=all', cPath, '-lm', '-o', binary], {encoding: 'utf8', timeout: 30000});
        assert.ifError(built.error);
        assert.equal(built.status, 0, built.stderr);
        const run = spawnSync(binary, [], {encoding: 'utf8', timeout: 5000,
            env: {...process.env, ASAN_OPTIONS: 'detect_leaks=0'}});
        assert.ifError(run.error);
        assert.equal(run.status, 0, run.stderr);
        assert.equal(run.stdout, 'clean\r\n');
        assert.equal(run.stderr, '');
    }
});
