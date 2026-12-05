// SPDX-License-Identifier: BSD-3-Clause
// Owned values rejected by a consuming operation, store or statement.
// Original counterexamples are kept byte-for-byte; additional expected bytes
// are independently anchored against native and WASM BBCSDL.
const lines = (...source) => source.join('\n') + '\n';
const textFunction = ['DEF FNtext$', '=STRING$(128,"x")'];
const repeated = (name, statement, helpers = [], setup = []) => ({
    name, allocationProbe: true, allocationIterations: 25,
    source: lines(...setup, 'FOR i%=1 TO 25', 'PROCattempt', 'NEXT', 'PRINT "done"', 'END',
        'DEF PROCattempt', 'ON ERROR LOCAL PROCrecord:ENDPROC', statement, 'ENDPROC',
        'DEF PROCrecord', 'IF i%=1 THEN PRINT ;ERR;":";REPORT$', 'ENDPROC', ...helpers),
    output: '6:Type mismatch\r\ndone\r\n'
});

export const consumingValueCases = [
    {
        name: 'COLOUR releases the original rejected string on each caught error',
        compiledWasmId: 'consuming-colour',
        allocationProbe: true, allocationIterations: 25,
        source: lines('FOR i%=1 TO 25', 'PROCattempt', 'NEXT', 'PRINT "done"', 'END',
            'DEF PROCattempt', 'ON ERROR LOCAL ENDPROC', 'COLOUR STRING$(128,"x")', 'ENDPROC'),
        output: 'done\r\n'
    },
    {
        name: 'COLOR preserves a live alias, argument order and partial output on rejection',
        source: lines('10 s$=STRING$(128,"x")', '20 ON ERROR PRINT ;ERR;":";ERL;":";LEN(s$):END',
            '30 COLOR FNmark(1),FNmark(2),s$,FNmark(4)', '40 END',
            '50 DEF FNmark(n%)', '60 PRINT ;n%;', '70 =n%'),
        output: '126:30:128\r\n'
    },
    {
        name: 'COLOUR consumes numeric and string results from the same FN',
        source: lines('10 s$=STRING$(128,"x")', '20 ON ERROR PRINT ;ERR;":";ERL;":";LEN(s$):END',
            '30 COLOUR FNmixed$(0)', '40 COLOUR FNmixed$(1)', '50 END',
            '100 DEF FNmixed$(n%)', '110 IF n% THEN =s$', '120 =65'),
        output: '\x11A6:40:128\r\n'
    },
    {
        name: 'consuming value preserves the original ABS rejection',
        compiledWasmId: 'consuming-abs',
        allocationProbe: true, allocationIterations: 25,
        source: 'FOR i%=1 TO 25\nPROCattempt\nNEXT\nPRINT "done"\nEND\n' +
            'DEF PROCattempt\nON ERROR LOCAL ENDPROC\nn%=ABS(STRING$(128,"x"))\nENDPROC\n',
        output: 'done\r\n'
    },
    {
        name: 'consuming value preserves the original nested unary rejection',
        compiledWasmId: 'consuming-unary',
        allocationProbe: true, allocationIterations: 25,
        source: 'FOR i%=1 TO 25\nPROCattempt\nNEXT\nPRINT "done"\nEND\n' +
            'DEF PROCattempt\nLOCAL s$,r$,n%\nON ERROR LOCAL PROCrecord:ENDPROC\n' +
            'n%=LEN(STRING$(8,"a")+STR$(-STRING$(8,"b")))\nENDPROC\n' +
            'DEF PROCrecord\nIF i%=1 THEN PRINT ;ERR;":";REPORT$\nENDPROC\n',
        output: '6:Type mismatch\r\ndone\r\n'
    },
    {
        name: 'consuming value preserves the original owned FN result assignment',
        compiledWasmId: 'consuming-assignment',
        allocationProbe: true, allocationIterations: 25,
        source: 'FOR i%=1 TO 25\nPROCattempt\nNEXT\nPRINT "done"\nEND\n' +
            'DEF PROCattempt\nLOCAL s$,r$,n%\nON ERROR LOCAL PROCrecord:ENDPROC\n' +
            'n%=FNtext$\nENDPROC\nDEF PROCrecord\n' +
            'IF i%=1 THEN PRINT ;ERR;":";REPORT$\nENDPROC\nDEF FNtext$\n=STRING$(8,"b")\n',
        output: '6:Type mismatch\r\ndone\r\n'
    },
    {
        name: 'consuming value preserves the original CHR$ rejection',
        compiledWasmId: 'consuming-chr',
        allocationProbe: true, allocationIterations: 25,
        source: 'FOR i%=1 TO 25\nPROCattempt\nNEXT\nPRINT "done"\nEND\n' +
            'DEF PROCattempt\nLOCAL s$,r$,n%\nON ERROR LOCAL PROCrecord:ENDPROC\n' +
            'r$=CHR$(STRING$(8,"b"))\nENDPROC\n' +
            'DEF PROCrecord\nIF i%=1 THEN PRINT ;ERR;":";REPORT$\nENDPROC\n',
        output: '6:Type mismatch\r\ndone\r\n'
    },
    ...['INT', 'SGN', 'SIN', 'COS', 'TAN', 'ASN', 'ACS', 'ATN', 'EXP', 'LN', 'LOG', 'RAD', 'DEG', 'RND'].map(name =>
        repeated(`consuming value releases a rejected ${name} argument`, `n%=${name}(STRING$(128,"x"))`)),
    repeated('consuming value releases a rejected STR$ argument', 's$=STR$(STRING$(128,"x"))'),
    repeated('consuming value releases unary plus string input', 'n%=+STRING$(128,"x")'),
    repeated('consuming value releases unary NOT string input', 'n%=NOT STRING$(128,"x")'),
    repeated('consuming value preserves nested SQR rejection cleanup',
        's$=STRING$(128,"a")+STR$(SQR(STRING$(64,"b")))'),
    repeated('consuming value releases rejected numeric array assignments',
        'a%(0)=FNtext$', textFunction, ['DIM a%(0)']),
    repeated('consuming value releases rejected structure member assignments',
        's.n%=FNtext$', textFunction, ['DIM s{n%}']),
    repeated('consuming value releases rejected TIME assignment', 'TIME=FNtext$', textFunction),
    repeated('consuming value releases rejected compound assignment', 'n%+=FNtext$', textFunction),
    {
        name: 'consuming value preserves the live alias after builtin rejection',
        source: lines('s$=STRING$(128,"x")',
            'ON ERROR PRINT ;ERR;":";REPORT$;":";LEN(s$);":";ASC(s$):END',
            'n%=ABS(s$)', 'END'), output: '6:Type mismatch:128:120\r\n'
    },
    {
        name: 'consuming value preserves the live alias after unary rejection',
        source: lines('s$=STRING$(128,"x")',
            'ON ERROR PRINT ;ERR;":";REPORT$;":";LEN(s$);":";ASC(s$):END',
            'n%=-s$', 'END'), output: '6:Type mismatch:128:120\r\n'
    },
    {
        name: 'consuming value preserves the destination and live alias on assignment rejection',
        source: lines('s$=STRING$(128,"x"):n%=7',
            'ON ERROR PRINT ;ERR;":";REPORT$;":";n%;":";LEN(s$):END',
            'n%=FNtext$', 'END', 'DEF FNtext$', '=s$'), output: '6:Type mismatch:7:128\r\n'
    },
    {
        name: 'consuming value preserves completed RETURN copyback before assignment rejection',
        source: lines('n%=7:t$="saved":side%=0',
            'ON ERROR PRINT ;ERR;":";n%;":";t$;":";side%:END',
            'n%=FNvalue$(t$)', 'END', 'DEF FNvalue$(RETURN t$)',
            't$="copied":side%+=1', '=STRING$(128,"x")'), output: '6:7:copied:1\r\n'
    },
    {
        name: 'consuming value retains outer operands through local recovery',
        allocationProbe: true, allocationIterations: 25,
        source: lines('FOR i%=1 TO 25', 'PROCattempt', 'NEXT', 'PRINT "done"', 'END',
            'DEF PROCattempt', 'ON ERROR LOCAL ENDPROC',
            's$=STRING$(128,"a")+FNsafe$', 'IF i%=1 THEN PRINT ;LEN(s$);":";RIGHT$(s$,6)', 'ENDPROC',
            'DEF FNsafe$', 'ON ERROR LOCAL ="caught"', 'n%=ABS(STRING$(128,"x"))', '="wrong"'),
        output: '134:caught\r\ndone\r\n'
    },
    {
        name: 'consuming value retains rethrow identity and outer handler scope',
        source: lines('ON ERROR PRINT ;ERR;":";REPORT$:END',
            's$=STRING$(128,"a")+FNrethrow$', 'END', 'DEF FNrethrow$',
            'ON ERROR LOCAL RESTORE ERROR:ERROR 77,"rethrown"', 'n%=ABS(STRING$(128,"x"))', '="wrong"'),
        output: '77:rethrown\r\n'
    },
    {
        name: 'consuming value retains continued builtin error coordinates',
        source: lines('10 ON ERROR PRINT ;ERR;":";ERL;":";REPORT$:END',
            '20 n%=ABS(\\', '30 \\STRING$(128,"x"))', '40 END'),
        output: '6:30:Type mismatch\r\n'
    },
    {
        name: 'consuming value retains caller coordinates after a successful FN result',
        source: lines('10 n%=7', '20 ON ERROR PRINT ;ERR;":";ERL;":";REPORT$;":";n%:END',
            '30 n%=FNtext$', '40 END', '100 DEF FNtext$', '110 =STRING$(128,"x")'),
        output: '6:30:Type mismatch:7\r\n'
    },
    {
        name: 'consuming value preserves successful string builtin and alias ownership',
        allocationProbe: true, allocationIterations: 25,
        source: lines('FOR i%=1 TO 25', 'PROCattempt', 'NEXT', 'PRINT "done"', 'END',
            'DEF PROCattempt', 's$=STRING$(128,"x")',
            'r$=LEFT$(s$)+RIGHT$(s$)', 'n%=LEN(r$)+ASC(s$)',
            'IF n%<>248 THEN ERROR 99,"changed value"', 'ENDPROC'), output: 'done\r\n'
    },
    {
        name: 'consuming value preserves successful numeric calls and stores',
        source: lines('ON ERROR PRINT REPORT$:END', 'n%=ABS(-7):m%=INT(-1.25)',
            'PRINT ;n%;":";m%;":";SGN(-1);":";NOT 1;":";VAL("123");":";CHR$(65)',
            'PRINT STR$(+FNnumber)', 'END', 'DEF FNnumber=42'),
        output: '7:-2:-1:-2:123:A\r\n42\r\n'
    }
];
