// SPDX-License-Identifier: BSD-3-Clause
// Programs that INSTALL the pinned BBCSDL libraries (ide/libraries.lock.json)
// and exercise their routines. Each runs in the reference, which loads the
// library from @lib$ at run time, and compiled, with the library linked at
// compile time. REPORT$ names the module by its full path; the programs
// print it relative to @lib$ so the bytes do not depend on where @lib$ is.
const lines = (...items) => items.join('\n') + '\n';
const utf8 = 'u$ = "a" + CHR$&C3 + CHR$&A9 + "b" + CHR$&E2 + CHR$&82 + CHR$&AC + "c" + CHR$&F0 + CHR$&9F + CHR$&98 + CHR$&80 + "d"';
const relative = 'DEF FNrel(r$) LOCAL i% : i% = INSTR(r$, @lib$) : IF i% = 0 THEN = r$ ELSE = LEFT$(r$, i% - 1) + "<@lib$>" + MID$(r$, i% + LEN(@lib$))';

export const libraryCases = [
    {
        name: 'stringlib FN_split: !^a$() reads the array pointer slot (ide-arrays)',
        library: 'stringlib',
        source: lines(
            'INSTALL @lib$ + "stringlib"',
            'n% = FN_split("a,b", ",", a$()) : PRINT n%;a$(0);a$(1)',
            'n% = FN_split("x;y;z", ";", a$()) : PRINT n%;a$(0);a$(1);a$(2);DIM(a$(),1)',
            'n% = FN_split("", ",", b$()) : PRINT n%'
        )
    },
    {
        name: 'stringlib case, base and search routines',
        library: 'stringlib',
        source: lines(
            'INSTALL @lib$ + "stringlib"',
            'PRINT FN_lower("Hello WORLD [AZ] @ 123") : PRINT FN_upper("hello world {az} ` 123") : PRINT "[";FN_lower("");"]"',
            'PRINT FN_binary(5) : PRINT FN_binary(-6) : PRINT FN_tobase(255, 16, 4) : PRINT FN_tobase(-255, 16, 0) : PRINT FN_tobase(0, 8, 3)',
            'A$ = "the cat sat on the mat" : n% = FN_findreplace(A$, "at", "og", 1) : PRINT n%;" ";A$',
            'A$ = "The THE the x" : n% = FN_findreplacei(A$, "the", "a", 1) : PRINT n%;" ";A$',
            'A$ = "aaa" : n% = FN_findreplace(A$, "a", "aa", 2) : PRINT n%;" ";A$',
            'PRINT FN_instrr("abcabcabc", "bc", 0);" ";FN_instrr("abcabcabc", "bc", 6);" ";FN_instrr("abc", "x", 0)',
            'PRINT FN_instri("Hello", "LL", 1);" ";FN_instrri("aXaxa", "x", 0);" ";FN_instrri("aXaxa", "x", 3)',
            'PRINT "[";FN_trim("   pad  ");"][";FN_trim("");"][";FN_trim("  ");"]"',
            'DIM w$(3) : w$() = "a", "b", "", "d" : PRINT FN_join(w$(), ", ", 4) : PRINT FN_join(w$(), "-", 2)'
        )
    },
    {
        name: 'utf8lib character positions and conversions',
        library: 'utf8lib',
        source: lines(
            'INSTALL @lib$ + "utf8lib"',
            utf8,
            'PRINT FN_ulen(u$);" ";FN_ulen("");" ";LEN(u$)',
            'FOR i% = 0 TO 8 : PRINT FN_upos(u$, i%);" "; : NEXT : PRINT',
            'PRINT FN_uleft(u$, 2) : PRINT FN_uright(u$, 2) : PRINT FN_umid(u$, 2, 3) : PRINT FN_umidx(u$, 5)',
            'PRINT FN_uinstr(u$, "c", 1);" ";FN_uinstr(u$, "b", 3);" ";FN_uinstr(u$, "z", 1)',
            'a$ = FN_utf8_to_ansi(u$) : FOR i% = 1 TO LEN(a$) : PRINT ~ASC(MID$(a$, i%));" "; : NEXT : PRINT',
            'b$ = FN_ansi_to_utf8("x" + CHR$&E9 + CHR$&80 + CHR$&FF) : FOR i% = 1 TO LEN(b$) : PRINT ~ASC(MID$(b$, i%));" "; : NEXT : PRINT'
        )
    },
    {
        name: 'fnusing formats',
        library: 'fnusing',
        source: lines(
            'INSTALL @lib$ + "fnusing"',
            'PRINT FNusing("##.##", 3.14159) : PRINT FNusing("###", -7) : PRINT FNusing("#,###.##", 1234.5)',
            'PRINT FNusing("**##.##", 5.5) : PRINT FNusing("$$###.##", 42) : PRINT FNusing("+##.##", 2) : PRINT FNusing("##.##-", -2)',
            'PRINT FNusing("#.##^^^^", 12345) : PRINT FNusing("##", 12345) : PRINT FNusing("Total: ###.# units", 17.25)',
            'PRINT FNlower("MiXeD 1") : PRINT FNupper("MiXeD 1")'
        )
    },
    {
        name: 'INSTALL runs once per path; routines exist only after it; ERL 0 and the module in REPORT$',
        library: 'stringlib',
        source: lines(
            'ON ERROR PRINT "A:";ERR;"|";ERL;"|";REPORT$ : GOTO 3',
            'PRINT FN_trim(" x ")',
            'ON ERROR PRINT "B:";ERR;"|";ERL;"|";FNrel(REPORT$) : GOTO 5',
            'INSTALL @lib$ + "stringlib" : INSTALL @lib$ + "stringlib" : INSTALL @lib$ + "stringlib.bbc" : PRINT FN_trim(" x ") : PRINT FN_tobase(1, 0, 0)',
            'ON ERROR LOCAL PRINT "C:";ERR;"|";ERL;"|";FNrel(REPORT$) : GOTO 7',
            'PRINT FN_tobase(1, 2, "x")',
            'ON ERROR OFF : PRINT "done"',
            'END',
            relative
        )
    },
    {
        name: 'the program DEF wins over the library DEF, also for calls from library code',
        library: 'stringlib',
        source: lines(
            'INSTALL @lib$ + "stringlib"',
            'PRINT FN_instri("aBc", "b", 1) : PRINT FN_trim(" q ") : PRINT FN_lower("ABC")',
            'END',
            'DEF FN_lower(a$) = "<" + a$ + ">"',
            'DEF FN_trim(A$) = "mine"',
            'DEF FN_trim(A$) = "mine, last"'
        )
    },
    {
        name: 'raising HIMEM above the library base discards the libraries',
        library: 'utf8lib',
        source: lines(
            'ON ERROR PRINT "E:";ERR;"|";REPORT$ : GOTO 3',
            'h%% = HIMEM : HIMEM = h%% - 65536 : INSTALL @lib$ + "utf8lib" : PRINT FN_ulen("abc") : HIMEM = h%% - 65536 : PRINT FN_ulen("ab") : HIMEM = h%% : PRINT FN_ulen("abcd")',
            'ON ERROR PRINT "F:";ERR : END',
            'INSTALL @lib$ + "utf8lib" : PRINT FN_ulen("abcde") : HIMEM = h%% - 8 : PRINT FN_ulen("x")'
        )
    }
];

