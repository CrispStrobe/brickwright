// SPDX-License-Identifier: BSD-3-Clause
// Routine addresses and indirect PROC/FN calls (P20-C3). Each case runs in
// the native BBCSDL console reference and compiled; the outputs must be equal
// byte for byte. Addresses are only compared, never printed: their values
// depend on the heap layout, which compiled programs do not reproduce.
const lines = (...items) => items.join('\n') + '\n';
const trap = 'ON ERROR PRINT "err ";ERR;" ";REPORT$;" at ";ERL : END';
const relative = 'DEF FNrel(r$) LOCAL i% : i% = INSTR(r$, @lib$) : IF i% = 0 THEN = r$ ELSE = LEFT$(r$, i% - 1) + "<@lib$>" + MID$(r$, i% + LEN(@lib$))';

export const indirectCases = [
    {
        name: 'addresses are stable, distinct and comparable; PROC(p) and FN(p) with and without arguments',
        source: lines(trap,
            'PROCa',
            'p%% = ^PROCa : q%% = ^PROCb : f%% = ^FNc() : g%% = ^FNd',
            'PRINT p%% = ^PROCa, p%% <> q%%, p%% > &10000, f%% <> g%%',
            'PROC(p%%) : PROC(q%%)',
            'PRINT FN(f%%)(3), FN(g%%), FN(f%%)(FN(g%%)) + 1',
            'END',
            'DEF PROCa', 'PRINT "in a"', 'ENDPROC',
            'DEF PROCb : PRINT "in b" : ENDPROC',
            'DEF FNc(x) = x*2',
            'DEF FNd = 7')
    },
    {
        name: '^PROC before any DEF scan is No such FN/PROC',
        source: lines(trap, 'p%% = ^PROCa', 'END', 'DEF PROCa', 'ENDPROC')
    },
    {
        name: 'a zero entry runs the DEF scan, then raises error 29 before the arguments',
        source: lines(
            'ON ERROR PRINT "err ";ERR;" ";REPORT$;" at ";ERL : GOTO 3',
            'PROC(^h%%)(FNside)',
            'ON ERROR PRINT "err ";ERR;" ";REPORT$;" at ";ERL : END',
            'PRINT ^PROCa > &10000 : h%% = &100000000 : PROC(^h%%)',
            'END',
            'DEF PROCa', 'ENDPROC',
            'DEF FNside : PRINT "evaluated" : = 1')
    },
    {
        name: 'an address below &10000 is Address out of range',
        source: lines(trap, 'PROC(&FFFF)', 'END', 'DEF PROCa', 'ENDPROC')
    },
    {
        name: 'too many arguments: the common ones are evaluated, then Incorrect arguments',
        source: lines(trap,
            'PROCa(1)', 'p%% = ^PROCa()', 'PROC(p%%)(FNside(1), FNside(2))', 'END',
            'DEF PROCa(x) : PRINT "a ";x : ENDPROC',
            'DEF FNside(n) : PRINT "side ";n : = n')
    },
    {
        name: 'too few arguments: the given ones are evaluated, then Incorrect arguments',
        source: lines(trap,
            'PROCa(1,2)', 'p%% = ^PROCa()', 'PROC(p%%)(FNside(1))', 'END',
            'DEF PROCa(x,y) : PRINT "a ";x : ENDPROC',
            'DEF FNside(n) : PRINT "side ";n : = n')
    },
    {
        name: 'a string for a numeric parameter is Type mismatch',
        source: lines(trap, 'PROCa(1,2)', 'p%% = ^PROCa()', 'PROC(p%%)("s",2)', 'END',
            'DEF PROCa(x,y)', 'PRINT "in a ";x;y', 'ENDPROC')
    },
    {
        name: 'arguments for a routine without parameters are a Syntax error, before they are evaluated',
        source: lines(trap, 'PROCa', 'p%% = ^PROCa', 'PROC(p%%)(FNside)', 'END',
            'DEF PROCa', 'PRINT "in a"', 'ENDPROC', 'DEF FNside : PRINT "evaluated" : = 1')
    },
    {
        name: 'an address stored in an int32 variable is Number too big',
        source: lines(trap, 'PROCa', 'p% = ^PROCa', 'PRINT "stored"', 'END', 'DEF PROCa : ENDPROC')
    },
    {
        name: 'a structure argument for a numeric parameter passes its data address',
        source: lines(trap,
            'DIM s{a%,b%}', 's.a% = 7 : s.b% = 9', 'PRINT FNf(1,s{})', 'p%% = ^FNf()', 'PRINT FN(p%%)(2, s{})', 'END',
            'DEF FNf(n,p%%) = n + p%%!0 + p%%!4')
    },
    {
        name: 'FNname() and PROCname() given to RETURN parameters: callbacks through ^variable and ^structure.member',
        source: lines(trap,
            'PROCreg(FNcb())',
            'PRINT g%% > &10000, FN(^g%%)(3,4)',
            'DIM s{h%%}', 's.h%% = g%%', 'PRINT FN(^s.h%%)(1,1)',
            'h%% = g%% : PRINT FN(^h%%)(5,5)',
            'IDx% = FNset(PROClist())', 'PROC(^p%%)(9)',
            'END',
            'DEF PROCreg(RETURN f%%) : g%% = f%% : ENDPROC',
            'DEF FNcb(a,b) = a*b',
            'DEF FNset(RETURN q%%) : p%% = q%% : = 1',
            'DEF PROClist(z) : PRINT "list ";z : ENDPROC')
    },
    {
        name: 'recursion through a stored address',
        source: lines('PROCa', 'f%% = ^FNfact()', 'PRINT FN(f%%)(10)', 'END',
            'DEF PROCa : ENDPROC',
            'DEF FNfact(n) IF n <= 1 THEN = 1 ELSE = n * FN(f%%)(n - 1)')
    },
    {
        name: 'dlglib pattern: handlers in %% members of structure views, FN_setproc/FN_getproc, PROC(^h%%), the backcall and lb{}',
        source: lines(trap,
            'DIM dlg{x%,y%,link%%,backcall%%}',
            'DIM blk%% 64',
            'PROC_setptr(dlg{}, blk%%)',
            'dlg.x% = 10 : dlg.y% = 20',
            'DIM ctl{id%,handler%%,flags%}',
            'DIM c1%% 32, c2%% 32',
            'PROC_setptr(ctl{}, c1%%) : ctl.id% = 1 : ctl.handler%% = ^FN_button()',
            'PROC_setptr(ctl{}, c2%%) : ctl.id% = 2 : ctl.handler%% = ^FN_listbox()',
            'IDclick% = FN_setproc(PROCclick())',
            'PROC_registercb(dlg{}, FNcb())',
            'FOR c%% = c1%% TO c2%% STEP c2%% - c1%%',
            '  PROC_setptr(ctl{}, c%%)',
            '  R% = FN(ctl.handler%%)(dlg.x%, dlg.y%, c%%, 3, 0, 0)',
            '  PRINT ctl.id%; " -> "; R%',
            '  IF ctl.handler%% = ^FN_listbox() PRINT "is listbox"',
            '  IF R% >= &FF00 h%% = FN_getproc(R%) : PROC(^h%%)(7, ctl.id%)',
            'NEXT',
            'IF dlg.backcall%% R% = FN(^dlg.backcall%%)(1, 65) : PRINT "back "; R%',
            'DIM lb{x%,y%,count%}',
            'lb.count% = 42',
            'PRINT FN(^FN_listbox())(1, 2, lb{}, 9, 0, 0)',
            'END',
            'DEF PROC_setptr(RETURN d{}, p%%) : PTR(d{}) = p%% : ENDPROC',
            'DEF FN_getproc(D%) : LOCAL p%%',
            'DEF FN_setproc(RETURN p%%) : LOCAL D%',
            'PRIVATE I%, p%%() : DIM p%%(&FF)',
            'IF D% THEN = p%%(NOT D% AND &FF)',
            'I% += 1 : p%%(I%) = p%%',
            '= NOT I% AND &FFFF',
            'DEF PROC_registercb(RETURN d{}, RETURN f%%) : d.backcall%% = f%% : ENDPROC',
            'DEF FN_button(ox%, oy%, p%%, C%, X%, Y%) : PRINT "button "; ox%; oy%; C% : = IDclick%',
            'DEF FN_listbox(ox%, oy%, p%%, C%, X%, Y%)',
            'IF C% = 9 THEN = p%%!8',
            'PRINT "listbox "; p%% = c2%%',
            '= 0',
            'DEF PROCclick(D%, I%) : PRINT "click "; D%; I% : ENDPROC',
            'DEF FNcb(D%, K%) = D% + K%')
    },
    {
        name: 'an FN body that runs into the next DEF FN continues with its records (FN_getproc)',
        source: lines('x%% = 77', 'R% = FN_setproc(x%%)', 'PRINT R%, FN_getproc(R%)', 'END',
            'DEF FN_getproc(D%) : LOCAL p%%',
            'DEF FN_setproc(RETURN p%%) : LOCAL D%',
            'PRIVATE I%, p%%() : DIM p%%(&FF)',
            'IF D% THEN = p%%(NOT D% AND &FF)',
            'I% += 1 : p%%(I%) = p%%',
            '= NOT I% AND &FFFF')
    }
];

