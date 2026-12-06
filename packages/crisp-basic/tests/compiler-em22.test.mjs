// SPDX-License-Identifier: BSD-3-Clause
// ACK EM22 route: compact C89 -> exported readable EM (mes 2,2,2) -> linked
// EM22 image -> em_int. EM22 has 16-bit int and pointers and a 32-bit long, so
// these programs also check that BASIC's checked signed 32-bit integers never
// depend on the width of C int.
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {existsSync} from 'node:fs';
import {mkdir, mkdtemp, readFile, readdir, rm, writeFile} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {compileSource, parseCompilerSource} from '../src/compiler/index.mjs';
import {compactPlatform, isCompactTarget} from '../src/compiler/compact-platforms.mjs';
import {generateCompactC} from '../src/compiler/compact.mjs';
import {buildCompactC, resolveCompactCompilerTarget, validateCompactArtifact, validateExportedEm}
    from '../src/compiler-compact-targets.mjs';

const required = process.env.CRISPBASIC_REQUIRE_COMPACT_CROSS === '1';
// install-ack-em.sh provides ACK_EM_ROOT; a single ACK_ROOT with em22 also works.
const ackRoot = (process.env.ACK_EM_ROOT || process.env.ACK_ROOT) && path.resolve(process.env.ACK_EM_ROOT || process.env.ACK_ROOT);
const ack = ackRoot && path.join(ackRoot, 'bin/ack');
const interpreter = ackRoot && path.join(ackRoot, 'lib/ack/em_int');
const hasEm22 = Boolean(ackRoot && existsSync(path.join(ackRoot, 'share/ack/em22/libsys.a')) && existsSync(interpreter));
const liveSkip = !required && !hasEm22 && 'set ACK_EM_ROOT to an ACK build with em22 and em_int';

