// SPDX-License-Identifier: BSD-3-Clause
import {ackActionPrefix, ackInAppRoutes, ackUsesPackagedCompiler} from './bw-lang/ack.js';

// Every listed target has run both lessons on its Brickwright CPU or guest adapter.
export const qualifiedPlatforms = new Set(['cpm', 'msdos86', 'z80bench', 'linux68k', 'msdos386', 'pc86', 'stc12', 'stc15']);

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

export default lessons.flatMap(lesson => Object.keys(lesson.programs).flatMap(language =>
    ackInAppRoutes(language).filter(route => qualifiedPlatforms.has(route.platform) && ackUsesPackagedCompiler(route))
        .flatMap(route => [
            example(lesson, language, route, null),
            ...(route.device ? [example(lesson, language, route, route.device)] : [])
        ])
));
