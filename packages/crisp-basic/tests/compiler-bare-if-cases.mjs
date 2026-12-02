// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {execFile} from 'node:child_process';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {promisify} from 'node:util';
import {compileSource} from '../src/compiler/index.mjs';
import {workspace, build, execute} from './compiler-regression-helpers.mjs';

const exec = promisify(execFile);
const source = (...lines) => lines.join('\n') + '\n';

export const bareIfFixtures = [
    {
        name: 'zero, negative and positive conditions leave the next physical record unconditional',
        source: source('IF 0', 'PRINT "zero"', 'IF -1', 'PRINT "negative"',
            'IF 1', 'PRINT "positive"', 'END'),
        output: 'zero\r\nnegative\r\npositive\r\n', compact: true
    },
    {
        name: 'fractional conditions still undergo the ordinary integer conversion',
        source: source('IF 0.5', 'PRINT "first"', 'IF -0.5', 'PRINT "second"', 'END'),
        output: 'first\r\nsecond\r\n'
    },
    {
        name: 'a bare condition at EOF completes without a trailing newline',
        source: 'IF 0', output: '', compact: true
    },
    {
        name: 'trailing whitespace and REM do not turn an empty clause into a block',
        source: source('IF 0 \t ', 'PRINT "space"', 'IF 0 REM empty clause',
            'PRINT "comment"', 'END'),
        output: 'space\r\ncomment\r\n', compact: true
    },
    {
        name: 'a function condition executes exactly once per visit',
        source: source('total%=0', 'FOR i%=1 TO 4', 'IF FNbump(i%)', 'NEXT',
            'PRINT ;total%', 'END', 'DEF FNbump(n%)', 'total%+=n%', '=n%-2'),
        output: '10\r\n'
    },
    ...[0, 1].map(outer => ({
        name: `an outer inline condition ${outer} controls the nested bare function call`,
        source: source('calls%=0', `IF ${outer} THEN IF FNbump`, 'PRINT ;calls%',
            'PRINT "tail"', 'END', 'DEF FNbump', 'calls%+=1', '=0'),
        output: `${outer}\r\ntail\r\n`
    })),
    ...[0, 1].map(outer => ({
        name: `an outer block condition ${outer} retains its own ELSE`,
        source: source(`IF ${outer} THEN`, 'IF 0', 'PRINT "yes"', 'ELSE',
            'PRINT "no"', 'ENDIF', 'PRINT "tail"', 'END'),
        output: `${outer ? 'yes' : 'no'}\r\ntail\r\n`, compact: true
    })),
    {
        name: 'a colon clause still belongs to the IF on its own physical record',
        source: source('IF 0:PRINT "wrong"', 'IF 1:PRINT "right"', 'PRINT "tail"', 'END'),
        output: 'right\r\ntail\r\n', compact: true
    },
    {
        name: 'a function may itself use a bare condition without losing its result',
        source: source('PRINT ;FNanswer', 'END', 'DEF FNanswer', 'IF 0', '=42'),
        output: '42\r\n'
    },
    {
        name: 'a trapped string condition retains its BASIC line and standard diagnostic',
        source: source('10 ON ERROR PRINT ;ERR;":";ERL;":";REPORT$:END',
            '20 IF "bad"', '30 PRINT "wrong"', '40 END'),
        output: '6:20:Type mismatch\r\n'
    }
];

export function registerCompilerBareIf({name, createSession, numericProfile, saturatingIntegerConversions = false}) {
    for (const fixture of bareIfFixtures) {
        test(`bare IF / BBCSDL ${name}: ${fixture.name}`, async t => {
            const session = createSession();
            t.after(() => session.dispose());
            const reference = await session.run(fixture.source, {filename: 'bare-if.bas'});
            assert.equal(reference.status, 'completed', JSON.stringify(reference));
            assert.deepEqual(Buffer.from(reference.output), Buffer.from(fixture.output));
            const directory = await workspace(t);
            const generated = await execute(await build(directory, fixture.source,
                ['-fsanitize=undefined', '-fno-sanitize-recover=all'], numericProfile));
            assert.equal(generated.status, 0, generated.stderr.toString());
            assert.deepEqual(generated.stdout, Buffer.from(reference.output));
            assert.equal(generated.stderr.length, 0);
            if (fixture.compact) {
                const cPath = join(directory, 'compact.c'), binary = join(directory, 'compact');
                await writeFile(cPath, compileSource(fixture.source, {numericProfile: 'portable-integer'}).c);
                await exec(process.env.CRISP_BASIC_C99_CC || 'gcc',
                    ['-std=c89', '-pedantic-errors', '-O2', '-fsanitize=undefined',
                        '-fno-sanitize-recover=all', cPath, '-o', binary], {timeout: 30000});
                const compact = await execute(binary);
                assert.equal(compact.status, 0, compact.stderr.toString());
                assert.deepEqual(compact.stdout, Buffer.from(reference.output));
                assert.equal(compact.stderr.length, 0);
            }
        });
    }

    for (const [condition, code, definition, prefix] of [
        ['"bad"', 6, [], 'before\r\n'],
        ['1/0', 18, [], 'before\r\n'],
        ['FNtext', 6, ['DEF FNtext', 'PRINT "effect"', '="bad"'], 'before\r\neffect\r\n'],
        ['FNeffect/0', 18, ['DEF FNeffect', 'PRINT "effect"', '=1'], 'before\r\neffect\r\n']
    ]) test(`bare IF / BBCSDL ${name}: ${condition} preserves condition errors and side effects`, async t => {
        const codeSource = source('PRINT "before"', `IF ${condition}`, 'PRINT "wrong"', 'END', ...definition);
        const session = createSession();
        t.after(() => session.dispose());
        const reference = await session.run(codeSource, {filename: 'bare-if-error.bas'});
        assert.equal(reference.status, 'error', JSON.stringify(reference));
        assert.equal(reference.error.code, code);
        assert.equal(reference.error.line, 2);
        assert.deepEqual(Buffer.from(reference.output), Buffer.from(prefix));
        const generated = await execute(await build(await workspace(t), codeSource,
            ['-fsanitize=undefined', '-fno-sanitize-recover=all'], numericProfile));
        assert.equal(generated.status, 1);
        assert.deepEqual(generated.stdout, Buffer.from(reference.output));
        assert.match(generated.stderr.toString(), /^BASIC line 2:/);
    });

    test(`bare IF / BBCSDL ${name}: overflow preserves the reference numeric conversion boundary`, async t => {
        const codeSource = source('PRINT "before"', 'IF 1E100', 'PRINT "tail"', 'END');
        const session = createSession();
        t.after(() => session.dispose());
        const reference = await session.run(codeSource);
        assert.equal(reference.status, saturatingIntegerConversions ? 'completed' : 'error', JSON.stringify(reference));
        const generated = await execute(await build(await workspace(t), codeSource,
            ['-fsanitize=undefined', '-fno-sanitize-recover=all'], numericProfile));
        assert.deepEqual(generated.stdout, Buffer.from(reference.output));
        if (saturatingIntegerConversions) {
            assert.equal(generated.status, 0, generated.stderr.toString());
            assert.deepEqual(generated.stdout, Buffer.from('before\r\ntail\r\n'));
            assert.equal(generated.stderr.length, 0);
        } else {
            assert.equal(reference.error.code, 20);
            assert.equal(reference.error.line, 2);
            assert.equal(generated.status, 1);
            assert.deepEqual(generated.stdout, Buffer.from('before\r\n'));
            assert.match(generated.stderr.toString(), /^BASIC line 2:/);
        }
    });
}
