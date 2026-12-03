// SPDX-License-Identifier: BSD-3-Clause
import {ackActionPrefix, ackInAppRoutes} from './bw-lang/ack.js';
import {ACK_EM_MODELS} from '../../static/ack-em22/runtime.mjs';
import {ackClassicConsoleLessons, ackRetroConsoleLessons} from './code-example-ack-frontends.js';

const emPrograms = {
    c: `#include <stdio.h>
int main(void) {
    double value = 10.5;
    printf("EM22 %d\\n", (int)(value * 4.0));
    return 0;
}`,
    pascal: `program Bench(output);
var value: real;
begin
  value := 10.5;
  writeln('EM22 ', trunc(value * 4.0):2)
end.`,
    modula2: `MODULE Bench;
FROM InOut IMPORT WriteString, WriteInt, WriteLn;
VAR value: REAL;
BEGIN
  value := 10.5;
  IF value * 4.0 = 42.0 THEN
    WriteString("EM22 "); WriteInt(42, 2); WriteLn
  END
END Bench.`,
    'ack-basic': `10 LET N=10.5
20 IF N*4.0=42 THEN PRINT "EM22 42"
30 END`,
    fortran: `      PROGRAM CONSOLE
      INTEGER N
      N = 6 * 7
      WRITE (*, '(A,I2)') 'EM22 ', N
      END
`,
    algol68: `.PR POINT .PR
.BEGIN
  .LOC .INT N := 6 * 7;
  PRINT(("EM22 ", WHOLE(N, 0), NEWLINE))
.END
`
};

const emvmPrograms = {
    c: `#include <stdio.h>
int main(void) {
    unsigned value = 6;
    printf("EMVM %u\\n", value * 7);
    return 0;
}`,
    pascal: `program Bench(output);
var value: integer;
begin
  value := 6;
  writeln('EMVM ', value * 7:2)
end.`,
    modula2: `MODULE Bench;
FROM InOut IMPORT WriteString, WriteInt, WriteLn;
VAR value: INTEGER;
BEGIN
  value := 6;
  WriteString("EMVM "); WriteInt(value * 7, 2); WriteLn
END Bench.`,
    'ack-basic': `10 LET N%=6
20 IF N%*7=42 THEN PRINT "EMVM 42"
30 END`
};

const newline = [' loc 10', ' cal $putchar', ' asp 4'];
const numericExample = (ops, {locals = 0, procedures = []} = {}) => [
    ' mes 2,4,4', ' exp $main', ' exp $putchar', ...procedures,
    ` pro $main,${locals}`, ...ops, ...newline, ' loc 0', ' ret 4', ` end ${locals}`, ''
].join('\n');

