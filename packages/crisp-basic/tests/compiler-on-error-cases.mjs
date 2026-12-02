// SPDX-License-Identifier: BSD-3-Clause
import test from 'node:test';
import assert from 'node:assert/strict';
import {build, execute, workspace} from './compiler-regression-helpers.mjs';

export const onErrorCases = [
    {
        name: 'global ON ERROR captures ERR, ERL, REPORT$, and REPORT for division by zero',
        source: [
            '10 ON ERROR PRINT ERR;"|";ERL;"|";REPORT$ : REPORT : PRINT "!" : END',
            '20 x = 1 / 0'
        ].join('\n') + '\n'
    },
    {
        name: 'unnumbered ON ERROR captures user ERROR code, line, and custom message',
        source: 'ON ERROR PRINT ERR;"|";ERL;"|";REPORT$ : END\nERROR 100, "deliberate"\n'
    },
    {
        name: 'ON ERROR LOCAL scopes to PROC, unwinds nested calls, and restores outer handler on exit',
        source: [
            '10 ON ERROR PRINT "G:";ERR : END',
            '20 PROCp',
            '30 PRINT "after"',
            '40 ERROR 55, "outer"',
            '50 END',
            '60 DEF PROCp',
            '70 ON ERROR LOCAL PRINT "L:";ERR;"|";ERL : ENDPROC',
            '80 PROCinner',
            '90 ENDPROC',
            '100 DEF PROCinner',
            '110 LOCAL s$, a%()',
            '120 DIM a%(3) : s$ = "temp"',
            '130 x = 1 / 0',
            '140 ENDPROC'
        ].join('\n') + '\n'
    },
    {
        name: 'RESTORE ERROR rethrows to outer global handler',
        source: [
            '10 ON ERROR PRINT "G:";ERR;"|";REPORT$ : END',
            '20 PROCp',
            '30 END',
            '40 DEF PROCp',
            '50 LOCAL ERROR',
            '60 ON ERROR LOCAL PRINT "L:";ERR : RESTORE ERROR : ERROR 77, "rethrow"',
            '70 ERROR 44, "first"',
            '80 ENDPROC'
        ].join('\n') + '\n'
    },
    {
        name: 'standard runtime errors map to exact BBCSDL ERR codes and REPORT$ text',
        source: [
            '10 FOR k% = 1 TO 6',
            '20 PROCt(k%)',
            '30 NEXT',
            '40 END',
            '50 DEF PROCt(k%)',
            '60 ON ERROR LOCAL PRINT ;k%;":";ERR;"|";REPORT$ : ENDPROC',
            '70 IF k%=1 THEN x=1/0',
            '80 IF k%=2 THEN x%="a"',
            '90 IF k%=3 THEN x%=1E100',
            '100 IF k%=4 THEN DIM a%(2) : a%(5)=1',
            '110 IF k%=5 THEN READ x',
            '120 IF k%=6 THEN FOR i=1 TO 2 STEP 0 : NEXT',
            '130 ENDPROC'
        ].join('\n') + '\n'
    },
    {
        name: 'ON ERROR handler can GOTO recovery label in same frame',
        source: [
            '10 ON ERROR PRINT "G:";ERR : GOTO 30',
            '20 ERROR 12, "first"',
            '30 PRINT "recovered"',
            '40 END'
        ].join('\n') + '\n'
    }
];

export const onErrorUncaughtCases = [
    {
        name: 'ON ERROR OFF disables active error handler',
        source: [
            '10 ON ERROR PRINT "G:";ERR : END',
            '20 PROCp',
            '30 ERROR 10, "after"',
            '40 END',
            '50 DEF PROCp',
            '60 ON ERROR OFF',
            '70 ENDPROC'
        ].join('\n') + '\n',
        code: 10,
        line: 3
    }
];

export function registerCompilerOnError({name, createSession, numericProfile = 'native-bbcsdl'}) {
    for (const fixture of onErrorCases) {
        test(`compiler ON ERROR / BBCSDL ${name}: ${fixture.name}`, async t => {
            const session = createSession();
            t.after(() => session.dispose());
            const reference = await session.run(fixture.source, {filename: 'on-error.bas'});
            assert.equal(reference.status, 'completed', JSON.stringify(reference));
            const compiled = await execute(await build(await workspace(t), fixture.source, [], numericProfile));
            assert.equal(compiled.status, 0, compiled.stderr.toString());
            assert.deepEqual(compiled.stdout, Buffer.from(reference.output));
            assert.equal(compiled.stderr.length, 0);
        });
    }
    for (const fixture of onErrorUncaughtCases) {
        test(`compiler ON ERROR uncaught / BBCSDL ${name}: ${fixture.name}`, async t => {
            const session = createSession();
            t.after(() => session.dispose());
            const reference = await session.run(fixture.source, {filename: 'on-error-uncaught.bas'});
            assert.equal(reference.status, 'error', JSON.stringify(reference));
            assert.equal(reference.error.code, fixture.code);
            assert.equal(reference.error.line, fixture.line);
            const compiled = await execute(await build(await workspace(t), fixture.source, [], numericProfile));
            assert.equal(compiled.status, 1);
            assert.deepEqual(compiled.stdout, Buffer.from(reference.output));
        });
    }
}
