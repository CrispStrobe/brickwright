// SPDX-License-Identifier: BSD-3-Clause
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFile, rm, writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {compileSource} from '../src/compiler/index.mjs';
import {createNativeSession} from '../src/native-session.mjs';
import {nativeOptions} from './native-test-target.mjs';
import {workspace} from './compiler-regression-helpers.mjs';
import {completedFileIOFixture} from './fixtures/compiler-file-io.mjs';

const trap = 'ON ERROR PRINT ;ERR;":";REPORT$:END\n';
const effect = 'END\nDEF FNeffect\nPRINT "effect"\n=65\n';
const byteCases = [
    {
        name: 'parenthesized channel arithmetic works for BPUT and CLOSE',
        source: 'f%=OPENOUT("@FILE@")\nBPUT#(f%+0),65\nCLOSE#(f%+0)\nf%=OPENIN("@FILE@")\nPRINT ;BGET#f%+1\nCLOSE#f%\nEND\n',
        output: '66\r\n',
        bytes: Buffer.from('A')
    },
    {
        name: 'repeated EOF reads return zero and empty strings without advancing PTR',
        seed: Buffer.alloc(0),
        source: 'f%=OPENIN("@FILE@")\nFOR i%=1 TO 3:PRINT ;BGET#f%;":";LEN(GET$#f%);":";PTR#f%;":";EOF#f%:NEXT\nCLOSE#f%\nEND\n',
        output: '0:0:0:-1\r\n'.repeat(3)
    },
    {
        name: 'GET$# treats each CR and LF as one terminator',
        seed: Buffer.from('a\r\nb\nc\rd'),
        source: 'f%=OPENIN("@FILE@")\nFOR i%=1 TO 6:PRINT "[";GET$#f%;"]:";PTR#f%;":";EOF#f%:NEXT\nCLOSE#f%\nEND\n',
        output: '[a]:2:0\r\n[]:3:0\r\n[b]:5:0\r\n[c]:7:0\r\n[d]:8:-1\r\n[]:8:-1\r\n'
    },
    {
        name: 'BGET# preserves binary bytes including NUL and high bytes',
        seed: Buffer.from([0, 255, 1, 13, 10, 128]),
        source: 'f%=OPENIN("@FILE@")\nFOR i%=1 TO 8:PRINT ;BGET#f%:NEXT\nCLOSE#f%\nEND\n',
        output: '0\r\n255\r\n1\r\n13\r\n10\r\n128\r\n0\r\n0\r\n'
    },
    {
        name: 'numeric BPUT and string newline controls produce exact file bytes',
        source: 'f%=OPENOUT("@FILE@")\nBPUT#f%,-1:BPUT#f%,321:BPUT#f%,"hi":BPUT#f%,CHR$0+CHR$128;\nCLOSE#f%\nEND\n',
        bytes: Buffer.from([255, 65, 104, 105, 10, 0, 128])
    },
    {
        name: 'numeric BPUT truncates fractions and preserves signed64 integer boundaries',
        source: 'f%=OPENOUT("@FILE@")\nBPUT#f%,65.9:BPUT#f%,-257.9\nBPUT#f%,&7FFFFFFFFFFFFFFF:BPUT#f%,&8000000000000000\nBPUT#f%,2^63-2048:BPUT#f%,-2^63\nCLOSE#f%\nEND\n',
        bytes: Buffer.from([65, 255, 255, 0, 0, 0])
    },
    {
        name: 'OPENUP preserves surrounding bytes when alternating reads and writes',
        seed: Buffer.from('ABCDE'),
        source: 'f%=OPENUP("@FILE@")\nPRINT ;BGET#f%\nBPUT#f%,88\nPRINT ;PTR#f%\nPTR#f%=0\nPRINT GET$#f%\nCLOSE#f%\nEND\n',
        output: '65\r\n2\r\nAXCDE\r\n',
        bytes: Buffer.from('AXCDE')
    },
    {
        name: 'EXT# and EOF# include a pointer beyond physical EOF',
        seed: Buffer.from('ABC'),
        source: 'f%=OPENIN("@FILE@")\nPTR#f%=257\nPRINT ;PTR#f%;":";EXT#f%;":";EOF#f%;":";BGET#f%\nPTR#f%=0\nPRINT GET$#f%\nCLOSE#f%\nEND\n',
        output: '257:257:-1:0\r\nABC\r\n'
    },
    {
        name: 'negative PTR assignment reports the native file error',
        seed: Buffer.from('ABC'),
        source: trap + 'f%=OPENIN("@FILE@")\nPTR#f%=-1\nPRINT "unexpected"\nEND\n',
        output: "189:Couldn't set file pointer\r\n"
    },
    {
        name: 'unopened regular channel CLOSE raises Invalid channel',
        source: trap + 'CLOSE#5\nPRINT "unexpected"\nEND\n',
        output: '222:Invalid channel\r\n'
    },
    {
        name: 'unopened channel BGET raises Invalid channel',
        source: trap + 'PRINT BGET#5\nEND\n',
        output: '222:Invalid channel\r\n'
    },
    {
        name: 'BPUT validates channel type before evaluating its value',
        source: trap + 'BPUT#"bad",FNeffect\n' + effect,
        output: '6:Type mismatch\r\n'
    },
    {
        name: 'BPUT evaluates its value before rejecting an unopened numeric channel',
        source: trap + 'BPUT#5,FNeffect\n' + effect,
        output: 'effect\r\n222:Invalid channel\r\n'
    },
    {
        name: 'PTR validates channel type before evaluating its position',
        source: trap + 'PTR#"bad"=FNeffect\n' + effect,
        output: '6:Type mismatch\r\n'
    },
    {
        name: 'PTR evaluates position before checking channel validity',
        source: trap + 'PTR#5=FNeffect\n' + effect,
        output: 'effect\r\n222:Invalid channel\r\n'
    },
    {
        name: 'a value function closing the BPUT channel is checked after the call',
        source: trap + 'f%=OPENOUT("@FILE@")\nBPUT#f%,FNclose\nEND\nDEF FNclose\nCLOSE#f%\n=65\n',
        output: '222:Invalid channel\r\n',
        bytes: Buffer.alloc(0)
    },
    {
        name: 'read-only writes fail on explicit CLOSE after the intervening statement',
        seed: Buffer.from('ABC'),
        source: trap + 'f%=OPENIN("@FILE@")\nBPUT#f%,65\nPRINT "after write"\nCLOSE#f%\nEND\n',
        output: "after write\r\n189:Couldn't close file\r\n",
        bytes: Buffer.from('ABC')
    },
    {
        name: 'natural fallthrough leaves pending bytes unpublished unlike explicit END',
        source: 'f%=OPENOUT("@FILE@")\nBPUT#f%,"pending";\n',
        bytes: Buffer.alloc(0)
    },
    {
        name: 'END inside a procedure flushes pending output',
        source: 'f%=OPENOUT("@FILE@")\nPROCp\nEND\nDEF PROCp\nBPUT#f%,"procedure";\nEND\nENDPROC\n',
        bytes: Buffer.from('procedure')
    },
    {
        name: 'caught errors preserve pending output for explicit close',
        source: 'ON ERROR CLOSE#0:PRINT "caught":END\nf%=OPENOUT("@FILE@")\nBPUT#f%,"recover";\nERROR 100,"stop"\n',
        output: 'caught\r\n',
        bytes: Buffer.from('recover')
    },
    {
        name: 'regular-file channel allocation and reuse match the interpreter',
        source: 'DIM h%(7)\nFOR i%=0 TO 7:h%(i%)=OPENOUT("@FILE@"):PRINT ;h%(i%);",";:NEXT\nPRINT\nCLOSE#h%(2)\nPRINT ;OPENOUT("@FILE@")\nCLOSE#0\nEND\n',
        output: '5,6,7,8,9,10,11,12,\r\n7\r\n',
        bytes: Buffer.alloc(0)
    },
    {
        name: 'the ninth managed open raises Too many open files',
        source: trap + 'FOR i%=1 TO 9:f%=OPENOUT("@FILE@"):NEXT\nPRINT "unexpected"\nEND\n',
        output: '192:Too many open files\r\n',
        bytes: Buffer.alloc(0)
    },
    {
        name: 'numeric BPUT with a semicolon writes its byte before Syntax error',
        source: 'ON ERROR CLOSE#0:PRINT ;ERR;":";REPORT$:END\nf%=OPENOUT("@FILE@")\nBPUT#f%,65;\nEND\n',
        output: '16:Syntax error\r\n',
        bytes: Buffer.from('A')
    },
    {
        name: 'empty string without newline performs no channel lookup',
        source: trap + 'BPUT#5,"";\nPRINT "empty"\nEND\n',
        output: 'empty\r\n'
    },
    {
        name: 'a second reader sees only completed write windows',
        source: 'FOR n%=255 TO 257\nf%=OPENOUT("@FILE@")\nBPUT#f%,STRING$(n%,"x");\nPRINT ;PTR#f%;":";EXT#f%;":";EOF#f%\ng%=OPENIN("@FILE@")\nPRINT ;EXT#g%;":";LEN(GET$#g%)\nCLOSE#g%:CLOSE#f%\nNEXT\nEND\n',
        output: '255:255:-1\r\n0:0\r\n256:256:-1\r\n0:0\r\n257:257:-1\r\n256:256\r\n',
        bytes: Buffer.alloc(257, 120)
    },
    {
        name: 'cached full read windows survive truncation through another channel',
        seed: Buffer.alloc(513, 120),
        source: 'f%=OPENIN("@FILE@")\nPRINT ;BGET#f%\ng%=OPENOUT("@FILE@"):CLOSE#g%\nPRINT ;EOF#f%;":";EXT#f%;":";PTR#f%\nPRINT ;LEN(GET$#f%);":";EOF#f%\nCLOSE#f%\nEND\n',
        output: '120\r\n0:1:1\r\n512:-1\r\n',
        bytes: Buffer.alloc(0)
    },
    {
        name: 'plain paths without an extension use the BBC default extension',
        filename: 'plain',
        outputName: 'plain.bbc',
        source: 'f%=OPENOUT("@FILE@")\nBPUT#f%,"default";\nCLOSE#f%\nEND\n',
        bytes: Buffer.from('default')
    },
    {
        name: 'leading spaces and a trailing dot preserve plain filename rules',
        source: 'f%=OPENOUT("  @FILE@.")\nBPUT#f%,"plain";\nCLOSE#f%\nEND\n',
        bytes: Buffer.from('plain')
    }
];

