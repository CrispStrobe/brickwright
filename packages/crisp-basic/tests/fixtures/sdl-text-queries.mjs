// SPDX-License-Identifier: BSD-3-Clause
// Shared independent inputs for the full SDL BASIC oracle and host-only probe.
// No compiler emitter or interpreter parser implementation is used here.
const cursor = (column, row) => [{name: 'POS', operation: 13, args: [], expression: 'POS', expected: column},
    {name: 'VPOS', operation: 14, args: [], expression: 'VPOS', expected: row}];
const character = (x, y, expected) => ({name: `GET(${x},${y})`, operation: 15,
    args: [x, y], expression: `GET(${x},${y})`, expected});
const characterLength = (x, y, expected) => ({name: `LEN(GET$(${x},${y}))`, operation: 15,
    args: [x, y], expression: `LEN(GET$(${x},${y}))`, select: 'length', expected});
const characterByte = (x, y, index, expected) => ({name: `GET$(${x},${y}) byte ${index}`, operation: 15,
    args: [x, y], expression: `ASC(MID$(GET$(${x},${y}),${index},1))`, select: index, expected});
const width = (args, expected, repeat = 1) => ({name: `WIDTH ${args.length * repeat} bytes`, operation: 16,
    args, repeat, expression: args.length === 0 ? 'WIDTH("")' :
        `WIDTH(${repeat === 1 ? args.map(value => `CHR$(${value})`).join('+') :
            `STRING$(${repeat},${args.map(value => `CHR$(${value})`).join('+')})`})`, expected});

export const textQueryCases = [
    {name: 'MODE, CLS, TAB and binary string widths', bytes: [22, 8, 12, 31, 7, 3, 65, 66],
        queries: [...cursor(9, 3), character(7, 3, 65), character(8, 3, 66), character(-1, 0, -1),
            character(2147483647, 0, -1), characterLength(-1, 0, 0), characterLength(7, 3, 1),
            characterByte(7, 3, 1, 65), width([], 0), width([65, 66], 32), width([65, 0, 66], 32),
            width([65, 31, 7, 3, 66], 32), width([65, 31], 16), width([128, 255], 32),
            width([120], 1048576, 65536)]},
    {name: 'Text-window-relative cursor and character coordinates',
        bytes: [22, 8, 12, 28, 2, 6, 6, 3, 31, 1, 1, 81],
        queries: [...cursor(2, 1), character(1, 1, 81), character(0, 0, 32), character(-1, 1, -1)]},
    {name: 'Latin-1 screen bytes and string readback',
        bytes: [23, 22, 128, 2, 0, 2, 8, 16, 16, 0, 31, 0, 0, 128, 255],
        queries: [...cursor(2, 0), character(0, 0, 128), character(1, 0, 255), characterLength(0, 0, 1),
            characterLength(1, 0, 1), characterByte(0, 0, 1, 128), characterByte(1, 0, 1, 255)]},
    {name: 'UTF-8 packed screen bytes and string readback',
        bytes: [23, 22, 128, 2, 0, 2, 8, 16, 16, 8, 31, 0, 0, 195, 169, 226, 130, 172],
        queries: [...cursor(2, 0), character(0, 0, 43459), character(1, 0, 11305698),
            characterLength(0, 0, 2), characterLength(1, 0, 3), characterByte(0, 0, 1, 195),
            characterByte(0, 0, 2, 169), characterByte(1, 0, 1, 226), characterByte(1, 0, 2, 130),
            characterByte(1, 0, 3, 172)]},
    {name: 'Changed screen mode and font cell metrics', bytes: [22, 2, 12, 31, 4, 1, 65],
        queries: [...cursor(5, 1), character(4, 1, 65), width([65, 66])]}
];

export function textQuerySource() {
    const lines = [`DIM q%(${Math.max(...textQueryCases.map(value => value.queries.length))})`];
    textQueryCases.forEach((value, index) => {
        lines.push('VDU ' + value.bytes.join(','));
        value.queries.forEach((query, position) => lines.push(`q%(${position})=${query.expression}`));
        // Store all observations before printing so report text cannot change
        // the cursor or overwrite characters that a later query must inspect.
        lines.push(`PRINT "|TEXTQ${index}|";` + value.queries.map((_, position) =>
            `STR$(q%(${position}))`).join(';",";'));
    });
    return lines.join('\n') + '\nEND\n';
}
