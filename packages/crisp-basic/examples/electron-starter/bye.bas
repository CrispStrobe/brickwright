REM SPDX-License-Identifier: BSD-3-Clause
REM Original new work: a closing page, session recap and farewell.
PROCmain
END

DEF PROCmain
LOCAL key$,idea%,visits%
MODE 1
OFF
COLOUR 0,9,18,30
COLOUR 1,99,230,162
COLOUR 2,255,204,102
COLOUR 3,235,240,250
visits%=0
IF Z%=&454C53 visits%=FNvisited(S%)
idea%=visits% MOD 4
PROCbyeReset
REPEAT
  PROCrecap(visits%,idea%)
  key$=GET$
  IF key$="L" OR key$="l" THEN
    PROCbyeLab
    IF byeQuit% key$="Q"
  ENDIF
  IF key$="n" OR key$="N" idea%=(idea%+1) MOD 4
UNTIL key$=" " OR key$=CHR$(13) OR key$="q" OR key$="Q"
IF key$=" " OR key$=CHR$(13) THEN
  PROCfarewell
  key$=GET$
ENDIF
ON
ENDPROC

DEF FNvisited(mask%)
LOCAL i%,count%
count%=0
REM Count the seventeen tools, demonstrations and games. Exclude INTRO and BYE.
FOR i%=0 TO 16
  IF (mask% AND (1 << i%))<>0 count%+=1
NEXT
=count%

DEF PROCrecap(visits%,idea%)
LOCAL i%,x%
CLS
COLOUR 1:PRINT TAB(2,2);"END OF THE TAPE"
COLOUR 3:PRINT TAB(2,5);"From a key press to a line of code"
IF visits%>0 THEN
  PRINT TAB(2,8);"Activities visited   ";visits%;" / 17"
  FOR i%=0 TO 16
    x%=72+i%*66
    GCOL 0,1
    RECTANGLE x%,670,48,32
    IF i%<visits% RECTANGLE FILL x%,670,48,32
  NEXT
ELSE
  PRINT TAB(2,8);"A picture, a tune, a puzzle..."
  PRINT TAB(2,10);"What would you change?"
ENDIF
COLOUR 2:PRINT TAB(2,14);"ONE EDIT TO TRY    ";idea%+1;" / 4"
COLOUR 3
CASE idea% OF
  WHEN 0
    PRINT TAB(2,17);"In piano.bas, set pianoTempo% to 90."
    PRINT TAB(2,19);"How does the same melody feel?"
  WHEN 1
    PRINT TAB(2,17);"In clock.bas, shorten the red hand."
    PRINT TAB(2,19);"Which hand now looks the longest?"
  WHEN 2
    PRINT TAB(2,17);"In sketch.bas, halve sketchStep%."
    PRINT TAB(2,19);"Can you draw a smaller staircase?"
  OTHERWISE
    PRINT TAB(2,17);"In keyboard.bas, write a sentence"
    PRINT TAB(2,19);"for someone else to practise."
ENDCASE
COLOUR 1:PRINT TAB(2,24);"N another idea    Space farewell"
COLOUR 3:PRINT TAB(2,27);"Q finish"
COLOUR 2:PRINT TAB(2,29);"L  Make your own farewell"
ENDPROC

DEF PROCfarewell
CLS
COLOUR 1
PRINT TAB(9,15);"See you at the keys!"
SOUND 17,-7,81,3
SOUND 1,-7,69,3
SOUND 1,-7,53,6
COLOUR 3
PRINT TAB(8,28);"Press any key to finish"
ENDPROC

REM The listing and the loop read the same values. Typed words are data.
DEF PROCbyeReset
byeQuit%=FALSE:byeUndo%=FALSE
PROCbyeDefaults
ENDPROC

DEF PROCbyeDefaults
byeWords$="See you at the keys!"
byeCount%=3:byePitch%=81:byeInk%=1:byeStep%=0
ENDPROC

DEF PROCbyeChange(words$,count%,pitch%,ink%)
IF LEN(words$)>22 OR words$="" OR INSTR(words$,CHR$(34))>0 ENDPROC
IF count%<1 OR count%>6 OR pitch%<53 OR pitch%>129 OR ink%<1 OR ink%>3 ENDPROC
IF words$=byeWords$ AND count%=byeCount% AND pitch%=byePitch% AND ink%=byeInk% ENDPROC
byeOld$=byeWords$:byeOldCount%=byeCount%:byeOldPitch%=byePitch%:byeOldInk%=byeInk%
byeUndo%=TRUE
byeWords$=words$:byeCount%=count%:byePitch%=pitch%:byeInk%=ink%:byeStep%=0
ENDPROC

