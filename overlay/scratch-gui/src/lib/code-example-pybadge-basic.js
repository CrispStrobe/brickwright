// SPDX-License-Identifier: BSD-3-Clause
import {PYBADGE_BASIC_RUN_ACTION, PYBADGE_TFT_RUN_ACTION} from './bw-debug/pybadge-compile.js';

const lesson = (id, en, de, source, runProfile = PYBADGE_BASIC_RUN_ACTION) => ({
    id: `basic-pybadge-${id}`, title: {en, de}, source: source.trim() + '\n',
    language: 'basic', machine: 'pybadge', profile: 'source:pybadge',
    runProfile
});

export default [
    lesson('usb-greeting', 'Send a greeting over USB serial', 'Eine Begrüßung über USB-Serial senden', `
PRINT "HELLO, PYBADGE!"
END
`),
    lesson('countdown', 'Count down over USB serial', 'Über USB-Serial herunterzählen', `
FOR I% = 5 TO 1 STEP -1
    PRINT I%
    PROCdelay(200)
NEXT I%
PRINT "GO!"
END
`),
    lesson('multiplication', 'Print a multiplication table', 'Eine Multiplikationstabelle ausgeben', `
FOR I% = 1 TO 10
    PRINT ;I%; " x 7 = "; I% * 7
NEXT I%
END
`),
    lesson('average', 'Average four stored readings', 'Vier gespeicherte Messwerte mitteln', `
DIM SAMPLES%(3)
SAMPLES%(0) = 21
SAMPLES%(1) = 19
SAMPLES%(2) = 22
SAMPLES%(3) = 24
ACC% = 0
FOR I% = 0 TO 3
    ACC% = ACC% + SAMPLES%(I%)
NEXT I%
PRINT ;"Mean: "; ACC% / 4
END
`),
    lesson('serial-fields', 'Split a device identifier', 'Eine Gerätekennung aufteilen', `
ID$ = "PYB-042-A"
PRINT LEFT$(ID$, 3)
PRINT MID$(ID$, 5, 3)
PRINT RIGHT$(ID$, 1)
END
`),
    lesson('threshold', 'Classify sample voltages', 'Beispielspannungen einordnen', `
FOR MV% = 2800 TO 3400 STEP 200
    PRINT ;MV%; " mV ";
    IF MV% < 3200 THEN PRINT "LOW" ELSE PRINT "OK"
NEXT MV%
END
`),
    lesson('led', 'Pulse a digital LED', 'Eine Digital-LED kurz einschalten', `
REM Wire an LED and series resistor from D13 to GND.
PROCpinMode(13, "output")
PROCdigitalWrite(13, 1)
PROCdelay(250)
PROCdigitalWrite(13, 0)
PRINT "Done"
END
`),
    lesson('gated-led', 'Control an LED with a button', 'Eine LED per Taste steuern', `
REM Wire a button from D5 to GND and an LED with a resistor from D13 to GND.
PROCpinMode(5, "input-pullup")
PROCpinMode(13, "output")
FOR SAMPLE% = 1 TO 40
    PROCdigitalWrite(13, 1 - FNdigitalRead(5))
    PROCdelay(50)
NEXT SAMPLE%
PROCdigitalWrite(13, 0)
END
`),
    lesson('elapsed', 'Time a 250 ms interval', 'Ein 250-ms-Intervall messen', `
START% = FNmillis
PROCdelay(250)
PRINT ;"Elapsed ms: "; FNmillis - START%
END
`),
    lesson('read-output', 'Read a digital output back', 'Einen Digitalausgang zurücklesen', `
PROCpinMode(13, "output")
PROCdigitalWrite(13, 1)
PRINT ;"High: "; FNdigitalRead(13)
PROCdigitalToggle(13)
PRINT ;"Low: "; FNdigitalRead(13)
END
`),
    lesson('alternating', 'Alternate two digital outputs', 'Zwei Digitalausgänge abwechseln', `
REM Wire LEDs with series resistors on D5 and D13.
PROCpinMode(5, "output")
PROCpinMode(13, "output")
FOR I% = 0 TO 5
    LEVEL% = I% MOD 2
    PROCdigitalWrite(5, LEVEL%)
    PROCdigitalWrite(13, 1 - LEVEL%)
    PROCdelay(150)
NEXT I%
PROCdigitalWrite(5, 0)
PROCdigitalWrite(13, 0)
END
`),
    lesson('tft-line-rectangle', 'Draw a line and rectangle on the PyBadge TFT', 'Eine Linie und ein Rechteck auf dem PyBadge-TFT zeichnen', `
MODE 1
GCOL 0,1
MOVE 0,0
DRAW 1279,0
GCOL 0,2
RECTANGLE FILL 100,400,200,100
PRINT "TFT READY"
END
`, PYBADGE_TFT_RUN_ACTION),
    lesson('bar', 'Draw a text bar chart over USB serial', 'Ein Textbalkendiagramm über USB-Serial ausgeben', `
FOR ROW% = 1 TO 4
    FOR COLUMN% = 1 TO ROW% * 2
        PRINT "#";
    NEXT COLUMN%
    PRINT
NEXT ROW%
END
`)
];
