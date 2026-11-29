import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {CompileError, compileSource} from '../src/compiler/index.mjs';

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

test('compiler refuses both unpaired and paired backslash continuations with source positions', () => {
    for (const source of ['x%=10+\n\\20\nEND\n', 'x%=10+\\\n\\20\nEND\n', 'x%=10\\\nPRINT x%\nEND\n']) {
        assert.throws(() => compileSource(source, {filename:'continuation.bas'}), error => {
            assert.match(error.message, /line continuation is outside/);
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
