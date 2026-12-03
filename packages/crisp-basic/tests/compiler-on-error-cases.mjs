// SPDX-License-Identifier: BSD-3-Clause
import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {build, execute, workspace} from './compiler-regression-helpers.mjs';
import {errorLineCases} from './compiler-error-line-cases.mjs';
import {errorIdentityCases} from './compiler-error-identity-cases.mjs';
import {arrayErrorCases} from './compiler-array-error-cases.mjs';
import {arrayLookupCases} from './compiler-array-lookup-cases.mjs';
import {scalarArgumentCases} from './compiler-scalar-argument-cases.mjs';
import {scalarReturnCases} from './compiler-scalar-return-cases.mjs';
import {expressionTemporaryCases} from './compiler-expression-temporary-cases.mjs';
import {consumingValueCases} from './compiler-consuming-value-cases.mjs';

export const onErrorCases = [
    {
        // Exact counterexample preserved by the independent #64 review,
        // including its blank physical record and distinct BASIC numbers.
        name: 'continued DIV preserves the exact debugger-review ERL counterexample',
        source: '10 ON ERROR GOTO 80\n20 x%=1 DIV\\\n\n70 \\0\n80 PRINT ;ERR;":";ERL\n90 END\n',
        output: '18:70\r\n'
    },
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
    },
    {
        name: 'a bare string function condition reports the calling BASIC line',
        source: [
            '10 ON ERROR PRINT ;ERR;":";ERL;":";REPORT$:END',
            '20 IF FNtext', '30 END', '100 DEF FNtext', '140 ="bad"'
        ].join('\n') + '\n',
        output: '6:20:Type mismatch\r\n'
    },
    {
        name: 'arithmetic after a continued function return reports the closing caller record',
        source: [
            '10 ON ERROR PRINT ;ERR;":";ERL;":";REPORT$:END',
            '20 x%=FNvalue(' + '\\', '90 ' + '\\' + '2) DIV 0',
            '100 END', '200 DEF FNvalue(n%)=n%'
        ].join('\n') + '\n',
        output: '18:90:Division by zero\r\n'
    },
    {
        name: 'an error inside a called function still reports the callee record',
        source: [
            '10 ON ERROR PRINT ;ERR;":";ERL;":";REPORT$:END',
            '20 x%=FNvalue(' + '\\', '90 ' + '\\' + '2)',
            '100 END', '200 DEF FNvalue(n%)=1 DIV 0'
        ].join('\n') + '\n',
        output: '18:200:Division by zero\r\n'
    }
];

