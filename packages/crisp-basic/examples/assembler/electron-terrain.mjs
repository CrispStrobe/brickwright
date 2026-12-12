// SPDX-License-Identifier: BSD-3-Clause
// This second approach has its own scratch bytes, so leaving it restores
// the exact state of the first experiment without replaying either flight.
export const terrainCode = `REM Terrain drill. Steer with A%=0 level, 1 left or 2 right.
REM &89 points to one of five angles from -60 to 60 degrees.
DIM steer% 47
FOR pass%=0 TO 2 STEP 2
P%=steer%
[OPT pass%
LDX &89
CMP #0:BEQ centreStick
CMP #1:BEQ leftStick
CPX #4:BCS keepStick
INX:STX &89:RTS
.centreStick LDX #2:STX &89:RTS
.leftStick CPX #0:BEQ keepStick
DEX
.keepStick STX &89:RTS
]
NEXT
REM &80 side, &82 down, &84 x, &86 y are signed words.
REM &88 fuel, &89 tilt index, &8A contact, &8B burn, &8C ground.
REM A tick lasts 20 ms. The velocities are in units of 0.04 m/s.
DIM terrain% 255
FOR pass%=0 TO 2 STEP 2
P%=terrain%
[OPT pass%
STA &8B
CLC
LDA &82:ADC #&0C:STA &82
LDA &83:ADC #0:STA &83
LDA &8B:BEQ moveShip
LDA &88:BEQ moveShip
DEC &88
LDX &89
SEC
LDA &82:SBC upKick,X:STA &82
LDA &83:SBC #0:STA &83
LDA sideKick,X
CLC
ADC #&00
LDX #0
CMP #128:BCC addSide
DEX
.addSide CLC
ADC &80
STA &80
TXA:ADC &81:STA &81
.moveShip CLC
LDA &84:ADC &80:STA &84
LDA &85:ADC &81:STA &85
SEC
LDA &86:SBC &82:STA &86
LDA &87:SBC &83:STA &87
LDA &85:BMI westSlope
STA &8D
LDA &84
JMP edge
.westSlope SEC
LDA #0:SBC &84:TAX
LDA #0:SBC &85:STA &8D
TXA
.edge SEC
SBC #&9A:STA &8C
LDA &8D:SBC #&10:STA &8D
BCS checkHeight
LDA #0:STA &8C:STA &8D
.checkHeight LDA &87:BMI atGround
CMP &8D:BCC atGround
BNE airborne
LDA &86:CMP &8C:BEQ atGround
BCS airborne
.atGround LDA &8C:STA &86
LDA &8D:STA &87
ORA &8C:BNE onSlope
LDX &89:CPX #2:BNE unsafe
LDA &83:CMP #4:BCC checkSide
BNE unsafe
LDA &82:CMP #&E2:BCS unsafe
.checkSide LDA &81:BMI movingLeft
CMP #2:BCC gentle
BNE unsafe
LDA &80:CMP #&27:BCS unsafe
BCC gentle
.movingLeft CMP #&FD:BCC unsafe
BNE gentle
LDA &80:CMP #&DA:BCC unsafe
.gentle LDA #1:BNE storeTouch
.unsafe LDA #2:BNE storeTouch
.onSlope LDA #3:BNE storeTouch
.airborne LDA #0
.storeTouch STA &8A
RTS
.sideKick EQUB 225:EQUB 238:EQUB 0:EQUB 18:EQUB 31
.upKick EQUB 18:EQUB 31:EQUB 36:EQUB 31:EQUB 18
]
NEXT`;

