// SPDX-License-Identifier: BSD-3-Clause
import {readFile} from 'node:fs/promises';

export const compilerWindowsCases = [
    {name: 'native-default', source: 'PRINT "CrispBASIC Windows"\nPRINT ;1.5+2.25\nEND\n',
        expected: Buffer.from('CrispBASIC Windows\r\n3.75\r\n'), numericProfile: 'native-bbcsdl', defaultOutput: true},
    {name: 'native-extended-format', source: '@%=&20200\nPRINT ;1.25;":";12345.75\n@%=&10500\nPRINT ;12.5\nEND\n',
        expected: Buffer.from('1.25:12345.75\r\n1.2500E1  \r\n'), numericProfile: 'native-bbcsdl'},
    {name: 'colour-rgb', source: 'COLOUR 3\nCOLOR 129\nCOLOUR 1,4\nCOLOUR 2,0,180,220\nEND\n',
        expected: Buffer.from([17, 3, 17, 129, 19, 1, 4, 0, 0, 0, 19, 2, 16, 0, 180, 220])},
    {name: 'vdu-every-byte', source: 'FOR i%=0 TO 255\nVDU i%\nNEXT\nEND\n',
        expected: Buffer.from(Array.from({length: 256}, (_, index) => index))},
    {name: 'input-ctrl-z', source: 'INPUT LINE a$\nPRINT ;LEN(a$);":";ASC(MID$(a$,2,1));":";a$\nEND\n',
        input: Buffer.from([65, 26, 66, 13, 10]), expected: Buffer.from('? \r\n3:26:A\x1aB\r\n')},
    {name: 'array-return', source: 'DIM a%(1)\na%()=3,4\nPROCadd(a%(),a%(0))\nPRINT ;SUM a%()\nEND\n' +
        'DEF PROCadd(p%(),RETURN x%)\nx%+=5\np%(1)+=2\nENDPROC\n', expected: Buffer.from('14\r\n')},
    {name: 'scalar-return', source: await readFile(new URL('../../examples/compiler/return-parameters.bas', import.meta.url), 'utf8'),
        expected: Buffer.from('8:go!:10\r\n8:2\r\n')},
    {name: 'binary64-numbers', source: 'a=VAL("0.10000000000000001")\nb=VAL("2.2250738585072014E-308")\n' +
        'PRINT ;a=0.1;":";b>0;":";b/2>0\nPRINT ;VAL("-2147483648")=-2147483648\nEND\n',
        expected: Buffer.from('-1:-1:-1\r\n-1\r\n')},
    {name: 'error-bytes', source: 'PRINT "before"\nERROR 7,"windows"\n',
        expected: Buffer.from('before\r\n'), exitCode: 1,
        diagnostic: Buffer.from('BASIC line 2: error 7: windows\n'), errorLine: 2}
];
