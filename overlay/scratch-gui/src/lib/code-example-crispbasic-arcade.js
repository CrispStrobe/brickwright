// SPDX-License-Identifier: BSD-3-Clause

export default [
    {
        id: 'arcade-tile-brush',
        title: {en: 'Paint with a tile brush', de: 'Mit einem Kachelpinsel malen'},
        basic: `REM Move with the D-pad. A paints, B erases all, Q quits.
DIM T%(19,14)
X%=10:Y%=7
VDU 19,3,16,255,255,0
VDU 19,7,16,255,255,255
REPEAT
  CLG
  GCOL 0,3
  FOR I%=0 TO 19
    FOR J%=0 TO 14
      IF T%(I%,J%) THEN RECTANGLE FILL 16*I%+2,16*J%+2,10,10
    NEXT
  NEXT
  GCOL 0,7
  RECTANGLE 16*X%,16*Y%,14,14
  K%=GET
  IF K%=32 THEN T%(X%,Y%)=1
  IF K%=122 THEN PROCerase
  IF K%=136 THEN X%=(X%+19) MOD 20
  IF K%=137 THEN X%=(X%+1) MOD 20
  IF K%=138 THEN Y%=(Y%+14) MOD 15
  IF K%=139 THEN Y%=(Y%+1) MOD 15
UNTIL K%=81 OR K%=113
END
DEF PROCerase
FOR I%=0 TO 19
  FOR J%=0 TO 14
    T%(I%,J%)=0
  NEXT
NEXT
ENDPROC`
    },
    {
        id: 'arcade-bounce-step',
        title: {en: 'Step a bouncing ball', de: 'Einen springenden Ball schrittweise bewegen'},
        basic: `REM A advances the ball. B reverses its direction. Q quits.
X%=76:Y%=56:DX%=8:DY%=4
REPEAT
  CLG
  GCOL 0,2
  RECTANGLE FILL 2*X%,2*Y%,8,8
  K%=GET
  IF K%=32 THEN X%=X%+DX%:Y%=Y%+DY%
  IF K%=32 AND (X%<8 OR X%>144) THEN DX%=-DX%
  IF K%=32 AND (Y%<8 OR Y%>104) THEN DY%=-DY%
  IF K%=122 THEN DX%=-DX%:DY%=-DY%
UNTIL K%=81 OR K%=113`
    },
    {
        id: 'arcade-signal-meter',
        title: {en: 'Tune a signal meter', de: 'Einen Signalpegel einstellen'},
        basic: `REM Left and right change the signal. A boosts it, B resets, Q quits.
L%=5
REPEAT
  CLG
  FOR I%=1 TO 12
    GCOL 0,1
    IF I%<=L% THEN GCOL 0,2
    RECTANGLE FILL 18+24*(I%-1),42,16,6+10*I%
  NEXT
  K%=GET
  IF K%=136 AND L%>0 THEN L%=L%-1
  IF K%=137 AND L%<12 THEN L%=L%+1
  IF K%=32 THEN L%=12
  IF K%=122 THEN L%=5
UNTIL K%=81 OR K%=113`
    },
    {
        id: 'arcade-chart',
        title: {en: 'Build a three-column chart', de: 'Ein Diagramm mit drei Balken erstellen'},
        basic: `REM Left and right select a column. A adds, B subtracts, Q quits.
DIM H%(2)
H%(0)=3:H%(1)=5:H%(2)=7:S%=0
REPEAT
  CLG
  FOR I%=0 TO 2
    GCOL 0,2
    IF I%=S% THEN GCOL 0,3
    RECTANGLE FILL 28+90*I%,28,48,16*H%(I%)
  NEXT
  K%=GET
  IF K%=136 THEN S%=(S%+2) MOD 3
  IF K%=137 THEN S%=(S%+1) MOD 3
  IF K%=32 AND H%(S%)<12 THEN H%(S%)=H%(S%)+1
  IF K%=122 AND H%(S%)>1 THEN H%(S%)=H%(S%)-1
UNTIL K%=81 OR K%=113`
    },
    {
        id: 'arcade-crosshair',
        title: {en: 'Aim a crosshair', de: 'Ein Fadenkreuz ausrichten'},
        basic: `REM Aim with the D-pad. A changes the size, B centers, Q quits.
X%=80:Y%=60:R%=12
REPEAT
  CLG
  GCOL 0,3
  MOVE 2*X%-R%,2*Y%
  DRAW 2*X%+R%,2*Y%
  MOVE 2*X%,2*Y%-R%
  DRAW 2*X%,2*Y%+R%
  K%=GET
  IF K%=136 AND X%>16 THEN X%=X%-4
  IF K%=137 AND X%<144 THEN X%=X%+4
  IF K%=138 AND Y%>16 THEN Y%=Y%-4
  IF K%=139 AND Y%<104 THEN Y%=Y%+4
  IF K%=32 THEN R%=36-R%
  IF K%=122 THEN X%=80:Y%=60
UNTIL K%=81 OR K%=113`
    },
    {
        id: 'arcade-rectangle',
        title: {en: 'Measure a rectangle', de: 'Ein Rechteck ausmessen'},
        basic: `REM Arrows change width and height. A swaps them, B resets, Q quits.
W%=48:H%=24
REPEAT
  CLG
  GCOL 0,5
  RECTANGLE FILL 20,26,W%,H%
  PRINT TAB(1,1);"Area: ";W%*H% DIV 4
  K%=GET
  IF K%=136 AND W%>16 THEN W%=W%-8
  IF K%=137 AND W%<144 THEN W%=W%+8
  IF K%=138 AND H%>16 THEN H%=H%-8
  IF K%=139 AND H%<144 THEN H%=H%+8
  IF K%=32 THEN A%=W%:W%=H%:H%=A%
  IF K%=122 THEN W%=48:H%=24
UNTIL K%=81 OR K%=113`
    },
    {
        id: 'arcade-two-lights',
        title: {en: 'Switch a two-light signal', de: 'Eine Ampel mit zwei Lichtern schalten'},
        basic: `REM A changes the active light. B alerts with both lights. Q quits.
M%=0
REPEAT
  CLG
  GCOL 0,1
  IF M%<>1 THEN RECTANGLE FILL 64,72,48,96
  GCOL 0,2
  IF M%<>0 THEN RECTANGLE FILL 208,72,48,96
  K%=GET
  IF K%=32 THEN M%=(M%+1) MOD 2
  IF K%=122 THEN M%=2
UNTIL K%=81 OR K%=113`
    },
    {
        id: 'arcade-temperature-strip',
        title: {en: 'Inspect a temperature strip', de: 'Einen Temperaturstreifen untersuchen'},
        basic: `REM Left and right move along samples. A switches units, B resets, Q quits.
S%=0:F%=0
REPEAT
  CLG
  FOR I%=0 TO 9
    GCOL 0,1+I% DIV 2
    RECTANGLE FILL 12+30*I%,72,26,44
  NEXT
  GCOL 0,7
  RECTANGLE FILL 12+30*S%,56,26,8
  T%=12+2*S%
  IF F%=0 THEN PRINT TAB(1,1);T%;" C"
  IF F%=1 THEN PRINT TAB(1,1);32+T%*9 DIV 5;" F"
  K%=GET
  IF K%=136 THEN S%=(S%+9) MOD 10
  IF K%=137 THEN S%=(S%+1) MOD 10
  IF K%=32 THEN F%=1-F%
  IF K%=122 THEN S%=0
UNTIL K%=81 OR K%=113`
    },
    {
        id: 'arcade-brightness',
        title: {en: 'Adjust a grayscale patch', de: 'Ein Graufeld heller und dunkler stellen'},
        basic: `REM Left and right change brightness. A maximizes it, B resets, Q quits.
L%=128
REPEAT
  CLG
  VDU 19,1,16,L%,L%,L%
  GCOL 0,1
  RECTANGLE FILL 56,60,208,112
  K%=GET
  IF K%=136 AND L%>16 THEN L%=L%-16
  IF K%=137 AND L%<240 THEN L%=L%+16
  IF K%=32 THEN L%=240
  IF K%=122 THEN L%=128
UNTIL K%=81 OR K%=113`
    },
    {
        id: 'arcade-checkerboard',
        title: {en: 'Walk across a checkerboard', de: 'Über ein Schachbrett laufen'},
        basic: `REM Arrows move between squares. A changes the marker, B resets, Q quits.
X%=0:Y%=0:C%=1
REPEAT
  CLG
  FOR I%=0 TO 7
    FOR J%=0 TO 5
      GCOL 0,4+(I%+J%) MOD 2
      RECTANGLE FILL 40*I%,40*J%,38,38
    NEXT
  NEXT
  GCOL 0,C%
  RECTANGLE FILL 40*X%+14,40*Y%+14,10,10
  K%=GET
  IF K%=136 THEN X%=(X%+7) MOD 8
  IF K%=137 THEN X%=(X%+1) MOD 8
  IF K%=138 THEN Y%=(Y%+5) MOD 6
  IF K%=139 THEN Y%=(Y%+1) MOD 6
  IF K%=32 THEN C%=3-C%
  IF K%=122 THEN X%=0:Y%=0
UNTIL K%=81 OR K%=113`
    },
    {
        id: 'arcade-spacing',
        title: {en: 'Change the spacing of a pattern', de: 'Den Abstand eines Musters verändern'},
        basic: `REM Left and right adjust spacing. A changes orientation, B resets, Q quits.
S%=12:V%=0
REPEAT
  CLG
  GCOL 0,6
  FOR I%=20 TO 220 STEP S%
    IF V%=0 THEN RECTANGLE FILL 30,I%,260,4
    IF V%=1 THEN RECTANGLE FILL I%+40,20,4,200
  NEXT
  K%=GET
  IF K%=136 AND S%>8 THEN S%=S%-2
  IF K%=137 AND S%<30 THEN S%=S%+2
  IF K%=32 THEN V%=1-V%
  IF K%=122 THEN S%=12:V%=0
UNTIL K%=81 OR K%=113`
    }
];
