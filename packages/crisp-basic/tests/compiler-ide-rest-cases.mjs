// SPDX-License-Identifier: BSD-3-Clause
// Structure members as RETURN actuals, RESTORE LOCAL followed by OSCLI,
// @fn%(), CALL with the reference shell sort, the OPT/NOP inline assembler,
// LOCAL DATA, library DATA and the locked sortlib
// (validation/ide-rest-20261204/README.md). Each parity case runs in the
// native BBCSDL console reference and compiled; outputs must be equal byte
// for byte.
const lines = (...items) => items.join('\n') + '\n';
const trap = 'ON ERROR PRINT "err ";ERR;" ";REPORT$;" at ";ERL : END';

export const restCases = [
    {
        name: 'a member of a bound structure given to RETURN: stored at its address when the call started',
        source: lines(
            'DIM s{a%,b$,c}', 'DIM q%% 100 : DIM r%% 100', 'PROCsetptr(s{}, q%%)',
            's.a% = 1 : s.b$ = "x" : s.c = 2.5',
            'PROCinc(s.a%) : PRINT s.a%', 'PROCstr(s.b$) : PRINT s.b$',
            'PROCrep(s.a%) : PRINT s.a%, !q%%, !r%%', 'PROCsetptr(s{}, q%%) : PRINT s.a%',
            'PROCrepstr(s.b$) : PRINT s.b$ : PROCsetptr(s{}, q%%) : PRINT s.b$',
            'PROCraw(s.a%) : PRINT s.a%', 'PROCreal(s.c) : PRINT s.c',
            'DIM u{a%} : u.a% = 5 : PROCinc(u.a%) : PRINT u.a%', 'END',
            'DEF PROCsetptr(RETURN d{}, p%%) : PTR(d{}) = p%% : ENDPROC',
            'DEF PROCinc(RETURN x%) : x% += 10 : ENDPROC',
            'DEF PROCstr(RETURN t$) : t$ += "yz" : ENDPROC',
            'DEF PROCrep(RETURN x%) : PROCsetptr(s{}, r%%) : s.a% = 77 : x% = 99 : ENDPROC',
            'DEF PROCrepstr(RETURN t$) : PROCsetptr(s{}, r%%) : s.b$ = "new" : t$ = "ret" : ENDPROC',
            'DEF PROCraw(RETURN x%) : !q%% = 1234 : PRINT s.a%, x% : ENDPROC',
            'DEF PROCreal(RETURN x%) : x% = 7 : ENDPROC')
    },
    {
        name: 'members of unbound structures, nested members, structure-array members and conversions',
        source: lines(trap,
            'DIM s{a%,b$,c,d%%,e&,n{x%,y$}}', 's.a% = 3 : s.b$ = "q" : s.c = 1.5 : s.n.x% = 4 : s.n.y$ = "ny"',
            'PROCboth(s.a%, s.n.x%) : PRINT s.a%, s.n.x%', 'PROCstr(s.n.y$) : PRINT s.n.y$',
            'PROCglob(s.a%) : PRINT s.a%',
            'DIM t{(2)m%}', 't{(1)}.m% = 8 : PROCinc(t{(1)}.m%) : PRINT t{(1)}.m%',
            'PROCreal(s.e&) : PRINT s.e&', 'PROCreal(s.d%%) : PRINT s.d%%', 'PROCbig(s.a%)', 'PRINT "not reached"', 'END',
            'DEF PROCboth(RETURN x%, RETURN y%) : SWAP x%, y% : ENDPROC',
            'DEF PROCinc(RETURN x%) : x% += 10 : ENDPROC', 'DEF PROCstr(RETURN t$) : t$ += "yz" : ENDPROC',
            'DEF PROCglob(RETURN x%) : s.a% = 55 : PRINT x%, s.a% : x% += 1 : ENDPROC',
            'DEF PROCreal(RETURN x) : x = 300.7 : ENDPROC', 'DEF PROCbig(RETURN x) : x = 1E20 : ENDPROC')
    },
    {
        name: 'structure members of a formal and of a LOCAL structure, re-pointed through an alias',
        source: lines(trap,
            'DIM s{a%,b$}', 's.a% = 1 : s.b$ = "one"', 'DIM q%% 100',
            'PROCalias(s{}) : PRINT s.a%, s.b$', 'PROCloc : PRINT "loc done"',
            'p%% = PTR(s{}) : PROCinc(s.a%) : PRINT s.a%, !p%%', 'PROCinc(s.zz%)', 'END',
            'DEF PROCalias(f{}) : PROCrep(f.a%, f{}) : PRINT f.a% : ENDPROC',
            'DEF PROCrep(RETURN x%, g{}) : PTR(g{}) = q%% : x% = 42 : ENDPROC',
            'DEF PROCloc : LOCAL l{} : DIM l{m%,n$} : l.m% = 6 : PROCinc(l.m%) : PRINT l.m% : PROCstr(l.n$) : PRINT l.n$ : ENDPROC',
            'DEF PROCinc(RETURN x%) : x% += 10 : ENDPROC', 'DEF PROCstr(RETURN t$) : t$ += "yz" : ENDPROC')
    },
    {
        name: 'RESTORE LOCAL stores RETURN members at their old address before the ERROR',
        source: lines(
            'ON ERROR PRINT "outer err ";ERR;" ";REPORT$;" a=";s.a%;" b=";s.b$;" q=";!q%%;" u=";u.a% : END',
            'DIM s{a%,b$}, u{a%}', 'DIM q%% 100, r%% 100', 'PROCsetptr(s{}, q%%)',
            's.a% = 1 : s.b$ = "one" : u.a% = 3', 'PROCinc(s.a%) : PRINT s.a%', 'PROCboth(s.a%, s.b$, u.a%)', 'END',
            'DEF PROCsetptr(RETURN d{}, p%%) : PTR(d{}) = p%% : ENDPROC',
            'DEF PROCinc(RETURN x%) : x% += 10 : ENDPROC',
            'DEF PROCboth(RETURN x%, RETURN t$, RETURN y%)',
            'ON ERROR LOCAL RESTORE LOCAL : PRINT "after ";x%;" ";s.a% : ERROR ERR,REPORT$',
            'x% = 500 : t$ = "two" : y% = 33', 'PROCsetptr(s{}, r%%)', 'ERROR 100, "boom"', 'ENDPROC')
    },
    {
        name: 'RESTORE LOCAL followed by OSCLI and ERROR (dlglib FN_polldialog)',
        source: lines('ON ERROR PRINT "outer err ";ERR;" ";REPORT$ : END', 'PRINT FNp(3)', 'END',
            'DEF FNp(D%)', 'LOCAL B%',
            'ON ERROR LOCAL RESTORE LOCAL : OSCLI "HEX 32" : ERROR ERR,REPORT$ + LEFT$(" at line " + STR$ERL,ERL)',
            'B% = 1/0', '= 2')
    },
    {
        name: '@fn%(14) and @fn%(15): ascending and descending CALL, signed string bytes, parallel arrays',
        source: lines(
            'S%% = @fn%(14) : D%% = @fn%(15)', 'PRINT S%% <> D%%, @fn%(14.7) = S%%, S%% = @fn%(14)',
            'DIM a$(6), n%(6)', 'a$() = "pear", "Apple", "apple", "b", CHR$200, "", "pea"', 'n%() = 1,2,3,4,5,6,7',
            'C% = 7 : CALL S%%, a$(0), n%(0)', 'FOR i%=0 TO 6 : PRINT a$(i%);"|";n%(i%) : NEXT',
            'C% = 4 : CALL D%%, n%(2)', 'FOR i%=0 TO 6 : PRINT n%(i%); : NEXT : PRINT',
            'x = 1 : C% = 1 : CALL S%%, x : C% = 0 : CALL S%%, n%(0) : C% = -5 : CALL D%%, n%(0) : PRINT "ok"',
            'ON ERROR PRINT "err ";ERR;" ";REPORT$ : END', 'PRINT @fn%(22)')
    },
    {
        name: 'the shell sort over every element type: ties, secondary keys, mixed integer and real variants',
        source: lines(
            'S%% = @fn%(14) : D%% = @fn%(15)', 'N% = 200 : seed% = 12345',
            'DIM a%(N%), b(N%), c$(N%), d&(N%), e%%(N%), f#(N%), k%(N%)',
            'FOR i% = 0 TO N%',
            '  a%(i%) = FNr(7) - 3 : d&(i%) = FNr(5) : e%%(i%) = (FNr(4) - 2) * &100000000 : k%(i%) = i%',
            '  IF FNr(2) THEN b(i%) = FNr(5) ELSE b(i%) = FNr(5) / 2',
            '  c$(i%) = MID$("abAB" + CHR$200 + CHR$10, FNr(6) + 1, FNr(3))', '  f#(i%) = FNr(4) / 4', 'NEXT',
            'C% = N% + 1 : CALL S%%, a%(0), k%(0) : PROCdump(a%())',
            'C% = N% : CALL S%%, b(1), c$(1), k%(1) : PROCp',
            'C% = N% - 5 : CALL D%%, c$(3), d&(3), k%(3) : PROCp',
            'C% = 50 : CALL S%%, e%%(10), f#(10), k%(10) : PROCp',
            'C% = N% + 1 : CALL D%%, f#(0), b(0), k%(0) : PROCp', 'END',
            'DEF FNr(m%) seed% = (seed% * 1103515245 + 12345) AND &7FFFFFFF : = (seed% >> 8) MOD m%',
            'DEF PROCdump(x%()) LOCAL i% : FOR i% = 0 TO N% : PRINT x%(i%); : NEXT : PRINT : ENDPROC',
            'DEF PROCp LOCAL i% : FOR i% = 0 TO N% : PRINT k%(i%);",";b(i%);",";c$(i%);",";d&(i%);",";e%%(i%);",";f#(i%) : NEXT : ENDPROC')
    },
    {
        name: 'a two-dimensional array is sorted as its row-major elements',
        source: lines('DIM m%(3,2) : FOR i% = 0 TO 11 : m%(i% DIV 3, i% MOD 3) = (i% * 7) MOD 5 : NEXT',
            'C% = 10 : CALL @fn%(14), m%(0,1)', 'FOR i% = 0 TO 11 : PRINT m%(i% DIV 3, i% MOD 3); : NEXT : PRINT')
    },
    {
        name: 'OPT and NOP assemble at P% (Q% the high half); liston is LOCAL and reset by ]',
        armv7Refusal: {line: 7, prefix: '         0\r\n'},
        source: lines('DIM p%% 100 : p%% = (p%% + 7) AND -8 : PROCa', 'PRINT ?419', 'END',
            'DEF PROCa', 'LOCAL P%, Q%, ?419', 'PRINT ?419', ']^P% = p%% + 1 : [OPT 0:nop:nop:]',
            'PRINT ?419, (P% AND &FFF) = ((p%% + 12) AND &FFF), Q% = (p%% >> 32), ~!p%%, ~p%%!4, ~p%%!8', 'ENDPROC')
    }
];

