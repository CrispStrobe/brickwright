// SPDX-License-Identifier: BSD-3-Clause
import {crispBasicSpectrumProfile} from './crispbasic-compiler.js';

const lessons = [
    ['greeting', 'Send a Spectrum screen greeting', 'Eine Begrüßung auf dem Spectrum ausgeben',
        'PRINT "HELLO, SPECTRUM!"'],
    ['count', 'Count on the Spectrum screen', 'Auf dem Spectrum zählen',
        'FOR I% = 1 TO 5\n    PRINT ;I%\nNEXT I%'],
    ['countdown', 'Count down on the Spectrum', 'Auf dem Spectrum herunterzählen',
        'FOR I% = 5 TO 1 STEP -1\n    PRINT ;I%\nNEXT I%\nPRINT "GO!"'],
    ['rectangle', 'Calculate a rectangle area', 'Eine Rechteckfläche berechnen',
        'W% = 8\nH% = 6\nPRINT ;"AREA = "; W% * H%'],
    ['table', 'Print the seven times table', 'Das Siebener-Einmaleins ausgeben',
        'FOR I% = 1 TO 10\n    PRINT ;I%; " X 7 = "; I% * 7\nNEXT I%'],
    ['even-odd', 'Classify numbers as even or odd', 'Gerade und ungerade Zahlen unterscheiden',
        'FOR I% = 1 TO 6\n    IF I% MOD 2 = 0 THEN PRINT "EVEN" ELSE PRINT "ODD"\nNEXT I%'],
    ['triangle', 'Draw a triangle with text', 'Ein Dreieck aus Text zeichnen',
        'FOR ROW% = 1 TO 6\n    FOR COL% = 1 TO ROW%\n        PRINT "*";\n    NEXT COL%\n    PRINT\nNEXT ROW%'],
    ['sum', 'Add the integers from one to ten', 'Die ganzen Zahlen von eins bis zehn addieren',
        'T% = 0\nFOR I% = 1 TO 10\n    T% = T% + I%\nNEXT I%\nPRINT ;"SUM = "; T%'],
    ['remainder', 'Find a quotient and remainder', 'Quotient und Rest berechnen',
        'PRINT ;"QUOTIENT = "; 37 DIV 5\nPRINT ;"REMAINDER = "; 37 MOD 5'],
    ['factorial', 'Multiply the first five integers', 'Die ersten fünf ganzen Zahlen multiplizieren',
        'P% = 1\nFOR I% = 1 TO 5\n    P% = P% * I%\nNEXT I%\nPRINT ;"5! = "; P%'],
    ['squares', 'Print the first six squares', 'Die ersten sechs Quadratzahlen ausgeben',
        'FOR I% = 1 TO 6\n    PRINT ;I%; " SQUARED = "; I% * I%\nNEXT I%'],
    ['array', 'Find the largest of three readings', 'Den größten von drei Messwerten finden',
        'DIM S%(2)\nS%(0) = 17\nS%(1) = 31\nS%(2) = 22\n' +
        'B% = S%(0)\nFOR I% = 1 TO 2\n    IF S%(I%) > B% THEN B% = S%(I%)\n' +
        'NEXT I%\nPRINT ;"LARGEST = "; B%']
];

export default ['zx48', 'zx128'].flatMap(machine => lessons.map(([id, en, de, source]) => ({
    id: `basic-${machine}-${id}`, title: {en, de}, source: `${source}\nEND\n`,
    language: 'basic', machine, profile: crispBasicSpectrumProfile(machine), kind: 'simulator'
})));
