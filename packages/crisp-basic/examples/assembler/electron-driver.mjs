// SPDX-License-Identifier: BSD-3-Clause
// Generate the first district's four-bit exit table ONCE for the listing.
// BASIC checks coordinates at run time. The CPU needs just its cell number.
const street = (x, y) => x >= 0 && x <= 18 && y >= 0 && y <= 12 && (x % 6 === 0 || y % 4 === 0);
const exits = Array.from({length: 13}, (_, y) => Array.from({length: 19}, (_, x) => {
    const bits = street(x, y) ? Number(street(x + 1, y)) + 2 * street(x, y + 1) +
        4 * street(x - 1, y) + 8 * street(x, y - 1) : 0;
    return 'EQUB ' + bits;
}).join(':')).join('\n');

export const driverCode = `REM One street step. A=0 east, 1 north, 2 west, 3 south, 4 keep queue.
REM &74 cell (x+19*y), &75 heading, &76 queue, &77 patrol cell.
REM &78 hit (1 meet, 2 swap), &79 tick, &7A input, &7B/C previous cells.
REM &7D patrol delta. drExits holds one mask per cell, bits E N W S.
DIM drivePath%(24),cpuPath%(24)
DIM driver% 383
FOR pass%=0 TO 2 STEP 2
P%=driver%
[OPT pass%
STA &7A
CMP #4
BEQ drKeep
EOR #&00
AND #3
STA &76
.drKeep LDY &74
STY &7B
LDX &76
LDA drExits,Y
AND drBit,X
BNE drMove
LDX &75
LDA drExits,Y
AND drBit,X
BNE drMove
TYA
JMP drSave
.drMove STX &75
TYA
CLC
ADC drDelta,X
.drSave STA &74
LDA &77
STA &7C
INC &79
LDA &79
AND #3
BEQ drCheck
LDA &77
CMP #76
BNE drEast
LDA #1
STA &7D
.drEast LDA &77
CMP #94
BNE drPatrol
LDA #255
STA &7D
.drPatrol LDA &77
CLC
ADC &7D
STA &77
.drCheck LDX #1
LDA &74
CMP &77
BEQ drResult
INX
CMP &7C
BNE drMiss
LDA &77
CMP &7B
BEQ drResult
.drMiss LDX #0
.drResult STX &78
RTS
.drBit EQUB 1:EQUB 2:EQUB 4:EQUB 8
.drDelta EQUB 1:EQUB 19:EQUB 255:EQUB 237
.drExits ${exits}
]
NEXT`;

