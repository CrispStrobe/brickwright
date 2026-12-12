// SPDX-License-Identifier: BSD-3-Clause

// BASIC II keeps REPEAT and FOR entries when a routine returns early.
// A blank input or a bad digit can therefore redirect its caller's UNTIL
// or NEXT. WHILE is compiled to branches, leaving no loop entry behind.
export function closeInputLoops (source, id) {
    if (id === 'clock') {
        return source.replace('REPEAT\nIF NOT ah%', 'WHILE a$<>"Q"\nIF NOT ah%')
            .replace('UNTIL a$="Q"\nON', 'ENDWHILE\nON')
            .replace('REPEAT\nPRINT bp$;', 'WHILE j%=0\nPRINT bp$;')
            .replace('UNTIL j%\n=VAL(c$)', 'ENDWHILE\n=VAL(c$)');
    }
    if (id !== 'biorhythms') return source;
    return source.replace('REPEAT\nbb%=FALSE', 'WHILE af%=0\nbb%=FALSE')
        .replace('REPEAT\nPROCbe', 'b$=""\nWHILE NOT (af% OR b$="r" OR b$="R")\nPROCbe')
        .replace('UNTIL af% OR b$="r" OR b$="R"\nON\nUNTIL af%', 'ENDWHILE\nON\nENDWHILE')
        .replace('ah$=""\nREPEAT', 'ah$=""\nWHILE ag%=0')
        .replace('UNTIL ag%\nIF as%', 'ENDWHILE\nIF as%')
        .replace('FOR i%=1 TO LEN(f$)', 'i%=1\nWHILE i%<=LEN(f$)')
        .replace('NEXT\n=TRUE', 'i%+=1\nENDWHILE\n=TRUE')
        // Validate the eight digits together. Reusing FNat saves a second
        // loop and its local variables in the MODE 1 memory budget.
        .replace(/DEF FNbp\(f\$\)\nLOCAL i%,au%/, 'DEF FNbp(f$)')
        .replace(/FOR i%=1 TO 10\nIF i%<>3[^]*?\nNEXT\nbg%=VAL/,
            'IF NOT FNat(LEFT$(f$,2)+MID$(f$,4,2)+RIGHT$(f$,4)) THEN =0\nbg%=VAL');
}
