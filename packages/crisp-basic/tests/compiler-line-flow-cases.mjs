// SPDX-License-Identifier: BSD-3-Clause
import test from 'node:test';
import assert from 'node:assert/strict';
import {build, execute, workspace} from './compiler-regression-helpers.mjs';

export const lineFlowCases = [
    {
        name: 'GOTO loops, forward jumps, and implicit THEN/ELSE line targets',
        source: [
            '10 s% = 0 : i% = 1',
            '20 IF i% > 5 THEN 60 ELSE 30',
            '30 s% += i% * i%',
            '40 i% += 1',
            '50 GOTO 20',
            '60 PRINT ;s%',
            '70 END'
        ].join('\n') + '\n'
    },
    {
        name: 'nested GOSUB and RETURN across main and inside PROC',
        source: [
            '10 a% = 1',
            '20 GOSUB 100',
            '30 PROCsub(10)',
            '40 PRINT ;a%',
            '50 END',
            '100 a% += 2 : GOSUB 120 : RETURN',
            '120 a% *= 3 : RETURN',
            '200 DEF PROCsub(n%)',
            '210 GOSUB 240',
            '220 a% += n%',
            '230 GOTO 250',
            '240 a% += 5 : RETURN',
            '250 ENDPROC'
        ].join('\n') + '\n'
    },
    {
        name: 'computed dynamic GOTO and GOSUB targets',
        source: [
            '10 FOR k% = 1 TO 3',
            '20 GOSUB (k% * 100)',
            '30 NEXT',
            '40 GOTO (400 + 10)',
            '100 PRINT "A"; : RETURN',
            '200 PRINT "B"; : RETURN',
            '300 PRINT "C"; : RETURN',
            '410 PRINT "!"',
            '420 END'
        ].join('\n') + '\n'
    },
    {
        name: 'ON expr GOTO and ON expr GOSUB with ELSE fallback and out-of-range',
        source: [
            '10 FOR i% = 0 TO 4',
            '20 ON i% GOSUB 200, 210, 220 ELSE PRINT "E";',
            '30 NEXT',
            '40 PRINT ""',
            '50 i% = 2',
            '60 ON i% GOTO 300, 310 ELSE PRINT "X"',
            '200 PRINT "1"; : RETURN',
            '210 PRINT "2"; : RETURN',
            '220 PRINT "3"; : RETURN',
            '300 PRINT "L300" : END',
            '310 PRINT "L310" : END'
        ].join('\n') + '\n'
    },
    {
        name: 'GOTO exiting FOR and string CASE releases resources cleanly',
        source: [
            '10 FOR i% = 1 TO 5',
            '20 CASE "k" + STR$(i%) OF',
            '30 WHEN "k3": GOTO 60',
            '40 ENDCASE',
            '50 NEXT',
            '60 PRINT ;i%',
            '70 END'
        ].join('\n') + '\n'
    },
    {
        name: 'bare ON cursor-on emits exact VDU 23,1,1 sequence',
        source: [
            '10 OFF : ON',
            '20 PRINT "ok"',
            '30 END'
        ].join('\n') + '\n'
    }
];

export const lineFlowErrorCases = [
    {
        name: 'RETURN outside GOSUB raises runtime error',
        source: '10 RETURN\n20 END\n',
        code: 38,
        line: 1
    },
    {
        name: 'ON expr GOTO out of range without ELSE raises ON range',
        source: '10 ON 3 GOTO 20, 30\n20 PRINT "a" : END\n30 PRINT "b" : END\n',
        code: 40,
        line: 1
    },
    {
        name: 'dynamic GOTO to nonexistent line raises No such line',
        source: '10 x% = 999\n20 GOTO (x%)\n30 END\n',
        code: 41,
        line: 2
    }
];

export function registerCompilerLineFlow({name, createSession, numericProfile = 'native-bbcsdl'}) {
    for (const fixture of lineFlowCases) {
        test(`compiler line flow / BBCSDL ${name}: ${fixture.name}`, async t => {
            const session = createSession();
            t.after(() => session.dispose());
            const reference = await session.run(fixture.source, {filename: 'line-flow.bas'});
            assert.equal(reference.status, 'completed', JSON.stringify(reference));
            const compiled = await execute(await build(await workspace(t), fixture.source, [], numericProfile));
            assert.equal(compiled.status, 0, compiled.stderr.toString());
            assert.deepEqual(compiled.stdout, Buffer.from(reference.output));
            assert.equal(compiled.stderr.length, 0);
        });
    }
    for (const fixture of lineFlowErrorCases) {
        test(`compiler line flow error / BBCSDL ${name}: ${fixture.name}`, async t => {
            const session = createSession();
            t.after(() => session.dispose());
            const reference = await session.run(fixture.source, {filename: 'line-flow-error.bas'});
            assert.equal(reference.status, 'error', JSON.stringify(reference));
            assert.equal(reference.error.code, fixture.code);
            assert.equal(reference.error.line, fixture.line);
            const compiled = await execute(await build(await workspace(t), fixture.source, [], numericProfile));
            assert.equal(compiled.status, 1);
            assert.deepEqual(compiled.stdout, Buffer.from(reference.output));
            assert.match(compiled.stderr.toString(), new RegExp(`^BASIC line ${fixture.line}: `));
        });
    }
}
