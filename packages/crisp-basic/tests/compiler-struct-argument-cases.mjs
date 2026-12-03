// SPDX-License-Identifier: BSD-3-Clause
// Fixed output anchors checked against both pinned BBCSDL profiles. The first
// source is the unchanged scalar-structure residual preserved during #67.
const lines = (...source) => source.join('\n') + '\n';
const caughtCall = (actuals, formals, body = ['ENDPROC'], helpers = []) => lines(
    'FOR i%=1 TO 10', 'PROCouter', 'NEXT', 'PRINT "clean"', 'END',
    'DEF PROCouter', 'LOCAL s{},v$()', 'DIM s{text$},v$(1)',
    's.text$=STRING$(200,"s")', 'v$(0)=STRING$(200,"v")',
    'ON ERROR LOCAL ENDPROC', `PROCtarget(${actuals})`, 'ENDPROC',
    `DEF PROCtarget(${formals})`, ...body, ...helpers);

export const structArgumentCases = [
    {
        name: 'scalar structure call preserves the original nested DATA failure',
        allocationProbe: true, allocationIterations: 25,
        source: '10 s$=STRING$(128,"x"):DIM a$(0):a$(0)="array":DIM s{text$}:s.text$="kept"\n' +
            '20 FOR i%=1 TO 25:PROCattempt:NEXT\n30 PRINT "done"\n40 END\n' +
            '100 DEF PROCattempt\n110 ON ERROR LOCAL ENDPROC\n120 PROCtake(s{},FNread)\n130 ENDPROC\n' +
            '200 DEF FNread\n210 RESTORE 400:READ n%\n220 =n%\n' +
            '300 DEF PROCtake(t{},n%)\n310 ENDPROC\n400 DATA s$+(a$(0)+(missing+))\n',
        output: 'done\r\n'
    },
    {name: 'scalar structure call releases earlier array and string actuals after a later error', allocationProbe: true,
        source: caughtCall('s{},v$(),STRING$(200,"t"),1 DIV 0', 'p{},v$(),text$,n'), output: 'clean\r\n'},
    {name: 'scalar structure call releases unbound actuals when reverse conversion fails', allocationProbe: true,
        source: caughtCall('s{},v$(),STRING$(200,"t"),4294967296', 'p{},v$(),text$,n%'), output: 'clean\r\n'},
    {name: 'scalar structure call releases snapshots after partial reverse binding', allocationProbe: true,
        source: caughtCall('4294967296,s{},v$(),STRING$(200,"t")', 'n%,p{},w$(),text$'), output: 'clean\r\n'},
    {name: 'scalar structure call releases a retained RETURN array after a failed subscript', allocationProbe: true,
        source: caughtCall('s{},v$(FNfail)', 'p{},RETURN text$', ['ENDPROC'],
            ['DEF FNfail', 'ERROR 99,"index"', '=0']), output: 'clean\r\n'},
    {name: 'scalar structure call releases RETURN destination ownership after a body error', allocationProbe: true,
        source: caughtCall('s{},v$(0)', 'p{},RETURN text$', ['ERROR 99,"body"', 'ENDPROC']), output: 'clean\r\n'},
    {name: 'scalar structure call releases snapshots when its first actual fails', allocationProbe: true,
        source: caughtCall('FNfail,s{}', 'n%,p{}', ['ENDPROC'],
            ['DEF FNfail', 'ERROR 99,"first"', '=0']), output: 'clean\r\n'},
    {name: 'scalar structure call releases an earlier retained structure before an unknown one', allocationProbe: true,
        source: caughtCall('s{},missing{}', 'p{},q{}'), output: 'clean\r\n'},
    {name: 'scalar structure conversion failure retains reverse-bound scalar values', source: lines(
        'DIM s{text$}', 's.text$="live":n%=7:text$="old"',
        'ON ERROR PRINT ;ERR;":";n%;":";text$;":";s.text$:END',
        'PROCtarget(s{},4294967296,"new")', 'END', 'DEF PROCtarget(p{},n%,text$)', 'ENDPROC'),
        output: '20:7:new:live\r\n'},
    {name: 'scalar structure conversion failure retains bound references and RETURN values', source: lines(
        'DIM s{text$},p{text$},v$(0),w$(0)',
        's.text$="new":p.text$="old":n%=7:v$(0)="old-v":w$(0)="new-v":text$="old-text"',
        'ON ERROR PRINT ;ERR;":";n%;":";p.text$;":";v$(0);":";text$;":";w$(0):END',
        'PROCtarget(4294967296,s{},w$(),w$(0))', 'END',
        'DEF PROCtarget(n%,p{},v$(),RETURN text$)', 'ENDPROC'),
        output: '20:7:new:new-v:new-v:new-v\r\n'},
    {name: 'scalar structure actual errors preserve preceding changes to formal globals', source: lines(
        'DIM s{text$}', 's.text$="live":x=100:y=0',
        'ON ERROR PRINT ;x;":";y;":";ERR;":";s.text$:END',
        'PROCtarget(s{},FNside,1 DIV 0)', 'END', 'DEF FNside', 'x=200:y=300', '=1',
        'DEF PROCtarget(p{},x,y)', 'ENDPROC'), output: '200:300:18:live\r\n'},
    {name: 'nested LOCAL handlers preserve pending scalar structure calls', source: lines(
        'DIM s{text$}', 's.text$="live"', 'PROCuse(s{},FNsafe(s{}))', 'PRINT s.text$', 'END',
        'DEF FNsafe(p{})', 'ON ERROR LOCAL =7', 'ERROR 99,"caught"', '=0',
        'DEF PROCuse(q{},n%)', 'PRINT ;n%;":";q.text$', 'ENDPROC'), output: '7:live\r\nlive\r\n'},
    {name: 'nested structure-array handlers preserve pending scalar structure ownership', source: lines(
        'DIM s{text$},a{(0) text$}', 's.text$="scalar":a{(0)}.text$="array"',
        'PROCuse(s{},FNsafe(a{()}))', 'PRINT s.text$;":";a{(0)}.text$', 'END',
        'DEF FNsafe(p{()})', 'ON ERROR LOCAL =7', 'ERROR 99,"caught"', '=0',
        'DEF PROCuse(q{},n%)', 'PRINT ;n%;":";q.text$', 'ENDPROC'), output: '7:scalar\r\nscalar:array\r\n'},
    {name: 'scalar structure success preserves RETURN copyback and caller bindings', source: lines(
        'DIM s{text$},p{text$},v$(0)', 's.text$="source":p.text$="caller":v$(0)="value":text$="saved"',
        'ON ERROR PRINT REPORT$:END', 'PROCuse(s{},v$(0))',
        'PRINT s.text$;":";p.text$;":";v$(0);":";text$', 'END',
        'DEF PROCuse(p{},RETURN text$)', 'p.text$+="!":text$+="!"', 'ENDPROC'),
        output: 'source!:caller:value!:saved\r\n'},
    {name: 'recursive scalar structure functions preserve caller pending ownership', source: lines(
        'DIM s{text$}', 's.text$="live"', 'PRINT ;FNwalk(s{},2);":";s.text$', 'END',
        'DEF FNwalk(p{},n%)', 'ON ERROR LOCAL =10', 'IF n%=0 THEN ERROR 99,"leaf"',
        '=FNwalk(p{},n%-1)+1'), output: '12:live\r\n'},
    {name: 'numbered scalar structure calls retain the failing DATA record', source: lines(
        '10 DIM s{text$}:s.text$="kept"', '20 ON ERROR PRINT ;ERR;":";ERL;":";REPORT$;":";s.text$:END',
        '30 PROCtake(s{},FNread)', '40 END', '100 DEF FNread', '110 READ n%', '120 =n%',
        '200 DEF PROCtake(t{},n%)', '210 ENDPROC', '400 DATA "owned"+(missing+)'),
        output: '26:400:No such variable:kept\r\n'}
];
