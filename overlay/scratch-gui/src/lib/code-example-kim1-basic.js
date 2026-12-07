// SPDX-License-Identifier: BSD-3-Clause
const lessons = [
    ['banner', 'Send a KIM-1 terminal greeting', 'Eine Begrüßung am KIM-1-Terminal ausgeben',
        'PRINT "KIM-1 BASIC READY"'],
    ['sum', 'Add five readings', 'Fünf Messwerte addieren',
        'S% = 0\nFOR I% = 1 TO 5\n    S% = S% + I%\nNEXT I%\nPRINT ;"TOTAL "; S%'],
    ['countdown', 'Count down in steps of two', 'In Zweierschritten herunterzählen',
        'FOR I% = 6 TO 0 STEP -2\n    PRINT ;I%\nNEXT I%'],
    ['hex', 'Print a monitor address in hex', 'Eine Monitoradresse hexadezimal ausgeben',
        'A% = &2000\nPRINT ;~A%'],
    ['bits', 'Test two bits in a byte', 'Zwei Bits in einem Byte prüfen',
        'B% = &25\nPRINT ;B% AND 1\nPRINT ;B% AND 2'],
    ['bytes', 'Split an address into two bytes', 'Eine Adresse in zwei Bytes zerlegen',
        'A% = &2345\nPRINT ;A% DIV 256\nPRINT ;A% MOD 256'],
    ['range', 'Classify a signed reading', 'Einen vorzeichenbehafteten Messwert einordnen',
        'N% = -7\nIF N% < 0 THEN PRINT "NEGATIVE" ELSE PRINT "NONNEGATIVE"\nPRINT ;ABS(N%)'],
    ['repeat', 'Accumulate until a limit', 'Bis zu einer Grenze addieren',
        'N% = 1\nREPEAT\n    N% = N% * 2\nUNTIL N% >= 64\nPRINT ;N%'],
    ['minimum', 'Find the smallest stored reading', 'Den kleinsten gespeicherten Wert finden',
        'DIM V%(2)\nV%(0) = 34\nV%(1) = -2\nV%(2) = 15\nM% = V%(0)\n' +
        'FOR I% = 1 TO 2\n    IF V%(I%) < M% THEN M% = V%(I%)\nNEXT I%\nPRINT ;M%'],
    ['table', 'Print a powers-of-two table', 'Eine Zweierpotenztabelle ausgeben',
        'FOR I% = 0 TO 4\n    PRINT ;1 << I%\nNEXT I%'],
    ['bar', 'Draw a short text bar', 'Einen kurzen Textbalken zeichnen',
        'FOR I% = 1 TO 5\n    PRINT "#";\nNEXT I%\nPRINT'],
    ['capacity', 'Count whole pages and spare bytes', 'Ganze Seiten und übrige Bytes zählen',
        'N% = 1025\nPRINT ;"PAGES "; N% DIV 256\nPRINT ;"LEFT "; N% MOD 256']
];

export default lessons.map(([id, en, de, source]) => ({
    id: `basic-kim1-${id}`, title: {en, de}, source: `${source}\nEND\n`,
    language: 'basic', machine: 'kim1', profile: 'source:kim1', kind: 'source'
}));