// Fixed bytes were independently observed on both pinned native and WASM
// BBCSDL. Error jumps discard stack saves; they do not restore LOCAL bindings.
// Heap formal/PRIVATE references below stay valid. The original nested LOCAL
// allocation fixture observes only its scalar binding after the error: reading
// abandoned BBCSDL stack allocations is not a qualified behavior.
export const onErrorScopeCases = [
    {
        id: "original-exact",
        name: "local handler unwinds nested owned strings and arrays repeatedly",
        source: [
            "s$=\"global\":caught%=0",
            "FOR i%=1 TO 16:PROCouter:NEXT",
            "PRINT s$;\":\";caught%",
            "END",
            "DEF PROCouter",
            "ON ERROR LOCAL caught%+=1:ENDPROC",
            "PROCinner",
            "ENDPROC",
            "DEF PROCinner",
            "LOCAL s$,a$()",
            "DIM a$(4)",
            "s$=STRING$(128,\"x\"):a$(2)=s$+\"!\"",
            "ERROR 99,\"nested\"",
            "ENDPROC"
        ].join('\n') + '\n',
        output: 'x'.repeat(128) + ':16\r\n'
    },
    {
        id: "normal-inner-return",
        name: "normal return restores a LOCAL string binding",
        source: [
            "s$=\"global\"",
            "PROCinner",
            "PRINT s$",
            "END",
            "DEF PROCinner",
            "LOCAL s$",
            "s$=\"inner\"",
            "ENDPROC"
        ].join('\n') + '\n',
        output: "global\r\n"
    },
    {
        id: "same-frame-handler-before-local",
        name: "LOCAL declared after its handler retains the error-time binding",
        source: [
            "s$=\"global\"",
            "PROCp",
            "PRINT \"after:\";s$",
            "END",
            "DEF PROCp",
            "ON ERROR LOCAL PRINT \"handler:\";s$:ENDPROC",
            "LOCAL s$",
            "s$=\"inner\"",
            "ERROR 99,\"scope\"",
            "ENDPROC"
        ].join('\n') + '\n',
        output: "handler:inner\r\nafter:inner\r\n"
    },
    {
        id: "same-frame-handler-after-local",
        name: "LOCAL declared before its handler restores on normal ENDPROC",
        source: [
            "s$=\"global\"",
            "PROCp",
            "PRINT \"after:\";s$",
            "END",
            "DEF PROCp",
            "LOCAL s$",
            "ON ERROR LOCAL PRINT \"handler:\";s$:ENDPROC",
            "s$=\"inner\"",
            "ERROR 99,\"scope\"",
            "ENDPROC"
        ].join('\n') + '\n',
        output: "handler:inner\r\nafter:global\r\n"
    },
    {
        id: "nested-inner-local",
        name: "an outer handler observes and retains the abandoned inner LOCAL value",
        source: [
            "s$=\"global\"",
            "PROCouter",
            "PRINT \"after:\";s$",
            "END",
            "DEF PROCouter",
            "ON ERROR LOCAL PRINT \"handler:\";s$:ENDPROC",
            "PROCinner",
            "ENDPROC",
            "DEF PROCinner",
            "LOCAL s$",
            "s$=\"inner\"",
            "ERROR 99,\"scope\"",
            "ENDPROC"
        ].join('\n') + '\n',
        output: "handler:inner\r\nafter:inner\r\n"
    },
    {
        id: "nested-owner-local-before-handler",
        name: "the handler sees the inner value before restoring its own earlier LOCAL",
        source: [
            "s$=\"global\"",
            "PROCouter",
            "PRINT \"after:\";s$",
            "END",
            "DEF PROCouter",
            "LOCAL s$",
            "s$=\"outer\"",
            "ON ERROR LOCAL PRINT \"handler:\";s$:ENDPROC",
            "PROCinner",
            "ENDPROC",
            "DEF PROCinner",
            "LOCAL s$",
            "s$=\"inner\"",
            "ERROR 99,\"scope\"",
            "ENDPROC"
        ].join('\n') + '\n',
        output: "handler:inner\r\nafter:global\r\n"
    },
    {
        id: "nested-owner-parameter-before-handler",
        name: "the handler sees the inner value before restoring its own formal parameter",
        source: [
            "s$=\"global\"",
            "PROCouter(\"outer\")",
            "PRINT \"after:\";s$",
            "END",
            "DEF PROCouter(s$)",
            "ON ERROR LOCAL PRINT \"handler:\";s$:ENDPROC",
            "PROCinner",
            "ENDPROC",
            "DEF PROCinner",
            "LOCAL s$",
            "s$=\"inner\"",
            "ERROR 99,\"scope\"",
            "ENDPROC"
        ].join('\n') + '\n',
        output: "handler:inner\r\nafter:global\r\n"
    },
    {
        id: "global-handler-inner-local",
        name: "global ON ERROR keeps the abandoned LOCAL value",
        source: [
            "s$=\"global\"",
            "ON ERROR PRINT \"handler:\";s$:END",
            "PROCinner",
            "END",
            "DEF PROCinner",
            "LOCAL s$",
            "s$=\"inner\"",
            "ERROR 99,\"scope\"",
            "ENDPROC"
        ].join('\n') + '\n',
        output: "handler:inner\r\n"
    },
    {
        id: "nested-numeric-local",
        name: "nested numeric LOCAL bindings also retain error-time values",
        source: [
            "n%=7",
            "PROCouter",
            "PRINT \"after:\";n%",
            "END",
            "DEF PROCouter",
            "ON ERROR LOCAL PRINT \"handler:\";n%:ENDPROC",
            "PROCinner",
            "ENDPROC",
            "DEF PROCinner",
            "LOCAL n%",
            "n%=9",
            "ERROR 99,\"scope\"",
            "ENDPROC"
        ].join('\n') + '\n',
        output: "handler:9\r\nafter:9\r\n"
    },
    {
        id: "rethrow-keeps-local",
        name: "RESTORE ERROR rethrow discards the original LOCAL save",
        source: [
            "s$=\"global\"",
            "ON ERROR PRINT \"global:\";s$:END",
            "PROCp",
            "END",
            "DEF PROCp",
            "LOCAL s$",
            "ON ERROR LOCAL RESTORE ERROR:ERROR 77,\"rethrow\"",
            "s$=\"inner\"",
            "ERROR 99,\"scope\"",
            "ENDPROC"
        ].join('\n') + '\n',
        output: "global:inner\r\n"
    },
    {
        id: "global-scalar-formal",
        name: "global ON ERROR retains a bound scalar formal",
        source: [
            "s$=\"old\"",
            "ON ERROR PRINT s$:END",
            "PROCp(\"new\")",
            "END",
            "DEF PROCp(s$)",
            "ERROR 99,\"fail\"",
            "ENDPROC"
        ].join('\n') + '\n',
        output: "new\r\n"
    },
    {
        id: "global-array-formal",
        name: "global ON ERROR retains a heap array formal binding",
        source: [
            "DIM a$(0),b$(0)",
            "a$(0)=\"old\":b$(0)=\"new\"",
            "ON ERROR PRINT a$(0);\":\";b$(0):END",
            "PROCp(b$())",
            "END",
            "DEF PROCp(a$())",
            "ERROR 99,\"fail\"",
            "ENDPROC"
        ].join('\n') + '\n',
        output: "new:new\r\n"
    },
    {
        id: "global-struct-formal",
        name: "global ON ERROR retains a heap structure formal binding",
        source: [
            "DIM a{text$},b{text$}",
            "a.text$=\"old\":b.text$=\"new\"",
            "ON ERROR PRINT a.text$;\":\";b.text$:END",
            "PROCp(b{})",
            "END",
            "DEF PROCp(a{})",
            "ERROR 99,\"fail\"",
            "ENDPROC"
        ].join('\n') + '\n',
        output: "new:new\r\n"
    },
    {
        id: "global-struct-array-formal",
        name: "global ON ERROR retains a heap structure-array formal binding",
        source: [
            "DIM a{(0) text$},b{(0) text$}",
            "a{(0)}.text$=\"old\":b{(0)}.text$=\"new\"",
            "ON ERROR PRINT a{(0)}.text$;\":\";b{(0)}.text$:END",
            "PROCp(b{()})",
            "END",
            "DEF PROCp(a{()})",
            "ERROR 99,\"fail\"",
            "ENDPROC"
        ].join('\n') + '\n',
        output: "new:new\r\n"
    },
    {
        id: "global-return-scalar-formal",
        name: "an abandoned RETURN formal retains its value without copying back",
        source: [
            "s$=\"old\":t$=\"actual\"",
            "ON ERROR PRINT s$;\":\";t$:END",
            "PROCp(t$)",
            "END",
            "DEF PROCp(RETURN s$)",
            "s$=\"new\"",
            "ERROR 99,\"fail\"",
            "ENDPROC"
        ].join('\n') + '\n',
        output: "new:actual\r\n"
    },
    {
        id: "private-before-local-handler",
        name: "PRIVATE before the handler saves state and restores on ENDPROC",
        source: [
            "s$=\"global\":n%=0",
            "PROCp:PROCp",
            "PRINT \"after:\";s$",
            "END",
            "DEF PROCp",
            "PRIVATE s$",
            "ON ERROR LOCAL PRINT \"handler:\";s$:ENDPROC",
            "s$+=\"x\"",
            "ERROR 99,\"fail\"",
            "ENDPROC"
        ].join('\n') + '\n',
        output: "handler:x\r\nhandler:xx\r\nafter:global\r\n"
    },
    {
        id: "private-after-local-handler",
        name: "discarded PRIVATE scalar control records keep the declaration reentrant",
        source: [
            "s$=\"global\":n%=0",
            "PROCp:PROCp",
            "PRINT \"after:\";s$",
            "END",
            "DEF PROCp",
            "ON ERROR LOCAL PRINT \"handler:\";s$:ENDPROC",
            "PRIVATE s$",
            "s$+=\"x\"",
            "ERROR 99,\"fail\"",
            "ENDPROC"
        ].join('\n') + '\n',
        output: "handler:x\r\nhandler:xx\r\nafter:xx\r\n"
    },
    {
        id: "private-array-after-local-handler",
        name: "discarded PRIVATE array control records keep the heap binding reentrant",
        source: [
            "DIM a$(0):a$(0)=\"global\"",
            "PROCp:PROCp",
            "PRINT \"after:\";a$(0)",
            "END",
            "DEF PROCp",
            "ON ERROR LOCAL PRINT \"handler:\";a$(0):ENDPROC",
            "PRIVATE a$()",
            "DIM a$(0)",
            "a$(0)+=\"x\"",
            "ERROR 99,\"fail\"",
            "ENDPROC"
        ].join('\n') + '\n',
        output: "handler:x\r\nhandler:xx\r\nafter:xx\r\n"
    },
    {
        id: "private-struct-after-local-handler",
        name: "discarded PRIVATE structure control records keep the heap binding reentrant",
        source: [
            "DIM a{text$}:a.text$=\"global\":n%=0",
            "PROCp:PROCp",
            "PRINT \"after:\";a.text$",
            "END",
            "DEF PROCp",
            "ON ERROR LOCAL PRINT \"handler:\";a.text$:ENDPROC",
            "PRIVATE a{}",
            // Dimension once so this case isolates discarded PRIVATE state
            // from the separate repeated structure-DIM compatibility boundary.
            "n%+=1:IF n%=1 DIM a{text$}",
            "a.text$+=\"x\"",
            "ERROR 99,\"fail\"",
            "ENDPROC"
        ].join('\n') + '\n',
        output: "handler:x\r\nhandler:xx\r\nafter:xx\r\n"
    },
    {
        id: 'return-scalar-self',
        name: 'discarded scalar RETURN self-alias snapshots are not released twice',
        source: [
            's$="old"', 'ON ERROR PRINT s$:END', 'PROCp(s$)', 'END',
            'DEF PROCp(RETURN s$)', 's$="new"', 'ERROR 99,"fail"', 'ENDPROC'
        ].join('\n') + '\n',
        output: 'new\r\n'
    },
    {
        id: 'return-array-self',
        name: 'discarded array RETURN self-alias snapshots are not released twice',
        source: [
            'DIM a$(0):a$(0)="old"', 'ON ERROR PRINT a$(0):END', 'PROCp(a$())', 'END',
            'DEF PROCp(RETURN a$())', 'a$(0)="new"', 'ERROR 99,"fail"', 'ENDPROC'
        ].join('\n') + '\n',
        output: 'new\r\n'
    },
    {
        id: "duplicate-local-after-handler",
        name: "repeated LOCAL declarations retain only the last error-time value",
        source: [
            "s$=\"global\"",
            "PROCp",
            "PRINT \"after:\";s$",
            "END",
            "DEF PROCp",
            "ON ERROR LOCAL PRINT \"handler:\";s$:ENDPROC",
            "LOCAL s$:s$=\"first\"",
            "LOCAL s$:s$=\"second\"",
            "ERROR 99,\"fail\"",
            "ENDPROC"
        ].join('\n') + '\n',
        output: "handler:second\r\nafter:second\r\n"
    },
    {
        id: "local-outer-array-preserved-checkpoint",
        name: "a LOCAL array established before the handler remains valid until ENDPROC",
        source: [
            "DIM a$(0):a$(0)=\"global\"",
            "PROCp",
            "PRINT \"after:\";a$(0)",
            "END",
            "DEF PROCp",
            "LOCAL a$():DIM a$(0):a$(0)=\"local\"",
            "ON ERROR LOCAL PRINT \"handler:\";a$(0):ENDPROC",
            "PROCfail",
            "ENDPROC",
            "DEF PROCfail",
            "ERROR 99,\"fail\"",
            "ENDPROC"
        ].join('\n') + '\n',
        output: "handler:local\r\nafter:global\r\n"
    },
    {
        id: "global-handler-defined-inside-procedure",
        name: "a terminating global handler in a procedure keeps its current LOCAL value",
        source: [
            "s$=\"global\"",
            "PROCp",
            "PRINT \"after:\";s$",
            "END",
            "DEF PROCp",
            "LOCAL s$:s$=\"local\"",
            "ON ERROR PRINT \"handler:\";s$:END",
            "ERROR 99,\"fail\"",
            "ENDPROC"
        ].join('\n') + '\n',
        output: "handler:local\r\n"
    },
];