// Stopped by an untrapped error inside library code: the reference reports
// line 0 (no " at line"), the compiled program line 0 on stderr.
export const libraryErrorCases = [
    {
        name: 'an untrapped error inside a library has line 0',
        library: 'stringlib',
        source: lines('INSTALL @lib$ + "stringlib"', 'PRINT "x"', 'PRINT FN_tobase(1, 0, 0)'),
        output: 'x\r\n', error: {code: 18, basicLine: 0}, stderr: 'BASIC line 0: division by zero\n'
    },
    {
        name: 'a call before INSTALL raises No such FN/PROC',
        library: 'utf8lib',
        source: lines('PRINT "y"', 'IF FALSE THEN INSTALL @lib$ + "utf8lib"', 'PRINT FN_ulen("abc")'),
        output: 'y\r\n', error: {code: 29, basicLine: 3}, stderr: 'BASIC line 3: error 29: No such FN/PROC\n'
    }
];

// The reference runs these; the compiled linkage refuses them exactly.
export const libraryRefusals = [
    {
        name: 'stringlib FN_title: a slice assignment from a function that can rebind its string',
        source: lines('INSTALL @lib$ + "stringlib"', 'PRINT FN_title("hello big world")'),
        output: 'Hello Big World\r\n', code: 'reentrant-slice', filename: 'lib/stringlib.bbc', line: 23
    }
];