DEF PROCbyeKey(key$)
LOCAL count%,pitch%,ink%,n%
count%=byeCount%:pitch%=byePitch%:ink%=byeInk%
CASE key$ OF
  WHEN "Q":byeQuit%=TRUE
  WHEN "D":PROCbyeChange("See you at the keys!",3,81,1)
  WHEN "U"
    IF byeUndo% PROCbyeChange(byeOld$,byeOldCount%,byeOldPitch%,byeOldInk%)
  WHEN "R","S"
    n%=byeStep%+1
    IF key$="R" OR n%>byeCount% n%=1
    REPEAT
      IF n%=1 THEN SOUND 17,-7,byePitch%,3 ELSE SOUND 1,-7,byePitch%,3
      byeStep%=n%:n%+=1
    UNTIL key$="S" OR n%>byeCount%
  OTHERWISE
    CASE key$ OF
      WHEN CHR$(136):count%-=1
      WHEN CHR$(137):count%+=1
      WHEN CHR$(139):pitch%+=4
      WHEN CHR$(138):pitch%-=4
      WHEN "1","2","3":ink%=VAL(key$)
    ENDCASE
    PROCbyeChange(byeWords$,count%,pitch%,ink%)
ENDCASE
ENDPROC

DEF PROCbyeLab
LOCAL key$
REPEAT
  PROCbyeDraw
  key$=GET$
  IF ASC(key$)>=97 AND ASC(key$)<=122 key$=CHR$(ASC(key$)-32)
  IF key$=CHR$(13) THEN
    PROCbyeFinal
    byeQuit%=TRUE
  ELSE
    IF key$="E" THEN PROCbyeEdit ELSE PROCbyeKey(key$)
  ENDIF
UNTIL key$=" " OR byeQuit%
ENDPROC

DEF PROCbyeEdit
LOCAL key$,words$,c%
words$=""
REPEAT
  COLOUR 3:PRINT TAB(1,24);"New text, 22 letters. No quotes.    "
  PRINT TAB(1,25);SPC(37)
  PRINT TAB(1,25);">";words$;"_"
  PRINT TAB(1,26);"Enter accepts. Blank keeps old text."
  key$=GET$:c%=ASC(key$)
  IF c%=8 OR c%=127 THEN
    IF LEN(words$)>0 words$=LEFT$(words$,LEN(words$)-1)
  ELSE
    IF ((c%>=32 AND c%<=126 AND c%<>34) OR c%>=192) AND LEN(words$)<22 words$+=key$
  ENDIF
UNTIL c%=13
PROCbyeChange(words$,byeCount%,byePitch%,byeInk%)
ENDPROC

DEF PROCbyeDraw
LOCAL i%,x%,y%
CLS
COLOUR 1:PRINT TAB(1,1);"BYE   /   BASIC workshop"
COLOUR 3
PRINT TAB(2,4);"10 COLOUR ";byeInk%
PRINT TAB(2,5);"20 FOR I%=1 TO ";byeCount%
PRINT TAB(2,6);"30 PRINT ";CHR$(34);byeWords$;CHR$(34)
PRINT TAB(2,7);"40 SOUND 1,-7,";byePitch%;",3"
PRINT TAB(2,8);"50 NEXT"
COLOUR 2
PRINT TAB(1,11);"OUTPUT";TAB(22,11);"I% = ";byeStep%;" / ";byeCount%
IF byeStep%=0 THEN
  COLOUR 3:PRINT TAB(2,15);"Try S once. What will R do?"
ELSE
  COLOUR byeInk%
  FOR i%=1 TO byeStep%
    PRINT TAB(2,12+i%);byeWords$
    x%=844+(byePitch%-53)*4:y%=1024-(13+i%)*32+12
    GCOL 0,byeInk%:CIRCLE FILL x%,y%,11
    MOVE x%+11,y%:DRAW x%+11,y%+21
  NEXT
ENDIF
COLOUR 2
IF byeStep%=byeCount% THEN
  PRINT TAB(1,21);"Loop complete. S starts again."
ELSE
  PRINT TAB(1,21);"Next pass ";byeStep%+1
ENDIF
COLOUR 3
PRINT TAB(1,24);"E Text    1-3 Ink    D Defaults"
PRINT TAB(1,25);"Left/Right Repeats   Up/Down Pitch"
PRINT TAB(1,26);"S Step    R Run      U Undo/redo"
COLOUR 1:PRINT TAB(1,29);"Enter Finale   Space Back    Q Quit"
ENDPROC


REM Play the learner's loop on its own closing screen.
DEF PROCbyeFinal
LOCAL i%,x%,y%,key$
CLS
COLOUR byeInk%
x%=(40-LEN(byeWords$)) DIV 2
FOR i%=1 TO byeCount%
  y%=14-byeCount%+2*i%
  PRINT TAB(x%,y%);byeWords$
  SOUND 1,-7,byePitch%,3
NEXT
COLOUR 3:PRINT TAB(8,28);"Press any key to finish"
key$=GET$
ENDPROC
