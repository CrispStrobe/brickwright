// SPDX-License-Identifier: BSD-3-Clause
import {ACK_EM_MODELS} from '../../static/ack-em22/runtime.mjs';
import {PDP11_DEVICE} from './bw-lang/ack-pdp11.js';
import {ACK_8052_DEVICE} from './bw-lang/ack-8052.js';
import {ackActionPrefix, ackAvailableRoutes, ackInAppRoutes, ackUsesPackagedCompiler} from './bw-lang/ack.js';

// Every listed target has run both lessons on its Brickwright CPU or guest adapter.
const qualifiedPlatforms = new Set(['cpm', 'msdos86', 'z80bench', 'linux68k', 'msdos386', 'pc86', 'stc12', 'stc15']);

const lessons = [
    {
        id: 'check-a-measurement',
        title: {en: 'Check a measurement', de: 'Einen Messwert prüfen'},
        programs: {
            pascal: `program Measure(output);
var reading: integer;
begin
  reading := 18;
  if reading < 20 then
    writeln('Below limit')
  else
    writeln('Limit reached')
end.`,
            modula2: `MODULE Measure;
FROM InOut IMPORT WriteString, WriteLn;
VAR reading: INTEGER;
BEGIN
  reading := 18;
  IF reading < 20 THEN
    WriteString('Below limit');
  ELSE
    WriteString('Limit reached');
  END;
  WriteLn;
END Measure.`,
            'ack-basic': `10 R% = 18
20 IF R% >= 20 THEN 50
30 PRINT "Below limit"
40 GO TO 60
50 PRINT "Limit reached"
60 END`
        }
    },
    {
        id: 'sum-the-squares',
        title: {en: 'Sum the squares', de: 'Quadratzahlen addieren'},
        programs: {
            pascal: `program SumSquares(output);
var n, total: integer;
begin
  total := 0;
  for n := 1 to 5 do
    total := total + n * n;
  writeln('Sum of squares: ', total:1)
end.`,
            modula2: `MODULE SumSquares;
FROM InOut IMPORT WriteString, WriteInt, WriteLn;
VAR n, total: INTEGER;
BEGIN
  total := 0;
  FOR n := 1 TO 5 DO
    total := total + n * n;
  END;
  WriteString('Sum of squares: ');
  WriteInt(total, 1);
  WriteLn;
END SumSquares.`,
            'ack-basic': `10 S% = 0
20 O% = 1 : L% = 5
30 FOR N% = O% TO L% STEP O%
40 S% = S% + N% * N%
50 NEXT N%
60 PRINT "Sum of squares: "; S%
70 END`
        },
        // The current STC15 ACK BASIC runtime takes a bad serial path for the
        // FOR and numeric PRINT version. This still computes and checks the
        // result using the board's qualified integer and text operations.
        overrides: {
            stc15: {'ack-basic': `10 S% = 0
20 N% = 1
30 S% = S% + N% * N%
40 N% = N% + 1
50 IF N% <= 5 THEN 30
60 IF S% <> 55 THEN 90
70 PRINT "Sum of squares: 55"
80 END
90 PRINT "Unexpected total"
100 END`}
        }
    }
];

const example = (lesson, language, route, machine) => ({
    id: `${language}-ack-${machine || 'in-app'}-${route.platform}-${lesson.id}`,
    title: lesson.title, language, machine,
    source: (lesson.overrides?.[route.platform]?.[language] || lesson.programs[language]) + '\n',
    kind: machine ? 'simulator' : 'stage',
    runProfile: `${ackActionPrefix(route, machine)}-run`,
    routeLabel: route.label,
    routes: [`ack:${route.platform}`]
});

const shared = lessons.flatMap(lesson => Object.keys(lesson.programs).flatMap(language =>
    ackInAppRoutes(language).filter(route => qualifiedPlatforms.has(route.platform) && ackUsesPackagedCompiler(route))
        .flatMap(route => [
            example(lesson, language, route, null),
            ...(route.device ? [example(lesson, language, route, route.device)] : [])
        ])
));

