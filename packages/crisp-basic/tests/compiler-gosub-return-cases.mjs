// SPDX-License-Identifier: BSD-3-Clause
// A result/ENDPROC leaves the wrong frame if a GOSUB in this invocation is pending.
const source = (...lines) => lines.join('\n') + '\n';

export const gosubReturnCases = [
    ...[
        ['direct', 'GOSUB 200', 1],
        ['computed', 'n%=200:GOSUB n%', 1],
        ['selected', 'ON 1 GOSUB 200', 1],
        ['selected-computed', 'n%=200:ON 1 GOSUB n%', 1],
        ['guard-false', 'GOSUB 200', 0]
    ].map(([id, jump, value]) => ({
        id: 'chain-gosub-' + id,
        name: 'pending procedure GOSUB at the first chained guard (' + id + ')',
        source: source('10 ON ERROR PRINT ;ERR;":";ERL;":";REPORT$:END',
            '20 PROCcheck:PRINT "caller":END', '100 DEF PROCcheck', '110 ' + jump,
            '120 PRINT "after":GOTO 300', '200 IF 1 \\', '220 \\ IF ' + value + ' ENDPROC',
            '240 PRINT "sub":RETURN', '300 ENDPROC'),
        output: value ? '13:220:Not in a procedure\r\n' : 'sub\r\nafter\r\ncaller\r\n'
    })),
    {
        id: 'gosub-ordinary-early',
        name: 'ordinary inline ENDPROC reports its own record under pending GOSUB',
        source: source('10 ON ERROR PRINT ;ERR;":";ERL;":";REPORT$:END',
            '20 PROCcheck:PRINT "caller":END', '100 DEF PROCcheck', '110 GOSUB 200',
            '120 GOTO 300', '200 IF 1 ENDPROC', '240 RETURN', '300 ENDPROC'),
        output: '13:200:Not in a procedure\r\n'
    },
    {
        id: 'gosub-terminating',
        name: 'terminating ENDPROC reached from a GOSUB reports the terminating source record',
        source: source('10 ON ERROR PRINT ;ERR;":";ERL;":";REPORT$:END',
            '20 PROCtest:PRINT "back":END', '100 DEF PROCtest', '110 GOSUB 180',
            '120 GOTO 220', '180 PRINT "sub"', '220 ENDPROC'),
        output: 'sub\r\n13:220:Not in a procedure\r\n'
    },
    {
        id: 'gosub-outer-frame',
        name: "the caller's pending GOSUB permits the callee to execute ENDPROC",
        source: source('10 GOSUB 60:PRINT "back":END', '60 PROCtest:PRINT "sub":RETURN',
            '100 DEF PROCtest', '110 IF 1 \\', '220 \\ IF 1 ENDPROC', '300 ENDPROC'),
        output: 'sub\r\nback\r\n'
    },
    ...[false, true].map(local => ({
        id: local ? 'gosub-local-copyback' : 'gosub-global-unchanged',
        name: local ? 'a local handler restores its GOSUB depth and returns its formal' :
            'a failed ENDPROC never copies a RETURN formal back to a global handler',
        source: source('10 n%=1:ON ERROR PRINT ;ERR;":";ERL;":";REPORT$;":";n%:END',
            '20 PROCtest(n%):PRINT ;n%:END', '100 DEF PROCtest(RETURN v%)',
            ...(local ? ['110 ON ERROR LOCAL PRINT ;ERR;":";ERL;":";REPORT$:ENDPROC'] : []),
            '120 v%=7:GOSUB 200', '130 GOTO 300', '200 IF 1 \\', '220 \\ IF 1 ENDPROC',
            '240 RETURN', '300 ENDPROC'),
        output: local ? '13:220:Not in a procedure\r\n7\r\n' : '13:220:Not in a procedure:1\r\n',
        ...(local ? {compiledWasmId: 'chain-gosub-local-copyback'} : {})
    })),
    ...[false, true].map(local => ({
        id: local ? 'gosub-inner-local' : 'gosub-inner-global',
        name: 'ENDPROC with a handler installed inside GOSUB (' + (local ? 'local' : 'global') + ')',
        source: source('10 ON ERROR PRINT "original:";ERR:END', '20 PROCcheck:END',
            '100 DEF PROCcheck', '110 GOSUB 200', '120 GOTO 300',
            '200 ON ERROR' + (local ? ' LOCAL' : '') + ' PRINT "inside:";ERR:END',
            '210 IF 1 ENDPROC', '230 RETURN', '300 ENDPROC'),
        output: local ? 'original:13\r\n' : 'inside:13\r\n'
    })),
    {
        id: 'gosub-preserve-proc-bindings',
        name: 'the outer LOCAL handler observes changed PROC bindings and ENDPROC restores the caller',
        source: source('10 s$="global":DIM q%(1):q%(0)=9',
            '20 PROCwork:PRINT "back:";s$;":";q%(0):END',
            '100 DEF PROCwork', '110 LOCAL s$,q%():s$="proc":DIM q%(1):q%(0)=2',
            '120 ON ERROR LOCAL PRINT ;ERR;":";ERL;":";s$;":";q%(0):ENDPROC',
            '130 GOSUB 200', '140 GOTO 300', '200 s$="sub":q%(0)=3',
            '210 IF 1 ENDPROC', '220 RETURN', '300 ENDPROC'),
        output: '13:210:sub:3\r\nback:global:9\r\n'
    },
    ...[false, true].map(wrongReturn => ({
        id: wrongReturn ? 'gosub-inner-global-return' : 'gosub-global-explicit-error',
        name: 'a global handler clears nested GOSUBs on ' + (wrongReturn ? 'wrong ENDPROC' : 'an explicit ERROR'),
        source: source('10 ON ERROR PRINT "base:";ERR:END', '20 PROCwork:PRINT "caller":END',
            '100 DEF PROCwork', '110 GOSUB 200', '120 PRINT "outer":GOTO 500',
            '200 GOSUB 300', '210 PRINT "inner":RETURN',
            '300 ON ERROR PRINT "at:";ERR;":";ERL:GOTO 400',
            wrongReturn ? '310 IF 1 ENDPROC' : '310 ERROR 19,"probe"', '320 RETURN',
            '400 ON ERROR PRINT "return:";ERR;":";ERL:END', '410 RETURN', '500 ENDPROC'),
        output: (wrongReturn ? 'at:13:310' : 'at:19:310') + '\r\nreturn:38:410\r\n'
    })),
    ...[false, true].map(outerLocal => ({
        id: outerLocal ? 'gosub-shadow-local' : 'gosub-shadow-global',
        name: 'wrong ENDPROC restores the discarded subroutine LOCAL bindings before ' +
            (outerLocal ? 'a lower LOCAL' : 'a global') + ' handler',
        source: source('10 s$="global":DIM q%(1):q%(0)=9',
            '20 ON ERROR PRINT "global:";ERR;":";s$;":";q%(0):END',
            '30 PROCwork:PRINT "back:";s$;":";q%(0):END',
            '100 DEF PROCwork', '110 LOCAL s$,q%():s$="proc":DIM q%(1):q%(0)=2',
            ...(outerLocal ? ['120 ON ERROR LOCAL PRINT "outer:";ERR;":";ERL;":";s$;":";q%(0):ENDPROC'] : []),
            '130 GOSUB 200', '140 GOTO 300', '200 ON ERROR LOCAL PRINT "inner":RETURN',
            '205 LOCAL s$,q%():s$="sub":DIM q%(1):q%(0)=3', '210 IF 1 ENDPROC',
            '220 RETURN', '300 ENDPROC'),
        output: outerLocal ? 'outer:13:210:proc:2\r\nback:global:9\r\n' :
            'global:13:proc:2\r\n'
    })),
    ...[false, true].map(fn => ({
        id: fn ? 'gosub-nested-fn' : 'gosub-nested-proc',
        name: 'the outer subroutine handler can RETURN after a nested ' + (fn ? 'FN result' : 'ENDPROC'),
        source: source('10 ON ERROR PRINT "global:";ERR:END',
            fn ? '20 PRINT ;FNcheck:END' : '20 PROCcheck:PRINT "caller":END',
            '100 DEF ' + (fn ? 'FNcheck' : 'PROCcheck'), '110 ON ERROR LOCAL PRINT "depth0":END',
            '120 GOSUB 200', '130 PRINT "back120"', fn ? '140 =3' : '140 GOTO 330',
            '200 ON ERROR LOCAL PRINT "depth1:";ERR;":";ERL;":";REPORT$:RETURN',
            '210 GOSUB 300', '220 PRINT "back210":RETURN',
            '300 ON ERROR LOCAL PRINT "depth2":END', fn ? '310 =1' : '310 IF 1 ENDPROC',
            '320 RETURN', fn ? '330 =9' : '330 ENDPROC'),
        output: fn ? 'depth1:7:310:Not in a function\r\nback120\r\n3\r\n' :
            'depth1:13:310:Not in a procedure\r\nback120\r\ncaller\r\n'
    })),
    ...[
        ['side-effect', 'FNside', 'side\r\n7:180:Not in a function:3\r\n'],
        ['undefined-name', 'missing%', '26:180:No such variable:3\r\n'],
        ['callee-error', 'FNbad', '18:270:Division by zero:3\r\n']
    ].map(([id, expression, output]) => ({
        id: 'gosub-function-' + id,
        name: 'a pending GOSUB permits FN result evaluation before testing the return frame (' + id + ')',
        source: source('10 a%=3:ON ERROR PRINT ;ERR;":";ERL;":";REPORT$;":";a%:END',
            '20 PRINT ;FNwork(a%):END', '100 DEF FNwork(RETURN v%)', '110 v%=7:GOSUB 180',
            '120 =2', '180 =' + expression, '200 DEF FNside', '210 PRINT "side"', '220 =1',
            '260 DEF FNbad', '270 =1 DIV 0'),
        output
    }))
];

