// SPDX-License-Identifier: BSD-3-Clause
import {microbitTftRunAvailable, microbitTftWiredRunAvailable, MICROBIT_TFT_WIRED_RUN_ACTION, MICROBIT_BASIC_RUN_ACTION, MICROBIT_BASIC_SOURCE_PROFILE, MICROBIT_TFT_RUN_ACTION} from './bw-debug/microbit-basic-firmware.js';

const lesson = (id, en, de, source) => ({
    id: `basic-microbit-v2-matrix-${id}`, title: {en, de}, source: source.trim() + '\n',
    language: 'basic', machine: 'microbit', profile: MICROBIT_BASIC_SOURCE_PROFILE, kind: 'simulator',
    runProfile: MICROBIT_BASIC_RUN_ACTION, collection: 'micro:bit LED matrix'
});

export default [{
    id: 'basic-microbit-v2-matrix-scan',
    title: {en: 'Scan the 5 × 5 LED matrix', de: 'Die 5 × 5 LED-Matrix ablaufen'},
    description: {en: 'Follow a dot across all 25 LEDs. Hold A to reverse or B to dim the dot.',
        de: 'Verfolge einen Punkt über alle 25 LEDs. Halte A zum Umkehren oder B zum Dimmen.'},
    language: 'basic', machine: 'microbit', profile: MICROBIT_BASIC_SOURCE_PROFILE, kind: 'simulator',
    runProfile: MICROBIT_BASIC_RUN_ACTION, collection: 'micro:bit LED matrix',
    source: `PROCpinMode(5,"input-pullup")
PROCpinMode(11,"input-pullup")
PRINT "Hold A to reverse or B to dim the dot."
Cell=0
REPEAT
  Level=15
  IF FNdigitalRead(11)=0 THEN Level=5
  PROCmatrixPlot(Cell MOD 5, Cell DIV 5, Level)
  PROCdelay(150)
  PROCmatrixClear
  Direction=1
  IF FNdigitalRead(5)=0 THEN Direction=-1
  Cell=(Cell+Direction+25) MOD 25
UNTIL FALSE
`
}, {
    id: 'basic-microbit-v2-matrix-serial',
    title: {en: 'Choose an LED from the serial console', de: 'Eine LED über die serielle Konsole wählen'},
    description: {en: 'Enter 0 to 24 in Controller to move the lit dot.',
        de: 'Gib im Controller 0 bis 24 ein, um den leuchtenden Punkt zu bewegen.'},
    language: 'basic', machine: 'microbit', profile: MICROBIT_BASIC_SOURCE_PROFILE, kind: 'simulator',
    runProfile: MICROBIT_BASIC_RUN_ACTION, collection: 'micro:bit LED matrix',
    source: `PROCmatrixPlot(4,4,15)
INPUT "Enter an LED number (0 to 24) " Cell
IF Cell<0 OR Cell>24 THEN PRINT "Choose 0 to 24.":END
PROCmatrixClear
PROCmatrixPlot(Cell MOD 5, Cell DIV 5,15)
PRINT "LED=";Cell
END
`
},
    lesson('cross', 'Draw an X on the LED matrix', 'Ein X auf der LED-Matrix zeichnen', `
FOR I=0 TO 4
  PROCmatrixPlot(I,I,15)
  PROCmatrixPlot(4-I,I,15)
NEXT I
END
`),
    lesson('frame', 'Light the border of the LED matrix', 'Den Rand der LED-Matrix beleuchten', `
FOR I=0 TO 4
  PROCmatrixPlot(I,0,15)
  PROCmatrixPlot(I,4,15)
  PROCmatrixPlot(0,I,15)
  PROCmatrixPlot(4,I,15)
NEXT I
END
`),
    lesson('checkerboard', 'Alternate bright and dim matrix pixels', 'Helle und dunkle Matrixpunkte abwechseln', `
FOR Y=0 TO 4
  FOR X=0 TO 4
    PROCmatrixPlot(X,Y,4+11*((X+Y) MOD 2))
  NEXT X
NEXT Y
END
`),
    lesson('columns', 'Sweep a column across the matrix', 'Eine leuchtende Spalte über die Matrix bewegen', `
FOR X=0 TO 4
  PROCmatrixClear
  FOR Y=0 TO 4
    PROCmatrixPlot(X,Y,15)
  NEXT Y
  PROCdelay(220)
NEXT X
END
`),
    lesson('bars', 'Display five readings as LED bars', 'Fünf Messwerte als LED-Balken anzeigen', `
DIM Reading(4)
Reading(0)=3
Reading(1)=1
Reading(2)=4
Reading(3)=2
Reading(4)=5
FOR X=0 TO 4
  FOR Level=1 TO Reading(X)
    PROCmatrixPlot(X,5-Level,15)
  NEXT Level
NEXT X
END
`),
    lesson('diamond', 'Draw a diamond around the centre LED', 'Eine Raute um die mittlere LED zeichnen', `
FOR X=0 TO 4
  FOR Y=0 TO 4
    IF ABS(X-2)+ABS(Y-2)=2 THEN PROCmatrixPlot(X,Y,12)
  NEXT Y
NEXT X
PROCmatrixPlot(2,2,5)
END
`),
    lesson('fade', 'Fade the centre LED up and down', 'Die mittlere LED heller und dunkler dimmen', `
FOR Level=0 TO 15
  PROCmatrixPlot(2,2,Level)
  PROCdelay(55)
NEXT Level
FOR Level=15 TO 0 STEP -1
  PROCmatrixPlot(2,2,Level)
  PROCdelay(55)
NEXT Level
END
`),
    lesson('countdown', 'Count down with a shrinking LED row', 'Mit einer schrumpfenden LED-Reihe herunterzählen', `
FOR Count=5 TO 1 STEP -1
  PROCmatrixClear
  FOR X=0 TO Count-1
    PROCmatrixPlot(X,2,15)
  NEXT X
  PROCdelay(350)
NEXT Count
PROCmatrixClear
END
`),
    lesson('buttons', 'Show which micro:bit button is held', 'Die gedrückte micro:bit-Taste anzeigen', `
PROCpinMode(5,"input-pullup")
PROCpinMode(11,"input-pullup")
PRINT "Hold A, B, or both."
FOR I=1 TO 80
  PROCmatrixPlot(0,2,15*(1-FNdigitalRead(5)))
  PROCmatrixPlot(4,2,15*(1-FNdigitalRead(11)))
  PROCdelay(75)
NEXT I
PROCmatrixClear
END
`),
    lesson('bounce', 'Bounce an LED dot along the middle row', 'Einen Lichtpunkt auf der mittleren Reihe hin und her bewegen', `
X=0
Direction=1
FOR Frame=0 TO 12
  PROCmatrixClear
  PROCmatrixPlot(X,2,15)
  PROCdelay(140)
  IF X=4 THEN Direction=-1
  IF X=0 THEN Direction=1
  X=X+Direction
NEXT Frame
END
`)
];

