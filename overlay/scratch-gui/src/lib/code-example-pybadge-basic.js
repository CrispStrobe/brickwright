// SPDX-License-Identifier: BSD-3-Clause
import {PYBADGE_BASIC_RUN_ACTION, PYBADGE_TFT_RUN_ACTION} from './bw-debug/pybadge-compile.js';

const lesson = (id, en, de, source, runProfile = PYBADGE_BASIC_RUN_ACTION) => ({
    id: `basic-pybadge-${id}`, title: {en, de}, source: source.trim() + '\n',
    language: 'basic', machine: 'pybadge', profile: 'source:pybadge',
    runProfile,
    ...(runProfile === PYBADGE_TFT_RUN_ACTION && {kind: 'simulator', collection: 'PyBadge TFT'})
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
    lesson('tft-frame', 'Frame the four edges of the TFT', 'Die vier TFT-Ränder einrahmen', `
MODE 1
GCOL 0,1
MOVE 0,0
DRAW 1279,0
DRAW 1279,1023
DRAW 0,1023
DRAW 0,0
PRINT "FRAME READY"
END
`, PYBADGE_TFT_RUN_ACTION),
    lesson('tft-crosshair', 'Draw a crosshair on the TFT', 'Ein Fadenkreuz auf dem TFT zeichnen', `
MODE 1
GCOL 0,3
MOVE 100,512
DRAW 1179,512
MOVE 640,100
DRAW 640,923
GCOL 0,2
RECTANGLE FILL 610,482,60,60
END
`, PYBADGE_TFT_RUN_ACTION),
    lesson('tft-checkerboard', 'Draw a two-colour checkerboard', 'Ein zweifarbiges Schachbrett zeichnen', `
MODE 1
FOR Row%=0 TO 3
  FOR Col%=0 TO 5
    GCOL 0,1+(Row%+Col%) MOD 2
    RECTANGLE FILL 160+Col%*160,192+Row%*160,150,150
  NEXT Col%
NEXT Row%
END
`, PYBADGE_TFT_RUN_ACTION),
    lesson('tft-bars', 'Plot three readings as TFT bars', 'Drei Messwerte als TFT-Balken zeichnen', `
MODE 1
DIM Height%(2)
Height%(0)=200
Height%(1)=420
Height%(2)=650
GCOL 0,3
MOVE 100,120
DRAW 1180,120
FOR I%=0 TO 2
  GCOL 0,1+I% MOD 2
  RECTANGLE FILL 200+I%*320,130,220,Height%(I%)
NEXT I%
END
`, PYBADGE_TFT_RUN_ACTION),
    lesson('tft-stairs', 'Draw a staircase on the TFT', 'Eine Treppe auf dem TFT zeichnen', `
MODE 1
GCOL 0,2
MOVE 120,120
FOR I%=1 TO 5
  DRAW 120+I%*200,120+(I%-1)*140
  DRAW 120+I%*200,120+I%*140
NEXT I%
END
`, PYBADGE_TFT_RUN_ACTION),
    lesson('tft-target', 'Draw three nested target frames', 'Drei ineinanderliegende Zielrahmen zeichnen', `
MODE 1
FOR I%=0 TO 2
  Low%=100+I%*120
  HighX%=1279-Low%
  HighY%=1023-Low%
  GCOL 0,I%+1
  MOVE Low%,Low%
  DRAW HighX%,Low%
  DRAW HighX%,HighY%
  DRAW Low%,HighY%
  DRAW Low%,Low%
NEXT I%
END
`, PYBADGE_TFT_RUN_ACTION),
    lesson('tft-diagonals', 'Join opposite TFT corners', 'Gegenüberliegende TFT-Ecken verbinden', `
MODE 1
GCOL 0,1
MOVE 0,0
DRAW 1279,1023
GCOL 0,2
MOVE 0,1023
DRAW 1279,0
END
`, PYBADGE_TFT_RUN_ACTION),
    lesson('tft-pixel-grid', 'Plot a grid of individual TFT pixels', 'Ein Raster einzelner TFT-Pixel zeichnen', `
MODE 1
FOR Row%=0 TO 5
  FOR Col%=0 TO 7
    GCOL 0,1+(Row%+Col%) MOD 2
    PLOT 69,80+Col%*160,80+Row%*160
  NEXT Col%
NEXT Row%
END
`, PYBADGE_TFT_RUN_ACTION),
    lesson('tft-progress', 'Animate a TFT progress bar', 'Einen TFT-Fortschrittsbalken animieren', `
MODE 1
GCOL 0,3
MOVE 100,400
DRAW 1180,400
DRAW 1180,600
DRAW 100,600
DRAW 100,400
GCOL 0,2
FOR I%=0 TO 7
  RECTANGLE FILL 140+I%*125,430,105,140
  PROCdelay(150)
NEXT I%
END
`, PYBADGE_TFT_RUN_ACTION),
    lesson('tft-bounce', 'Bounce a square between two marks', 'Ein Quadrat zwischen zwei Marken bewegen', `
MODE 1
GCOL 0,3
MOVE 140,280
DRAW 140,740
MOVE 1140,280
DRAW 1140,740
X%=180
Direction%=1
FOR Frame%=0 TO 20
  GCOL 0,1
  RECTANGLE FILL X%,470,120,100
  PROCdelay(90)
  GCOL 0,0
  RECTANGLE FILL X%,470,120,100
  X%=X%+Direction%*80
  IF X%=980 OR X%=180 THEN Direction%=-Direction%
NEXT Frame%
GCOL 0,1
RECTANGLE FILL X%,470,120,100
END
`, PYBADGE_TFT_RUN_ACTION),
    lesson('tft-button', 'Switch the TFT indicator with D5', 'Die TFT-Anzeige mit D5 umschalten', `
MODE 1
PROCpinMode(5,"input-pullup")
PRINT "Hold D5 to change the indicator."
Previous%=-1
FOR I%=1 TO 60
  Pressed%=1-FNdigitalRead(5)
  IF Pressed%<>Previous% THEN
    GCOL 0,1+Pressed%
    RECTANGLE FILL 390,312,500,400
    Previous%=Pressed%
  ENDIF
  PROCdelay(100)
NEXT I%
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