for (const length of [255, 256, 257, 511, 512, 513]) {
    for (const ending of ['END', 'QUIT 3', 'ERROR 100,"stop"']) {
        const complete = ending === 'END';
        byteCases.push({
            name: `${ending} preserves the correct file-cache blocks after ${length} bytes`,
            source: `f%=OPENOUT("@FILE@")\nBPUT#f%,STRING$(${length},"x");\n${ending}\n`,
            bytes: Buffer.alloc(complete ? length : Math.floor((length - 1) / 256) * 256, 120),
            exitCode: ending.startsWith('QUIT') ? 3 : ending.startsWith('ERROR') ? 1 : 0,
            error: ending.startsWith('ERROR') ? 100 : null
        });
    }
}

async function fileBytes(path) {
    try { return await readFile(path); }
    catch (error) { if (error.code === 'ENOENT') return null; throw error; }
}

for (const fixture of byteCases) {
    test(`hosted file I/O / BBCSDL: ${fixture.name}`, async t => {
        const dir = await workspace(t), path = join(dir, fixture.outputName || fixture.filename || 'data.bin');
        const source = fixture.source.replaceAll('@FILE@', join(dir, fixture.filename || 'data.bin'));
        const reset = async () => {
            await rm(path, {force: true});
            if (fixture.seed !== undefined) await writeFile(path, fixture.seed);
        };
        await reset();
        const session = createNativeSession(nativeOptions());
        t.after(() => session.dispose());
        const reference = await session.run(source, {filename: 'file-io.bas'});
        assert.equal(reference.status, fixture.error ? 'error' : 'completed', JSON.stringify(reference));
        if (fixture.error) assert.equal(reference.error.code, fixture.error);
        const expected = await fileBytes(path);
        if (fixture.output !== undefined) assert.equal(reference.text, fixture.output, 'independent output anchor');
        if (fixture.bytes !== undefined) assert.deepEqual(expected, fixture.bytes, 'independent file-byte anchor');
        for (const numericProfile of ['native-bbcsdl', 'binary64']) {
            await reset();
            const cFile = join(dir, numericProfile + '.c'), binary = join(dir, numericProfile);
            await writeFile(cFile, compileSource(source, {allowFileIO: true, numericProfile}).c);
            const built = spawnSync(process.env.CRISP_BASIC_C99_CC || 'gcc',
                ['-std=c99', '-pedantic-errors', '-O2', cFile, '-lm', '-o', binary],
                {encoding: 'utf8', timeout: 30000});
            assert.ifError(built.error);
            assert.equal(built.status, 0, built.stderr);
            const run = spawnSync(binary, [], {encoding: 'buffer', timeout: 5000});
            assert.ifError(run.error);
            assert.equal(run.status, fixture.exitCode || 0, run.stderr.toString());
            assert.deepEqual(run.stdout, Buffer.from(reference.output), numericProfile + ' console output');
            if (!fixture.error) assert.equal(run.stderr.length, 0, run.stderr.toString());
            assert.deepEqual(await fileBytes(path), expected, numericProfile + ' file bytes');
        }
    });
}

