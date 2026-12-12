// SPDX-License-Identifier: BSD-3-Clause
// Adapted from CrispBASIC examples/electron-starter/bye.bas at 7280bd8c
// (blob cb3552b62d0e7054ed255b856a181c33118407cf). The Starter edition
// on this branch predates BYE. Keep the portable corpus unchanged. This
// version uses Electron colours, IFs, printable ASCII and the mixed lab's
// pitch routine. The same BASIC source carries both language variants.
export const byeSource = `REM SPDX-License-Identifier: BSD-3-Clause
REM A closing page, session recap and farewell.
lang%=0
PROCmain
END

DEF PROCmain
LOCAL key$,idea%,visits%
MODE 1
OFF
COLOUR 0,0
COLOUR 1,6
COLOUR 2,3
COLOUR 3,7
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
COLOUR 1:PRINT TAB(2,2);FNtr$("END OF THE TAPE","BANDENDE")
COLOUR 3:PRINT TAB(2,5);FNtr$("From a key press to a line of code","Vom Tastendruck zum Programm")
IF visits%>0 THEN
  PRINT TAB(2,8);FNtr$("Activities visited   ","Programme besucht   ");visits%;" / 17"
  FOR i%=0 TO 16
    x%=72+i%*66
    GCOL 0,1
    RECTANGLE x%,670,48,32
    IF i%<visits% RECTANGLE FILL x%,670,48,32
  NEXT
ELSE
  PRINT TAB(2,8);FNtr$("A picture, a tune, a puzzle...","Ein Bild, ein Lied, ein Raetsel...")
  PRINT TAB(2,10);FNtr$("What would you change?","Was wuerdest du aendern?")
ENDIF
COLOUR 2:PRINT TAB(2,14);FNtr$("ONE EDIT TO TRY    ","PROBIER ES AUS    ");idea%+1;" / 4"
COLOUR 3
IF idea%=0 THEN
  PRINT TAB(2,17);FNtr$("In PIANO, try ADC #48.","Probiere ADC #48 in PIANO.")
  PRINT TAB(2,19);FNtr$("How does the same melody sound?","Wie klingt die Melodie jetzt?")
ENDIF
IF idea%=1 THEN
  PRINT TAB(2,17);FNtr$("In CLOCK, shorten the red hand.","In CLOCK den roten Zeiger kuerzen.")
  PRINT TAB(2,19);FNtr$("Which hand now looks the longest?","Welcher Zeiger ist nun am laengsten?")
ENDIF
IF idea%=2 THEN
  PRINT TAB(2,17);FNtr$("In SKETCH, edit the stamp bytes.","Aendere die Stempelbytes in SKETCH.")
  PRINT TAB(2,19);FNtr$("Can you stamp your initial?","Kannst du deine Initiale stempeln?")
ENDIF
IF idea%=3 THEN
  PRINT TAB(2,17);FNtr$("In KEYBOARD, write a sentence","Schreib in KEYBOARD einen Satz")
  PRINT TAB(2,19);FNtr$("for someone else to practise.","zum Ueben fuer jemand anderen.")
ENDIF
COLOUR 1:PRINT TAB(2,24);FNtr$("N another idea    Space farewell","N andere Idee    Leertaste Abschied")
COLOUR 3:PRINT TAB(2,27);FNtr$("Q finish","Q Ende")
COLOUR 2:PRINT TAB(2,29);FNtr$("L  Make your own farewell","L  Gestalte deinen Abschied")
ENDPROC

DEF PROCfarewell
CLS
COLOUR 1
PRINT TAB(9,15);FNtr$("See you at the keys!","Bis zum naechsten Mal!")
A%=81:byeFinalPitch%=USR(extra%) AND 255
SOUND 17,-7,byeFinalPitch%,3
SOUND 1,-7,69,3
SOUND 1,-7,53,6
COLOUR 3
PRINT TAB(8,28);FNtr$("Press any key to finish","Eine Taste zum Beenden")
ENDPROC

REM The listing and the loop read the same values. Typed words are data.
DEF PROCbyeReset
byeQuit%=FALSE:byeUndo%=FALSE
PROCbyeDefaults
ENDPROC

DEF PROCbyeDefaults
byeWords$=FNtr$("See you at the keys!","Bis zum naechsten Mal!")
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
IF key$="Q" THEN byeQuit%=TRUE:ENDPROC
IF key$="D" THEN PROCbyeChange(FNtr$("See you at the keys!","Bis zum naechsten Mal!"),3,81,1):ENDPROC
IF key$="U" THEN
  IF byeUndo% PROCbyeChange(byeOld$,byeOldCount%,byeOldPitch%,byeOldInk%)
  ENDPROC
ENDIF
IF key$="R" OR key$="S" THEN
  n%=byeStep%+1
  IF key$="R" OR n%>byeCount% n%=1
  REPEAT
    IF n%=1 THEN SOUND 17,-7,byePitch%,3 ELSE SOUND 1,-7,byePitch%,3
    byeStep%=n%:n%+=1
  UNTIL key$="S" OR n%>byeCount%
  ENDPROC
ENDIF
IF key$=CHR$(136) count%-=1
IF key$=CHR$(137) count%+=1
IF key$=CHR$(139) pitch%+=4
IF key$=CHR$(138) pitch%-=4
IF key$="1" OR key$="2" OR key$="3" ink%=VAL(key$)
PROCbyeChange(byeWords$,count%,pitch%,ink%)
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
  COLOUR 3:PRINT TAB(1,24);FNtr$("New text, 22 letters. No quotes.    ","22 Zeichen ohne Anfuehrungszeichen.")
  PRINT TAB(1,25);SPC(37)
  PRINT TAB(1,25);">";words$;"_"
  PRINT TAB(1,26);FNtr$("Enter accepts. Blank keeps old text.","Enter uebernimmt. Leer behaelt Text.")
  key$=GET$:c%=ASC(key$)
  IF c%=8 OR c%=127 THEN
    IF LEN(words$)>0 words$=LEFT$(words$,LEN(words$)-1)
  ELSE
    IF c%>=32 AND c%<=126 AND c%<>34 AND LEN(words$)<22 words$+=key$
  ENDIF
UNTIL c%=13
PROCbyeChange(words$,byeCount%,byePitch%,byeInk%)
ENDPROC

DEF PROCbyeDraw
LOCAL i%,x%,y%
CLS
COLOUR 1:PRINT TAB(1,1);FNtr$("BYE   /   BASIC workshop","BYE   /   BASIC-Werkstatt")
COLOUR 3
PRINT TAB(2,4);"10 COLOUR ";byeInk%
PRINT TAB(2,5);"20 FOR I%=1 TO ";byeCount%
PRINT TAB(2,6);"30 PRINT ";CHR$(34);byeWords$;CHR$(34)
PRINT TAB(2,7);"40 SOUND 1,-7,";byePitch%;",3"
PRINT TAB(2,8);"50 NEXT"
COLOUR 2
PRINT TAB(1,11);FNtr$("OUTPUT","AUSGABE");TAB(22,11);"I% = ";byeStep%;" / ";byeCount%
IF byeStep%=0 THEN
  COLOUR 3:PRINT TAB(2,15);FNtr$("Try S once. What will R do?","Druecke S. Was wird R tun?")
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
  PRINT TAB(1,21);FNtr$("Loop complete. S starts again.","Schleife beendet. S startet neu.")
ELSE
  PRINT TAB(1,21);FNtr$("Next pass ","Naechster Durchlauf ");byeStep%+1
ENDIF
COLOUR 3
PRINT TAB(1,24);FNtr$("E Text    1-3 Ink    D Defaults","E Text    1-3 Farbe    D Standard")
PRINT TAB(1,25);FNtr$("Left/Right Repeats   Up/Down Pitch","Links/Rechts Anzahl  Auf/Ab Tonhoehe")
PRINT TAB(1,26);FNtr$("S Step    R Run      U Undo/redo","S Schritt  R Start  U Vor/Zurueck")
COLOUR 1:PRINT TAB(1,29);FNtr$("Enter Finale   Space Back    Q Quit","Enter Finale   Leer Zurueck   Q Ende")
ENDPROC


REM Play the learner's loop on its own closing screen.
DEF PROCbyeFinal
LOCAL i%,x%,y%,key$
CLS
COLOUR byeInk%
A%=byePitch%:byeFinalPitch%=USR(extra%) AND 255
x%=(40-LEN(byeWords$)) DIV 2
FOR i%=1 TO byeCount%
  y%=14-byeCount%+2*i%
  PRINT TAB(x%,y%);byeWords$
  SOUND 1,-7,byeFinalPitch%,3
NEXT
COLOUR 3:PRINT TAB(8,28);FNtr$("Press any key to finish","Eine Taste zum Beenden")
key$=GET$
ENDPROC

REM Set lang% at the top to 0 for English or 1 for Deutsch.
DEF FNtr$(en$,de$)
IF lang%=1 THEN =de$
=en$
`;