test('em22 is a compact portable-integer target with an exported-EM companion', async () => {
    const target = resolveCompactCompilerTarget('em22');
    assert.equal(target.toolchain, 'ack-em');
    assert.equal(target.format, 'em22-load');
    assert.equal(target.extension, '.em');
    assert.deepEqual(target.artifactExtensions, ['.e']);
    assert.equal(target.numericProfile, 'portable-integer');
    assert.equal(target.backend, 'crispbasic-c89');
    assert.ok(isCompactTarget('em22'));
    const adapter = await readFile(new URL('../compiler-platforms/retro/em22.c', import.meta.url), 'utf8');
    assert.equal(compactPlatform('em22'), adapter, 'embedded adapter and compiler-platforms/retro/em22.c differ');
    const c = generateCompactC({...parseCompilerSource('PRINT "x"\nEND\n', {filename: 'em22.bas'}), target: 'em22'}).c;
    assert.ok(c.includes(adapter), 'generated C must embed the EM22 adapter');
    // The generated C selects long when int is 16-bit; it must never assume int is 32-bit.
    assert.match(c, /#elif LONG_MAX == 2147483647L && ULONG_MAX == 4294967295UL\ntypedef long cb_int;/);
});

test('exported EM22 text must declare 2-byte words and pointers', () => {
    const text = Buffer.from(' mes 2,2,2\n exp $main\n pro $main,0\n loc 0\n ret 2\n end 0\n');
    assert.equal(validateExportedEm(text, {word: 2, pointer: 2}).emModel, 'em22');
    assert.throws(() => validateExportedEm(Buffer.from(' mes 2,4,4\n exp $main\n'), {word: 2, pointer: 2}), /word\/pointer/);
    assert.throws(() => validateExportedEm(Buffer.from(' mes 2,2,4\n exp $main\n'), {word: 2, pointer: 2}), /word\/pointer/);
    assert.throws(() => validateExportedEm(text), /word\/pointer/, 'the default EM44 contract must refuse EM22 text');
    assert.throws(() => validateExportedEm(Buffer.from(' exp $main\n mes 2,2,2\n'), {word: 2, pointer: 2}), /mes 2/);
});

// Expected text is authored from BASIC semantics, independently of any compiler;
// the host compact build is a second, separate comparison.
const crossSource = await readFile(new URL('fixtures/compact-cross.bas', import.meta.url), 'utf8');
const crossExpected = 'ARRAY 42,0\r\nQUERY 1,3,42\r\nARITH -12,-22,-85,-3,-2\r\nMUL -2.14540314E9,2.14540314E9\r\n' +
    '7FFFFFFF\r\n80000000\r\nSHIFT -2\r\nLOOP 6\r\nFMT     x\r\n  y\x1fAB3\r\n';
const programs = [
    ['compact-cross fixture', crossSource, crossExpected, 0],
    ['values across the 16-bit boundaries', `a%=32767:b%=a%+1:PRINT ;b%;",";-b%-1;",";~b%
c%=65535:PRINT ;c%+1;",";c%*(c% DIV 2);",";~(c%*2)
PRINT ;46340*46340;",";100000 DIV 7;",";100000 MOD 7;",";-100000 DIV 7;",";-100000 MOD 7
PRINT ;1<<20;",";~(1<<31);",";-65536>>8;",";~(-1>>>16)
FOR i%=0 TO 100000 STEP 30000:PRINT ;i%;" ";:NEXT:PRINT
s%=0:FOR i%=1 TO 60000:s%=s%+i%:NEXT:PRINT ;~s%;",";s% MOD 65536
DIM q%(40):q%(40)=-40000:PRINT ;q%(40)*1000
IF 65536=0 THEN PRINT "bad" ELSE PRINT "ok"
IF 65537>1 AND -65536<-1 THEN PRINT "cmp"
PRINT ;(65536+5) MOD 65536;",";65536>>16;",";~(&10000 OR &FFFF)
END
`, '32768,-32769,8000\r\n65536,2.14738534E9,1FFFE\r\n2.1473956E9,14285,5,-14285,-5\r\n' +
        '1048576,80000000,-256,FFFF\r\n0 30000 60000 90000 \r\n6B4A4730,18224\r\n-40000000\r\nok\r\ncmp\r\n5,1,1FFFF\r\n', 0],
    ['arrays, signed DIV/MOD, 32-bit limits and GOSUB', `10 DIM a%(3)
20 FOR i%=0 TO 3:a%(i%)=i%*i%-5:NEXT
30 PRINT ;a%(0);",";a%(3);",";SUM a%()
40 PRINT ;-7 DIV 2;",";-7 MOD 2;",";7 DIV -2;",";7 MOD -2
50 PRINT ;~2147483647;",";~(-2147483647-1)
60 GOSUB 100
70 PRINT "back"
80 END
100 PRINT "sub"
110 RETURN
`, '-5,4,-6\r\n-3,-1,-3,1\r\n7FFFFFFF,80000000\r\nsub\r\nback\r\n', 0],
    ['checked multiplication overflow just above 2^31', 'a%=46341\nPRINT ;46340*46340\nPRINT ;a%*a%\nEND\n',
        '2.1473956E9\r\nBASIC line 3: portable-integer overflow\r\n', 1],
    ['checked multiplication overflow of 16-bit operands', 'a%=65535\nPRINT ;a%*a%\nEND\n',
        'BASIC line 2: portable-integer overflow\r\n', 1],
    ['checked addition overflow at the boundary', 'a%=2147483647\nPRINT ;~a%\nPRINT ;a%+1\nEND\n',
        '7FFFFFFF\r\nBASIC line 3: portable-integer overflow\r\n', 1],
    ['checked subtraction overflow at the boundary', 'a%=-2147483647\nPRINT ;~(a%-1)\nPRINT ;a%-2\nEND\n',
        '80000000\r\nBASIC line 3: portable-integer overflow\r\n', 1],
    ['checked negation of the minimum', 'a%=-2147483647-1\nPRINT ;~a%\nPRINT ;-a%\nEND\n',
        '80000000\r\nBASIC line 3: portable-integer overflow\r\n', 1],
    ['checked minimum DIV -1', 'a%=-2147483647-1\nb%=-1\nPRINT ;a% DIV b%\nEND\n',
        'BASIC line 3: portable-integer overflow\r\n', 1],
    ['loop accumulation overflow beyond 65537 terms', 's%=0\nFOR i%=1 TO 70000:s%=s%+i%:NEXT\nPRINT "bad"\nEND\n',
        'BASIC line 2: portable-integer overflow\r\n', 1],
    ['division by zero', 'a%=0\nPRINT ;65536 DIV a%\nEND\n', 'BASIC line 2: division by zero\r\n', 1],
    ['array bounds', 'DIM a%(2)\ni%=3\na%(i%)=1\nPRINT "bad"\nEND\n', null, 1],
    // 65537 truncated to a 16-bit int would be 1, a valid subscript.
    ['array bounds for a subscript whose low 16 bits are valid', 'DIM a%(2)\ni%=65537\na%(i%)=1\nPRINT "bad"\nEND\n', null, 1]
];

function runHost(work, name, source) {
    const cfile = path.join(work, name + '-host.c'), binary = path.join(work, name + '-host');
    return writeFile(cfile, generateCompactC({...parseCompilerSource(source, {filename: name + '.bas'}),
        target: 'compact-host'}).c).then(() => {
        const built = spawnSync(process.env.CRISP_BASIC_C99_CC || 'gcc', ['-std=c89', '-pedantic-errors', '-O2', cfile, '-o', binary],
            {encoding: 'utf8', timeout: 60000});
        assert.equal(built.status, 0, built.stderr);
        return spawnSync(binary, [], {encoding: 'latin1', timeout: 10000});
    });
}

test('live: exported EM22 runs on em_int with exact output, status and host agreement', {skip: liveSkip}, async t => {
    assert.ok(hasEm22, 'ACK_EM_ROOT must provide em22 libraries and lib/ack/em_int');
    const parent = path.resolve('.build/em22-tests');
    await mkdir(parent, {recursive: true});
    const work = await mkdtemp(path.join(parent, 'run-'));
    t.after(() => rm(work, {recursive: true, force: true}));
    for (const [index, [label, source, expected, status]] of programs.entries()) {
        await t.test(label, async () => {
            const name = 'p' + index, cfile = path.join(work, name + '.c'), image = path.join(work, name + '.em');
            await writeFile(cfile, generateCompactC({...parseCompilerSource(source, {filename: name + '.bas'}), target: 'em22'}).c);
            const built = await buildCompactC({sourcePath: cfile, target: 'em22', output: image, cc: ack});
            assert.deepEqual(built.artifacts.map(item => [path.basename(item.path), item.format]),
                [[name + '.em', 'em22-load'], [name + '.e', 'em-text']]);
            assert.equal(built.artifacts[0].emModel, 'em22');
            assert.equal(built.artifacts[0].wordBytes, 2);
            assert.equal(built.artifacts[1].emModel, 'em22');
            assert.deepEqual(built.commands.map(item => item.args.slice(0, 2)),
                [['-mem22', '-ansi'], ['-mem22', '-.c']], 'the image must be linked from the exported EM');
            const exported = await readFile(path.join(work, name + '.e'), 'latin1');
            assert.match(exported, /^ mes 2,2,2$/m);
            const em = spawnSync(interpreter, [image], {encoding: 'latin1', timeout: 60000, cwd: work});
            assert.equal(em.signal, null, em.stderr);
            if (expected !== null) assert.equal(em.stdout, expected);
            else assert.match(em.stdout, /^BASIC line 3: .*range/);
            assert.equal(em.status, status, em.stderr);
            const host = await runHost(work, name, source);
            assert.equal(em.stdout, host.stdout, 'em_int and host compact output differ');
            assert.equal(em.status, host.status, 'em_int and host compact status differ');
        });
    }
});

// 8,191 four-byte cells plus four one-byte DIM flags fill the profile's 32 KiB.
const fullData = `10 DIM a%(8187),b%(0),c%(0),d%(0)
20 a%(0)=40000:a%(8187)=-70000:b%(0)=1:c%(0)=2:d%(0)=4
30 PRINT ;a%(0);",";a%(8187);",";b%(0)+c%(0)+d%(0)
40 END
`;
const fullDataOutput = '40000,-70000,7\r\n';

test('EM22 refuses 32,769 bytes of BASIC static storage at the original DIM', () => {
    // 8,192 cells and one flag fit the per-array bound but exceed the aggregate budget by one byte.
    assert.throws(() => compileSource('\n120 DIM a%(8191)\n130 END\n', {filename: 'over.bas', target: 'em22'}), error => {
        assert.equal(error.code, 'target-capacity');
        assert.equal(error.filename, 'over.bas');
        assert.equal(error.line, 2);
        assert.equal(error.basicLine, 120);
        assert.match(error.message, /32768-byte portable address budget/);
        return true;
    });
});

test('live: EM22 fills the BASIC data budget, observes the VM stack limit and preserves a working build', {
    skip: liveSkip
}, async t => {
    assert.ok(hasEm22, 'ACK_EM_ROOT must provide em22 libraries and lib/ack/em_int');
    const work = await mkdtemp(path.join(os.tmpdir(), 'crispbasic-em22-limits-'));
    t.after(() => rm(work, {recursive: true, force: true}));
    const sourcePath = path.join(work, 'program.c');
    const output = path.join(work, 'program.em');
    const exported = path.join(work, 'program.e');

    await writeFile(sourcePath, compileSource(fullData, {filename: 'full.bas', target: 'em22'}).c);
    const built = await buildCompactC({sourcePath, output, target: 'em22', cc: ack});
    assert.ok(built.artifacts[0].dataBytes >= 32768, 'the EM22 image must contain the full data allocation');
    const imageBytes = await readFile(output);
    const textBytes = await readFile(exported);

    // Guest argv and env occupy stack space. Keep both fixed across installations.
    const run = budget => {
        const result = spawnSync(interpreter, ['-s' + budget, 'program.em'], {
            cwd: work, env: {}, encoding: 'latin1', timeout: 30000
        });
        assert.ifError(result.error);
        assert.equal(result.signal, null, result.stderr);
        return [result.status, result.stdout, result.stderr];
    };
    assert.deepEqual(run(1024), [0, fullDataOutput, '']);
    const [status, stdout, stderr] = run(128);
    assert.equal(status, 1);
    assert.equal(stdout, '');
    assert.match(stderr, /trap "Stack overflow" not caught/);

    await t.test('the validators reject actual EM22 and EM44 artifacts for the opposite model', {
        skip: !required && !existsSync(path.join(ackRoot, 'share/ack/em44/libsys.a')) && 'EM44 provider unavailable'
    }, async () => {
        assert.throws(() => validateCompactArtifact('em44', imageBytes), /EM44 image must use 4-byte words/);
        assert.throws(() => validateExportedEm(textBytes, {word: 4, pointer: 4}), /word\/pointer/);

        await writeFile(sourcePath, compileSource('PRINT "other"\nEND\n', {target: 'em44'}).c);
        const other = path.join(work, 'other.em');
        await buildCompactC({sourcePath, output: other, target: 'em44', cc: ack});
        const otherImage = await readFile(other);
        const otherText = await readFile(path.join(work, 'other.e'));
        assert.throws(() => validateCompactArtifact('em22', otherImage), /EM22 image must use 2-byte words/);
        assert.throws(() => validateExportedEm(otherText, {word: 2, pointer: 2}), /word\/pointer/);
    });

    // C export succeeds. ACK fails during the actual link of its exported EM.
    await writeFile(sourcePath, 'extern int cb_unresolved(void);\nint main(void) { return cb_unresolved(); }\n');
    await assert.rejects(buildCompactC({sourcePath, output, target: 'em22', cc: ack}), error => {
        assert.equal(error.code, 'build-failed');
        assert.deepEqual(error.command.args.slice(0, 2), ['-mem22', '-.c']);
        assert.match(error.stdout + error.stderr, /cb_unresolved/);
        return true;
    });
    assert.deepEqual(await readFile(output), imageBytes);
    assert.deepEqual(await readFile(exported), textBytes);
    assert.deepEqual((await readdir(work)).filter(name => /\.tmp$|\.bak$|^\.crispbasic/.test(name)), []);
    assert.deepEqual(run(1024), [0, fullDataOutput, '']);
});
