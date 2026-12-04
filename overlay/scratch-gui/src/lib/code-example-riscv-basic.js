// SPDX-License-Identifier: BSD-3-Clause
import {CRISPBASIC_RISCV_PROFILE} from './crispbasic-compiler.js';

const lesson = (id, en, de, source) => ({
    id: `basic-riscv32-${id}`, title: {en, de}, source: `${source.trim()}\n`,
    language: 'basic', machine: 'riscv32', profile: CRISPBASIC_RISCV_PROFILE, kind: 'simulator'
});

export default [
    lesson('banner', 'Send a RISC-V console banner', 'Eine Meldung auf der RISC-V-Konsole ausgeben', `
PRINT "RISCV BASIC READY"
END
`),
    lesson('countdown', 'Count down on the RISC-V console', 'Auf der RISC-V-Konsole herunterzählen', `
FOR I% = 5 TO 1 STEP -1
    PRINT I%
NEXT I%
PRINT "GO!"
END
`),
    lesson('sum', 'Add the squares of five numbers', 'Die Quadrate von fünf Zahlen addieren', `
ACC% = 0
FOR N% = 1 TO 5
    ACC% = ACC% + N% * N%
NEXT N%
PRINT ;"SUM="; ACC%
END
`),
    lesson('threshold', 'Classify three measurements', 'Drei Messwerte einordnen', `
FOR LEVEL% = 2 TO 6 STEP 2
    IF LEVEL% >= 4 THEN PRINT "OK" ELSE PRINT "LOW"
NEXT LEVEL%
END
`),
    lesson('identifier', 'Split a RISC-V console tag', 'Eine RISC-V-Konsolenkennung zerlegen', `
TAG$ = "RV32-042"
PRINT LEFT$(TAG$, 4)
PRINT RIGHT$(TAG$, 3)
END
`),
    lesson('procedure', 'Use a procedure to label console output', 'Konsolenausgaben mit einer Prozedur beschriften', `
PROClabel("START", 1)
PROClabel("FINISH", 2)
END

DEF PROClabel(TEXT$, NUMBER%)
    PRINT ;TEXT$; "="; NUMBER%
ENDPROC
`),
    lesson('function', 'Convert a temperature with a function', 'Eine Temperatur mit einer Funktion umrechnen', `
PRINT ;"FAHRENHEIT="; FNfahrenheit(20)
END

DEF FNfahrenheit(C%) = C% * 9 DIV 5 + 32
`),
    lesson('minimum', 'Find the smallest reading in an array', 'Den kleinsten Messwert in einem Feld finden', `
DIM SAMPLE%(2)
SAMPLE%(0) = 8
SAMPLE%(1) = 2
SAMPLE%(2) = 5
LOWEST% = SAMPLE%(0)
FOR I% = 1 TO 2
    IF SAMPLE%(I%) < LOWEST% THEN LOWEST% = SAMPLE%(I%)
NEXT I%
PRINT ;"MIN="; LOWEST%
END
`),
    lesson('data', 'Read a table of weights', 'Eine Tabelle mit Gewichten lesen', `
DATA 10,20,30
ACC% = 0
FOR I% = 1 TO 3
    READ WEIGHT%
    ACC% = ACC% + WEIGHT%
NEXT I%
PRINT ;"AVERAGE="; ACC% DIV 3
END
`),
    lesson('clock', 'Measure simulated time on RISC-V', 'Simulierte Zeit auf RISC-V messen', `
REM The console uses a logical clock. DELAY advances it without a wall-clock wait.
START% = FNmillis
PROCdelay(125)
PROCdelay(375)
PRINT ;"SIMULATED MS="; FNmillis - START%
END
`),
    lesson('diagonal', 'Find the length of a diagonal', 'Die Länge einer Diagonale berechnen', `
W% = 3
H% = 4
PRINT ;"DIAGONAL="; SQR(W% * W% + H% * H%)
END
`),
    lesson('checkerboard', 'Print a text checkerboard', 'Ein Schachbrettmuster als Text ausgeben', `
FOR ROW% = 0 TO 2
    FOR COLUMN% = 0 TO 3
        IF (ROW% + COLUMN%) MOD 2 = 0 THEN PRINT "#"; ELSE PRINT ".";
    NEXT COLUMN%
    PRINT
NEXT ROW%
END
`)
];
