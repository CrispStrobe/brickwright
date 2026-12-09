// SPDX-License-Identifier: BSD-3-Clause

const lesson = (id, en, de, basic, variants = {}) => ({id, title: {en, de}, basic, ...variants});

export const extraBasicConsoleLessons = [
    lesson('reading-average', 'Average three measurements', 'Drei Messwerte mitteln', `A = 18
B = 24
C = 30
M = 0
FOR I = 3 TO A + B + C STEP 3
    M = M + 1
NEXT I
PRINT M`, {basicWithoutStep: `A = 18
B = 24
C = 30
S = A + B + C
PRINT S / 3`}),
    lesson('account-balance', 'Keep a running balance', 'Einen laufenden Kontostand berechnen', `B = 40
FOR D = 1 TO 4
    B = B - D
    PRINT B
NEXT D`)
];

export const basicEmLessons = model => [
    lesson('compact-greeting', 'Print from compact BASIC', 'Aus kompaktem BASIC ausgeben', `10 PRINT "HELLO, ${model}"\n20 END`),
    lesson('array-total', 'Add two values from a static array', 'Zwei Werte aus einem statischen Feld addieren', `10 DIM A%(2)
20 A%(0)=17:A%(1)=25
30 PRINT ;A%(0)+A%(1)
40 END`),
    lesson('signed-division', 'Compare signed quotient and remainder', 'Vorzeichen bei Quotient und Rest vergleichen', `10 A%=-7:B%=2
20 PRINT ;A% DIV B%;",";A% MOD B%
30 END`),
    lesson('loop-total', 'Sum an integer sequence', 'Eine Ganzzahlfolge summieren', `10 S%=0
20 FOR I%=1 TO 5:S%=S%+I%:NEXT I%
30 PRINT ;S%
40 END`),
    lesson('subroutine', 'Call a numbered BASIC subroutine', 'Ein nummeriertes BASIC-Unterprogramm aufrufen', `10 N%=20
20 GOSUB 100
30 PRINT ;N%
40 END
100 N%=N%+22
110 RETURN`),
    ...(['EM22', 'PC/XT', 'DOS'].includes(model) ? [lesson('word-boundary', 'Calculate across a 16-bit boundary', 'Über eine 16-Bit-Grenze rechnen',
        '10 A%=65535\n20 PRINT ;A%+1;",";~(A%+1)\n30 END')] : [])
];

export const basicCompactLessons = model => [
    ...basicEmLessons(model),
    lesson('threshold', 'Choose an alarm state', 'Einen Alarmzustand wählen',
        '10 T%=28\n20 IF T% >= 25 THEN PRINT "WARM" ELSE PRINT "COOL"\n30 END'),
    lesson('counter-step', 'Count down in steps of two', 'In Zweierschritten herunterzählen',
        '10 FOR N%=8 TO 2 STEP -2\n20 PRINT ;N%\n30 NEXT N%\n40 END'),
    lesson('double-to-limit', 'Double a value until it reaches a limit', 'Einen Wert bis zur Grenze verdoppeln',
        '10 N%=3\n20 WHILE N% < 30\n30 N%=N%*2\n40 ENDWHILE\n50 PRINT ;N%\n60 END'),
    lesson('repeat-until', 'Repeat until a target is reached', 'Bis zum Erreichen eines Ziels wiederholen',
        '10 S%=0\n20 REPEAT\n30 S%=S%+7\n40 UNTIL S% >= 30\n50 PRINT ;S%\n60 END'),
    lesson('flag-mask', 'Read an individual status bit', 'Ein einzelnes Statusbit lesen',
        '10 STATUS%=13\n20 PRINT ;(STATUS% AND 4)\n30 PRINT ;(STATUS% AND 2)\n40 END'),
    lesson('fibonacci', 'Print six Fibonacci numbers', 'Sechs Fibonacci-Zahlen ausgeben',
        `10 A%=0:B%=1
20 FOR I%=1 TO 6
30 PRINT ;A%
40 N%=A%+B%:A%=B%:B%=N%
50 NEXT I%
60 END`),
    lesson('large-integer', 'Keep a total above the 16-bit range', 'Eine Summe oberhalb von 16 Bit berechnen',
        '10 A%=48000\n20 PRINT ;A%+32000\n30 END')
];

