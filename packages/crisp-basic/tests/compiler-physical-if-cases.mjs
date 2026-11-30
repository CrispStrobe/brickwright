// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {compileSource, CompileError} from '../src/compiler/index.mjs';
import {workspace, build, execute} from './compiler-regression-helpers.mjs';

const source = (...lines) => lines.join('\n') + '\n';

export const physicalIfFixtures = [
    ...[' ', '   ', '\t', ' \t '].map(tail => ({
        name: `false THEN with trailing ${JSON.stringify(tail)} executes following physical records`,
        source: source('IF 0 THEN' + tail, 'PRINT "body"', 'ENDIF', 'PRINT "tail"', 'END'),
        output: 'body\r\ntail\r\n'
    })),
    ...[0, 1].map(condition => ({
        name: `THEN space and ELSE retain physical-record behavior for condition ${condition}`,
        source: source(`IF ${condition} THEN `, 'PRINT "yes"', 'ELSE', 'PRINT "no"',
            'ENDIF', 'PRINT "tail"', 'END'),
        output: 'yes\r\ntail\r\n'
    })),
    {
        name: 'a nested ordinary block still chooses its ELSE under a trailing-space THEN',
        source: source('IF 0 THEN ', 'IF 0 THEN', 'PRINT "inner yes"', 'ELSE',
            'PRINT "inner no"', 'ENDIF', 'ELSE', 'PRINT "outer no"',
            'ENDIF', 'PRINT "tail"', 'END'),
        output: 'inner no\r\ntail\r\n'
    },
    {
        name: 'the condition function still executes once before an unconditional physical body',
        source: source('calls%=0', 'IF FNcondition THEN ', 'PRINT "body=";calls%',
            'ELSE', 'PRINT "wrong"', 'ENDIF', 'END', 'DEF FNcondition',
            'calls%+=1', 'PRINT "condition"', '=0'),
        output: 'condition\r\nbody=1\r\n'
    },
    {
        name: 'a trailing-space THEN inside a procedure preserves its caller and local state',
        source: source('PROCcheck(0)', 'PROCcheck(1)', 'END', 'DEF PROCcheck(value%)',
            'LOCAL n%', 'n%=value%+7', 'IF value% THEN ', 'PRINT ;n%', 'ELSE',
            'PRINT "wrong"', 'ENDIF', 'PRINT "returned"', 'ENDPROC'),
        output: '7\r\nreturned\r\n8\r\nreturned\r\n'
    },
    ...[0, 1].map(condition => ({
        name: `bare THEN remains an ordinary block for condition ${condition}`,
        source: source(`IF ${condition} THEN`, 'PRINT "yes"', 'ELSE', 'PRINT "no"',
            'ENDIF', 'PRINT "tail"', 'END'),
        output: (condition ? 'yes' : 'no') + '\r\ntail\r\n'
    }))
];

export function registerCompilerPhysicalIf({name, createSession, numericProfile, saturatingIntegerConversions = false}) {
    for (const [label, codeSource, output, line] of [
        ['a skipped outer block scans past an inner trailing-space THEN',
            source('IF 0 THEN', 'IF 0 THEN ', 'PRINT "inner yes"', 'ELSE',
                'PRINT "inner no"', 'ENDIF', 'PRINT "outer yes"', 'ELSE',
                'PRINT "outer no"', 'ENDIF', 'PRINT "tail"', 'END'),
            'inner no\r\nouter yes\r\ntail\r\n', 2],
        ['an outer inline IF skips only the nested physical record',
            source('IF 0 THEN IF 0 THEN ', 'PRINT "body"', 'ENDIF', 'PRINT "tail"', 'END'),
            'body\r\ntail\r\n', 1]
    ]) test(`physical IF / BBCSDL ${name}: explicitly refuses ${label}`, async t => {
        const session = createSession();
        t.after(() => session.dispose());
        const reference = await session.run(codeSource);
        assert.equal(reference.status, 'completed', JSON.stringify(reference));
        assert.deepEqual(Buffer.from(reference.output), Buffer.from(output));
        for (const profile of [numericProfile ?? 'native-bbcsdl', 'portable-integer'])
            assert.throws(() => compileSource(codeSource, {numericProfile: profile}), error =>
                error instanceof CompileError && error.code === 'unsupported-physical-if' && error.line === line);
    });
    for (const fixture of physicalIfFixtures) {
        test(`physical IF / BBCSDL ${name}: ${fixture.name}`, async t => {
            const session = createSession();
            t.after(() => session.dispose());
            const reference = await session.run(fixture.source, {filename: 'physical-if.bas'});
            assert.equal(reference.status, 'completed', JSON.stringify(reference));
            assert.deepEqual(Buffer.from(reference.output), Buffer.from(fixture.output));
            const compiled = await execute(await build(await workspace(t), fixture.source,
                ['-fsanitize=undefined', '-fno-sanitize-recover=all'], numericProfile));
            assert.equal(compiled.status, 0, compiled.stderr.toString());
            assert.deepEqual(compiled.stdout, Buffer.from(reference.output));
            assert.equal(compiled.stderr.length, 0);
        });
    }
    for (const [condition, code] of [['"bad"', 6], ['1/0', 18]]) {
        test(`physical IF / BBCSDL ${name}: invalid condition ${condition} fails before the body`, async t => {
            const codeSource = source('PRINT "before"', `IF ${condition} THEN `,
                'PRINT "wrong"', 'ELSE', 'PRINT "also wrong"', 'ENDIF', 'END');
            const session = createSession();
            t.after(() => session.dispose());
            const reference = await session.run(codeSource, {filename: 'physical-if-error.bas'});
            assert.equal(reference.status, 'error', JSON.stringify(reference));
            assert.equal(reference.error.code, code);
            assert.equal(reference.error.line, 2);
            assert.deepEqual(Buffer.from(reference.output), Buffer.from('before\r\n'));
            const compiled = await execute(await build(await workspace(t), codeSource,
                ['-fsanitize=undefined', '-fno-sanitize-recover=all'], numericProfile));
            assert.equal(compiled.status, 1);
            assert.deepEqual(compiled.stdout, Buffer.from(reference.output));
            assert.match(compiled.stderr.toString(), /^BASIC line 2:/);
        });
    }
    test(`physical IF / BBCSDL ${name}: overflowing condition follows the target conversion profile`, async t => {
        const codeSource = source('PRINT "before"', 'IF 1E100 THEN ', 'PRINT "body"',
            'ELSE', 'PRINT "wrong"', 'ENDIF', 'PRINT "tail"', 'END');
        const session = createSession();
        t.after(() => session.dispose());
        const reference = await session.run(codeSource, {filename: 'physical-if-overflow.bas'});
        assert.equal(reference.status, saturatingIntegerConversions ? 'completed' : 'error', JSON.stringify(reference));
        const compiled = await execute(await build(await workspace(t), codeSource,
            ['-fsanitize=undefined', '-fno-sanitize-recover=all'], numericProfile));
        assert.deepEqual(compiled.stdout, Buffer.from(reference.output));
        if (saturatingIntegerConversions) {
            assert.deepEqual(compiled.stdout, Buffer.from('before\r\nbody\r\ntail\r\n'));
            assert.equal(compiled.status, 0);
            assert.equal(compiled.stderr.length, 0);
        } else {
            assert.equal(reference.error.code, 20);
            assert.equal(reference.error.line, 2);
            assert.deepEqual(compiled.stdout, Buffer.from('before\r\n'));
            assert.equal(compiled.status, 1);
            assert.match(compiled.stderr.toString(), /^BASIC line 2:/);
        }
    });
}