const driverLab = `
REM C suspends play. Record up to 24 steps, replay from the same junction.
DEF PROCdriverLab
LOCAL key$,i%
driveActive%=TRUE
driveTape$=""
PROCdriverReset
REPEAT
  PROCdriverDraw
  key$=GET$
  IF key$>="a" AND key$<="z" key$=CHR$(ASC(key$)-32)
  CASE key$ OF
    WHEN "1","2","3","P"
      IF key$="1" driveTape$="DNN"
      IF key$="2" driveTape$="WSDNN"
      IF key$="3" driveTape$="WNDNNNNNNN"
      PROCdriverReset
      i%=0
      WHILE i%<LEN(driveTape$) AND driveHit%=0 AND cpuHit%=0
        i%+=1
        PROCdriverPair(MID$(driveTape$,i%,1))
      ENDWHILE
    WHEN "N","W","A","S","D"
      IF LEN(driveTape$)<24 AND driveHit%=0 AND cpuHit%=0 THEN
        driveTape$+=key$
        PROCdriverPair(key$)
      ENDIF
    WHEN "R":driveTape$="":PROCdriverReset
    WHEN "Q":quit%=TRUE
  ENDCASE
UNTIL key$="C" OR quit%
driveActive%=FALSE
ENDPROC

DEF PROCdriverReset
driveCell%=82:driveDir%=0:driveWant%=0
driveRed%=88:driveDelta%=-1:driveHit%=0:driveTick%=0:driveDiff%=0
?&74=82:?&75=0:?&76=0:?&77=88:?&78=0:?&79=0
?&7A=4:?&7B=82:?&7C=88:?&7D=255
PROCdriverRead
ENDPROC

DEF PROCdriverRead
cpuCell%=?&74:cpuDir%=?&75:cpuWant%=?&76
cpuRed%=?&77:cpuHit%=?&78
drivePath%(driveTick%)=driveCell%:cpuPath%(driveTick%)=cpuCell%
ENDPROC

DEF PROCdriverPair(key$)
LOCAL command%
command%=INSTR("DWASN",key$)-1
PROCdriverBasic(command%)
A%=command%
CALL driver%
PROCdriverRead
IF driveDiff%=0 THEN
  IF driveCell%<>cpuCell% OR driveDir%<>cpuDir% OR driveWant%<>cpuWant% driveDiff%=driveTick%
  IF driveRed%<>cpuRed% OR driveHit%<>cpuHit% OR driveTick%<>?&79 OR (driveDelta% AND 255)<>?&7D driveDiff%=driveTick%
ENDIF
ENDPROC

DEF PROCdriverBasic(command%)
LOCAL old%,red%,x%,y%
old%=driveCell%:red%=driveRed%
IF command%<>4 driveWant%=command%
x%=old% MOD 19:y%=old% DIV 19
IF FNdriverRoad(x%+dx%(driveWant%),y%+dy%(driveWant%)) driveDir%=driveWant%
x%+=dx%(driveDir%):y%+=dy%(driveDir%)
IF FNdriverRoad(x%,y%) driveCell%=x%+19*y%
driveTick%+=1
REM The patrol travels along street four. It rests every fourth tick.
IF driveTick% MOD 4<>0 THEN
  IF driveRed% MOD 19=0 driveDelta%=1
  IF driveRed% MOD 19=18 driveDelta%=-1
  driveRed%+=driveDelta%
ENDIF
driveHit%=0
IF driveCell%=driveRed% driveHit%=1
IF driveCell%=red% AND driveRed%=old% driveHit%=2
ENDPROC

DEF FNdriverRoad(x%,y%)
IF x%<0 OR x%>18 OR y%<0 OR y%>12 THEN =FALSE
=(x% MOD 6=0 OR y% MOD 4=0)

DEF FNdriverHit$(hit%)
IF hit%=1 THEN =FNtr$("Same cell","Gleiches Feld")
IF hit%=2 THEN =FNtr$("Swap","Platztausch")
=FNtr$("Clear","Frei")

DEF PROCdriverDraw
CLS:COLOUR 1
PRINT TAB(1,0);FNtr$("DRIVER LAB","FAHRLABOR");TAB(23,0);FNtr$("Step ","Zug ");STR$(driveTick%);"/24"
COLOUR 3
PRINT TAB(1,1);"BASIC";TAB(21,1);"6502"
PROCdriverMap(60,0,driveRed%)
PROCdriverMap(700,1,cpuRed%)
PRINT TAB(1,15);FNtr$("Cell ","Feld ");STR$(driveCell%);TAB(21,15);FNtr$("Cell ","Feld ");STR$(cpuCell%)
PRINT TAB(1,16);FNtr$("Now / queued ","Jetzt / Ziel ");MID$("DWAS",driveDir%+1,1);"/";MID$("DWAS",driveWant%+1,1);
PRINT TAB(21,16);FNtr$("Now / queued ","Jetzt / Ziel ");MID$("DWAS",cpuDir%+1,1);"/";MID$("DWAS",cpuWant%+1,1)
COLOUR 2
PRINT TAB(1,17);FNdriverHit$(driveHit%);TAB(21,17);FNdriverHit$(cpuHit%)
COLOUR 1
IF driveDiff%=0 THEN
  PRINT TAB(1,19);FNtr$("Both paths agree.","Beide Wege stimmen überein.")
ELSE
  PRINT TAB(1,19);FNtr$("First difference at step ","Erster Unterschied in Zug ");STR$(driveDiff%)
ENDIF
COLOUR 3
PRINT TAB(1,20);FNtr$("Recording  ","Aufnahme   ");driveTape$
PRINT TAB(1,22);FNtr$("White car. Yellow patrol rests on","Weißes Auto. Gelbe Streife wartet")
PRINT TAB(1,23);FNtr$("every fourth step. Avoid contact.","jeden vierten Zug. Weiche aus.")
PRINT TAB(1,25);FNtr$("WASD steer and move   N keep queue","WASD lenken und fahren   N Ziel halten")
PRINT TAB(1,26);FNtr$("P replay recording    R clear","P erneut fahren   R löschen")
PRINT TAB(1,27);FNtr$("1 meet     2 swap       3 escape","1 Treffen   2 Tausch    3 Ausweichen")
COLOUR 1
PRINT TAB(1,29);FNtr$("Watch &74. Try EOR #&02 for #&00.","Prüfe &74. Teste EOR #&02 für #&00.")
COLOUR 3
PRINT TAB(1,30);FNtr$("C back to game             Q quit","C zum Spiel                Q Ende")
ENDPROC

DEF PROCdriverMap(base%,which%,red%)
LOCAL i%,cell%,x%,y%
GCOL 0,1
FOR i%=0 TO 3
  LINE base%+168*i%,560,base%+168*i%,896
  LINE base%,560+112*i%,base%+504,560+112*i%
NEXT
GCOL 0,2
RECTANGLE FILL base%+28*(red% MOD 19)-12,548+28*(red% DIV 19),24,24
GCOL 0,3
FOR i%=0 TO driveTick%
  IF which%=0 THEN cell%=drivePath%(i%) ELSE cell%=cpuPath%(i%)
  x%=base%+28*(cell% MOD 19):y%=560+28*(cell% DIV 19)
  IF i%=0 THEN MOVE x%,y% ELSE DRAW x%,y%
NEXT
CIRCLE FILL x%,y%,10
ENDPROC
`;

export function driverComparison(source, change) {
    const game = change(source, 'key$=INKEY$(1)', `key$=INKEY$(1)
  IF key$="c" OR key$="C" THEN
    PROCdriverLab
    key$=""
    PROCdraw
    last%=TIME
  ENDIF`);
    return change(game, '"CIRCUIT COURIER  L lab  H help  Q quit","KURIER AUF TOUR  L Labor H Hilfe Q aus"',
        '"COURIER   C CPU   L lab H help Q quit","KURIER   C CPU   L Labor H Hilfe Q aus"') + driverLab;
}