// Programs that INSTALL the pinned libraries.
export const indirectLibraryCases = [
    {
        name: 'library routines: no address before INSTALL; dispatch errors; a callback into a library; ERROR in program code',
        source: lines(
            'ON ERROR PRINT "A:";ERR;"|";ERL : GOTO 3',
            'PROCx : p%% = ^FN_ulen()',
            'INSTALL @lib$+"utf8lib"',
            'p%% = ^FN_ulen() : q%% = ^FN_upos() : PRINT FN(p%%)("abc"), FN(q%%)("abc",2), p%% = ^FN_ulen(), p%% <> q%%',
            'ON ERROR PRINT "B:";ERR;"|";ERL : GOTO 7',
            'PRINT FN(p%%)("a","b")',
            'ON ERROR PRINT "C:";ERR;"|";ERL : GOTO 9',
            'PRINT FN(q%%)(1,2)',
            'ON ERROR PRINT "D:";ERR;"|";ERL;"|";FNrel(REPORT$) : END',
            'PROCreg(FN_uinstr())',
            'END',
            'DEF PROCx : ENDPROC',
            'DEF PROCreg(RETURN f%%) : PRINT FN(^f%%)("abcdef","d",2) : ERROR 100, "mine" : ENDPROC',
            relative)
    },
    {
        name: 'an error inside a library routine reached through a pointer has ERL 0 and names the module',
        source: lines(
            'ON ERROR PRINT "D:";ERR;"|";ERL;"|";FNrel(REPORT$) : END',
            'INSTALL @lib$+"stringlib"',
            'p%% = ^FN_tobase()',
            'PRINT FN(p%%)(1, 0, 0)',
            'END',
            relative)
    },
    {
        name: 'HIMEM above the library base empties the PROC/FN lists: new entries, and old program entries still call',
        source: lines(
            'ON ERROR PRINT "E:";ERR;"|";REPORT$ : GOTO 3',
            'h%% = HIMEM : HIMEM = h%% - 65536 : INSTALL @lib$ + "utf8lib" : p%% = ^FN_ulen() : r%% = ^PROCa : PRINT FN(p%%)("abc") : HIMEM = h%% : PRINT r%% = ^PROCa',
            'ON ERROR PRINT "F:";ERR : GOTO 5',
            'PRINT ^PROCa = r%%',
            'PROCa : PRINT ^PROCa = r%% : PROC(r%%)',
            'END',
            'DEF PROCa : PRINT "a" : ENDPROC')
    }
];