const terrainLab = `
REM The ship is a point at the foot of the strut on a local profile.
REM Pad half width = 4250/1250 m. Each neighbouring slope rises 1:1.
DEF PROCslopeLab
LOCAL key$
slopeActive%=TRUE
PROCslopeReset
REPEAT
  PROCslopeDisplay
  key$=GET$
  IF key$>="a" AND key$<="z" key$=CHR$(ASC(key$)-32)
  CASE key$ OF
    WHEN "1","2","3"
      PROCslopeReset
      IF key$="2" THEN PROCslopeTurn(1):PROCslopeTurn(1)
      IF key$="3" THEN PROCslopeTurn(2):PROCslopeTurn(2)
      REPEAT
        IF slopeTick%=5 PROCslopeTurn(0)
        PROCslopePair(-(key$<>"1" AND slopeTick%<5))
      UNTIL slopeState% OR chipState% OR slopeTick%>=16
    WHEN "R":PROCslopeReset
    WHEN "Q":quit%=TRUE
    OTHERWISE
      IF slopeState%=0 AND chipState%=0 THEN
        IF key$="A" PROCslopeTurn(1)
        IF key$="D" PROCslopeTurn(2)
        IF key$="0" PROCslopeTurn(0)
        IF key$="N" OR key$="B" PROCslopePair(-(key$="B"))
      ENDIF
  ENDCASE
UNTIL key$="T" OR quit%
slopeActive%=FALSE
ENDPROC

DEF PROCslopeReset
slopeTick%=0:slopeDiff%=0:slopeState%=0
slopeVx%=575:slopeDown%=1200:slopeX%=0:slopeY%=10000
slopeTilt%=0:slopeTank%=5:slopeFloor%=0
?&80=slopeVx% AND 255:?&81=(slopeVx% AND 65535) DIV 256
?&82=slopeDown% AND 255:?&83=(slopeDown% AND 65535) DIV 256
?&84=slopeX% AND 255:?&85=(slopeX% AND 65535) DIV 256
?&86=slopeY% AND 255:?&87=(slopeY% AND 65535) DIV 256
?&88=slopeTank%:?&89=2:?&8A=0:?&8B=0:?&8C=0:?&8D=0
PROCslopeRead
ENDPROC

DEF PROCslopeTurn(turn%)
IF turn%=0 slopeTilt%=0
IF turn%=1 AND slopeTilt%> -60 slopeTilt%-=30
IF turn%=2 AND slopeTilt%<60 slopeTilt%+=30
A%=turn%
CALL steer%
chipTilt%=(?&89-2)*30
ENDPROC

DEF FNsignedWord(at%)
LOCAL value%
value%=?at%+256*?(at%+1)
IF value%>=32768 value%-=65536
=value%

DEF PROCslopeRead
chipVx%=FNsignedWord(&80):chipDown%=FNsignedWord(&82)
chipX%=FNsignedWord(&84):chipY%=FNsignedWord(&86)
chipTank%=?&88:chipTilt%=(?&89-2)*30:chipState%=?&8A
chipFloor%=FNsignedWord(&8C)
ENDPROC

DEF PROCslopePair(burn%)
slopeTick%+=1
PROCslopeBasic(burn%)
A%=burn%
CALL terrain%
PROCslopeRead
IF slopeDiff%=0 THEN
  IF slopeVx%<>chipVx% OR slopeDown%<>chipDown% OR slopeX%<>chipX% OR slopeY%<>chipY% slopeDiff%=slopeTick%
  IF slopeTank%<>chipTank% OR slopeTilt%<>chipTilt% OR slopeState%<>chipState% OR slopeFloor%<>chipFloor% slopeDiff%=slopeTick%
ENDIF
ENDPROC

DEF PROCslopeBasic(burn%)
LOCAL radians
slopeDown%+=12
IF burn% AND slopeTank%>0 THEN
  slopeTank%-=1
  radians=slopeTilt%*PI/180
  slopeVx%+=INT(36*SIN(radians)+0.5)
  slopeDown%-=INT(36*COS(radians)+0.5)
ENDIF
slopeX%+=slopeVx%:slopeY%-=slopeDown%
slopeFloor%=ABS(slopeX%)-4250
IF slopeFloor%<0 slopeFloor%=0
IF slopeY%>slopeFloor% ENDPROC
slopeY%=slopeFloor%
slopeState%=2
IF slopeTilt%=0 AND ABS(slopeVx%)<=550 AND slopeDown%>=0 AND slopeDown%<1250 slopeState%=1
IF slopeFloor%>0 slopeState%=3
ENDPROC

DEF FNslope$(state%)
IF state%=3 THEN =FNtr$("Slope","Hang")
=FNflight$(state%)

DEF PROCslopeDraw(px%,py%,tilt%,offset%,ink%)
LOCAL u%,v%
GCOL 0,3
MOVE offset%-260,419:DRAW offset%-170,374:DRAW offset%+170,374:DRAW offset%+260,419
GCOL 0,ink%
MOVE offset%-170,374:DRAW offset%+170,374
u%=offset%+px% DIV 25:v%=374+py% DIV 50
MOVE u%-12,v%:DRAW u%+12,v%
MOVE u%,v%:DRAW u%+tilt% DIV 3,v%+24
ENDPROC

DEF PROCslopeDisplay
CLS:COLOUR 2
PRINT TAB(1,1);FNtr$("TERRAIN","GELÄNDE");TAB(15,1);FNtr$("Tick ","Takt ");STR$(slopeTick%);" x 20 ms"
COLOUR 3
PRINT TAB(16,3);"BASIC";TAB(28,3);"6502"
PRINT TAB(1,4);FNtr$("Side x25","Seitlich x25");TAB(16,4);STR$(slopeVx%);TAB(28,4);STR$(chipVx%)
PRINT TAB(1,5);FNtr$("Down x25","Sinken x25");TAB(16,5);STR$(slopeDown%);TAB(28,5);STR$(chipDown%)
PRINT TAB(1,6);"X x1250";TAB(16,6);STR$(slopeX%);TAB(28,6);STR$(chipX%)
PRINT TAB(1,7);"Y x1250";TAB(16,7);STR$(slopeY%);TAB(28,7);STR$(chipY%)
PRINT TAB(1,8);FNtr$("Tilt (deg)","Winkel (Grad)");TAB(16,8);STR$(slopeTilt%);TAB(28,8);STR$(chipTilt%)
PRINT TAB(1,9);FNtr$("Fuel x5","Tank x5");TAB(16,9);STR$(slopeTank%);TAB(28,9);STR$(chipTank%)
PRINT TAB(1,10);FNtr$("Result","Ergebnis");TAB(16,10);FNslope$(slopeState%);TAB(28,10);FNslope$(chipState%)
COLOUR 2
IF slopeDiff%=0 THEN
  PRINT TAB(1,12);FNtr$("Both paths agree.","Beide Wege stimmen überein.")
ELSE
  PRINT TAB(1,12);FNtr$("First difference at tick ","Erster Unterschied in Takt ");STR$(slopeDiff%)
ENDIF
PROCslopeDraw(slopeX%,slopeY%,slopeTilt%,320,2)
PROCslopeDraw(chipX%,chipY%,chipTilt%,960,1)
PRINT TAB(7,21);"BASIC";TAB(28,21);"6502"
COLOUR 3
PRINT TAB(1,23);FNtr$("A/D tilt  0 level  N coast  B burn","A/D drehen  0 gerade  N aus  B Schub")
PRINT TAB(1,24);FNtr$("1 coast   2 brake left  3 burn right","1 fallen  2 links  3 rechts")
PRINT TAB(1,26);FNtr$("Land level on the pad. Side <=22 m/s","Waagerecht landen. Seitlich <=22 m/s")
PRINT TAB(1,27);FNtr$("Down <50 m/s. Watch &80 for drift.","Sinken <50 m/s. Drift an &80.")
COLOUR 2
PRINT TAB(1,30);FNtr$("R reset  T back to descent  Q quit","R neu    T zum Anflug    Q Ende")
ENDPROC
`;

export function terrainComparison(source, change) {
    const active = change(source, 'DEF PROCflightLab\nLOCAL key$', 'DEF PROCflightLab\nLOCAL key$\nlabActive%=TRUE');
    const tracked = change(active, 'UNTIL key$="F" OR quit%\nENDPROC\n\nDEF PROCflightReset',
        'UNTIL key$="F" OR quit%\nlabActive%=FALSE\nENDPROC\n\nDEF PROCflightReset');
    const entry = change(tracked, '    WHEN "R":PROCflightReset', '    WHEN "T":PROCslopeLab\n    WHEN "R":PROCflightReset');
    return change(entry, 'PRINT TAB(1,30);FNtr$("R reset    F back',
        'PRINT TAB(1,28);FNtr$("T try drift and terrain","T Drift und Gelände testen")\nPRINT TAB(1,30);FNtr$("R reset    F back') + terrainLab;
}