const moduleLessons = [
    ['hello', 'Print from an EM44 module', 'Aus einem EM44-Modul ausgeben', [
        ' mes 2,4,4', ' exp $main', ' exp $write', 'greeting', " rom 'Hello, EM44!',10U1",
        ' pro $main,0', ' loc 13', ' lae greeting', ' loc 1', ' cal $write', ' asp 12',
        ' loc 0', ' ret 4', ' end 0', ''
    ].join('\n')],
    ['add', 'Add two values on the EM stack', 'Zwei Werte auf dem EM-Stack addieren', numericExample([
        ' loc 3', ' loc 4', ' adu 4', ' loc 48', ' adu 4', ' cal $putchar', ' asp 4'
    ])],
    ['multiply', 'Multiply two values on the EM stack', 'Zwei Werte auf dem EM-Stack multiplizieren', numericExample([
        ' loc 3', ' loc 3', ' mlu 4', ' loc 48', ' adu 4', ' cal $putchar', ' asp 4'
    ])],
    ['procedure', 'Call an EM44 procedure', 'Eine EM44-Prozedur aufrufen', numericExample([
        ' loc 4', ' cal $double', ' asp 4', ' lfr 4', ' loc 48', ' adu 4', ' cal $putchar', ' asp 4'
    ], {procedures: [' pro $double,0', ' lol 0', ' loc 2', ' mlu 4', ' ret 4', ' end 0']})],
    ['countdown', 'Count down with an EM44 branch', 'Mit einem EM44-Sprung herunterzählen', numericExample([
        ' loc 3', ' stl -4', '1', ' lol -4', ' loc 48', ' adu 4', ' cal $putchar', ' asp 4',
        ' lol -4', ' loc 1', ' sbu 4', ' dup 4', ' stl -4', ' zne *1'
    ], {locals: 4})],
    ...[
        ['subtract', 'Subtract two stack values', 'Zwei Stackwerte subtrahieren', [' loc 9', ' loc 4', ' sbu 4']],
        ['divide', 'Take the integer quotient', 'Den ganzzahligen Quotienten bilden', [' loc 17', ' loc 4', ' dvu 4']],
        ['remainder', 'Find the remainder on the EM stack', 'Den Rest auf dem EM-Stack berechnen', [' loc 17', ' loc 5', ' rmu 4']],
        ['mask', 'Mask the low bits of a value', 'Die unteren Bits eines Werts maskieren', [' loc 13', ' loc 7', ' and 4']],
        ['shift', 'Shift a value left', 'Einen Wert nach links verschieben', [' loc 2', ' loc 2', ' slu 4']],
        ['local', 'Store and reload a local value', 'Einen lokalen Wert speichern und wieder laden',
            [' loc 7', ' stl -4', ' lol -4'], {locals: 4}],
        ['branch', 'Choose a value with an EM44 branch', 'Mit einem EM44-Sprung einen Wert auswählen',
            [' loc 0', ' zeq *1', ' loc 9', ' bra *2', '1', ' loc 6', '2']]
    ].map(([id, en, de, ops, options]) => [id, en, de, numericExample(
        [...ops, ' loc 48', ' adu 4', ' cal $putchar', ' asp 4'], options
    )])
];

const em44Route = ackInAppRoutes('ack-em44')[0];
const moduleExamples = em44Route ? moduleLessons.map(([name, en, de, source]) => {
    const id = `ack-em44-module-${name}`;
    return {id, key: `code:${id}`, title: {en, de}, language: 'ack-em44', kind: 'stage', origin: 'code', source,
        routes: ['ack:em44'], runProfile: `${ackActionPrefix(em44Route, null)}-run`};
}) : [];

const em22Route = ackInAppRoutes('ack-em22')[0];
if (em22Route) {
    const id = 'ack-em22-module-add';
    const source = [
        ' mes 2,2,2', ' exp $main', ' exp $putchar', ' pro $main,0',
        ' loc 3', ' loc 4', ' adu 2', ' loc 48', ' adu 2', ' cal $putchar', ' asp 2',
        ' loc 10', ' cal $putchar', ' asp 2', ' loc 0', ' ret 2', ' end 0', ''
    ].join('\n');
    moduleExamples.push({id, key: `code:${id}`, title: {en: 'Add two values in EM22', de: 'Zwei Werte in EM22 addieren'},
        language: 'ack-em22', kind: 'stage', origin: 'code', source, routes: ['ack:em22'],
        runProfile: `${ackActionPrefix(em22Route, null)}-run`});
}

const frontendExamples = [...Object.keys(ACK_EM_MODELS), 'emvm'].flatMap(platform => {
    const label = platform.toUpperCase();
    const title = {en: `Print 42 in ${label}`, de: `42 in ${label} ausgeben`};
    const programs = platform === 'emvm' ? emvmPrograms : {
        ...Object.fromEntries(Object.entries(emPrograms).map(([lang, program]) => [lang, program.replaceAll('EM22', label)])),
        occam: `output ! ${[...`${label} 42`].map(character => `'${character}'`).join('; ')}; '*n'\n`
    };
    const lessons = [{id: 'console', title, programs},
        ...ackClassicConsoleLessons.filter(lesson => lesson.id !== 'rectangle-area'),
        ...ackRetroConsoleLessons];
    return lessons.flatMap(lesson => Object.entries(lesson.programs).flatMap(([language, source]) => {
        const route = ackInAppRoutes(language).find(candidate => candidate.platform === platform);
        if (!route) return [];
        const id = `${language}-ack-in-app-check-${platform}-${lesson.id}`;
        return [{id, key: `code:${id}`, title: lesson.title, language, kind: 'stage', origin: 'code', source,
            routes: [`ack:${platform}`], runProfile: `${ackActionPrefix(route, null)}-run`}];
    }));
});

export default [...frontendExamples, ...moduleExamples];
