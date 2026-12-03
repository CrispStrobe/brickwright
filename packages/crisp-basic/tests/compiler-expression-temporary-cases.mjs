// SPDX-License-Identifier: BSD-3-Clause
// Expression-owned values abandoned by a later operand, nested FN, or builtin
// conversion. Keep the original independently observed counterexample intact.
const lines = (...source) => source.join('\n') + '\n';
const fail = ['DEF FNfail', 'ERROR 99,"inner"', '=0'];
const failString = ['DEF FNfail$', 'ERROR 99,"inner"', '=""'];
const caught = (statement, helpers = []) => lines(
    'FOR i%=1 TO 25', 'PROCattempt', 'NEXT', 'PRINT "done"', 'END',
    'DEF PROCattempt', 'ON ERROR LOCAL ENDPROC', statement, 'ENDPROC', ...helpers);
const repeated = (name, statement, helpers = []) => ({name, allocationProbe: true,
    allocationIterations: 25, source: caught(statement, helpers), output: 'done\r\n'});

export const expressionTemporaryCases = [
    {
        name: 'expression temporary preserves the original nested argument failure',
        allocationProbe: true, allocationIterations: 25,
        source: 'FOR i%=1 TO 25\nPROCattempt\nNEXT\nPRINT "done"\nEND\n' +
            'DEF PROCattempt\nON ERROR LOCAL ENDPROC\n' +
            'PROCtake(STRING$(128,"x")+FNfail$)\nENDPROC\n' +
            'DEF FNfail$\nERROR 99,"inner"\n=""\nDEF PROCtake(t$)\nENDPROC\n',
        output: 'done\r\n'
    },
    repeated('expression temporary releases an assignment operand before a failed FN',
        's$=STRING$(128,"x")+FNfail$', failString),
    repeated('expression temporary releases completed and nested concatenation operands',
        's$=(STRING$(128,"x")+"y")+(STRING$(128,"z")+FNfail$)', failString),
    repeated('expression temporary releases a comparison operand before a failed FN',
        'n%=STRING$(128,"x")=FNfail$', failString),
    repeated('expression temporary releases both mismatched concatenation operands',
        's$=STRING$(128,"x")+1'),
    repeated('expression temporary releases a rejected comparison string operand',
        'n%=1=STRING$(128,"x")'),
    repeated('expression temporary releases LEFT$ text before a failed length FN',
        's$=LEFT$(STRING$(128,"x"),FNfail)', fail),
    repeated('expression temporary releases RIGHT$ text before a failed length FN',
        's$=RIGHT$(STRING$(128,"x"),FNfail)', fail),
    repeated('expression temporary releases MID$ text before a failed start FN',
        's$=MID$(STRING$(128,"x"),FNfail,2)', fail),
    repeated('expression temporary releases MID$ text before a failed length FN',
        's$=MID$(STRING$(128,"x"),2,FNfail)', fail),
    repeated('expression temporary releases INSTR text before a failed needle FN',
        'n%=INSTR(STRING$(128,"x"),FNfail$)', failString),
    repeated('expression temporary releases both INSTR strings before a failed start FN',
        'n%=INSTR(STRING$(128,"x"),STRING$(64,"x"),FNfail)', fail),
    repeated('expression temporary releases two retained aliases without freeing their live binding',
        's$=STRING$(128,"x"):n%=INSTR(s$,s$,FNfail)', fail),
    repeated('expression temporary consumes two retained aliases exactly once on success',
        's$=STRING$(128,"x"):n%=INSTR(s$,s$,1)'),
    repeated('expression temporary releases a retained binary alias after a failed FN',
        's$=STRING$(128,"x"):s$=s$+FNfail$', failString),
    repeated('expression temporary releases both strings rejected by LEFT$ length conversion',
        's$=LEFT$(STRING$(128,"x"),STRING$(64,"y"))'),
    repeated('expression temporary releases MID$ strings rejected by early start conversion',
        's$=MID$(STRING$(128,"x"),STRING$(64,"y"),1)'),
    repeated('expression temporary releases all INSTR strings rejected by position conversion',
        'n%=INSTR(STRING$(128,"x"),STRING$(64,"x"),STRING$(32,"y"))'),
    repeated('expression temporary releases STRING$ data rejected by length capacity',
        's$=STRING$(2147483647,STRING$(2,"x"))'),
    repeated('expression temporary releases a rejected STRING$ count before text evaluation',
        's$=STRING$(STRING$(128,"x"),"y")'),
    repeated('expression temporary preserves two pending strings across a nested rethrow',
        's$=STRING$(128,"x")+FNrethrow$', [
            'DEF FNrethrow$', 'ON ERROR LOCAL RESTORE ERROR:ERROR 77,"rethrown"',
            'n%=INSTR(STRING$(128,"x"),STRING$(64,"x"),FNfail)', '=""', ...fail]),
    repeated('expression temporary releases an owned function result expression on error',
        's$=FNvalue$', ['DEF FNvalue$', '=STRING$(128,"x")+FNfail$', ...failString]),
    repeated('expression temporary guards a mixed FN result before a failing sibling',
        's$=FNmixed(1)+FNfail$', ['DEF FNmixed(n%)',
            'IF n% THEN =STRING$(128,"x")', '=7', ...failString]),
    repeated('expression temporary guards an unsuffixed string FN before an unknown result',
        's$=FNtext+FNunknown', ['DEF FNtext', '=STRING$(128,"x")',
            'DEF FNunknown', 'ERROR 99,"inner"', '=FNunknown']),
    repeated('expression temporary transfers a successful builtin result to failed outer operand cleanup',
        's$=MID$(STRING$(128,"x"),2,64)+FNfail$', failString),
    {
        name: 'expression temporary preserves early builtin conversion and skips later effects',
        source: lines('side%=0', 'ON ERROR PRINT ;ERR;":";side%:END',
            's$=MID$(STRING$(128,"x"),STRING$(64,"y"),FNside)', 'END',
            'DEF FNside', 'side%+=1', '=1'), output: '6:0\r\n'
    },
    {
        name: 'expression temporary preserves binary evaluation before type rejection',
        source: lines('side%=0', 'ON ERROR PRINT ;ERR;":";side%:END',
            's$=STRING$(128,"x")+FNside', 'END',
            'DEF FNside', 'side%+=1', '=1'), output: '6:1\r\n'
    },
    {
        name: 'expression temporary preserves STRING$ count type error before later effects',
        source: lines('side%=0', 'ON ERROR PRINT ;ERR;":";REPORT$;":";side%:END',
            's$=STRING$(STRING$(128,"x"),FNside$)', 'END',
            'DEF FNside$', 'side%+=1', '="y"'), output: '6:Type mismatch:0\r\n'
    },
    {
        name: 'expression temporary preserves INSTR position type error identity',
        source: lines('ON ERROR PRINT ;ERR;":";REPORT$:END',
            'n%=INSTR(STRING$(128,"x"),STRING$(64,"x"),STRING$(32,"y"))', 'END'),
        output: '6:Type mismatch\r\n'
    },
    {
        name: 'expression temporary retains outer values through a nested LOCAL handler',
        source: lines('s$="caller"', 'PRINT "prefix-"+FNsafe$("inside")', 'PRINT s$', 'END',
            'DEF FNsafe$(s$)', 'ON ERROR LOCAL =s$+"-caught"',
            'ERROR 99,"local"', '="wrong"'), output: 'prefix-inside-caught\r\ncaller\r\n'
    },
    {
        name: 'expression temporary retains builtin text through a nested LOCAL handler',
        source: lines('PRINT LEFT$("abcdef",FNsafe)', 'END', 'DEF FNsafe',
            'ON ERROR LOCAL =3', 'ERROR 99,"local"', '=0'), output: 'abc\r\n'
    },
    {
        name: 'expression temporary preserves mixed FN string and numeric success paths',
        source: lines('ON ERROR PRINT REPORT$:END',
            'PRINT FNmixed(1)+"y"', 'PRINT ;FNmixed(0)+1', 'END',
            'DEF FNmixed(n%)', 'IF n% THEN ="x"', '=7'), output: 'xy\r\n8\r\n'
    },
    {
        name: 'expression temporary preserves inferred numeric dollar FN arithmetic',
        source: lines('ON ERROR PRINT REPORT$:END', 'PRINT ;FNnumeric$+3', 'END',
            'DEF FNnumeric$=2'), output: '5\r\n'
    },
    {
        name: 'expression temporary preserves normal recursive success and cleanup',
        allocationProbe: true, allocationIterations: 25,
        source: lines('FOR i%=1 TO 25', 'PROCattempt', 'NEXT', 'PRINT "done"', 'END',
            'DEF PROCattempt', 'ON ERROR LOCAL ENDPROC', 's$=FNwalk$(4)', 'ENDPROC',
            'DEF FNwalk$(n%)', 'ON ERROR LOCAL ="leaf"', 'IF n%=0 THEN ERROR 99,"local"',
            '="["+FNwalk$(n%-1)+"]"'), output: 'done\r\n'
    },
    {
        name: 'expression temporary transfers completed repeated string operations once',
        allocationProbe: true, allocationIterations: 25,
        source: lines('FOR i%=1 TO 25', 'PROCattempt', 'NEXT', 'PRINT "done"', 'END',
            'DEF PROCattempt', 'ON ERROR LOCAL ENDPROC',
            's$=LEFT$(STRING$(128,"x"),64)+MID$("abc",2,2)',
            'n%=INSTR(s$,"bc",1)', 'ENDPROC'), output: 'done\r\n'
    },
    {
        name: 'expression temporary retains the callee BASIC error record',
        source: lines('10 text$="saved"', '20 ON ERROR PRINT ;ERR;":";ERL;":";REPORT$;":";text$:END',
            '30 PROCtake(STRING$(128,"x")+FNfail$)', '40 END',
            '100 DEF FNfail$', '110 ERROR 99,"inside"', '120 =""',
            '200 DEF PROCtake(text$)', '210 ENDPROC'), output: '99:110:inside:saved\r\n'
    },
    {
        name: 'expression temporary retains a continued builtin closing error record',
        source: lines('10 ON ERROR PRINT ;ERR;":";ERL;":";REPORT$:END',
            '20 s$=LEFT$(STRING$(128,"x"),\\', '30 \\STRING$(64,"y"))', '40 END'),
        output: '6:30:Type mismatch\r\n'
    }
];