test('completed byte-stream file I/O matches native BBCSDL on the selected CPU', async t => {
    const dir = await workspace(t);
    const fixture = completedFileIOFixture(dir);

    const session = createNativeSession(nativeOptions());
    t.after(() => session.dispose());
    const reference = await session.run(fixture.source, {filename: 'fio.bas'});
    assert.equal(reference.status, 'completed', JSON.stringify(reference));
    assert.equal(reference.text, fixture.output, 'independent output anchor');
    assert.deepEqual(await readFile(fixture.path), fixture.bytes, 'independent file-byte anchor');

    for (const numericProfile of ['native-bbcsdl', 'binary64']) {
        await rm(fixture.path);
        const cFile = join(dir, `${numericProfile}.c`), bin = join(dir, numericProfile);
        await writeFile(cFile, compileSource(fixture.source, {numericProfile, allowFileIO: true}).c);
        // CPU parity also runs real ARM guest ELFs under QEMU user-mode.
        // The same fixture's ASan/UBSan execution belongs to the host compiler
        // suite; do not make guest behavioral qualification depend on ASan's
        // host-specific virtual-address-space requirements.
        const built = spawnSync(process.env.CRISP_BASIC_C99_CC || 'gcc',
            ['-std=c99', '-pedantic-errors', '-O2', cFile, '-lm', '-o', bin],
            {encoding: 'utf8', timeout: 30000});
        assert.ifError(built.error);
        assert.equal(built.status, 0, built.stderr);
        const run = spawnSync(bin, [], {encoding: 'buffer', timeout: 5000});
        assert.ifError(run.error);
        assert.equal(run.status, 0, run.stderr.toString());
        assert.deepEqual(run.stdout, Buffer.from(reference.output));
        assert.equal(run.stderr.length, 0);
        assert.deepEqual(await readFile(fixture.path), fixture.bytes, numericProfile + ' file bytes');
    }
});
