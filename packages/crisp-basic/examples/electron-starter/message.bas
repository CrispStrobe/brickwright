REM SPDX-License-Identifier: BSD-3-Clause
REM Original new work: a turnable cassette and side B guide.
PROCmain
END

DEF PROCmain
LOCAL key$,flipped%
MODE 1
OFF
COLOUR 0,9,18,30
COLOUR 1,103,216,172
COLOUR 2,255,204,102
COLOUR 3,234,240,249
flipped%=FALSE
PROCdeckReset
REPEAT
  PROCsideDraw(flipped%)
  IF deckOpen% AND deckPlay% THEN key$=INKEY$(40) ELSE key$=GET$
  IF key$="q" OR key$="Q" ON:ENDPROC
  IF key$="l" OR key$="L" THEN
    IF NOT deckOpen% THEN
      deckSide%=flipped%:deckPos%=40
      IF flipped% deckPos%=0
      deckNote$=""
    ENDIF
    deckOpen%=NOT deckOpen%:deckPlay%=FALSE
  ELSE
    IF deckOpen% THEN
      PROCdeckKey(key$)
    ELSE
      IF key$=CHR$(136) OR key$="b" OR key$="B" THEN
        flipped%=FALSE
      ELSE
        IF flipped% ON:ENDPROC
        flipped%=TRUE
      ENDIF
    ENDIF
  ENDIF
UNTIL FALSE
ENDPROC

DEF PROCside(flipped%)
PROCdeckReset
PROCsideDraw(flipped%)
ENDPROC

DEF PROCsideDraw(flipped%)
LOCAL i%,x%,angle,spool%,side$,amount%,phase
CLS
IF deckOpen% flipped%=deckSide%
side$="A"
IF flipped% side$="B"
COLOUR 1:PRINT TAB(2,1);"MESSAGE - turning the page"
GCOL 0,1
RECTANGLE 204,510,872,384
RECTANGLE 216,522,848,360
GCOL 0,3
RECTANGLE FILL 260,578,760,244
GCOL 0,2:RECTANGLE FILL 260,786,760,36
FOR i%=0 TO 1
  x%=438+404*i%
  spool%=100
  IF (i%=0)<>flipped% spool%=70
  IF deckOpen% THEN
    amount%=deckPos%
    IF i%=0 amount%=40-amount%
    spool%=INT(SQR(3600+160*amount%))
    phase=deckPos%*PI/9
  ENDIF
  GCOL 0,0:CIRCLE FILL x%,686,spool%
  GCOL 0,3:CIRCLE FILL x%,686,42
  GCOL 0,0
  FOR angle=0 TO 5
    CIRCLE FILL x%+26*COS(angle*PI/3+phase),686+26*SIN(angle*PI/3+phase),8
  NEXT
NEXT
GCOL 0,0
RECTANGLE FILL 550,646,180,80
COLOUR 2:PRINT TAB(17,10);"SIDE ";side$
COLOUR 3
IF deckOpen% THEN PROCdeckDraw:ENDPROC
PRINT TAB(2,30);"L  Try the recorder"
IF NOT flipped% THEN
  PRINT TAB(2,18);"Side A has reached the end."
  PRINT TAB(2,20);"Stop the recorder and turn the tape"
  PRINT TAB(2,21);"over without rewinding. Now play"
  PRINT TAB(2,22);"the next side from the other reel."
  PRINT TAB(2,25);"Here a key does the turning for you."
  COLOUR 2:PRINT TAB(2,28);"Space flip   Q finish"
ELSE
  PRINT TAB(2,17);"Five more demonstrations"
  PRINT TAB(3,19);"PATTERNS       Find a symmetry"
  PRINT TAB(3,20);"MARSLANDER     Fly a delivery"
  PRINT TAB(3,21);"BUGZAP         Time a shot"
  PRINT TAB(3,22);"ISLAND         Change the wind"
  PRINT TAB(3,23);"PLANETS        Explore depth"
  COLOUR 1
  IF Z%=&454C53 AND T%=8 THEN
    PRINT TAB(2,26);"Next on your tour is PATTERNS."
  ELSE
    PRINT TAB(2,26);"In INTRO type G, Return, then 2."
  ENDIF
  COLOUR 2:PRINT TAB(2,28);"Space finish   B turn back   Q quit"
ENDIF
ENDPROC

