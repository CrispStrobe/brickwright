// SPDX-License-Identifier: BSD-3-Clause
// ACK EM44 pilot: compact C89 -> exported readable EM -> linked EM44 image -> em_int.
// The same exported EM also goes through ACK's linux386 backend as a native comparison.
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {existsSync} from 'node:fs';
import {mkdir, mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import path from 'node:path';
import test from 'node:test';
import {parseCompilerSource} from '../src/compiler/index.mjs';
import {compactPlatform, isCompactTarget} from '../src/compiler/compact-platforms.mjs';
import {generateCompactC} from '../src/compiler/compact.mjs';
import {buildCompactC, resolveCompactCompilerTarget, validateCompactArtifact, validateExportedEm}
    from '../src/compiler-compact-targets.mjs';

const required = process.env.CRISPBASIC_REQUIRE_COMPACT_CROSS === '1';
// install-ack-em.sh provides ACK_EM_ROOT; a single ACK_ROOT with em44 also works.
const ackRoot = (process.env.ACK_EM_ROOT || process.env.ACK_ROOT) && path.resolve(process.env.ACK_EM_ROOT || process.env.ACK_ROOT);
const ack = ackRoot && path.join(ackRoot, 'bin/ack');
const interpreter = ackRoot && path.join(ackRoot, 'lib/ack/em_int');
const hasEm44 = Boolean(ackRoot && existsSync(path.join(ackRoot, 'share/ack/em44/libsys.a')) && existsSync(interpreter));
const qemu = process.env.QEMU_I386 || 'qemu-i386';
const hasLinux386 = Boolean(ackRoot && existsSync(path.join(ackRoot, 'share/ack/linux386/libsys.a')) &&
    spawnSync(qemu, ['--version'], {timeout: 10000}).status === 0);
const liveSkip = !required && !hasEm44 && 'set ACK_EM_ROOT to an ACK build with em44 and em_int';

function emHeader({magic = 0x0ead, word = 4, pointer = 4} = {}) {
    // Complete structural fixture: one text word, two BSS words and one procedure.
    // Live tests below separately establish executable instruction semantics.
    const bytes = Buffer.alloc(62);
    bytes.writeUInt16LE(magic, 0); bytes.writeUInt16LE(3, 6);
    bytes.writeUInt16LE(word, 8); bytes.writeUInt16LE(pointer, 10);
    for (const [offset, value] of [[16, 4], [20, 1], [24, 1], [32, 1], [36, 8]]) bytes.writeUInt32LE(value, offset);
    bytes.set([1, 2], 52);
    return bytes;
}

test('em44 is a compact portable-integer target with an exported-EM companion', async () => {
    const target = resolveCompactCompilerTarget('em44');
    assert.equal(target.format, 'em-load');
    assert.equal(target.extension, '.em');
    assert.deepEqual(target.artifactExtensions, ['.e']);
    assert.equal(target.numericProfile, 'portable-integer');
    assert.equal(target.backend, 'crispbasic-c89');
    assert.ok(isCompactTarget('em44'));
    const adapter = await readFile(new URL('../compiler-platforms/retro/em44.c', import.meta.url), 'utf8');
    assert.equal(compactPlatform('em44'), adapter, 'embedded adapter and compiler-platforms/retro/em44.c differ');
});

test('EM44 load images and exported EM are validated before publication', () => {
    const info = validateCompactArtifact('em44', emHeader());
    assert.equal(info.emModel, 'em44');
    assert.throws(() => validateCompactArtifact('em44', emHeader({magic: 0x0107})), /magic/);
    assert.throws(() => validateCompactArtifact('em44', emHeader({word: 2, pointer: 2})), /4-byte words/);
    assert.throws(() => validateCompactArtifact('em44', emHeader({pointer: 2})), /4-byte pointers/);
    assert.throws(() => validateCompactArtifact('em44', Buffer.from('\x7fELF')), /ELF|magic/);
    const text = Buffer.from(' mes 2,4,4\n exp $main\n pro $main,0\n loc 0\n ret 4\n end 0\n');
    assert.equal(validateExportedEm(text).emModel, 'em44');
    assert.throws(() => validateExportedEm(Buffer.from(' mes 2,2,2\n exp $main\n')), /word\/pointer/);
    assert.throws(() => validateExportedEm(Buffer.from(' exp $main\n mes 2,4,4\n')), /mes 2/);
    assert.throws(() => validateExportedEm(Buffer.from(' mes 2,4,4\n exp $other\n')), /\$main/);
});

const crossSource = await readFile(new URL('fixtures/compact-cross.bas', import.meta.url), 'utf8');
const crossExpected = 'ARRAY 42,0\r\nQUERY 1,3,42\r\nARITH -12,-22,-85,-3,-2\r\nMUL -2.14540314E9,2.14540314E9\r\n' +
    '7FFFFFFF\r\n80000000\r\nSHIFT -2\r\nLOOP 6\r\nFMT     x\r\n  y\x1fAB3\r\n';
const programs = [
    ['compact-cross fixture', crossSource, crossExpected, 0],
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
    ['checked multiplication overflow', 'a%=50000\nPRINT ;a%*a%\nEND\n', 'BASIC line 2: portable-integer overflow\r\n', 1],
    ['checked addition overflow at the boundary', 'a%=2147483647\nPRINT ;~a%\nPRINT ;a%+1\nEND\n',
        '7FFFFFFF\r\nBASIC line 3: portable-integer overflow\r\n', 1],
    ['division by zero', 'a%=0\nPRINT ;10 DIV a%\nEND\n', 'BASIC line 2: division by zero\r\n', 1],
    ['array bounds', 'DIM a%(2)\ni%=3\na%(i%)=1\nPRINT "bad"\nEND\n', null, 1]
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

test('live: exported EM runs identically on em_int, linux386 and the host compact build', {skip: liveSkip}, async t => {
    assert.ok(hasEm44, 'ACK_EM_ROOT must provide em44 libraries and lib/ack/em_int');
    if (required) assert.ok(hasLinux386, 'ACK linux386 and qemu-i386 are required for the native comparison');
    const parent = path.resolve('.build/em44-tests');
    await mkdir(parent, {recursive: true});
    const work = await mkdtemp(path.join(parent, 'run-'));
    t.after(() => rm(work, {recursive: true, force: true}));
    for (const [index, [label, source, expected, status]] of programs.entries()) {
        await t.test(label, async () => {
            const name = 'p' + index, cfile = path.join(work, name + '.c'), image = path.join(work, name + '.em');
            await writeFile(cfile, generateCompactC({...parseCompilerSource(source, {filename: name + '.bas'}), target: 'em44'}).c);
            const built = await buildCompactC({sourcePath: cfile, target: 'em44', output: image, cc: ack});
            assert.deepEqual(built.artifacts.map(item => [path.basename(item.path), item.format]),
                [[name + '.em', 'em-load'], [name + '.e', 'em-text']]);
            assert.deepEqual(built.commands.map(item => item.args.slice(0, 2)),
                [['-mem44', '-ansi'], ['-mem44', '-.c']], 'the image must be linked from the exported EM');
            const em = spawnSync(interpreter, [image], {encoding: 'latin1', timeout: 30000, cwd: work});
            assert.equal(em.signal, null, em.stderr);
            const host = await runHost(work, name, source);
            if (expected !== null) assert.equal(em.stdout, expected);
            else assert.match(em.stdout, /^BASIC line 3: .*range/);
            assert.equal(em.status, status, em.stderr);
            assert.equal(em.stdout, host.stdout, 'em_int and host compact output differ');
            assert.equal(em.status, host.status, 'em_int and host compact status differ');
            if (hasLinux386) {
                const native = path.join(work, name + '.386');
                const linked = spawnSync(ack, ['-mlinux386', '-.c', path.join(work, name + '.e'), '-o', native],
                    {encoding: 'utf8', timeout: 60000, cwd: work});
                assert.equal(linked.status, 0, linked.stderr);
                const run = spawnSync(qemu, [native], {encoding: 'latin1', timeout: 30000});
                assert.equal(run.stdout, em.stdout, 'linux386 and em_int output differ');
                assert.equal(run.status, em.status, 'linux386 and em_int status differ');
            }
        });
    }
});
