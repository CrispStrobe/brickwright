// SPDX-License-Identifier: BSD-3-Clause
import {ackActionPrefix, ackInAppRoutes, ackUsesPackagedCompiler} from './bw-lang/ack.js';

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

export default retroFrontendLessons.flatMap(({id, title, programs}) => Object.entries(programs)
    .flatMap(([language, source]) => ackInAppRoutes(language)
        .filter(route => ['cpm', 'msdos86', 'linux68k'].includes(route.platform) && ackUsesPackagedCompiler(route))
        .flatMap(route => (route.device ? [null, route.device] : [null]).map(machine => ({
            id: `${language}-ack-${machine || 'in-app'}-${route.platform}-${id}`,
            title, language, machine, source: source + '\n', kind: machine ? 'simulator' : 'stage',
            routes: [`ack:${route.platform}`], routeLabel: route.label, runProfile: `${ackActionPrefix(route, machine)}-run`
        })))));
