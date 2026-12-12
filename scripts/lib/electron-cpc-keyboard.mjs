// SPDX-License-Identifier: BSD-3-Clause
// BBCZ80 stores spaces between tokens. Reclaim those bytes for live strings,
// chart routines and the practice plan without reducing the 582-word history.
// Keep record boundaries, CHAIN, quoted labels and display commands intact.
export function compactKeyboard (lines) {
    // The ROM's nested CASE scanner rejects the compacted lesson selector
    // (CASE ao%MOD4 OF) with Missing ENDCASE. Leave those headers alone.
    return lines.map(line => {
        if (/^(?:REM |CASE |WHEN )/.test(line) || line.includes(' CHAIN ')) return line;
        return line.split(/("(?:[^"]|"")*")/g).map((part, i) => i % 2 ? part : part
            .replace(/\b(IF|THEN|ELSE|AND|OR|NOT|DIV|MOD|LOCAL|UNTIL) /g, '$1')
            .replace(/(?<=[0-9)%$]) (?=THEN|AND|OR|ELSE|MOD|DIV)/g, '')
        ).join('');
    });
}

// Each row of keycaps spans two CPC text rows. Snap the centre of each
// label to its full text cell and use the key's fill as the paper colour.
// The default text background otherwise cuts black holes into lit keys.
export function keyboardDisplay (lines) {
    const start = lines.indexOf('DEF PROCbu(x%,y%,df%,ed$,m%)');
    const end = lines.indexOf('ENDPROC', start);
    if (start < 0 || lines[start + 1] !== 'LOCAL dg%' || lines[end - 2] !== 'PRINT ed$;' ||
        lines[end - 1] !== 'VDU 4') throw new Error('Review CPC KEYBOARD keycaps');
    const result = [
        ...lines.slice(0, start + 1),
        'VDU 18,0,m%:VDU 25,4,x%;y%;25,97,df%;68;',
        'VDU 18,0,1:VDU 25,4,x%;y%;25,1,df%;0;25,1,0;68;25,1,-(df%);0;25,5,x%;y%;',
        'VDU 17,128+m%,17,1+(m%>0),31,(x%+16+(df%-LEN(ed$)*32)/2) DIV 32,31-((y%+24) DIV 32)',
        'PRINT ed$;:VDU 17,128,17,1',
        ...lines.slice(end)
    ];
    return result.map(line => {
        if (line.startsWith('PROCbu(')) return line.replace(',184,', ',230,');
        // Move both baseline/column pairs above the next label. Align
        // every finger's percentage bar to the same row as its name.
        return line.replace('y%=552-d%*92', 'y%=558-d%*82')
            .replaceAll(';612;', ';632;').replace(';620;', ';640;')
            .replaceAll(';324;', ';344;').replace(';332;', ';352;')
            .replace('1000-d%*32', '996-d%*25 DIV 32*41');
    });
}
