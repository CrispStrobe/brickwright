// SPDX-License-Identifier: BSD-3-Clause
import {ackActionPrefix, ackAvailableRoutes, ackInAppRoutes, ackUsesPackagedCompiler} from './bw-lang/ack.js';
import codeExampleStage from './code-example-stage.js';
import codeExampleZ80C from './code-example-z80-c.js';

const retroFrontendLessons = [{
    id: 'retro-console-greeting',
    title: {en: 'Greet the console', de: 'Die Konsole begrüßen'},
    programs: {
        fortran: `      PROGRAM HELLO
      WRITE (*, '(A)') 'HELLO'
      END`,
        occam: "output ! 'H'; 'E'; 'L'; 'L'; 'O'; '*n'",
        algol68: `.PR POINT .PR
.BEGIN PRINT(("HELLO", NEWLINE)) .END`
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
    output ! '*n'`,
        algol68: `.PR POINT .PR
.BEGIN
  .LOC .REAL X := 1.0, Y := 2.0, Z := 3.0;
  .LOC .REAL TOTAL := X * X + Y * Y + Z * Z;
  PRINT((WHOLE(.ENTIER TOTAL, 0), NEWLINE))
.END`
    }
}];

const fortran = (variables, ...body) => ['      PROGRAM LESSON', `      INTEGER ${variables}`,
    ...body, '      END'].join('\n');
const occam = (variables, body) => `#include <dec.ocm>

${variables ? `var ${variables}:\n` : ''}${body}`;

const extraRetroLessons = [
    ['rectangle', 'Compute a rectangle area', 'Eine Rechtecksfläche berechnen',
        fortran('W, H', '      W = 6', '      H = 7', "      WRITE (*, '(I2)') W * H"),
        occam('w, h', `seq
    w := 6
    h := 7
    decout(output, w * h, 0)
    output ! '*n'`)],
    ['count-up', 'Count from one to five', 'Von eins bis fünf zählen',
        fortran('I', '      DO 10 I = 1, 5', "      WRITE (*, '(I2)') I", '   10 CONTINUE'),
        occam('', `seq i = [1 for 5]
    seq
        decout(output, i, 0)
        output ! '*n'`)],
    ['count-down', 'Count down and announce the start', 'Herunterzählen und den Start ankündigen',
        fortran('I', '      DO 10 I = 5, 1, -1', "      WRITE (*, '(I2)') I", '   10 CONTINUE',
            "      WRITE (*, '(A)') 'Go!'"),
        occam('', `seq
    seq i = [1 for 5]
        seq
            decout(output, 6 - i, 0)
            output ! '*n'
    output ! 'G'; 'o'; '!'; '*n'`)],
    ['branch', 'Choose a response to a score', 'Eine Antwort auf einen Punktestand auswählen',
        fortran('SCORE', '      SCORE = 7', '      IF (SCORE .LT. 5) GOTO 10',
            "      WRITE (*, '(A)') 'YES'", '      GOTO 20', "   10 WRITE (*, '(A)') 'NO'", '   20 CONTINUE'),
        occam('score', `seq
    score := 7
    if
        score >= 5
            output ! 'Y'; 'E'; 'S'; '*n'
        score < 5
            output ! 'N'; 'O'; '*n'`)],
    ['sum', 'Add the first five numbers', 'Die ersten fünf Zahlen addieren',
        fortran('I, TOTAL', '      TOTAL = 0', '      DO 10 I = 1, 5', '   10 TOTAL = TOTAL + I',
            "      WRITE (*, '(I2)') TOTAL"),
        occam('total', `seq
    total := 0
    seq i = [1 for 5]
        total := total + i
    decout(output, total, 0)
    output ! '*n'`)],
    ['squares-table', 'Print a table of squares', 'Eine Tabelle mit Quadratzahlen ausgeben',
        fortran('I', '      DO 10 I = 1, 5', "      WRITE (*, '(I2)') I * I", '   10 CONTINUE'),
        occam('', `seq i = [1 for 5]
    seq
        decout(output, i * i, 0)
        output ! '*n'`)],
    ['coordinates', 'Generate pairs with nested loops', 'Paare mit verschachtelten Schleifen erzeugen',
        fortran('X, Y', '      DO 20 X = 1, 2', '      DO 10 Y = 1, 3',
            "      WRITE (*, '(I2)') 10 * X + Y", '   10 CONTINUE', '   20 CONTINUE'),
        occam('', `seq x = [1 for 2]
    seq y = [1 for 3]
        seq
            decout(output, 10 * x + y, 0)
            output ! '*n'`)],
    ['powers', 'Double a number repeatedly', 'Eine Zahl mehrfach verdoppeln',
        fortran('I, V', '      V = 1', '      DO 10 I = 1, 6', "      WRITE (*, '(I2)') V",
            '   10 V = V * 2'),
        occam('number', `seq
    number := 1
    seq i = [1 for 6]
        seq
            decout(output, number, 0)
            output ! '*n'
            number := number * 2`)],
    ['swap', 'Swap two stored numbers', 'Zwei gespeicherte Zahlen vertauschen',
        fortran('A, B, TMP', '      A = 14', '      B = 25', '      TMP = A', '      A = B', '      B = TMP',
            "      WRITE (*, '(I2)') A", "      WRITE (*, '(I2)') B"),
        occam('a, b, spare', `seq
    a := 14
    b := 25
    spare := a
    a := b
    b := spare
    decout(output, a, 0)
    output ! '*n'
    decout(output, b, 0)
    output ! '*n'`)],
    ['minutes', 'Split seconds into minutes and seconds', 'Sekunden in Minuten und Sekunden aufteilen',
        fortran('SECONDS', '      SECONDS = 754', "      WRITE (*, '(I2)') SECONDS / 60",
            "      WRITE (*, '(I2)') MOD(SECONDS, 60)"),
        occam('seconds, minutes', `seq
    seconds := 754
    minutes := 0
    while seconds >= 60
        seq
            seconds := seconds - 60
            minutes := minutes + 1
    decout(output, minutes, 0)
    output ! '*n'
    decout(output, seconds, 0)
    output ! '*n'`)]
];

const pascal = (body, variables = '', procedure = '') => `program ConsoleLesson(output);
${variables ? `var ${variables};` : ''}
${procedure ? procedure + '\n' : ''}begin
  ${body}
end.`;
const modula2 = (body, variables = '', procedure = '') => `MODULE ConsoleLesson;
FROM InOut IMPORT WriteString, WriteInt, WriteLn;
${variables ? `VAR ${variables};` : ''}
${procedure ? procedure + '\n' : ''}BEGIN
  ${body}
END ConsoleLesson.`;
// An explicit % suffix keeps ACK BASIC arithmetic in the portable integer runtime.
const basic = (...lines) => lines.map((line, index) => `${10 * (index + 1)} ${line}`).join('\n');
const printM2 = expression => `WriteInt(${expression}, 1); WriteLn`;

const sharedCpmLessons = codeExampleStage.filter(example =>
    example.language === 'c' && !example.machine && example.runProfile === 'bw-ack-in-app-cpm-run');

const consoleLessons = [
    ['greeting', {
        pascal: pascal("writeln('Hello, Brickwright!')"),
        modula2: modula2('WriteString("Hello, Brickwright!"); WriteLn'),
        'ack-basic': basic('PRINT "Hello, Brickwright!"', 'END')
    }],
    ['rectangle-area', {
        pascal: pascal('w := 6; h := 7; writeln(w * h:1)', 'w, h: integer'),
        modula2: modula2(`w := 6; h := 7; ${printM2('w * h')}`, 'w, h: INTEGER'),
        'ack-basic': basic('LET W% = 6', 'LET H% = 7', 'PRINT W% * H%', 'END')
    }],
    ['count-up', {
        pascal: pascal('for i := 1 to 5 do writeln(i:1)', 'i: integer'),
        modula2: modula2(`FOR i := 1 TO 5 DO ${printM2('i')} END`, 'i: INTEGER'),
        'ack-basic': basic('FOR I% = 1 TO 5', 'PRINT I%', 'NEXT I%', 'END')
    }],
    ['count-down', {
        pascal: pascal("for i := 5 downto 1 do writeln(i:1); writeln('Go!')", 'i: integer'),
        modula2: modula2(`i := 5;
  WHILE i > 0 DO ${printM2('i')}; DEC(i) END;
  WriteString("Go!"); WriteLn`, 'i: INTEGER'),
        'ack-basic': basic('FOR I% = 1 TO 5', 'PRINT 6 - I%', 'NEXT I%', 'PRINT "Go!"', 'END')
    }],
    ['choose-message', {
        pascal: pascal("score := 7; if score >= 5 then writeln('Level complete') else writeln('Try again')", 'score: integer'),
        modula2: modula2(`score := 7;
  IF score >= 5 THEN WriteString("Level complete") ELSE WriteString("Try again") END;
  WriteLn`, 'score: INTEGER'),
        'ack-basic': basic('LET S% = 7', 'IF S% < 5 THEN 50', 'PRINT "Level complete"', 'GOTO 60', 'PRINT "Try again"', 'END')
    }],
    ['sum', {
        pascal: pascal('total := 0; for i := 1 to 5 do total := total + i; writeln(total:1)', 'i, total: integer'),
        modula2: modula2(`total := 0; FOR i := 1 TO 5 DO INC(total, i) END; ${printM2('total')}`, 'i, total: INTEGER'),
        'ack-basic': basic('LET S% = 0', 'FOR I% = 1 TO 5', 'LET S% = S% + I%', 'NEXT I%', 'PRINT S%', 'END')
    }],
    ['squares', {
        pascal: pascal('for i := 1 to 5 do writeln(i * i:1)', 'i: integer'),
        modula2: modula2(`FOR i := 1 TO 5 DO ${printM2('i * i')} END`, 'i: INTEGER'),
        'ack-basic': basic('FOR I% = 1 TO 5', 'PRINT I% * I%', 'NEXT I%', 'END')
    }],
    ['coordinates', {
        pascal: pascal('for x := 1 to 2 do for y := 1 to 3 do writeln(10 * x + y:1)', 'x, y: integer'),
        modula2: modula2(`FOR x := 1 TO 2 DO
    FOR y := 1 TO 3 DO ${printM2('10 * x + y')} END
  END`, 'x, y: INTEGER'),
        'ack-basic': basic('FOR X% = 1 TO 2', 'FOR Y% = 1 TO 3', 'PRINT 10 * X% + Y%', 'NEXT Y%', 'NEXT X%', 'END')
    }],
    ['powers-of-two', {
        pascal: pascal('value := 1; for i := 1 to 6 do begin writeln(value:1); value := value * 2 end', 'i, value: integer'),
        modula2: modula2(`value := 1;
  FOR i := 1 TO 6 DO ${printM2('value')}; value := value * 2 END`, 'i, value: INTEGER'),
        'ack-basic': basic('LET V% = 1', 'FOR I% = 1 TO 6', 'PRINT V%', 'LET V% = V% * 2', 'NEXT I%', 'END')
    }],
    ['swap', {
        pascal: pascal(`a := 14; b := 25;
  spare := a; a := b; b := spare;
  writeln(a:1); writeln(b:1)`, 'a, b, spare: integer'),
        modula2: modula2(`a := 14; b := 25;
  spare := a; a := b; b := spare;
  ${printM2('a')}; ${printM2('b')}`, 'a, b, spare: INTEGER'),
        'ack-basic': basic('LET A% = 14', 'LET B% = 25', 'LET T% = A%', 'LET A% = B%', 'LET B% = T%', 'PRINT A%', 'PRINT B%', 'END')
    }],
    ['minutes-and-seconds', {
        c: `#include <stdio.h>

int main(void) {
    int seconds = 754;
    printf("%d\\n", seconds / 60);
    printf("%d\\n", seconds % 60);
    return 0;
}`,
        pascal: pascal('seconds := 754; writeln(seconds div 60:1); writeln(seconds mod 60:1)', 'seconds: integer'),
        modula2: modula2(`seconds := 754; ${printM2('seconds DIV 60')}; ${printM2('seconds MOD 60')}`, 'seconds: INTEGER'),
        'ack-basic': basic('LET T% = 754', 'LET M% = 0', 'IF T% < 60 THEN 70', 'LET T% = T% - 60',
            'LET M% = M% + 1', 'GOTO 30', 'PRINT M%', 'PRINT T%', 'END')
    }, 'Split seconds into minutes and seconds', 'Sekunden in Minuten und Sekunden aufteilen'],
    ['cube-function', {
        c: `#include <stdio.h>

static int cube(int side) {
    return side * side * side;
}

int main(void) {
    printf("%d\\n", cube(4));
    return 0;
}`,
        pascal: pascal('writeln(cube(4):1)', '', 'function cube(side: integer): integer;\nbegin cube := side * side * side end;'),
        modula2: modula2(printM2('Cube(4)'), '', 'PROCEDURE Cube(side: INTEGER): INTEGER;\nBEGIN RETURN side * side * side END Cube;'),
        'ack-basic': basic('LET S% = 4', 'GOSUB 50', 'PRINT V%', 'END', 'LET V% = S% * S% * S%', 'RETURN')
    }, 'Calculate a cube with a subroutine', 'Mit einem Unterprogramm eine Kubikzahl berechnen']
];

const routedExamples = (id, title, language, source, allowedPlatforms, machine = null) =>
    (machine ? ackAvailableRoutes(language, machine) : ackInAppRoutes(language))
    .filter(route => allowedPlatforms.includes(route.platform) && ackUsesPackagedCompiler(route))
    .flatMap(route => (machine ? [machine] : route.device ? [null, route.device] : [null]).map(machine => ({
        id: `${language}-ack-${machine || 'in-app'}-${route.platform}-${id}`,
        title, language, machine, source: source.trimEnd() + '\n', kind: machine ? 'simulator' : 'stage',
        routes: [`ack:${route.platform}`], runProfile: `${ackActionPrefix(route, machine)}-run`
    })));

export const ackClassicConsoleLessons = consoleLessons.map(([id, programs, en, de]) => {
    const existingC = sharedCpmLessons.find(example => example.id === `c-${id}`);
    return {id, title: existingC?.title || {en, de}, programs: existingC ? {...programs, c: existingC.source} : programs};
});

const printAlgolInt = expression => `PRINT((WHOLE(${expression}, 0), NEWLINE))`;
const algol68 = (...body) => ['.PR POINT .PR', '.BEGIN', ...body.map(line => `  ${line}`), '.END'].join('\n');
const algolConsoleLessons = {
    rectangle: algol68('.LOC .INT w := 6, h := 7;', printAlgolInt('w * h')),
    'count-up': algol68(`.FOR i .TO 5 .DO ${printAlgolInt('i')} .OD`),
    'count-down': algol68(`.FOR i .FROM 5 .BY -1 .TO 1 .DO ${printAlgolInt('i')} .OD;`,
        'PRINT(("Go!", NEWLINE))'),
    branch: algol68('.LOC .INT score := 7;', '.IF score >= 5 .THEN PRINT(("YES", NEWLINE))',
        '.ELSE PRINT(("NO", NEWLINE)) .FI'),
    sum: algol68('.LOC .INT total := 0;', '.FOR i .TO 5 .DO total := total + i .OD;', printAlgolInt('total')),
    'squares-table': algol68(`.FOR i .TO 5 .DO ${printAlgolInt('i * i')} .OD`),
    coordinates: algol68('.FOR x .TO 2 .DO', `  .FOR y .TO 3 .DO ${printAlgolInt('10 * x + y')} .OD`, '.OD'),
    powers: algol68('.LOC .INT number := 1;',
        `.FOR i .TO 6 .DO ${printAlgolInt('number')}; number := number * 2 .OD`),
    swap: algol68('.LOC .INT a := 14, b := 25, spare;', 'spare := a; a := b; b := spare;',
        `${printAlgolInt('a')}; ${printAlgolInt('b')}`),
    minutes: algol68('.LOC .INT seconds := 754, minutes := 0;',
        '.WHILE seconds >= 60 .DO seconds := seconds - 60; minutes := minutes + 1 .OD;',
        `${printAlgolInt('minutes')}; ${printAlgolInt('seconds')}`)
};

export const ackRetroConsoleLessons = [retroFrontendLessons[1],
    ...extraRetroLessons.map(([id, en, de, fortranSource, occamSource]) => ({
        id: `retro-console-${id}`, title: {en, de},
        programs: {fortran: fortranSource, occam: occamSource, algol68: algolConsoleLessons[id]}
    }))];

const classicExamples = consoleLessons.flatMap(([id, programs, en, de]) => {
    const existingC = sharedCpmLessons.find(example => example.id === `c-${id}`);
    const title = existingC?.title || {en, de};
    const variants = Object.entries(programs).flatMap(([language, source]) =>
        routedExamples(id, title, language, source, ['cpm', 'msdos86']));
    if (existingC) variants.push(...routedExamples(id, title, 'c', existingC.source, ['msdos86']));
    return variants;
});

export default [
    ...retroFrontendLessons.flatMap(({id, title, programs}) => Object.entries(programs).flatMap(([language, source]) =>
        routedExamples(id, title, language, source, ['cpm', 'msdos86', 'linux68k']))),
    ...[retroFrontendLessons[0], ...ackRetroConsoleLessons].flatMap(({id, title, programs}) =>
        ['fortran', 'occam'].flatMap(language => routedExamples(id, title, language, programs[language], ['msdos386']))),
    ...classicExamples,
    ...ackClassicConsoleLessons.flatMap(({id, title, programs}) => ['c', 'pascal'].flatMap(language =>
        routedExamples(id, title, language, programs[language], ['eater65c02'], 'eater6502'))),
    ...codeExampleZ80C.filter(example => example.routes.includes('ack:z80bench')).flatMap(example =>
        routedExamples(example.id, example.title, 'c', example.source, ['z80bench']).filter(variant => !variant.machine)),
    ...ackClassicConsoleLessons.flatMap(({id, title, programs}) => Object.entries(programs)
        .flatMap(([language, source]) => routedExamples(id, title, language, source, ['z80native']))),
    ...ackClassicConsoleLessons.flatMap(({id, title, programs}) => Object.entries(programs)
        .filter(([language]) => language !== 'c')
        .flatMap(([language, source]) => routedExamples(id, title, language, source, ['z80bench']))),
    ...ackClassicConsoleLessons.flatMap(({id, title, programs}) => Object.entries(programs).flatMap(([language, source]) =>
        routedExamples(id, title, language, source, ['linux68k', 'linux68000', 'pc86', 'msdos386']))),
    ...ackRetroConsoleLessons.slice(1).flatMap(({id, title, programs}) => Object.entries(programs).flatMap(([language, source]) =>
        routedExamples(id, title, language, source, ['linux68k']))),
    ...extraRetroLessons.flatMap(([id, en, de, fortranSource, occamSource]) => [
        ...routedExamples(`retro-console-${id}`, {en, de}, 'fortran', fortranSource, ['cpm', 'msdos86']),
        ...routedExamples(`retro-console-${id}`, {en, de}, 'occam', occamSource, ['cpm', 'msdos86'])
    ])
];