// The locked library selects a native table routine or generates machine code
// according to the host. The differential test checks both contracts.
export const restSortlibSource = lines('READ x$ : PRINT x$', 'INSTALL @lib$+"sortlib"',
    'S%% = FN_sortinit(0,0) : D%% = FN_sortinit(1,0)', 'PRINT S%% = @fn%(14), D%% = @fn%(15), ?419',
    'READ x$ : PRINT x$',
    'DIM a$(6), n%(6)', 'a$() = "pear", "Apple", "apple", "b", CHR$200, "", "pea"', 'n%() = 1,2,3,4,5,6,7',
    'C% = 7 : CALL S%%, a$(0), n%(0)', 'FOR i%=0 TO 6 : PRINT a$(i%);"|";n%(i%) : NEXT',
    'C% = 4 : CALL D%%, n%(2)', 'FOR i%=0 TO 6 : PRINT n%(i%); : NEXT : PRINT',
    'DATA one, two');

// Libraries made for the test: the reference INSTALLs them tokenised (made
// by the reference itself), the compiled program links their text.
export const restLibrary = {
    name: 'restlib',
    source: lines('REM restlib',
        'DEF PROCloc(n%)', 'LOCAL DATA', 'RESTORE +n%', 'READ a$ : PRINT "in ";a$', 'ENDPROC',
        'DATA "l1"', 'DATA "l2", "l3"',
        'DEF PROCend', 'RESTORE +1', 'READ a$ : PRINT "e ";a$ : READ a$ : PRINT "next ";a$', 'ENDPROC', 'DATA "last"',
        'DEF PROCbare', 'RESTORE : READ a$ : PRINT "bare ";a$', 'DATA "inside"', 'ENDPROC',
        'DEF PROCnum', 'RESTORE +1', 'READ x, y% : PRINT x, y%', 'ENDPROC', 'DATA 1.5, 2E3, bad',
        'DEF PROCbad : READ z : ENDPROC',
        'DEF PROCin', 'RESTORE +1', 'READ a$, b$ : PRINT a$, b$', 'DATA "body1"', 'DATA "body2"', 'ENDPROC',
        'DEF PROCfar', 'RESTORE +99', 'READ a$', 'ENDPROC')
};
export const restLibraryCases = [
    {
        name: 'library DATA: RESTORE +n in the library, LOCAL DATA, a program READ continuing library DATA',
        source: lines(trap, 'INSTALL "restlib"', 'READ p$ : PRINT p$', 'PROCloc(1) : PROCloc(2) : PROCloc(-3)',
            'READ p$ : PRINT p$', 'PROCbare', 'PROCnum', 'PROCin', 'READ p$ : PRINT p$', 'PROCend', 'END',
            'DATA "p1", "p2"', 'DATA "p3"')
    },
    {
        name: 'library DATA: an error reading library DATA has ERL 0 and names the module',
        source: lines(trap, 'INSTALL "restlib"', 'PROCnum : PROCbad')
    },
    {
        name: 'library DATA: RESTORE +n past the library\'s last record is Out of DATA, not program DATA',
        source: lines(trap, 'INSTALL "restlib"', 'PROCfar', 'DATA "program"')
    },
    {
        name: 'library DATA: the program\'s own READ never reaches library DATA',
        source: lines(trap, 'INSTALL "restlib"', 'READ a$ : PRINT a$ : READ a$', 'DATA "only"')
    }
];

