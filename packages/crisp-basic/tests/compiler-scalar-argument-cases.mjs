// SPDX-License-Identifier: BSD-3-Clause
// Ordinary PROC/FN entry ownership. The first source preserves the exact
// residual recorded during the scalar-structure review on December 3.
const lines = (...source) => source.join('\n') + '\n';
const caughtCall = (actuals, formals, body = ['ENDPROC'], helpers = []) => lines(
    'FOR i%=1 TO 10', 'PROCouter', 'NEXT', 'PRINT "clean"', 'END',
    'DEF PROCouter', 'LOCAL v$(),text$', 'DIM v$(1)',
    'v$(0)=STRING$(200,"v"):text$=STRING$(200,"s")',
    'ON ERROR LOCAL ENDPROC', `PROCtarget(${actuals})`, 'ENDPROC',
    `DEF PROCtarget(${formals})`, ...body, ...helpers);

export const scalarArgumentCases = [
    {
        name: 'ordinary call preserves the original later-argument failure',
        allocationProbe: true, allocationIterations: 25,
        source: 'FOR i%=1 TO 25\nPROCattempt\nNEXT\nPRINT "done"\nEND\n' +
            'DEF PROCattempt\nON ERROR LOCAL ENDPROC\n' +
            'PROCtake(STRING$(128,"x"),1 DIV 0)\nENDPROC\n' +
            'DEF PROCtake(text$,n%)\nENDPROC\n',
        output: 'done\r\n'
    },
    {name: 'ordinary call releases saved formals when the first actual fails', allocationProbe: true,
        source: caughtCall('FNfail,text$', 'n%,text$', ['ENDPROC'],
            ['DEF FNfail', 'ERROR 99,"first"', '=0']), output: 'clean\r\n'},
    {name: 'ordinary call releases a rejected scalar string actual', allocationProbe: true,
        source: caughtCall('STRING$(200,"t"),1', 'n%,m%'), output: 'clean\r\n'},
    {name: 'ordinary call releases earlier array and string actuals after a later error', allocationProbe: true,
        source: caughtCall('v$(),STRING$(200,"t"),1 DIV 0', 'w$(),text$,n%'), output: 'clean\r\n'},
    {name: 'ordinary call releases an array actual rejected before the next argument', allocationProbe: true,
        source: caughtCall('v$(),1', 'w(),n%'), output: 'clean\r\n'},
    {name: 'ordinary call releases unbound actuals when reverse conversion fails', allocationProbe: true,
        source: caughtCall('v$(),STRING$(200,"t"),4294967296', 'w$(),text$,n%'), output: 'clean\r\n'},
    {name: 'ordinary call releases saved bindings after partial reverse binding', allocationProbe: true,
        source: caughtCall('4294967296,v$(),STRING$(200,"t")', 'n%,w$(),text$'), output: 'clean\r\n'},
    {name: 'ordinary call releases a RETURN array owner after a failing subscript', allocationProbe: true,
        source: caughtCall('v$(FNfail)', 'RETURN text$', ['ENDPROC'],
            ['DEF FNfail', 'ERROR 99,"index"', '=0']), output: 'clean\r\n'},
    {name: 'ordinary call releases a RETURN array owner after a later argument failure', allocationProbe: true,
        source: caughtCall('v$(0),1 DIV 0', 'RETURN text$,n%'), output: 'clean\r\n'},
    {name: 'ordinary call releases RETURN destination ownership after a body error', allocationProbe: true,
        source: caughtCall('v$(0)', 'RETURN text$', ['ERROR 99,"body"', 'ENDPROC']), output: 'clean\r\n'},
    {name: 'ordinary call releases a RETURN whole-array actual before entry', allocationProbe: true,
        source: caughtCall('v$(),1 DIV 0', 'RETURN w$(),n%'), output: 'clean\r\n'},
    {name: 'ordinary string function releases evaluated actuals before entry', allocationProbe: true,
        source: lines('FOR i%=1 TO 10', 'PROCouter', 'NEXT', 'PRINT "clean"', 'END',
            'DEF PROCouter', 'ON ERROR LOCAL ENDPROC', 's$=FNvalue$(STRING$(128,"x"),1 DIV 0)',
            'ENDPROC', 'DEF FNvalue$(text$,n%)', '=text$'), output: 'clean\r\n'},
    {name: 'ordinary call keeps an outer pending argument through a nested LOCAL handler', allocationProbe: true,
        source: caughtCall('STRING$(200,"t"),FNsafe(1),1 DIV 0', 'text$,n%,m%', ['ENDPROC'],
            ['DEF FNsafe(n%)', 'ON ERROR LOCAL =7', 'ERROR 99,"local"', '=0']), output: 'clean\r\n'},
    {name: 'ordinary reverse conversion preserves already bound scalar values', source: lines(
        'n%=7:text$="old"', 'ON ERROR PRINT ;ERR;":";n%;":";text$:END',
        'PROCtarget(4294967296,"new")', 'END', 'DEF PROCtarget(n%,text$)', 'ENDPROC'),
        output: '20:7:new\r\n'},
    {name: 'ordinary reverse conversion preserves already bound arrays and RETURN values', source: lines(
        'DIM v$(0),w$(0)', 'n%=7:v$(0)="old-v":w$(0)="new-v":text$="old-text"',
        'ON ERROR PRINT ;ERR;":";n%;":";v$(0);":";text$;":";w$(0):END',
        'PROCtarget(4294967296,w$(),w$(0))', 'END',
        'DEF PROCtarget(n%,v$(),RETURN text$)', 'ENDPROC'), output: '20:7:new-v:new-v:new-v\r\n'},
    {name: 'ordinary argument errors preserve preceding changes to formal globals', source: lines(
        'x=100:y=0', 'ON ERROR PRINT ;x;":";y;":";ERR:END',
        'PROCtarget(FNside,1 DIV 0)', 'END', 'DEF FNside', 'x=200:y=300', '=1',
        'DEF PROCtarget(x,y)', 'ENDPROC'), output: '200:300:18\r\n'},
    {name: 'ordinary scalar type failure stops before the next argument side effect', source: lines(
        'side%=0:text$="saved"', 'ON ERROR PRINT ;ERR;":";side%;":";text$:END',
        'PROCtarget(STRING$(20,"x"),FNside)', 'END', 'DEF FNside', 'side%+=1', '=1',
        'DEF PROCtarget(n%,text$)', 'ENDPROC'), output: '6:0:saved\r\n'},
    {name: 'ordinary array type failure stops before the next argument side effect', source: lines(
        'DIM a$(0):a$(0)="kept":side%=0', 'ON ERROR PRINT ;ERR;":";side%;":";a$(0):END',
        'PROCtarget(a$(),FNside)', 'END', 'DEF FNside', 'side%+=1', '=1',
        'DEF PROCtarget(a(),n%)', 'ENDPROC'), output: '6:0:kept\r\n'},
    {name: 'ordinary nested LOCAL handler preserves caller argument ownership', source: lines(
        'text$="saved"', 'PROCuse("live",FNsafe(1))', 'PRINT text$', 'END',
        'DEF FNsafe(n%)', 'ON ERROR LOCAL =7', 'ERROR 99,"caught"', '=0',
        'DEF PROCuse(text$,n%)', 'PRINT ;n%;":";text$', 'ENDPROC'), output: '7:live\r\nsaved\r\n'},
    {name: 'ordinary successful RETURN copyback restores caller formals', source: lines(
        'DIM v$(0)', 'v$(0)="value":text$="saved":n%=11', 'ON ERROR PRINT REPORT$:END',
        'PROCuse(v$(0),3)', 'PRINT ;v$(0);":";text$;":";n%', 'END',
        'DEF PROCuse(RETURN text$,n%)', 'text$+=STR$(n%)', 'ENDPROC'), output: 'value3:saved:11\r\n'},
    {name: 'ordinary recursive functions preserve each pending call', source: lines(
        'text$="saved":n%=99', 'PRINT ;FNwalk("live",2);":";text$;":";n%', 'END',
        'DEF FNwalk(text$,n%)', 'ON ERROR LOCAL =10', 'IF n%=0 THEN ERROR 99,"leaf"',
        '=FNwalk(text$,n%-1)+1'), output: '12:saved:99\r\n'},
    {name: 'ordinary numbered call retains the callee error record', source: lines(
        '10 text$="saved"', '20 ON ERROR PRINT ;ERR;":";ERL;":";REPORT$;":";text$:END',
        '30 PROCtake(STRING$(128,"x"),FNfail)', '40 END',
        '100 DEF FNfail', '110 ERROR 99,"inside"', '120 =0',
        '200 DEF PROCtake(text$,n%)', '210 ENDPROC'), output: '99:110:inside:saved\r\n'},
    {name: 'ordinary ON PROC dispatch stages only the selected call', source: lines(
        'text$="saved":side%=0', 'ON ERROR PRINT ;ERR;":";side%;":";text$:END',
        'ON 2 PROCunused(FNside),PROCtarget(STRING$(128,"x"),1 DIV 0)', 'END',
        'DEF FNside', 'side%+=1', '=1', 'DEF PROCunused(n%)', 'ENDPROC',
        'DEF PROCtarget(text$,n%)', 'ENDPROC'), output: '18:0:saved\r\n'},
    {name: 'ordinary zero-argument LOCAL handler keeps the enclosing pending call', source: lines(
        'text$="saved"', 'PROCuse("live",FNsafe)', 'PRINT text$', 'END',
        'DEF FNsafe', 'ON ERROR LOCAL =7', 'ERROR 99,"caught"', '=0',
        'DEF PROCuse(text$,n%)', 'PRINT ;n%;":";text$', 'ENDPROC'), output: '7:live\r\nsaved\r\n'}
];