export const basicSdlLessons = [
    lesson('draw-colour-fan', 'Draw a fan with SDL', 'Einen Fächer mit SDL zeichnen', `MODE 1
FOR N%=0 TO 420 STEP 35
    GCOL 0,1+(N% DIV 35) MOD 3
    MOVE 290,210
    DRAW 80+N%,340
NEXT N%`),
    lesson('draw-axes', 'Mark the axes of a graph', 'Die Achsen eines Diagramms markieren', `MODE 1
GCOL 0,3
MOVE 120,100
DRAW 1120,100
MOVE 120,100
DRAW 120,900
FOR X%=220 TO 1120 STEP 100
    MOVE X%,85
    DRAW X%,115
NEXT X%
FOR Y%=200 TO 900 STEP 100
    MOVE 105,Y%
    DRAW 135,Y%
NEXT Y%`),
    lesson('draw-checkerboard', 'Draw a checkerboard', 'Ein Schachbrett zeichnen', `MODE 1
FOR R%=0 TO 7
    FOR C%=0 TO 7
        GCOL 0,1+(R%+C%) MOD 2
        X%=300+80*C%
        Y%=180+80*R%
        FOR I%=0 TO 76 STEP 4
            MOVE X%,Y%+I%
            DRAW X%+76,Y%+I%
        NEXT I%
    NEXT C%
NEXT R%`),
    lesson('draw-nested-frames', 'Draw nested colour frames', 'Verschachtelte Farbrahmen zeichnen', `MODE 1
FOR N%=0 TO 7
    GCOL 0,1+N% MOD 3
    X%=160+50*N%
    Y%=120+45*N%
    MOVE X%,Y%
    DRAW 1276-X%,Y%
    DRAW 1276-X%,1020-Y%
    DRAW X%,1020-Y%
    DRAW X%,Y%
NEXT N%`),
    lesson('draw-column-chart', 'Plot four readings as columns', 'Vier Messwerte als Säulen zeichnen', `MODE 1
MOVE 120,140
DRAW 1160,140
FOR C%=1 TO 4
    READ V%
    GCOL 0,1+C% MOD 3
    X%=100+200*C%
    FOR I%=0 TO 100 STEP 4
        MOVE X%+I%,144
        DRAW X%+I%,144+V%*30
    NEXT I%
NEXT C%
DATA 8,14,10,19`),
    lesson('draw-triangle-tessellation', 'Repeat a triangle across the screen', 'Ein Dreieck auf dem Bildschirm wiederholen', `MODE 1
FOR N%=0 TO 7
    GCOL 0,1+N% MOD 3
    X%=40+150*N%
    MOVE X%,340
    DRAW X%+75,620
    DRAW X%+150,340
    DRAW X%,340
NEXT N%`),
    lesson('draw-staircase', 'Draw a staircase one step at a time', 'Eine Treppe Stufe für Stufe zeichnen', `MODE 1
GCOL 0,2
MOVE 100,160
FOR N%=0 TO 8
    X%=200+N%*100
    Y%=160+N%*70
    DRAW X%,Y%
    DRAW X%,Y%+70
NEXT N%`),
    lesson('draw-wave', 'Plot a sine wave', 'Eine Sinuskurve zeichnen', `MODE 1
GCOL 0,3
MOVE 80,500
DRAW 1200,500
GCOL 0,1
MOVE 80,500
FOR X%=84 TO 1200 STEP 4
    DRAW X%,500+INT(250*SIN((X%-80)/80))
NEXT X%`),
    lesson('draw-mountain', 'Draw a mountain skyline from data', 'Ein Bergpanorama aus Daten zeichnen', `MODE 1
GCOL 0,2
MOVE 40,180
FOR X%=180 TO 1160 STEP 140
    READ HEIGHT%
    DRAW X%,HEIGHT%
NEXT X%
DRAW 1240,180
DATA 390,320,810,470,610,340,520,250`),
    lesson('draw-orbit', 'Plot points around an ellipse', 'Punkte um eine Ellipse zeichnen', `MODE 1
FOR N%=0 TO 35
    ANGLE=N%*PI/18
    X%=640+INT(440*COS(ANGLE))
    Y%=510+INT(300*SIN(ANGLE))
    GCOL 0,1+N% MOD 3
    MOVE X%-10,Y%-10
    DRAW X%+10,Y%+10
    MOVE X%-10,Y%+10
    DRAW X%+10,Y%-10
NEXT N%`),
    lesson('draw-crosshair', 'Mark selected grid intersections', 'Ausgewählte Gitterkreuzungen markieren', `MODE 1
FOR X%=160 TO 1120 STEP 160
    GCOL 0,1
    MOVE X%,160
    DRAW X%,880
NEXT X%
FOR Y%=160 TO 880 STEP 120
    GCOL 0,2
    MOVE 160,Y%
    DRAW 1120,Y%
NEXT Y%
GCOL 0,3
FOR N%=1 TO 6
    X%=160*N%
    Y%=160+120*(N%-1)
    MOVE X%-16,Y%-16
    DRAW X%+16,Y%+16
    MOVE X%-16,Y%+16
    DRAW X%+16,Y%-16
NEXT N%`),
    lesson('draw-compass', 'Draw a compass rose with procedures', 'Eine Windrose mit Prozeduren zeichnen', `MODE 1
FOR N%=0 TO 7
    ANGLE=N%*PI/4
    R%=200+120*(1-N% MOD 2)
    PROCneedle(ANGLE,R%)
NEXT N%
END
DEF PROCneedle(ANGLE,R%)
    GCOL 0,3
    MOVE 640,510
    DRAW 640+INT(R%*COS(ANGLE)),510+INT(R%*SIN(ANGLE))
ENDPROC`)
];