REM A teaching scale, independent of archive timings. Turning the cassette
REM exchanges supply and take-up reels while leaving the tape at the head.
DEF PROCdeckReset
deckOpen%=FALSE:deckPlay%=FALSE:deckSide%=FALSE:deckPos%=40
deckTask%=0:deckDone%=0:deckNote$=""
ENDPROC

DEF FNdeckTrack$(index%)
CASE index% OF
  WHEN 0:="PATTERNS"
  WHEN 1:="MARSLANDER"
  WHEN 2:="BUGZAP"
  WHEN 3:="ISLAND"
  WHEN 4:="PLANETS"
ENDCASE
=""

DEF PROCdeckKey(key$)
IF key$="" AND deckPlay% THEN
  deckPos%+=1
  IF deckPos%>=40 THEN deckPlay%=FALSE:deckNote$="End of side. The recorder stopped."
  ENDPROC
ENDIF
IF ASC(key$)>=97 AND ASC(key$)<=122 key$=CHR$(ASC(key$)-32)
CASE key$ OF
  WHEN "S":deckPlay%=FALSE:deckNote$="Stopped. Now turn or cue the tape."
  WHEN "N":deckTask%=(deckTask%+1) MOD 5:deckNote$=""
  WHEN "P"
    IF deckPlay% THEN deckNote$="Press S before moving the tape.":ENDPROC
    IF deckPos%=40 THEN deckNote$="End. Turn over or rewind.":ENDPROC
    deckPlay%=TRUE
    IF NOT deckSide% THEN
      deckNote$="Still on A. Stop and turn over."
    ELSE
      IF deckPos%=deckTask%*8 THEN
        deckDone%=deckDone% OR (1 << deckTask%)
        deckNote$="On cue! N sets the next task."
      ELSE
        IF deckPos%<deckTask%*8 THEN deckNote$="Too early. Stop and wind forward." ELSE deckNote$="Too late. Stop and wind back."
      ENDIF
    ENDIF
  OTHERWISE
    IF deckPlay% THEN deckNote$="Press S before moving the tape.":ENDPROC
    CASE key$ OF
      WHEN " ",CHR$(13)
        deckSide%=NOT deckSide%
        deckNote$="Turned. 40 - "+STR$(deckPos%)+" = "+STR$(40-deckPos%)
        deckPos%=40-deckPos%
      WHEN "R":deckPos%=0:deckNote$="Rewound to the start of this side."
      WHEN "F":deckPos%+=8:deckNote$="Fast forward by one section."
      WHEN CHR$(136):deckPos%-=1:deckNote$=""
      WHEN CHR$(137):deckPos%+=1:deckNote$=""
    ENDCASE
    IF deckPos%>40 deckPos%=40
    IF deckPos%<0 deckPos%=0
ENDCASE
ENDPROC

DEF PROCdeckDraw
LOCAL i%,x%
GCOL 0,3:MOVE 96,490:DRAW 1120,490
FOR i%=0 TO 5
  x%=96+i%*1024 DIV 5
  MOVE x%,478:DRAW x%,502
  COLOUR 3:PRINT TAB(x% DIV 32,17);i%*8;
  IF i%<5 AND (deckDone% AND (1 << i%))<>0 THEN COLOUR 1:PRINT TAB(x% DIV 32+2,17);"OK";
NEXT
GCOL 0,2:CIRCLE FILL 96+deckPos%*1024 DIV 40,490,12
COLOUR 1:PRINT TAB(2,19);"Task B  ";FNdeckTrack$(deckTask%);"   P @ ";deckTask%*8
COLOUR 3:PRINT TAB(2,21);"Position ";deckPos%;"/40"
IF deckPlay% THEN PRINT TAB(19,21);"PLAY" ELSE PRINT TAB(19,21);"STOP"
IF deckSide% AND deckPos%<40 PRINT TAB(25,21);FNdeckTrack$(deckPos% DIV 8)
COLOUR 2:PRINT TAB(2,23);deckNote$
COLOUR 3
PRINT TAB(2,25);"P Play   S Stop   Space Turn"
PRINT TAB(2,26);"R Rewind   F +8   Left/Right -1/+1"
PRINT TAB(2,28);"N Next task   L Back   Q Quit"
COLOUR 1:PRINT TAB(2,30);"Practice scale in 40 units"
ENDPROC