// Compiled-only: where the reference executes bytes it names or reads its
// own memory, the compiled program stops with a run-time refusal.
export const restRuntimeRefusals = [
    {
        name: 'CALL of an address that is not @fn%(14) or @fn%(15)',
        source: lines('PRINT "a"', 'DIM c%% 16', 'CALL c%%'),
        stdout: 'a\r\n',
        stderr: /^BASIC line 3: unsupported-memory-access: CALL executes the machine code at its address \(address &[0-9A-F]+\)\n$/
    },
    {
        name: 'CALL of an OS address',
        source: lines('A% = 65 : CALL &FFEE'),
        stdout: '',
        stderr: 'BASIC line 1: unsupported-memory-access: CALL of an OS address runs the interpreter\'s OS call emulation (address &FFEE)\n'
    },
    {
        name: 'the sort with C% past the end of an array',
        source: lines('DIM a%(4)', 'C% = 6 : CALL @fn%(14), a%(0)'),
        stdout: '',
        stderr: 'BASIC line 2: unsupported-memory-access: CALL of the sort routine with C% beyond the end of a parameter reads and writes past it (address &6)\n'
    },
    {
        name: 'the sort over a scalar with C% above 1',
        source: lines('x = 1 : C% = 2 : CALL @fn%(15), x'),
        stdout: '',
        stderr: 'BASIC line 1: unsupported-memory-access: CALL of the sort routine with C% beyond the end of a parameter reads and writes past it (address &2)\n'
    },
    {
        name: 'an assembler listing (OPT 1) at its first statement separator',
        source: lines('DIM p%% 16', ']^P% = p%%', '[OPT 1:nop:]'),
        stdout: '',
        stderr: 'BASIC line 3: unsupported-memory-access: assembler listing (OPT with bit 0 set) (address &1)\n'
    },
    {
        name: 'PTR(PROCname) is evaluated',
        source: lines('PRINT "a"', 'IF FALSE THEN PRINT $(PTR(PROCx)+1)', 'PRINT $(PTR(PROCx)+1)', 'END', 'DEF PROCx', 'ENDPROC'),
        stdout: 'a\r\n',
        stderr: 'BASIC line 3: unsupported-memory-access: PTR(PROCx) is the address of PROCx\'s tokenised program text, which compiled programs do not have (address &0)\n'
    }
];

export const restCompileRefusals = [
    {name: 'an assembler mnemonic other than OPT and NOP', source: lines('[OPT 0: mov x0, x1 :]'), code: 'unsupported-assembler', line: 1},
    {name: 'assembler code continued past its record', source: lines('[OPT 0', 'nop', ']'), code: 'unsupported-assembler', line: 1},
    {name: 'assembler labels', source: lines('[OPT 0 : .loop nop : ]'), code: 'unsupported-assembler', line: 1},
    {name: 'a whole array as a CALL parameter', source: lines('DIM a%(3)', 'CALL @fn%(14), a%()'), code: 'unsupported-call', line: 2},
    {name: 'LOCAL DATA with more text', source: lines('PROCa', 'END', 'DEF PROCa : LOCAL DATA, x', 'ENDPROC'), code: 'syntax', line: 3},
    {name: 'GOTO in library code is still refused', library: true, source: lines('INSTALL "restlib"', 'PROCg'),
        librarySource: lines('DEF PROCg', 'GOTO 10', 'ENDPROC'), code: 'unsupported-library-form'}
];
