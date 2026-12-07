// SPDX-License-Identifier: BSD-3-Clause
// Verbatim input from the Priority 14 native/WASM reference discrepancy.
export const largeDecimalValSource = `FOR i%=1 TO 25
PROCattempt
NEXT
PRINT "done"
END
DEF PROCattempt
ON ERROR LOCAL PROCrecord:ENDPROC
n=VAL(STRING$(6000,"9"))
ENDPROC
DEF PROCrecord
IF i%=1 THEN PRINT ;ERR;":";REPORT$
ENDPROC
`;

// Each case runs in its own procedure so a caught conversion can be followed
// by another value. The numbered evaluation line fixes ERL independently.
export function decimalRangeCases(binary64) {
    const finite = binary64 ? 308 : 4932;
    const scaleLimit = binary64 ? 512 : 8192;
    const digits = n => `STRING$(${n},"9")`;
    const infinite = digits(finite + 1);
    const error = '20:80:Number too big';
    const cases = [
        [digits(finite), `1E${finite}`],
        [infinite, 'INF'],
        [digits(scaleLimit + 18), 'INF'],
        [digits(scaleLimit + 19), error],
        [`"+"+${infinite}`, 'INF'],
        [`"-"+${infinite}`, error],
        [`${infinite}+".1"`, 'INF'],
        [`${infinite}+"junk"`, 'INF'],
        [`${infinite}+"E0"`, error],
        [`${infinite}+"E-${scaleLimit}"`, '0'],
        [`"0E${scaleLimit - 1}"`, '0'],
        [`"0E${scaleLimit}"`, error],
        [`"0."+STRING$(6000,"9")`, '1'],
        ['STRING$(6000,"0")+"1"', '1'],
        ['"-18.5"', '-18.5']
    ];
    const calls = cases.map(([expression], i) => `${i + 1} PROCcheck(${expression})`);
    const source = [...calls, '50 END', '60 DEF PROCcheck(s$)',
        '70 ON ERROR LOCAL PRINT ;ERR;":";ERL;":";REPORT$:ENDPROC',
        '80 n=VAL(s$)', '90 PRINT ;n', '100 ENDPROC', ''].join('\n');
    return {source, output: cases.map(([, value]) => value + '\r\n').join('')};
}
