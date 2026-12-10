REM SPDX-License-Identifier: BSD-3-Clause
REM Original new work: a turnable cassette and side B guide.
lang%=0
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
COLOUR 1:PRINT TAB(2,1);FNtr$("MESSAGE - turning the page","MESSAGE - Seitenwechsel")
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
COLOUR 2:PRINT TAB(17,10);FNtr$("SIDE "," S. ");side$
COLOUR 3
IF deckOpen% THEN PROCdeckDraw:ENDPROC
PRINT TAB(2,30);FNtr$("L  Try the recorder","L  Rekorder ausprobieren")
IF NOT flipped% THEN
  PRINT TAB(2,18);FNtr$("Side A has reached the end.","Seite A ist zu Ende.")
  PRINT TAB(2,20);FNtr$("Stop the recorder and turn the tape","Stoppe den Rekorder und drehe die")
  PRINT TAB(2,21);FNtr$("over without rewinding. Now play","Kassette um, ohne zu spulen. Jetzt")
  PRINT TAB(2,22);FNtr$("the next side from the other reel.","kannst du Seite B abspielen.")
  PRINT TAB(2,25);FNtr$("Here a key does the turning for you.","Hier reicht dazu ein Tastendruck.")
  COLOUR 2:PRINT TAB(2,28);FNtr$("Space flip   Q finish","Leertaste wenden   Q Ende")
ELSE
  PRINT TAB(2,17);FNtr$("Five more demonstrations","Fünf Programme auf Seite B")
  PRINT TAB(3,19);FNtr$("PATTERNS       Find a symmetry","PATTERNS       Symmetrie entdecken")
  PRINT TAB(3,20);FNtr$("MARSLANDER     Fly a delivery","MARSLANDER     Fracht ausliefern")
  PRINT TAB(3,21);FNtr$("BUGZAP         Time a shot","BUGZAP         Im richtigen Moment")
  PRINT TAB(3,22);FNtr$("ISLAND         Change the wind","ISLAND         Den Wind ändern")
  PRINT TAB(3,23);FNtr$("PLANETS        Explore depth","PLANETS        Tiefe erkunden")
  COLOUR 1
  IF Z%=&454C53 AND T%=8 THEN
    PRINT TAB(2,26);FNtr$("Next on your tour is PATTERNS.","Weiter geht es mit PATTERNS.")
  ELSE
    PRINT TAB(2,26);FNtr$("In INTRO type G, Return, then 2.","In INTRO G, Enter, dann 2 drücken.")
  ENDIF
  COLOUR 2:PRINT TAB(2,28);FNtr$("Space finish   B turn back   Q quit","Leer weiter   B umdrehen   Q Ende")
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
  IF deckPos%>=40 THEN deckPlay%=FALSE:deckNote$=FNtr$("End of side. The recorder stopped.","Bandende. Der Rekorder hält an.")
  ENDPROC
ENDIF
IF ASC(key$)>=97 AND ASC(key$)<=122 key$=CHR$(ASC(key$)-32)
CASE key$ OF
  WHEN "S":deckPlay%=FALSE:deckNote$=FNtr$("Stopped. Now turn or cue the tape.","Stopp. Jetzt wenden oder spulen.")
  WHEN "N":deckTask%=(deckTask%+1) MOD 5:deckNote$=""
  WHEN "P"
    IF deckPlay% THEN deckNote$=FNtr$("Press S before moving the tape.","Vorher mit S das Band anhalten."):ENDPROC
    IF deckPos%=40 THEN deckNote$=FNtr$("End. Turn over or rewind.","Bandende. Wenden oder zurückspulen."):ENDPROC
    deckPlay%=TRUE
    IF NOT deckSide% THEN
      deckNote$=FNtr$("Still on A. Stop and turn over.","Noch auf A. Anhalten und wenden.")
    ELSE
      IF deckPos%=deckTask%*8 THEN
        deckDone%=deckDone% OR (1 << deckTask%)
        deckNote$=FNtr$("On cue! N sets the next task.","Genau richtig! N für nächste Aufgabe.")
      ELSE
        IF deckPos%<deckTask%*8 THEN deckNote$=FNtr$("Too early. Stop and wind forward.","Zu früh. Anhalten und vorspulen.") ELSE deckNote$=FNtr$("Too late. Stop and wind back.","Zu spät. Stopp und zurückspulen.")
      ENDIF
    ENDIF
  OTHERWISE
    IF deckPlay% THEN deckNote$=FNtr$("Press S before moving the tape.","Vorher mit S das Band anhalten."):ENDPROC
    CASE key$ OF
      WHEN " ",CHR$(13)
        deckSide%=NOT deckSide%
        deckNote$=FNtr$("Turned. 40 - ","Gewendet. 40 - ")+STR$(deckPos%)+" = "+STR$(40-deckPos%)
        deckPos%=40-deckPos%
      WHEN "R":deckPos%=0:deckNote$=FNtr$("Rewound to the start of this side.","Zum Seitenanfang zurückgespult.")
      WHEN "F":deckPos%+=8:deckNote$=FNtr$("Fast forward by one section.","Ein Abschnitt vorgespult.")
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
COLOUR 1:PRINT TAB(2,19);FNtr$("Task B  ","Ziel B  ");FNdeckTrack$(deckTask%);"   P @ ";deckTask%*8
COLOUR 3:PRINT TAB(2,21);FNtr$("Position ","Stelle ");deckPos%;"/40"
IF deckPlay% THEN PRINT TAB(19,21);FNtr$("PLAY","LÄUFT") ELSE PRINT TAB(19,21);FNtr$("STOP","STOPP")
IF deckSide% AND deckPos%<40 PRINT TAB(25,21);FNdeckTrack$(deckPos% DIV 8)
COLOUR 2:PRINT TAB(2,23);deckNote$
COLOUR 3
PRINT TAB(2,25);FNtr$("P Play   S Stop   Space Turn","P Start   S Stopp   Leer Wenden")
PRINT TAB(2,26);FNtr$("R Rewind   F +8   Left/Right -1/+1","R Zurück   F +8   Links/Rechts -1/+1")
PRINT TAB(2,28);FNtr$("N Next task   L Back   Q Quit","N Nächstes Ziel  L Zurück  Q Ende")
COLOUR 1:PRINT TAB(2,30);FNtr$("Practice scale in 40 units","Übungsskala mit 40 Einheiten")
ENDPROC

REM Set lang% at the top to 0 for English or 1 for Deutsch.
DEF FNtr$(en$,de$)
IF lang%=1 THEN =de$
=en$
