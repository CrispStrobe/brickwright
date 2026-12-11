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