// binary64 (the WASM reference's numbers). The WASM reference cannot INSTALL
// (it has no filesystem: 255 "Memory resizing is unavailable in the
// restricted host") and refuses @lib$, so it runs the textual equivalent of
// the static link: the program without its INSTALL record, END, then the
// library text. The compiled side keeps INSTALL @lib$ + "<name>".
export const binary64Cases = [
    {
        name: 'stringlib routines without raw memory',
        library: 'stringlib',
        source: lines(
            'INSTALL @lib$ + "stringlib"',
            'A$ = "the cat sat on the mat" : n% = FN_findreplace(A$, "at", "og", 1) : PRINT n%;" ";A$',
            'A$ = "aaa" : n% = FN_findreplace(A$, "a", "aa", 2) : PRINT n%;" ";A$',
            'PRINT FN_instrr("abcabcabc", "bc", 0);" ";FN_instrr("abcabcabc", "bc", 6);" ";FN_instrr("abc", "x", 0)',
            'PRINT "[";FN_trim("   pad  ");"][";FN_trim("");"][";FN_trim("  ");"]"',
            'DIM w$(3) : w$() = "a", "b", "", "d" : PRINT FN_join(w$(), ", ", 4) : PRINT FN_join(w$(), "-", 2)',
            // 64-bit integer variables are admitted on binary64 (W8).
            'PRINT FN_tobase(5, 2, 0);" ";FN_tobase(255, 16, 4);" ";FN_tobase(-1, 16, 0);" ";FN_tobase(1234567890123, 36, 1)'
        )
    },
    {
        name: 'utf8lib conversions',
        library: 'utf8lib',
        source: lines(
            'INSTALL @lib$ + "utf8lib"',
            utf8,
            'a$ = FN_utf8_to_ansi(u$) : FOR i% = 1 TO LEN(a$) : PRINT ~ASC(MID$(a$, i%));" "; : NEXT : PRINT',
            'b$ = FN_ansi_to_utf8("x" + CHR$&E9 + CHR$&80 + CHR$&FF) : FOR i% = 1 TO LEN(b$) : PRINT ~ASC(MID$(b$, i%));" "; : NEXT : PRINT'
        )
    },
    {
        name: 'fnusing formats',
        library: 'fnusing',
        source: lines(
            'INSTALL @lib$ + "fnusing"',
            'PRINT FNusing("##.##", 3.14159) : PRINT FNusing("###", -7) : PRINT FNusing("#,###.##", 1234.5)',
            'PRINT FNusing("**##.##", 5.5) : PRINT FNusing("$$###.##", 42) : PRINT FNusing("+##.##", 2) : PRINT FNusing("##.##-", -2)',
            'PRINT FNusing("#.##^^^^", 12345) : PRINT FNusing("##", 12345) : PRINT FNusing("Total: ###.# units", 17.25)'
        )
    }
];

// Routines that need hosted memory profile 1 (PTR, indirection) are refused
// on binary64 with the route's diagnostic.
export const binary64Refusals = [
    {library: 'stringlib', call: 'FN_lower("A")', code: 'unsupported-memory-profile', filename: 'lib/stringlib.bbc', line: 6},
    {library: 'utf8lib', call: 'FN_ulen("a")', code: 'unsupported-memory-profile', filename: 'lib/utf8lib.bbc', line: 22},
    {library: 'fnusing', call: 'FNlower("A")', code: 'unsupported-memory-profile', filename: 'lib/fnusing.bbc', line: 42}
];

/** The reference-side text of a statically linked program (binary64 cases). */
export function textualLink(source, librarySource) {
    const records = source.split('\n');
    if (!/^INSTALL @lib\$ \+ "\w+"$/.test(records[0])) throw new Error('the first record must be the INSTALL');
    return ['', ...records.slice(1, -1), 'END', librarySource.replace(/\n$/, '')].join('\n') + '\n';
}