const drawOnMicrobitTft = `MODE 1
PROCmatrixPlot(4,4,15)
GCOL 0,1
MOVE 0,0
DRAW 1279,0
GCOL 0,2
RECTANGLE FILL 100,400,200,100
PRINT "TFT READY"
`;

export const microbitTftLessons = microbitTftRunAvailable('microbit') ? [{
    id: 'basic-microbit-v2-external-tft',
    title: {en: 'Draw two colours on the external micro:bit TFT', de: 'Zwei Farben auf dem externen micro:bit-TFT zeichnen'},
    description: {en: 'Draw on the SPI screen, type a number in Controller, then press the onboard A and B buttons.',
        de: 'Zeichne auf dem SPI-Display, gib im Controller eine Zahl ein und drücke dann die Tasten A und B.'},
    language: 'basic', machine: 'microbit', profile: MICROBIT_BASIC_SOURCE_PROFILE,
    kind: 'simulator', runProfile: MICROBIT_TFT_RUN_ACTION,
    source: `${drawOnMicrobitTft}INPUT "NUMBER? " N
PRINT ;"RESULT=";N+1
PROCpinMode(5,"input-pullup")
PROCpinMode(11,"input-pullup")
PRINT "PRESS A"
REPEAT
  PROCdelay(20)
UNTIL FNdigitalRead(5)=0
PROCmatrixPlot(0,0,15)
PRINT "PRESS B"
REPEAT
  PROCdelay(20)
UNTIL FNdigitalRead(11)=0
PROCmatrixPlot(4,0,15)
PRINT "B PRESSED"
END
`
}] : [];

export const microbitTftWiredLessons = microbitTftWiredRunAvailable('microbit') ? [{
    id: 'basic-microbit-v2-wired-tft',
    title: {en: 'Draw two colours on a wired micro:bit TFT', de: 'Zwei Farben auf einem verdrahteten micro:bit-TFT zeichnen'},
    description: {en: 'Run the firmware, then disconnect the SPI clock and run again to see what the wire carries.',
        de: 'Starte die Firmware und unterbrich danach die SPI-Taktleitung, um ihre Funktion zu sehen.'},
    language: 'basic', machine: 'microbit', profile: MICROBIT_BASIC_SOURCE_PROFILE,
    kind: 'circuit', runProfile: MICROBIT_TFT_WIRED_RUN_ACTION, circuitPath: 'microbit-tft-wired.json',
    source: `${drawOnMicrobitTft}END
`
}] : [];