const retroFrontendLessons = [{
    id: 'retro-console-greeting',
    title: {en: 'Greet the console', de: 'Die Konsole begrüßen'},
    programs: {
        fortran: `      PROGRAM HELLO
      WRITE (*, '(A)') 'HELLO'
      END`,
        occam: "output ! 'H'; 'E'; 'L'; 'L'; 'O'; '*n'"
    }
}, {
    id: 'retro-console-calculation',
    title: {en: 'Add three squares', de: 'Drei Quadratzahlen addieren'},
    programs: {
        fortran: `      PROGRAM SQUARES
      INTEGER I, TOTAL
      TOTAL = 0
      DO 10 I = 1, 3
   10 TOTAL = TOTAL + I * I
      WRITE (*, '(I2)') TOTAL
      END`,
        occam: `#include <dec.ocm>

chan squares:
var total, term:

seq
    total := 0
    par
        seq i = [1 for 3]
            squares ! i * i
        seq i = [1 for 3]
            seq
                squares ? term
                total := total + term
    decout(output, total, 0)
    output ! '*n'`
    }
}];

const retroFrontendExamples = retroFrontendLessons.flatMap(lesson => Object.keys(lesson.programs).flatMap(language =>
    ackInAppRoutes(language).filter(route => ['cpm', 'msdos86'].includes(route.platform) && ackUsesPackagedCompiler(route))
        .flatMap(route => [example(lesson, language, route, null), example(lesson, language, route, route.device)])
));

const generic8052 = {
    id: 'check-8052-uart',
    title: {en: 'Send 42 over the 8052 UART', de: '42 über den 8052-UART senden'},
    programs: {
        c: `#include <stdio.h>
int main(void) {
    int value = 6;
    if (value * 7 == 42) puts("8052 UART 42");
    return 0;
}`,
        pascal: `program Bench(output);
var value: integer;
begin
  value := 6;
  if value * 7 = 42 then writeln('8052 UART 42')
end.`,
        modula2: `MODULE Bench;
FROM InOut IMPORT WriteString, WriteLn;
VAR value: INTEGER;
BEGIN
  value := 6;
  IF value * 7 = 42 THEN WriteString('8052 UART 42'); WriteLn END
END Bench.`,
        'ack-basic': `10 LET N%=6
20 IF N%*7=42 THEN PRINT "8052 UART 42"
30 END`
    }
};

const pdp11 = {
    id: 'check-v7-console',
    title: {en: 'Print 42 on UNIX V7', de: '42 unter UNIX V7 ausgeben'},
    programs: {
        c: `#include <stdio.h>
int main(void) {
    unsigned value = 6;
    printf("UNIX V7 %u\\n", value * 7);
    return 0;
}`,
        pascal: `program Bench(output);
var value: integer;
begin
  value := 6;
  writeln('UNIX V7 ', value * 7:2)
end.`,
        modula2: `MODULE Bench;
FROM InOut IMPORT WriteString, WriteInt, WriteLn;
VAR value: INTEGER;
BEGIN
  value := 6;
  WriteString("UNIX V7 "); WriteInt(value * 7, 2); WriteLn
END Bench.`,
        'ack-basic': `10 LET N%=6
20 IF N%*7=42 THEN PRINT "UNIX V7 42"
30 END`
    }
};

const emvm = {
    id: 'check-emvm-console',
    title: {en: 'Print 42 in EMVM', de: '42 in EMVM ausgeben'},
    programs: {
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
    }
};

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

const inAppLessons = [[emvm, 'emvm'], ...Object.keys(ACK_EM_MODELS).map(platform => {
    const label = platform.toUpperCase();
    return [{
        id: `check-${platform}-console`,
        title: {en: `Print 42 in ${label}`, de: `42 in ${label} ausgeben`},
        programs: {
            ...Object.fromEntries(Object.entries(emPrograms).map(([lang, program]) => [lang,
                program.replaceAll('EM22', label)])),
            occam: `output ! ${[...`${label} 42`].map(character => `'${character}'`).join('; ')}; '*n'\n`
        }
    }, platform];
})];
const inAppExamples = inAppLessons.flatMap(([lesson, platform]) => Object.keys(lesson.programs).flatMap(language =>
    ackInAppRoutes(language).filter(route => route.platform === platform && ackUsesPackagedCompiler(route))
        .map(route => example(lesson, language, route, null))));
const machineLessons = [[generic8052, ACK_8052_DEVICE], [pdp11, PDP11_DEVICE]];
export default [...shared, ...retroFrontendExamples, ...inAppExamples, ...machineLessons.flatMap(([lesson, machine]) => Object.keys(lesson.programs).flatMap(language =>
    ackAvailableRoutes(language, machine).filter(ackUsesPackagedCompiler)
        .map(route => example(lesson, language, route, machine))))];