// Forms whose reference behaviour compiled programs cannot reproduce: they
// compile, and the run stops with a refusal where the reference would read
// its own memory or execute other bytes. `stdout` is the common prefix.
export const indirectRuntimeRefusals = [
    {
        name: 'FN(p) reaching a procedure',
        source: lines('PROCa', 'PRINT FN(^PROCa)', 'END', 'DEF PROCa : PRINT "a" : ENDPROC'),
        stdout: 'a\r\n',
        stderr: 'BASIC line 2: unsupported-indirect-call: FN(...) reached a procedure, whose body the reference runs as a function until it fails: PROCa\n'
    },
    {
        name: 'PROC(p) without arguments reaching a routine with parameters',
        source: lines('PROCa(1)', 'PROC(^PROCa())', 'END', 'DEF PROCa(x) : PRINT "a" : ENDPROC'),
        stdout: 'a\r\n',
        stderr: 'BASIC line 2: unsupported-indirect-call: a call without arguments reached a routine with parameters; the reference runs its parameter list as a statement: PROCa(\n'
    },
    {
        name: 'a pointer that is not a routine address',
        source: lines('PROCa', 'x% = 5 : PROC(^x%)', 'END', 'DEF PROCa : PRINT "a" : ENDPROC'),
        stdout: 'a\r\n',
        stderr: 'BASIC line 2: unsupported-indirect-call: the pointer does not lead to a PROC/FN definition this program created; the reference would execute the bytes it names\n'
    },
    {
        name: 'reading a PROC/FN list entry',
        source: lines('PROCa', 'PRINT ]^PROCa', 'END', 'DEF PROCa : PRINT "a" : ENDPROC'),
        stdout: 'a\r\n',
        stderr: /^BASIC line 2: unsupported-memory-access: a PROC\/FN list entry holds the interpreter's pointer into the program text, which compiled programs do not have \(address &[0-9A-F]+\)\n$/
    },
    {
        name: 'calling a DEF pointer directly reads program text',
        source: lines('PROCreg(FNcb())', 'PRINT FN(g%%)(1)', 'END', 'DEF PROCreg(RETURN f%%) : g%% = f%% : ENDPROC', 'DEF FNcb(a) = a'),
        stdout: '',
        stderr: /^BASIC line 2: unsupported-memory-access: a PROC\/FN definition pointer addresses program text, which compiled programs do not have \(address &[0-9A-F]+\)\n$/
    },
    {
        name: 'a RETURN parameter that changes the entry it was given',
        source: lines('PROCm(FNcb())', 'END', 'DEF PROCm(RETURN q%%) : q%% = 0 : ENDPROC', 'DEF FNcb(a) = a'),
        stdout: '',
        stderr: 'BASIC line 3: unsupported-indirect-call: a RETURN parameter changed the PROC/FN list entry it was given, which redirects every later call of FNcb(\n'
    },
    {
        name: 'an indirect FN that returns a string',
        source: lines('PROCa', 'q%% = ^FNs : PRINT FN(q%%)', 'END', 'DEF PROCa : ENDPROC', 'DEF FNs = "s"'),
        stdout: '',
        stderr: 'BASIC line 2: unsupported-indirect-call: an indirect FN call is compiled as a numeric item, and it reached a function that returned a string: FNs\n'
    }
];