// Successful targeted RETURN has different native-x64 and WASM interpreter
// behavior when a caller frame or another subroutine still needs to return.
export const profileTargetedReturns = [
    ...[false, true].map(fn => ({
        name: fn ? 'FN targeted RETURN to a result' : 'PROC targeted RETURN to a continued ENDPROC',
        source: source('10 ON ERROR PRINT ;ERR;":";ERL;":";REPORT$:END',
            fn ? '20 PRINT ;FNwork:END' : '20 PROCwork:PRINT "caller":END',
            '100 DEF ' + (fn ? 'FNwork' : 'PROCwork'), '110 n%=500:GOSUB 200',
            fn ? '120 =7' : '120 GOTO 800', fn ? '200 RETURN n%' : '200 RETURN 500',
            '500 PRINT "target"', ...(fn ? ['510 =1'] : ['510 IF 1 \\', '530 \\ IF 1 ENDPROC', '800 ENDPROC'])),
        native: fn ? 'target\r\n7:510:Not in a function\r\n' : 'target\r\n13:530:Not in a procedure\r\n',
        binary64: fn ? 'target\r\n1\r\n' : 'target\r\ncaller\r\n',
        targetLine: 200,
        routine: true
    })),
    {
        name: 'nested main GOSUB with an effectful targeted RETURN',
        source: source('10 ON ERROR PRINT ;ERR;":";ERL;":";REPORT$:END', '20 GOSUB 100',
            '30 PRINT "caller":END', '100 GOSUB 300', '120 PRINT "wrong":RETURN',
            '300 RETURN FNtarget', '500 PRINT "target":RETURN',
            '900 DEF FNtarget', '910 PRINT "evaluated"', '920 =500'),
        native: 'evaluated\r\ntarget\r\n38:500:Not in a subroutine\r\n',
        binary64: 'evaluated\r\ntarget\r\ncaller\r\n',
        targetLine: 300,
        routine: false
    }
];
