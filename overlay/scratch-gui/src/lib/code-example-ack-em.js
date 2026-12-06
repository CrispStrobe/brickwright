// SPDX-License-Identifier: BSD-3-Clause
import {ackActionPrefix, ackInAppRoutes} from './bw-lang/ack.js';
import {ACK_EM_MODELS} from '../../static/ack-em22/runtime.mjs';
import {crispLibPascalCrcSource} from './code-example-pascal-crc.js';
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

const moduleLessons = word => {
    const model = 'EM' + word + word;
    const newline = [' loc 10', ' cal $putchar', ` asp ${word}`];
    const numericExample = (ops, {locals = 0, procedures = []} = {}) => [
        ` mes 2,${word},${word}`, ' exp $main', ' exp $putchar', ...procedures,
        ` pro $main,${locals}`, ...ops, ...newline, ' loc 0', ` ret ${word}`, ` end ${locals}`, ''
    ].join('\n');

    return [
        ['hello', `Print from an ${model} module`, `Aus einem ${model}-Modul ausgeben`, [
            ` mes 2,${word},${word}`, ' exp $main', ' exp $write', 'greeting', ` rom 'Hello, ${model}!',10U1`,
            ' pro $main,0', ' loc 13', ' lae greeting', ' loc 1', ' cal $write', ` asp ${3 * word}`,
            ' loc 0', ` ret ${word}`, ' end 0', ''
        ].join('\n')],
        ['add', 'Add two values on the EM stack', 'Zwei Werte auf dem EM-Stack addieren', numericExample([
            ' loc 3', ' loc 4', ` adu ${word}`, ' loc 48', ` adu ${word}`, ' cal $putchar', ` asp ${word}`
        ])],
        ['multiply', 'Multiply two values on the EM stack', 'Zwei Werte auf dem EM-Stack multiplizieren', numericExample([
            ' loc 3', ' loc 3', ` mlu ${word}`, ' loc 48', ` adu ${word}`, ' cal $putchar', ` asp ${word}`
        ])],
        ['procedure', `Call an ${model} procedure`, `Eine ${model}-Prozedur aufrufen`, numericExample([
            ' loc 4', ' cal $double', ` asp ${word}`, ` lfr ${word}`, ' loc 48', ` adu ${word}`, ' cal $putchar', ` asp ${word}`
        ], {procedures: [' pro $double,0', ' lol 0', ' loc 2', ` mlu ${word}`, ` ret ${word}`, ' end 0']})],
        ['countdown', `Count down with an ${model} branch`, `Mit einem ${model}-Sprung herunterzählen`, numericExample([
            ' loc 3', ` stl -${word}`, '1', ` lol -${word}`, ' loc 48', ` adu ${word}`, ' cal $putchar', ` asp ${word}`,
            ` lol -${word}`, ' loc 1', ` sbu ${word}`, ` dup ${word}`, ` stl -${word}`, ' zne *1'
        ], {locals: word})],
        ...[
            ['subtract', 'Subtract two stack values', 'Zwei Stackwerte subtrahieren', [' loc 9', ' loc 4', ` sbu ${word}`]],
            ['divide', 'Take the integer quotient', 'Den ganzzahligen Quotienten bilden', [' loc 17', ' loc 4', ` dvu ${word}`]],
            ['remainder', 'Find the remainder on the EM stack', 'Den Rest auf dem EM-Stack berechnen', [' loc 17', ' loc 5', ` rmu ${word}`]],
            ['mask', 'Mask the low bits of a value', 'Die unteren Bits eines Werts maskieren', [' loc 13', ' loc 7', ` and ${word}`]],
            ['shift', 'Shift a value left', 'Einen Wert nach links verschieben', [' loc 2', ' loc 2', ` slu ${word}`]],
            ['local', 'Store and reload a local value', 'Einen lokalen Wert speichern und wieder laden',
                [' loc 7', ` stl -${word}`, ` lol -${word}`], {locals: word}],
            ['branch', `Choose a value with an ${model} branch`, `Mit einem ${model}-Sprung einen Wert auswählen`,
                [' loc 0', ' zeq *1', ' loc 9', ' bra *2', '1', ' loc 6', '2']]
        ].map(([id, en, de, ops, options]) => [id, en, de, numericExample(
            [...ops, ' loc 48', ` adu ${word}`, ' cal $putchar', ` asp ${word}`], options
        )])
    ];
};

const moduleExamples = [['em44', 4], ['em22', 2]].flatMap(([platform, word]) => {
    const language = `ack-${platform}`;
    const route = ackInAppRoutes(language).find(candidate => candidate.platform === platform);
    if (!route) return [];
    return moduleLessons(word).map(([name, en, de, source]) => {
        const id = `${language}-module-${name}`;
        return {id, key: `code:${id}`, title: {en, de}, language, kind: 'stage', origin: 'code', source,
            routes: [`ack:${platform}`], runProfile: `${ackActionPrefix(route, null)}-run`};
    });
});

const cpmKeyboardModule = [
    ' mes 2,2,2', ' exp $main', ' exp $puts', ' exp $getchar', ' exp $putchar', ' ina prompt',
    'prompt', " rom 'Type a letter and press Enter',0", ' pro $main,0', ' lae prompt', ' cal $puts', ' asp 2',
    ' cal $getchar', ' lfr 2', ' loc 1', ' adu 2', ' cal $putchar', ' asp 2',
    ' loc 10', ' cal $putchar', ' asp 2', ' loc 0', ' ret 2', ' end 0', ''
].join('\n');

for (const route of ackInAppRoutes('ack-em22').filter(candidate => candidate.bootDevice)) {
    const machine = {cpm: 'CP/M', pc86: 'PC/XT', msdos86: 'DOS'}[route.platform];
    const titleSuffix = route.platform === 'pc86' ? 'on the PC/XT' : `on ${machine}`;
    const lessons = moduleLessons(2);
    if (route.platform === 'cpm') {
        lessons.push(['keyboard', 'Read a letter and print the next one', 'Einen Buchstaben lesen und den nächsten ausgeben',
            cpmKeyboardModule]);
    }
    for (const [name, en, de, source] of lessons) {
        const id = `ack-em22-${route.platform}-${name}`;
        moduleExamples.push({id, key: `code:${id}`, title: {en: `${en} ${titleSuffix}`, de: `${de} (${machine})`},
            language: 'ack-em22', kind: 'stage', origin: 'code', source, routes: [`ack:${route.platform}`],
            runProfile: `${ackActionPrefix(route, null)}-run`});
    }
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

const pascalEm44 = ackInAppRoutes('pascal').find(route => route.platform === 'em44');
if (pascalEm44) {
    const id = 'pascal-crisplib-crc16-em44';
    frontendExamples.push({
        id, key: `code:${id}`, title: {en: 'CRC-16 checksum (CrispLib)', de: 'CRC-16-Prüfsumme (CrispLib)'},
        language: 'pascal', kind: 'stage', origin: 'code', source: crispLibPascalCrcSource,
        routes: ['ack:em44'], runProfile: `${ackActionPrefix(pascalEm44, null)}-run`, pascalProvider: 'standalone-pascal'
    });
}

export default [...frontendExamples, ...moduleExamples];