// Compile-time refusals with their code and line.
export const indirectCompileRefusals = [
    {name: '^FNx for DEF FNx(...)', source: lines('PROCb', 'p%% = ^FNx', 'END', 'DEF PROCb : ENDPROC', 'DEF FNx(a) = a'),
        code: 'undefined-procedure', line: 2},
    {name: '^FNx() for DEF FNx', source: lines('p%% = ^FNx()', 'END', 'DEF FNx = 1'), code: 'undefined-procedure', line: 1},
    {name: '^FNx( with arguments', source: lines('p%% = ^FNx(1)', 'END', 'DEF FNx(a) = a'), code: 'unsupported-indirect-call', line: 1},
    {name: 'PROC (p) with a space', source: lines('PROC (p%%)', 'END'), code: 'syntax', line: 1},
    {name: 'PROC(p)() with an empty list', source: lines('PROC(p%%)()', 'END'), code: 'unsupported-indirect-call', line: 1},
    {name: 'a routine reference for a value parameter', source: lines('PROCa(FNb())', 'END', 'DEF PROCa(x) : ENDPROC', 'DEF FNb(y) = y'),
        code: 'unsupported-return-argument', line: 1}
];

// The WASM reference has no routine addresses: each form is error 255.
export const indirectWasmForms = [
    {name: '^PROC', source: lines('ON ERROR PRINT ERR;" ";REPORT$ : END', 'PROCa', 'p%% = ^PROCa', 'END', 'DEF PROCa : ENDPROC'),
        output: '       255 Address-of is not available in the CrispBASIC WASM backend\r\n'},
    {name: 'PROC(p)', source: lines('ON ERROR PRINT ERR;" ";REPORT$ : END', 'PROC(^h%%)', 'END'),
        output: '       255 Indirect FN/PROC is not available in the CrispBASIC WASM backend\r\n'},
    {name: 'FNname() to a RETURN parameter', source: lines('ON ERROR PRINT ERR;" ";REPORT$ : END', 'PROCr(FNb())', 'END',
        'DEF PROCr(RETURN f%%) : ENDPROC', 'DEF FNb(x) = x'),
    output: '       255 Function pointer variables are not available in the CrispBASIC WASM backend\r\n'}
];