// RESTORE ERROR requires an active LOCAL handler. Native BBCSDL reports
// untrappable 512; the pinned WASM build reports catchable 255. The two
// recursive global-handler sources intentionally time out in binary64.
export const onErrorRestoreCases = [
    {
        id: "no-handler",
        source: [
            "RESTORE ERROR",
            "PRINT \"after\"",
            "END"
        ].join('\n') + '\n',
        native: {"status": "error", "output": "", "code": 512, "line": 1, "message": "ON ERROR not LOCAL"},
        wasm: {"status": "error", "output": "", "code": 255, "line": 1, "message": "ON ERROR not LOCAL"}
    },
    {
        id: "global-handler",
        source: [
            "ON ERROR PRINT \"handler:\";ERR:END",
            "RESTORE ERROR",
            "END"
        ].join('\n') + '\n',
        native: {"status": "error", "output": "", "code": 512, "line": 2, "message": "ON ERROR not LOCAL"},
        wasm: {"status": "completed", "output": "handler:255\r\n"}
    },
    {
        id: "local-error-preserves-global",
        source: [
            "ON ERROR PRINT \"outer:\";ERR:END",
            "PROCp",
            "END",
            "DEF PROCp",
            "LOCAL ERROR",
            "ON ERROR PRINT \"inner:\";ERR:END",
            "RESTORE ERROR",
            "ERROR 77,\"after\"",
            "ENDPROC"
        ].join('\n') + '\n',
        native: {"status": "error", "output": "", "code": 512, "line": 7, "message": "ON ERROR not LOCAL"},
        wasm: {"status": "completed", "output": "inner:255\r\n"}
    },
    {
        id: "local-handler-restore",
        source: [
            "ON ERROR PRINT \"outer:\";ERR:END",
            "PROCp",
            "END",
            "DEF PROCp",
            "ON ERROR LOCAL RESTORE ERROR:ERROR 77,\"after\"",
            "ERROR 66,\"first\"",
            "ENDPROC"
        ].join('\n') + '\n',
        native: {"status": "completed", "output": "outer:77\r\n"},
        wasm: {"status": "completed", "output": "outer:77\r\n"}
    },
    {
        id: "local-error-only",
        source: [
            "ON ERROR PRINT \"outer:\";ERR:END",
            "PROCp",
            "END",
            "DEF PROCp",
            "LOCAL ERROR",
            "RESTORE ERROR",
            "ERROR 77,\"after\"",
            "ENDPROC"
        ].join('\n') + '\n',
        native: {"status": "error", "output": "", "code": 512, "line": 6, "message": "ON ERROR not LOCAL"},
        wasm: {"status": "completed", "output": "outer:255\r\n"}
    },
    {
        id: "global-in-procedure",
        source: [
            "PROCp",
            "END",
            "DEF PROCp",
            "ON ERROR RESTORE ERROR:ERROR 77,\"rethrow\"",
            "ERROR 99,\"first\"",
            "ENDPROC"
        ].join('\n') + '\n',
        native: {"status": "error", "output": "", "code": 512, "line": 4, "message": "ON ERROR not LOCAL"},
        wasm: {"status": "timeout", "output": ""}
    },
    {
        id: "mixed-local-global-rethrow",
        source: [
            "s$=\"global\"",
            "ON ERROR PRINT \"outer:\";ERR;\":\";s$:END",
            "PROCp",
            "PRINT \"after:\";s$",
            "END",
            "DEF PROCp",
            "LOCAL s$:s$=\"local\"",
            "ON ERROR LOCAL PRINT \"local:\";ERR;\":\";s$:ENDPROC",
            "ON ERROR RESTORE ERROR:ERROR 77,\"rethrow\"",
            "ERROR 99,\"first\"",
            "ENDPROC"
        ].join('\n') + '\n',
        native: {"status": "error", "output": "", "code": 512, "line": 9, "message": "ON ERROR not LOCAL"},
        wasm: {"status": "timeout", "output": ""}
    },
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

export function registerCompilerOnError({name, createSession, numericProfile = 'native-bbcsdl',
    armv7Native = false, binary64Arithmetic = numericProfile === 'binary64'}) {
    for (const fixture of [...onErrorCases, ...onErrorScopeCases, ...errorLineCases, ...errorIdentityCases,
        ...arrayErrorCases, ...arrayLookupCases, ...scalarArgumentCases, ...scalarReturnCases,
        ...expressionTemporaryCases, ...consumingValueCases]) {
        test(`compiler ON ERROR / BBCSDL ${name}: ${fixture.name}`, async t => {
            const session = createSession();
            t.after(() => session.dispose());
            const reference = await session.run(fixture.source, {filename: 'on-error.bas'});
            assert.equal(reference.status, 'completed', JSON.stringify(reference));
            const expected = armv7Native && fixture.nativeArmv7Output !== undefined
                ? fixture.nativeArmv7Output : binary64Arithmetic && fixture.binary64Output !== undefined
                    ? fixture.binary64Output : fixture.output;
            if (expected !== undefined)
                assert.deepEqual(Buffer.from(reference.output), Buffer.from(expected));
            const compiled = await execute(await build(await workspace(t), fixture.source, [], numericProfile));
            assert.equal(compiled.status, 0, compiled.stderr.toString());
            assert.deepEqual(compiled.stdout, Buffer.from(reference.output));
            assert.equal(compiled.stderr.length, 0);
        });
    }
    for (const fixture of onErrorRestoreCases) {
        test(`compiler RESTORE ERROR / BBCSDL ${name}: ${fixture.id}`, async t => {
            const expected = numericProfile === 'binary64' ? fixture.wasm : fixture.native;
            const session = createSession();
            t.after(() => session.dispose());
            const reference = await session.run(fixture.source, {filename: 'restore-error.bas', timeoutMs: 1000});
            assert.equal(reference.status, expected.status, JSON.stringify(reference));
            assert.equal(Buffer.from(reference.output).toString('latin1'), expected.output);
            if (expected.status === 'error') {
                assert.equal(reference.error.code, expected.code);
                assert.equal(reference.error.line, expected.line);
                assert.equal(reference.error.message, expected.message);
            }
            const binary = await build(await workspace(t), fixture.source, [], numericProfile);
            const compiled = spawnSync(binary, [], {timeout: 1000});
            assert.equal(compiled.stdout.toString('latin1'), expected.output);
            if (expected.status === 'timeout') {
                assert.equal(compiled.error?.code, 'ETIMEDOUT');
                assert.equal(compiled.status, null);
                assert.equal(compiled.stderr.length, 0, compiled.stderr.toString());
            } else {
                assert.ifError(compiled.error);
                assert.equal(compiled.signal, null);
                assert.equal(compiled.status, expected.status === 'error' ? 1 : 0);
                assert.equal(compiled.stderr.toString('latin1'), expected.status === 'error'
                    ? `BASIC line ${expected.line}: error ${expected.code}: ${expected.message}\n` : '');
            }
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
