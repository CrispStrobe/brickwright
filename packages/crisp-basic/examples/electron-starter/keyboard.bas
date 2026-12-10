REM SPDX-License-Identifier: BSD-3-Clause
REM Original new work: adaptive drills, spaced recall, finger analysis and daily charts.
lang%=0
PROCmain
END

DEF PROCmain
LOCAL key$,stage%,exercise%,quit%,started%,elapsed%,drawTick%,menu%,retry%,active%
MODE 1
OFF
COLOUR 0,14,18,31
COLOUR 1,235,239,244
COLOUR 2,80,215,180
COLOUR 3,255,184,76
COLOUR 128:COLOUR 1
PROClearnInit
stage%=1:exercise%=0:quit%=FALSE:menu%=TRUE:retry%=FALSE
REPEAT
  IF menu% THEN
    PROCkeyboardMenu
    REPEAT
      key$=INKEY$(10)
      IF key$="q" OR key$="Q" quit%=TRUE
      IF key$="l" OR key$="L" THEN
        PROCkeyboardLayoutChange
        PROClearnSave
        PROCkeyboardMenu
      ENDIF
      IF key$="9" THEN
        PROCprogress
        key$=reportAction$
        IF key$="" PROCkeyboardMenu
        IF key$="Q" quit%=TRUE
      ENDIF
      IF key$="0" THEN
        PROCownLine
        IF ownLine$="" key$="":PROCkeyboardMenu
      ENDIF
    UNTIL quit% OR key$=" " OR INSTR("123456780",key$)>0 AND LEN(key$)=1
    IF key$<>" " AND NOT quit% stage%=VAL(key$)
    IF key$=" " stage%=1
    IF key$="0" stage%=10
    exercise%=0:menu%=FALSE
  ENDIF
  IF NOT quit% THEN
    IF retry% THEN
      PROCtypeReset(typingTarget$)
    ELSE
      PROCkeyboardLesson(stage%,exercise%)
    ENDIF
    retry%=FALSE
    PROCkeyboardDraw(0,FALSE)
    active%=0:started%=TIME:drawTick%=TIME
    REPEAT
      key$=INKEY$(1)
      elapsed%=active%+FNtypingElapsed(TIME,started%)
      IF key$=CHR$(9) menu%=TRUE
      IF key$<>"" AND NOT menu% THEN
        IF stage%=5 THEN
          PROChuntKey(key$,elapsed%)
          IF keyboardReview% THEN
            PROCkeyboardDraw(elapsed%,FALSE)
            REPEAT
              key$=INKEY$(10)
            UNTIL key$=" " OR key$=CHR$(9) OR key$="q" OR key$="Q"
            IF key$=CHR$(9) menu%=TRUE
            IF key$="q" OR key$="Q" typingQuit%=TRUE
            PROChuntContinue
            IF NOT menu% AND NOT typingQuit% PROCkeyboardDraw(elapsed%,FALSE)
            REM Time spent reading feedback does not count as search time.
            active%=elapsed%:started%=TIME
          ENDIF
        ELSE
          PROCtypeTimed(key$,elapsed%)
          IF NOT typingQuit% AND NOT typingDone% PROCkeyboardDraw(elapsed%,FALSE)
        ENDIF
        drawTick%=TIME
      ELSE
        IF FNtypingElapsed(TIME,drawTick%)>=100 THEN
          PROCkeyboardStats(elapsed%):drawTick%=TIME
        ENDIF
      ENDIF
    UNTIL typingDone% OR typingQuit% OR menu%
    PROClearnSave
    IF typingQuit% quit%=TRUE
    IF typingDone% AND NOT quit% THEN
      PROCkeyboardDraw(elapsed%,TRUE)
      REPEAT
        key$=INKEY$(10)
      UNTIL key$=" " OR key$="r" OR key$="R" OR key$="q" OR key$="Q" OR key$=CHR$(9)
      IF key$="q" OR key$="Q" quit%=TRUE
      IF key$=CHR$(9) menu%=TRUE
      IF key$="r" OR key$="R" retry%=TRUE
      IF key$=" " THEN
        CASE stage% OF
          WHEN 3:exercise%=(exercise%+1) MOD 4
          WHEN 5:exercise%+=1
          WHEN 6:stage%=4
          WHEN 7,8:exercise%+=1
          WHEN 10:menu%=TRUE
          OTHERWISE:stage%+=1
        ENDCASE
      ENDIF
    ENDIF
  ENDIF
UNTIL quit%
ON
ENDPROC

DEF PROCkeyboardLesson(stage%,exercise%)
LOCAL target$,pool$,i%,pick%
PROClearnInit
IF stage%<1 OR stage%>10 OR stage%=9 stage%=1
keyboardStage%=stage%
CASE stage% OF
  WHEN 1:target$="asdfjkl;1234567890"
  WHEN 2:target$="aA sS dD fF zZ"
  WHEN 3
    CASE exercise% MOD 4 OF
      WHEN 0:target$=FNtr$("a small step starts a long journey","Heute gehe ich ein wenig weiter.")
      WHEN 1:target$=FNtr$("bright stars shine over calm water","Sterne spiegeln sich im stillen See.")
      WHEN 2:target$=FNtr$("slow and steady fingers find a rhythm","Meine Finger tippen im Takt.")
      OTHERWISE:target$=FNtr$("write a line and watch it come alive","Schreib eine Zeile und starte sie.")
    ENDCASE
  WHEN 4
    target$="1! 4$ 5% 7& 9( 0)"
    IF FNkeyboardLayout(0)=2 target$="1! 4$ 5% 6& 8( 9)"
  WHEN 5
    REM Draw without replacement. Q must always be available to quit.
    pool$="ABCDEFGHIJKLMNOPRSTUVWXYZ0123456789":target$=""
    FOR i%=1 TO 12
      pick%=RND(LEN(pool$))
      target$+=MID$(pool$,pick%,1)
      pool$=LEFT$(pool$,pick%-1)+MID$(pool$,pick%+1)
    NEXT
  WHEN 6:target$="aAAAa"
  WHEN 7:target$=FNcoachLine$
  WHEN 8
    courseStep%=learn%(6):coursePassed%=FALSE
    target$=FNcourseLine$(courseStep%)
  WHEN 10:target$=ownLine$
ENDCASE
PROCtypeReset(target$)
ENDPROC

DEF PROCtypeReset(target$)
PROClearnInit
typingTarget$=target$
missedHere%=FALSE:roundStreak%=0:roundBest%=0
typingGood%=0:typingErrors%=0
typingDone%=(LEN(target$)=0):typingQuit%=FALSE
typingMark%=0:typingLastTime%=0
keyboardLast$="":keyboardWrong%=FALSE:keyboardReview%=FALSE
ENDPROC

DEF PROChuntKey(key$,elapsed%)
IF LEN(key$)<>1 OR keyboardReview% OR typingDone% OR typingQuit% ENDPROC
IF ASC(key$)<32 OR ASC(key$)>126 ENDPROC
IF ASC(key$)>=97 AND ASC(key$)<=122 key$=FNkeyboardKey$(key$)
PROCtypeTimed(key$,elapsed%)
keyboardReview%=(NOT typingDone% AND NOT typingQuit%)
ENDPROC

DEF PROChuntContinue
keyboardReview%=FALSE:keyboardWrong%=FALSE:keyboardLast$=""
ENDPROC

DEF PROCtypeTimed(key$,elapsed%)
LOCAL before%,errors%,wanted$
before%=typingGood%:errors%=typingErrors%
wanted$=MID$(typingTarget$,before%+1,1)
PROCtypeKey(key$)
IF typingGood%>before% THEN
  typingLastTime%=elapsed%-typingMark%
  typingMark%=elapsed%
ENDIF
IF typingGood%<>before% OR typingErrors%<>errors% PROClearnKey(wanted$,typingErrors%<>errors%)
ENDPROC

DEF PROCtypeKey(key$)
IF LEN(key$)<>1 OR typingDone% OR typingQuit% THEN ENDPROC
IF keyboardStage%<7 AND (key$="q" OR key$="Q") THEN typingQuit%=TRUE:ENDPROC
IF ASC(key$)<32 OR ASC(key$)>126 THEN ENDPROC
keyboardLast$=key$
keyboardWrong%=(key$<>MID$(typingTarget$,typingGood%+1,1))
IF NOT keyboardWrong% THEN
  typingGood%+=1
ELSE
  typingErrors%+=1
ENDIF
typingDone%=(typingGood%=LEN(typingTarget$))
ENDPROC

DEF FNtypingAccuracy
IF typingGood%+typingErrors%=0 THEN =1
=typingGood%/(typingGood%+typingErrors%)

DEF FNtypingRate(centiseconds%)
IF centiseconds%<1 THEN centiseconds%=1
=typingGood%*6000/centiseconds%

DEF FNtypingElapsed(now%,then%)
LOCAL elapsed
elapsed=now%-then%
IF elapsed<0 elapsed+=4294967296
=elapsed

DEF FNtimeLabel$(ticks%)
=STR$(ticks% DIV 100)+"."+RIGHT$("0"+STR$(ticks% MOD 100),2)+"s"

DEF FNmeanTime
IF typingGood%=0 THEN =0
=INT(typingMark%/typingGood%+0.5)

DEF FNkeyboardLayout(change%)
PROClearnInit
learn%(7)=(learn%(7)+change%) MOD 3
=learn%(7)

DEF PROCkeyboardLayoutChange
LOCAL layout%
layout%=FNkeyboardLayout(1)
ENDPROC

DEF FNlayoutName$
IF FNkeyboardLayout(0)=1 THEN ="US QWERTY"
IF FNkeyboardLayout(0)=2 THEN ="DE QWERTZ"
="UK QWERTY"

DEF FNkeyboardKey$(key$)
LOCAL position%,shifted$
IF LEN(key$)<>1 THEN =""
IF ASC(key$)>=97 AND ASC(key$)<=122 THEN =CHR$(ASC(key$)-32)
shifted$="!"+CHR$(34)+" $%^&*()"
IF FNkeyboardLayout(0)=1 shifted$="!@#$%^&*()"
IF FNkeyboardLayout(0)=2 THEN
  shifted$="!"+CHR$(34)+" $%&/()="
  IF key$=";" THEN =","
ENDIF
IF key$=" " THEN =" "
position%=INSTR(shifted$,key$)
IF position%>0 THEN =MID$("1234567890",position%,1)
=key$

DEF FNkeyboardShift(key$)
IF LEN(key$)<>1 THEN =FALSE
IF ASC(key$)>=65 AND ASC(key$)<=90 THEN =TRUE
IF ASC(key$)>=97 AND ASC(key$)<=122 THEN =FALSE
=(FNkeyboardKey$(key$)<>key$)

DEF FNkeyboardHint$(next$)
IF keyboardStage%=6 THEN
  CASE typingGood% OF
    WHEN 0:=FNtr$("With Caps Lock off, type a small a.","Caps Lock aus. Tippe ein kleines a.")
    WHEN 1:=FNtr$("Turn Caps Lock on. Type three As.","Caps Lock an. Tippe dreimal A.")
    WHEN 4:=FNtr$("Turn Caps Lock off. Type a small a.","Caps Lock aus. Tippe ein kleines a.")
    OTHERWISE:=FNtr$("Keep typing A without holding Shift.","Tippe weiter A, ohne Shift zu halten.")
  ENDCASE
ENDIF
IF next$=" " THEN =FNtr$("Press the space bar between groups.","Zwischen den Gruppen Leertaste tippen.")
IF keyboardStage%=5 THEN
  IF keyboardReview% THEN =FNtr$("Read your result. Press Space.","Lies das Ergebnis. Dann Leertaste.")
  =FNtr$("Find the key. Either case is fine.","Finde die Taste. Groß oder klein.")
ENDIF
IF FNkeyboardShift(next$) THEN =FNtr$("Hold Shift and press ","Halte Shift und drücke ")+FNkeyboardKey$(next$)+FNtr$(" together."," dazu.")
IF keyboardStage%>=7 THEN =FNfinger$(next$)
IF keyboardStage%=2 THEN =FNtr$("Release Shift for the small letter.","Für Kleinbuchstaben Shift loslassen.")
IF keyboardStage%=4 THEN =FNtr$("Type the digit without Shift.","Tippe die Ziffer ohne Shift.")
IF keyboardStage%=3 THEN =FNtr$("Follow the line. Spaces count too.","Tippe den Satz mit Leerzeichen.")
=FNtr$("Caps Lock off. Type the teal key.","Caps Lock aus. Türkise Taste tippen.")

DEF FNkeyboardFeedback$(next$)
LOCAL message$
IF keyboardStage%=5 THEN
  IF NOT keyboardReview% THEN =FNtr$("The key lights after your answer.","Die Taste leuchtet nach der Eingabe.")
  IF NOT keyboardWrong% THEN =FNtr$("Found ","Gefunden: ")+keyboardLast$+" in "+FNtimeLabel$(typingLastTime%)+"."
  IF keyboardLast$=" " THEN =FNtr$("Expected ","Gesucht: ")+next$+FNtr$(". You pressed SPACE.",". Du hast LEER gedrückt.")
  =FNtr$("Expected ","Gesucht: ")+next$+FNtr$(". You pressed ",". Getippt: ")+keyboardLast$+"."
ENDIF
IF keyboardLast$="" THEN =FNtr$("Teal shows the key to press next.","Türkis zeigt die nächste Taste.")
IF keyboardWrong% THEN
  IF ASC(next$)>=97 AND ASC(next$)<=122 AND FNkeyboardKey$(next$)=keyboardLast$ THEN =FNtr$("Try lower case. Check Caps Lock.","Klein schreiben. Ist Caps Lock aus?")
  IF next$=" " THEN =FNtr$("A space is needed here.","Hier fehlt ein Leerzeichen.")
  IF keyboardLast$=" " THEN =FNtr$("You typed a space. Try ","Leerzeichen getippt. Versuche ")+next$+"."
  =FNtr$("You typed ","Getippt: ")+keyboardLast$+FNtr$(". Try ",". Versuche ")+next$+"."
ENDIF
IF keyboardStage%=6 THEN
  IF FNkeyboardShift(keyboardLast$) THEN =FNtr$("Received an upper-case letter.","Das war ein Großbuchstabe.")
  =FNtr$("Received a lower-case letter.","Das war ein Kleinbuchstabe.")
ENDIF
IF keyboardLast$=" " THEN =FNtr$("Space received. Keep going!","Leerzeichen erkannt. Weiter so!")
message$=FNtr$("Matched ","Richtig: ")+keyboardLast$+"."
IF next$=" " THEN =message$+FNtr$(" Next is a space."," Jetzt ein Leerzeichen.")
=message$+FNtr$(" Next is "," Weiter mit ")+next$+"."

DEF PROCkeyboardMenu
LOCAL reviews%,done%
CLS
COLOUR 2
PRINT TAB(1,0);FNtr$("KEYBOARD         L layout   ","KEYBOARD        L Belegung  ");FNlayoutName$
COLOUR 1
PRINT TAB(1,2);FNtr$("1  Find the keys     4  Symbols","1  Tasten finden    4  Sonderzeichen")
PRINT TAB(1,4);FNtr$("2  Hold Shift        5  Timed hunt","2  Shift halten     5  Auf Zeit")
PRINT TAB(1,6);FNtr$("3  Type a line       6  Caps Lock","3  Satz tippen      6  Feststelltaste")
COLOUR 2
PRINT TAB(1,8);FNtr$("7  My coach          8  Finger course","7  Mein Training     8  Fingerkurs")
PRINT TAB(1,10);FNtr$("9  My progress       0  My own line","9  Fortschritt       0  Eigener Text")
COLOUR 1
PRINT TAB(1,11);FNtr$("Space starts at 1      Q quits","Leertaste startet bei 1      Q Ende")
keyboardLast$="":keyboardWrong%=FALSE
keyboardStage%=0:typingGood%=0
PROCkeyboardDiagram("a")
reviews%=FNreviewsDue
COLOUR 2
PRINT TAB(1,27);FNtr$("9 then H history, F fingers, S plan","9 dann H Verlauf, F Finger, S Plan")
COLOUR 1
IF reviews%>0 THEN
  COLOUR 3
  PRINT TAB(1,28);FNtr$("Due now ","Fällig ");STR$(reviews%);FNtr$("    7 starts review","    7 zum Wiederholen")
  COLOUR 1
ELSE
  IF learn%(0)=0 THEN
    PRINT TAB(1,28);FNtr$("L cycles UK, US and German guides.","L wechselt zwischen UK, US und DE.")
  ELSE
    PRINT TAB(1,28);FNtr$("Lessons ","Übungen ");STR$(learn%(0));FNtr$("   Clean ","   Perfekt ");STR$(learn%(5))
  ENDIF
ENDIF
done%=0
IF learn%(435)=practiceDay% done%=learn%(439)
IF done%>=learn%(581) COLOUR 2
PRINT TAB(1,30);FNtr$("Goal ","Ziel ");FNshort$(done%);"/";STR$(learn%(581));TAB(19,30);FNtr$("Tab back to menu","Tab zum Menü")
ENDPROC

DEF PROCkeyboardDraw(elapsed%,finished%)
LOCAL heading$,next$,feedback$,action$
CLS
COLOUR 2
PRINT TAB(1,0);"KEYBOARD                    ";FNlayoutName$
COLOUR 1
CASE keyboardStage% OF
  WHEN 1:heading$=FNtr$("1 / FIND     Home row and digits","1 / FINDEN   Grundreihe und Ziffern")
  WHEN 2:heading$=FNtr$("2 / CASE     Shift for one letter","2 / SHIFT    Groß und klein")
  WHEN 3:heading$=FNtr$("3 / TYPE     Try a sentence","3 / TIPPEN   Einen Satz schreiben")
  WHEN 4:heading$=FNtr$("4 / SYMBOLS  Two signs on one key","4 / ZEICHEN  Zwei auf einer Taste")
  WHEN 5:heading$=FNtr$("5 / HUNT     Find twelve keys","5 / TEMPO    Zwölf Tasten finden")
  WHEN 6:heading$=FNtr$("6 / LOCK     Capitals in a row","6 / CAPS     Mehrere Großbuchstaben")
  WHEN 7:heading$=FNtr$("7 / COACH    ","7 / TRAINING ")+coachAim$
  WHEN 8:heading$=FNtr$("8 / FINGERS  ","8 / FINGER   ")+STR$(courseStep%+1)+"/10  "+FNcourseName$(courseStep%)
  WHEN 10:heading$=FNtr$("0 / COPY     Your own text","0 / ABSCHRIFT   Dein eigener Text")
ENDCASE
PRINT TAB(1,2);heading$
next$=MID$(typingTarget$,typingGood%+1,1)
IF keyboardReview% AND NOT keyboardWrong% next$=keyboardLast$
IF finished% THEN
  IF keyboardStage%=8 THEN
    IF coursePassed% THEN
      IF courseStep%=9 THEN
        PRINT TAB(1,4);FNtr$("Course complete! Space restarts.","Kurs geschafft! Leer beginnt neu.")
      ELSE
        PRINT TAB(1,4);FNtr$("Passed! Next drill unlocked.","Geschafft! Nächste Übung ist frei.")
      ENDIF
    ELSE
      PRINT TAB(1,4);FNtr$("Try again. Aim for 95% accuracy.","Noch einmal. Ziel sind 95% Treffer.")
    ENDIF
  ELSE
    PRINT TAB(1,4);FNtr$("Lesson complete. Check your results.","Geschafft! Sieh dir das Ergebnis an.")
  ENDIF
ELSE
  PRINT TAB(1,4);FNkeyboardHint$(next$)
ENDIF
IF keyboardStage%=5 AND NOT finished% THEN
  PRINT TAB(1,6);FNtr$("Find    ","Suche   ");next$
  COLOUR 2
  PRINT TAB(1,7);FNtr$("So far  ","Bisher  ");LEFT$(typingTarget$,typingGood%)
ELSE
  PRINT TAB(1,6);typingTarget$
  COLOUR 2
  PRINT TAB(1,6);LEFT$(typingTarget$,typingGood%)
  IF NOT finished% PRINT TAB(1+typingGood%,7);"^"
ENDIF
PROCkeyboardStats(elapsed%)
IF keyboardStage%=5 AND NOT keyboardReview% next$=""
IF keyboardStage%>=7 THEN
  COLOUR 2
  PRINT TAB(1,11);FNtr$("Streak ","In Folge ");STR$(roundStreak%);FNtr$("   Best run ","   Rekord ");STR$(roundBest%)
ENDIF
PROCkeyboardDiagram(next$)
COLOUR 1
IF finished% THEN
  action$=FNtr$("next lesson","weiter")
  IF keyboardStage%=3 action$=FNtr$("next sentence","neuer Satz")
  IF keyboardStage%=5 action$=FNtr$("new keys","neue Tasten")
  IF keyboardStage%=7 action$=FNtr$("new drill","neue Übung")
  IF keyboardStage%=8 AND NOT coursePassed% action$=FNtr$("retry","nochmals")
  IF keyboardStage%=8 AND courseStep%=9 AND coursePassed% action$=FNtr$("restart","Neustart")
  IF keyboardStage%=10 action$=FNtr$("menu","Menü")
  COLOUR 2
  PRINT TAB(1,28);FNtr$("Space ","Leertaste ");action$;FNtr$("     R repeat","   R wiederholen")
  COLOUR 1
  PRINT TAB(1,30);FNtr$("Tab lessons    Q quit","Tab Lektionen    Q Ende")
ELSE
  feedback$=FNkeyboardFeedback$(next$)
  IF keyboardWrong% COLOUR 3
  PRINT TAB(1,28);LEFT$(feedback$,38)
  COLOUR 1
  IF keyboardStage%>=7 THEN
    PRINT TAB(1,30);FNtr$("Tab lessons    You can type Q here","Tab Lektionen    Q kannst du tippen")
  ELSE
    PRINT TAB(1,30);FNtr$("Tab lessons    Q quit","Tab Lektionen    Q Ende")
  ENDIF
ENDIF
ENDPROC

DEF PROCkeyboardStats(elapsed%)
LOCAL last$,average$,row$
COLOUR 1
row$=FNtr$("Correct ","Richtig ")+STR$(typingGood%)+"/"+STR$(LEN(typingTarget$))+FNtr$("   Errors ","   Fehler ")+STR$(typingErrors%)+"   "+STR$(elapsed% DIV 100)+"s"
PRINT TAB(1,9);LEFT$(row$+STRING$(38," "),38)
IF keyboardStage%=5 THEN
  last$="--":average$="--"
  IF typingGood%>0 last$=FNtimeLabel$(typingLastTime%):average$=FNtimeLabel$(FNmeanTime)
  row$=FNtr$("Last ","Zuletzt ")+last$+FNtr$("     Average ","   Mittel ")+average$
ELSE
  row$=FNtr$("Accuracy ","Treffer ")+STR$(INT(FNtypingAccuracy*100+0.5))+"%     "+STR$(INT(FNtypingRate(elapsed%)))+FNtr$(" chars/min"," Zeichen/min")
ENDIF
PRINT TAB(1,10);LEFT$(row$+STRING$(38," "),38)
ENDPROC

DEF PROCkeyboardDiagram(next$)
LOCAL row%,i%,x%,y%,keys$,key$,expected$,colour%,last$,layout%
expected$=FNkeyboardKey$(next$):last$=FNkeyboardKey$(keyboardLast$)
layout%=FNkeyboardLayout(0)
FOR row%=0 TO 3
  CASE row% OF
    WHEN 0:keys$="1234567890-=":x%=64
    WHEN 1:keys$="QWERTYUIOP[]":x%=64
    WHEN 2:keys$="ASDFGHJKL;'":x%=112
    WHEN 3:keys$="ZXCVBNM,./":x%=208
  ENDCASE
  IF layout%=2 THEN
    CASE row% OF
      WHEN 0:keys$="1234567890"
      WHEN 1:keys$="QWERTZUIOP"
      WHEN 2:keys$="ASDFGHJKL"
      WHEN 3:keys$="YXCVBNM,.-"
    ENDCASE
  ENDIF
  y%=552-row%*92
  FOR i%=1 TO LEN(keys$)
    key$=MID$(keys$,i%,1):colour%=0
    IF keyboardWrong% AND key$=last$ colour%=3
    IF key$=expected$ colour%=2
    PROCkeyboardCap(x%+(i%-1)*96,y%,88,key$,colour%)
  NEXT
NEXT
colour%=0
IF FNkeyboardShift(next$) AND keyboardStage%<>6 AND keyboardStage%<>5 colour%=2
PROCkeyboardCap(64,184,224,"SHIFT",colour%)
colour%=0
IF keyboardStage%=6 AND (typingGood%=1 OR typingGood%=4) colour%=2
PROCkeyboardCap(296,184,224,"CAPS",colour%)
colour%=0
IF keyboardWrong% AND last$=" " colour%=3
IF next$=" " colour%=2
PROCkeyboardCap(528,184,456,FNtr$("SPACE","LEER"),colour%)
PROCkeyboardCap(992,184,224,"TAB",0)
ENDPROC

DEF PROCkeyboardCap(x%,y%,width%,label$,colour%)
LOCAL ink%
GCOL 0,colour%
RECTANGLE FILL x%,y%,width%,76
GCOL 0,1
RECTANGLE x%,y%,width%,76
ink%=1
IF colour%>0 ink%=0
GCOL 0,ink%
VDU 5
MOVE x%+(width%-LEN(label$)*32)/2,y%+56
PRINT label$;
VDU 4
ENDPROC

REM The score card stores numeric statistics only. Never save the learner's own text.
REM 0-7 lessons, hits, errors, active ticks, best clean rate, clean lessons,
REM next course drill, layout. Each symbol gets hits, errors, recent ticks
REM and a review weight. Seven of 80 slots are reserved for new symbols.
REM 328-407 review dates, 408-434 finger totals and 435-574 active days.
REM 575-580 review intervals in days, 581 daily goal in finished lessons.
DEF PROClearnInit
PRIVATE ready%
LOCAL i%,j%
IF ready% ENDPROC
DIM learn%(581),rank%(80),planDraft%(6)
PROCplanDefaults
practiceDay%=1
REM LEARN LOAD
FOR i%=0 TO 574
  IF learn%(i%)<0 OR learn%(i%)>99999999 learn%(i%)=0
NEXT
REM Keep one history entry if the local calendar moves backwards.
IF practiceDay%<learn%(435) practiceDay%=learn%(435)
IF learn%(6)>9 learn%(6)=0
IF learn%(7)>2 learn%(7)=0
FOR j%=8 TO 324 STEP 4
  IF learn%(j%+2)>6000 learn%(j%+2)=0
  IF learn%(j%+3)>12 learn%(j%+3)=0
NEXT
keySet$="fjdk slaghwertyuiopzxcvbnmq1234567890;,.!$%&()-ABCDEFGHIJKLMNOPQRSTUVWXYZ"
keyboardStage%=0:courseStep%=0:coursePassed%=FALSE:ownLine$="":focusKey$="":ready%=TRUE
focusFinger%=-1
ENDPROC

DEF PROClearnSave
REM LEARN SAVE
ENDPROC

DEF PROClearnAdd(i%,amount%)
IF amount%>0 AND amount%<=99999999-learn%(i%) learn%(i%)+=amount%
ENDPROC

DEF PROClearnKey(wanted$,wrong%)
LOCAL slot%,ticks%,rate%
REM HUNT accepts either case. Its capital prompts are not Shift drills.
IF keyboardStage%=5 AND ASC(wanted$)>=65 AND ASC(wanted$)<=90 wanted$=CHR$(ASC(wanted$)+32)
slot%=FNlearnSlot(wanted$)
IF slot%>0 THEN
  PROCplanReview(slot%,wrong%)
  PROCpracticeLog(FNfingerNumber(wanted$),wrong%,typingLastTime%)
ENDIF
IF wrong% THEN
  PROClearnAdd(2,1)
  IF slot%>0 THEN
    PROClearnAdd(slot%+1,1)
    learn%(slot%+3)+=3
    IF learn%(slot%+3)>12 learn%(slot%+3)=12
  ENDIF
  missedHere%=TRUE:roundStreak%=0
  ENDPROC
ENDIF
roundStreak%+=1
IF roundStreak%>roundBest% roundBest%=roundStreak%
PROClearnAdd(1,1)
ticks%=typingLastTime%
IF ticks%<0 ticks%=0
IF ticks%>6000 ticks%=6000
PROClearnAdd(3,ticks%)
IF slot%>0 THEN
  PROClearnAdd(slot%,1)
  IF learn%(slot%)=1 THEN
    learn%(slot%+2)=ticks%
  ELSE
    learn%(slot%+2)=(3*learn%(slot%+2)+ticks%+2) DIV 4
  ENDIF
  REM A correction is still the same attempt. Only clean recalls retire a miss.
  IF NOT missedHere% AND learn%(slot%+3)>0 learn%(slot%+3)-=1
ENDIF
missedHere%=FALSE
IF NOT typingDone% ENDPROC
PROClearnAdd(0,1)
IF typingErrors%=0 THEN
  PROClearnAdd(5,1)
  IF typingMark%>0 AND LEN(typingTarget$)>=10 THEN
    rate%=INT(FNtypingRate(typingMark%))
    IF rate%>learn%(4) learn%(4)=rate%
  ENDIF
ENDIF
IF keyboardStage%=8 AND FNtypingAccuracy>=0.95 THEN
  learn%(6)=(courseStep%+1) MOD 10
  coursePassed%=TRUE
ENDIF
ENDPROC

DEF FNlearnSlot(key$)
IF LEN(key$)<>1 OR INSTR(keySet$,key$)=0 THEN =0
=8+4*(INSTR(keySet$,key$)-1)

DEF FNkeyName$(key$)
IF key$=" " THEN =FNtr$("SPACE","LEER")
=key$

REM Earlier due dates come first. After the scheduled reviews, tackle
REM immediate misses, polish slow keys and add new ones.
DEF FNpriority(slot%)
LOCAL hits%,ticks%,credit%,due%
due%=FNreviewDay(slot%)
IF due%>0 AND due%<=practiceDay% THEN =1200000-due%
hits%=learn%(slot%):ticks%=learn%(slot%+2):credit%=learn%(slot%+3)
IF credit%>0 THEN =10000+credit%*10000+ticks%
IF hits%=0 THEN =1500
IF ticks%>=175 THEN =2000+ticks%
IF hits%<3 THEN =500+ticks%
=ticks%

DEF PROCrankKeys
LOCAL i%,slot%,score%,at%,move%
rankCount%=0
FOR i%=1 TO LEN(keySet$)
  slot%=8+(i%-1)*4
  IF learn%(slot%)+learn%(slot%+1)>0 THEN
    score%=FNpriority(slot%)
    at%=rankCount%
    REPEAT
      move%=FALSE
      IF at%>0 THEN
        IF score%>FNpriority(rank%(at%-1)) THEN
          rank%(at%)=rank%(at%-1)
          at%-=1:move%=TRUE
        ENDIF
      ENDIF
    UNTIL NOT move%
    rank%(at%)=slot%:rankCount%+=1
  ENDIF
NEXT
ENDPROC

DEF FNslotKey$(slot%)
=MID$(keySet$,1+(slot%-8) DIV 4,1)

DEF FNcoachLine$
LOCAL i%,j%,slot%,best%,score%,pick$,keys$,key$,out$
keys$=""
FOR j%=1 TO 4
  best%=-1
  FOR i%=1 TO LEN(keySet$)
    key$=MID$(keySet$,i%,1)
    slot%=8+(i%-1)*4
    score%=FNpriority(slot%)
    IF focusFinger%>=0 AND FNfingerNumber(key$)=focusFinger% score%+=1500000
    IF key$=focusKey$ score%=3000000
    IF INSTR(keys$,key$)=0 AND score%>best% THEN
      best%=score%:pick$=key$
    ENDIF
  NEXT
  IF j%=1 THEN
    coachAim$=FNtr$("Explore new keys","Neue Tasten")
    IF best%>10000 coachAim$=FNtr$("Retry ","Übe ")+FNkeyName$(pick$)
    IF best%>200000 coachAim$=FNtr$("Review ","Wiederhole ")+FNkeyName$(pick$)
    IF best%>=2000 AND best%<10000 coachAim$=FNtr$("Build speed on ","Flüssiger mit ")+FNkeyName$(pick$)
    IF best%<1500 coachAim$=FNtr$("Polish ","Festige ")+FNkeyName$(pick$)
    IF focusFinger%>=0 coachAim$=FNfingerName$(focusFinger%)
    IF focusKey$<>"" coachAim$=FNtr$("Focus on ","Schwerpunkt ")+FNkeyName$(pick$):focusKey$=""
  ENDIF
  keys$+=pick$
NEXT
focusFinger%=-1
REM Interleave the four choices with progressively longer recall intervals.
out$=""
FOR i%=1 TO 16
  out$+=MID$(keys$,VAL(MID$("1213141231423412",i%,1)),1)
NEXT
=out$

DEF FNcourseName$(step%)
CASE step% OF
  WHEN 0:=FNtr$("Index fingers","Zeigefinger")
  WHEN 1:=FNtr$("Home row","Grundreihe")
  WHEN 2:=FNtr$("Middle reaches","Mitte")
  WHEN 3:=FNtr$("Upper row","Obere Reihe")
  WHEN 4:=FNtr$("Lower row","Untere Reihe")
  WHEN 5:=FNtr$("Alternating hands","Hände wechseln")
  WHEN 6:=FNtr$("Numbers","Ziffern")
  WHEN 7:="Shift"
  WHEN 8:=FNtr$("Punctuation","Satzzeichen")
  OTHERWISE:=FNtr$("Final challenge","Abschluss")
ENDCASE

DEF FNcourseLine$(step%)
CASE step% OF
  WHEN 0:="fj jf ff jj fjfj jfjf"
  WHEN 1:=FNtr$("asdf jkl fdsa lkj fall flask","asdf jkl fdsa lkj fall glas")
  WHEN 2
    IF FNkeyboardLayout(0)=2 THEN =FNtr$("fg jh rt zu vb nm hug grunt","fg jh rt zu vb nm gut bunt")
    =FNtr$("fg jh rt yu vb nm hug grunt","fg jh rt yu vb nm gut bunt")
  WHEN 3
    IF FNkeyboardLayout(0)=2 THEN =FNtr$("qwer tzui op quiet tower","qwer tzui op quer wort")
    =FNtr$("qwer tyui op quiet tower","qwer tyui op quer wort")
  WHEN 4
    IF FNkeyboardLayout(0)=2 THEN =FNtr$("yxcv bnm zoom mix van box","yxcv bnm yoga nix box")
    =FNtr$("zxcv bnm zoom mix van box","zxcv bnm yoga nix box")
  WHEN 5:=FNtr$("ask him to jump over the gate","der ball rollt durch das tor")
  WHEN 6:="f4 j7 15 60 28 39 0123456789"
  WHEN 7:=FNtr$("aA fF kK zZ Quiz Jazz Walk","aA fF kK zZ Quiz Jazz Wald")
  WHEN 8:=FNtr$("Wait, stop. Go! 50% (1-2)","Halt, stopp. Los! 50% (1-2)")
  OTHERWISE:=FNtr$("Quick, 7 birds fly 42 miles!","Quiz, 7 mal 6 ergibt 42!")
ENDCASE

REM The expected key determines the finger at the time it was practised.
REM Changing layout later must never move old attempts to another finger.
DEF FNfingerNumber(next$)
LOCAL key$
key$=FNkeyboardKey$(next$)
IF key$=" " THEN =8
IF FNkeyboardLayout(0)=2 THEN
  IF key$="Y" THEN =0
  IF key$="Z" THEN =4
ENDIF
IF INSTR("1QAZ",key$)>0 THEN =0
IF INSTR("2WSX",key$)>0 THEN =1
IF INSTR("3EDC",key$)>0 THEN =2
IF INSTR("45RTFGVB",key$)>0 THEN =3
IF INSTR("67YUHJNM",key$)>0 THEN =4
IF INSTR("8IK,",key$)>0 THEN =5
IF INSTR("9OL.",key$)>0 THEN =6
=7

DEF FNfinger$(next$)
CASE FNfingerNumber(next$) OF
  WHEN 0:=FNtr$("Left little finger. Return to A.","Links kleiner Finger, zurück zu A.")
  WHEN 1:=FNtr$("Left ring finger. Return to S.","Links Ringfinger, zurück zu S.")
  WHEN 2:=FNtr$("Left middle finger. Return to D.","Links Mittelfinger, zurück zu D.")
  WHEN 3:=FNtr$("Left index finger. Return to F.","Links Zeigefinger, zurück zu F.")
  WHEN 4:=FNtr$("Right index finger. Return to J.","Rechts Zeigefinger, zurück zu J.")
  WHEN 5:=FNtr$("Right middle finger. Return to K.","Rechts Mittelfinger, zurück zu K.")
  WHEN 6:=FNtr$("Right ring finger. Return to L.","Rechts Ringfinger, zurück zu L.")
  WHEN 7:=FNtr$("Right little finger. Reach past L.","Rechts kleiner Finger, neben L.")
  OTHERWISE:=FNtr$("Press the space bar between groups.","Zwischen den Gruppen Leertaste tippen.")
ENDCASE

DEF FNfingerName$(number%)
CASE number% OF
  WHEN 0:=FNtr$("Left little","Links klein")
  WHEN 1:=FNtr$("Left ring","Links Ring")
  WHEN 2:=FNtr$("Left middle","Links Mittel")
  WHEN 3:=FNtr$("Left index","Links Zeige")
  WHEN 4:=FNtr$("Right index","Rechts Zeige")
  WHEN 5:=FNtr$("Right middle","Rechts Mittel")
  WHEN 6:=FNtr$("Right ring","Rechts Ring")
  WHEN 7:=FNtr$("Right little","Rechts klein")
  OTHERWISE:=FNtr$("Thumb","Daumen")
ENDCASE

REM A packed review entry has the due day in the high decimal places,
REM and the interval number in the units. Zero means never scheduled.
DEF FNreviewDay(slot%)
=learn%(328+(slot%-8) DIV 4) DIV 10

DEF FNreviewsDue
LOCAL count%,slot%,day%
count%=0
FOR slot%=8 TO 4*LEN(keySet$)+4 STEP 4
  day%=FNreviewDay(slot%)
  IF day%>0 AND day%<=practiceDay% count%+=1
NEXT
=count%

DEF PROCplanReview(slot%,wrong%)
LOCAL index%,level%,gap%
IF practiceDay%=1 ENDPROC
index%=328+(slot%-8) DIV 4
REM A miss uses the first interval. Extra practice before the due date
REM does not increase the gap or postpone a scheduled review.
IF NOT wrong% AND FNreviewDay(slot%)>practiceDay% ENDPROC
level%=learn%(index%) MOD 10+1
IF wrong% level%=1
IF level%>6 level%=6
gap%=learn%(574+level%)
learn%(index%)=(practiceDay%+gap%)*10+level%
ENDPROC

DEF PROCplanDefaults
learn%(575)=1:learn%(576)=3:learn%(577)=7
learn%(578)=14:learn%(579)=30:learn%(580)=60
learn%(581)=2
ENDPROC

REM Edit a copy. The first six intervals must never decrease.
DEF PROCplanAdjust(row%,step%)
LOCAL lo%,hi%,next%
lo%=1:hi%=60
IF row%>0 AND row%<6 lo%=planDraft%(row%-1)
IF row%<5 hi%=planDraft%(row%+1)
IF row%=6 hi%=20
next%=planDraft%(row%)+step%
IF next%>=lo% AND next%<=hi% planDraft%(row%)=next%
ENDPROC

DEF PROCeditPlan
LOCAL row%,key$,i%,unit$
FOR i%=0 TO 6:planDraft%(i%)=learn%(575+i%):NEXT
row%=0
REPEAT
  CLS:COLOUR 2
  PRINT TAB(1,0);FNtr$("MY PRACTICE PLAN","MEIN ÜBUNGSPLAN")
  COLOUR 1
  PRINT TAB(1,2);FNtr$("Each clean review moves down one row.","Jeder Erfolg führt eine Zeile tiefer.")
  PRINT TAB(1,3);FNtr$("A miss goes back to the first row.","Ein Fehler führt zurück an den Anfang.")
  FOR i%=0 TO 6
    COLOUR 1
    IF i%=row% THEN COLOUR 3:PRINT TAB(1,6+i%*2);">"
    IF i%<6 THEN
      unit$=FNtr$(" days"," Tage")
      IF planDraft%(i%)=1 unit$=FNtr$(" day"," Tag")
      PRINT TAB(3,6+i%*2);FNtr$("Review ","Stufe ");STR$(i%+1);TAB(17,6+i%*2);STR$(planDraft%(i%));unit$
    ELSE
      unit$=FNtr$(" lessons"," Übungen")
      IF planDraft%(6)=1 unit$=FNtr$(" lesson"," Übung")
      PRINT TAB(3,18);FNtr$("Daily goal","Tagesziel");TAB(17,18);STR$(planDraft%(6));unit$
    ENDIF
  NEXT
  COLOUR 2
  PRINT TAB(1,21);FNtr$("1 to 60 days in ascending order.","1 bis 60 Tage, aufsteigend sortiert.")
  PRINT TAB(1,22);FNtr$("Existing due dates stay the same.","Alte Termine bleiben erhalten.")
  IF practiceDay%=1 PRINT TAB(1,24);FNtr$("Dated reviews need the browser.","Termine brauchen den Browser.")
  COLOUR 1
  PRINT TAB(1,26);FNtr$("Up/Down select. Left/Right change.","Auf/Ab wählen. Links/Rechts ändern.")
  PRINT TAB(1,27);FNtr$("R Defaults    Tab Cancel    Enter Save","R Standard  Tab Abbruch  Enter Sichern")
  REPEAT
    key$=FNkeyboardKey$(INKEY$(10))
  UNTIL key$<>""
  CASE key$ OF
    WHEN CHR$(138):row%=(row%+1) MOD 7
    WHEN CHR$(139):row%=(row%+6) MOD 7
    WHEN CHR$(136):PROCplanAdjust(row%,-1)
    WHEN CHR$(137):PROCplanAdjust(row%,1)
    WHEN "R"
      planDraft%(0)=1:planDraft%(1)=3:planDraft%(2)=7
      planDraft%(3)=14:planDraft%(4)=30:planDraft%(5)=60:planDraft%(6)=2
    WHEN CHR$(13)
      FOR i%=0 TO 6:learn%(575+i%)=planDraft%(i%):NEXT
      PROClearnSave
      ENDPROC
    WHEN "Q":reportAction$="Q":ENDPROC
  ENDCASE
UNTIL key$=CHR$(9)
ENDPROC

DEF PROCpracticeLog(finger%,wrong%,ticks%)
LOCAL i%,base%
REM Newest day first. Only a scored attempt opens a new day.
IF learn%(435)<>practiceDay% THEN
  FOR i%=574 TO 440 STEP -1
    learn%(i%)=learn%(i%-5)
  NEXT
  learn%(435)=practiceDay%
  FOR i%=436 TO 439
    learn%(i%)=0
  NEXT
ENDIF
base%=408+3*finger%
IF wrong% THEN
  PROClearnAdd(base%+1,1):PROClearnAdd(437,1)
ELSE
  IF ticks%<0 ticks%=0
  IF ticks%>6000 ticks%=6000
  PROClearnAdd(base%,1):PROClearnAdd(base%+2,ticks%)
  PROClearnAdd(436,1):PROClearnAdd(438,ticks%)
  IF typingDone% PROClearnAdd(439,1)
ENDIF
ENDPROC

DEF FNpracticePercent(base%)
LOCAL count%
count%=learn%(base%)+learn%(base%+1)
IF count%=0 THEN =-1
=INT(100*(learn%(base%)/count%)+0.5)

DEF FNpracticeRate(base%)
LOCAL rate
IF learn%(base%+2)=0 THEN =-1
rate=6000*(learn%(base%)/learn%(base%+2))
IF rate>99999 THEN =99999
=INT(rate)

DEF FNweakestFinger
LOCAL i%,base%,percent%,worst%,slow%,rate%,pick%
worst%=101:slow%=100000:pick%=0
FOR i%=0 TO 8
  base%=408+i%*3
  percent%=FNpracticePercent(base%):rate%=FNpracticeRate(base%)
  IF rate%<0 rate%=100000
  IF percent%>=0 AND (percent%<worst% OR (percent%=worst% AND rate%<slow%)) THEN
    pick%=i%:worst%=percent%:slow%=rate%
  ENDIF
NEXT
=pick%

DEF PROCownLine
LOCAL key$,notice%
ownLine$="":notice%=FALSE
CLS
COLOUR 2
PRINT TAB(1,1);FNtr$("MY OWN LINE     Up to 36 characters","EIGENER TEXT      Bis zu 36 Zeichen")
COLOUR 1
PRINT TAB(1,4);FNtr$("Write a phrase you want to practise.","Schreibe etwas, das du üben willst.")
PRINT TAB(1,6);FNtr$("Letters A-Z, digits and spaces","Buchstaben A-Z, Ziffern, Leerzeichen")
PRINT TAB(1,7);FNtr$("Punctuation    ;,.!$%&()-","Zeichen        ;,.!$%&()-")
PRINT TAB(1,17);FNtr$("Backspace erases one character.","Rücktaste löscht ein Zeichen.")
PRINT TAB(1,19);FNtr$("Enter starts practice. Tab cancels.","Enter startet. Tab bricht ab.")
PRINT TAB(1,22);FNtr$("Your line stays in this session.","Der Text wird nicht gespeichert.")
REPEAT
  COLOUR 2
  PRINT TAB(1,11);LEFT$(ownLine$+"_"+STRING$(36," "),37)
  COLOUR 3
  PRINT TAB(1,14);STRING$(37," ")
  IF notice% PRINT TAB(1,14);FNtr$("Use the keys above. Limit 36.","Nur diese Zeichen. Maximal 36.")
  COLOUR 1
  REPEAT
    key$=INKEY$(10)
  UNTIL key$<>""
  notice%=FALSE
  IF key$=CHR$(9) ownLine$="":ENDPROC
  IF key$=CHR$(13) AND ownLine$<>"" ENDPROC
  IF key$=CHR$(8) OR key$=CHR$(127) THEN
    IF ownLine$<>"" ownLine$=LEFT$(ownLine$,LEN(ownLine$)-1)
  ELSE
    IF LEN(ownLine$)<36 AND INSTR(keySet$,key$)>0 THEN
      ownLine$+=key$
    ELSE
      notice%=TRUE
    ENDIF
  ENDIF
UNTIL FALSE
ENDPROC

DEF PROCprogress
LOCAL key$,cursor%,i%,pageType%,finger%,dayIndex%,days%,back%
reportAction$="":cursor%=0:pageType%=0
PROCrankKeys
REPEAT
  CASE pageType% OF
    WHEN 0:PROCprogressPage(cursor%)
    WHEN 1:PROChistoryPage(dayIndex%,days%)
    WHEN 2:PROCfingerPage(finger%)
  ENDCASE
  REPEAT
    key$=FNkeyboardKey$(INKEY$(10))
  UNTIL key$<>""
  back%=(key$=CHR$(9))
  IF pageType%>0 AND (back% OR key$="9") THEN
    pageType%=0:back%=FALSE
  ELSE
    CASE key$ OF
      WHEN "Q","7":reportAction$=key$
      WHEN "S":PROCeditPlan
      WHEN "H":pageType%=1:days%=FNpracticeDays:dayIndex%=0
      WHEN "F":pageType%=2:finger%=FNweakestFinger
      OTHERWISE
        CASE pageType% OF
          WHEN 0
            IF key$="X" THEN
              PROCresetBook
              PROCrankKeys:cursor%=0
            ENDIF
            IF rankCount%>0 THEN
              IF key$="P" OR key$=" " cursor%=9*(cursor% DIV 9+1)
              IF key$=CHR$(138) cursor%+=1
              IF key$=CHR$(139) cursor%-=1
              IF cursor%>=rankCount% cursor%=0
              IF cursor%<0 cursor%=rankCount%-1
              IF key$=CHR$(13) THEN
                focusKey$=FNslotKey$(rank%(cursor%))
                reportAction$="7"
              ENDIF
            ENDIF
          WHEN 1
            IF key$=CHR$(136) AND dayIndex%+1<days% dayIndex%+=1
            IF key$=CHR$(137) AND dayIndex%>0 dayIndex%-=1
          WHEN 2
            IF key$=CHR$(138) finger%=(finger%+1) MOD 9
            IF key$=CHR$(139) finger%=(finger%+8) MOD 9
            IF key$=CHR$(13) focusFinger%=finger%:reportAction$="7"
        ENDCASE
    ENDCASE
  ENDIF
UNTIL back% OR reportAction$<>""
ENDPROC

DEF PROCresetBook
LOCAL key$,i%
COLOUR 3
PRINT TAB(1,30);FNtr$("Erase all practice data? Y yes / N no","Alle Daten löschen? Y ja / N nein")
REPEAT
  key$=FNkeyboardKey$(INKEY$(10))
UNTIL key$="Y" OR key$="N" OR key$=CHR$(9)
IF key$<>"Y" ENDPROC
FOR i%=0 TO 574
  IF i%<>7 learn%(i%)=0
NEXT
PROClearnSave
ENDPROC

DEF FNpracticeDays
LOCAL days%
days%=0
WHILE days%<28
  IF learn%(435+5*days%)=0 THEN =days%
  days%+=1
ENDWHILE
=days%

DEF FNdayAgo$(stamp%)
IF practiceDay%=1 THEN =FNtr$("This run","Dieser Lauf")
IF practiceDay%=stamp% THEN =FNtr$("Today","Heute")
IF practiceDay%=stamp%+1 THEN =FNtr$("Yesterday","Gestern")
=STR$(practiceDay%-stamp%)+FNtr$(" days ago"," Tage her")

DEF FNrateLabel$(base%)
LOCAL rate%
rate%=FNpracticeRate(base%)
IF rate%<0 THEN ="--"
=STR$(rate%)

DEF PROChistoryPage(selected%,days%)
LOCAL i%,base%,peak%,x%,accuracy%,speed%,entries%,age$
CLS
COLOUR 2
PRINT TAB(1,0);FNtr$("HISTORY    Practice days ","VERLAUF    Übungstage ");STR$(days%);"/28"
COLOUR 1
IF days%=0 THEN
  PRINT TAB(1,9);FNtr$("Try a lesson to start your chart.","Eine Übung startet dein Diagramm.")
ELSE
  entries%=435+5*selected%
  age$=FNdayAgo$(learn%(entries%))
  PRINT TAB(1,2);age$;TAB(19,2);FNtr$("Lessons ","Übungen ");FNshort$(learn%(entries%+4))
  PRINT TAB(1,3);FNtr$("Hits ","Treffer ");FNshort$(learn%(entries%+1));FNtr$("   Misses ","   Fehler ");FNshort$(learn%(entries%+2))
  peak%=0
  FOR i%=0 TO days%-1
    speed%=FNpracticeRate(436+i%*5)
    IF speed%>peak% peak%=speed%
  NEXT
  COLOUR 2
  PRINT TAB(1,5);FNtr$("Accuracy ","Treffer ");STR$(FNpracticePercent(entries%+1));"%";TAB(24,5);"Max 100%"
  COLOUR 3
  PRINT TAB(1,14);FNrateLabel$(entries%+1);FNtr$(" chars/min"," Zeichen/min");TAB(24,14);"Max ";STR$(peak%)
  GCOL 0,1
  MOVE 80,612:DRAW 1200,612
  MOVE 80,324:DRAW 1200,324
  FOR i%=0 TO days%-1
    base%=436+i%*5:x%=1164-40*i%
    accuracy%=FNpracticePercent(base%):speed%=FNpracticeRate(base%)
    GCOL 0,2
    IF accuracy%>0 RECTANGLE FILL x%,620,24,accuracy%*2
    GCOL 0,3
    IF speed%>0 RECTANGLE FILL x%,332,24,INT(200*speed%/peak%)
    IF i%=selected% THEN
      GCOL 0,1
      RECTANGLE x%-8,612,36,212
      RECTANGLE x%-8,324,36,212
    ENDIF
  NEXT
  COLOUR 1
  PRINT TAB(1,23);FNtr$("Older","Älter");TAB(31,23);FNtr$("Latest","Neu")
  IF days%>1 PRINT TAB(1,25);FNtr$("Left / Right   Inspect a day","Links / Rechts    Tag ansehen")
  IF practiceDay%=1 PRINT TAB(1,25);FNtr$("Browser keeps charts across days.","Im Browser siehst du mehrere Tage.")
ENDIF
COLOUR 2
PRINT TAB(1,28);FNtr$("F Fingers    7 Coach    Tab Back","F Finger    7 Üben    Tab Zurück")
ENDPROC

DEF PROCfingerPage(selected%)
LOCAL i%,base%,accuracy%,row%,colour%
CLS
COLOUR 2
PRINT TAB(1,0);FNtr$("FINGERS        ","FINGER         ");FNlayoutName$
COLOUR 1
PRINT TAB(1,2);FNtr$("Target        Accuracy       chars/min","Finger        Treffer      Zeichen/min")
FOR i%=0 TO 8
  row%=4+2*i%:base%=408+i%*3
  accuracy%=FNpracticePercent(base%)
  COLOUR 2
  IF selected%=i% PRINT TAB(0,row%);">"
  COLOUR 1
  PRINT TAB(1,row%);FNfingerName$(i%)
  IF accuracy%<0 THEN
    PRINT TAB(23,row%);"--"
  ELSE
    colour%=2
    IF accuracy%<95 colour%=3
    GCOL 0,colour%
    IF accuracy%>0 RECTANGLE FILL 480,1000-row%*32,2*accuracy%,16
    COLOUR colour%
    PRINT TAB(23,row%);STR$(accuracy%);"%"
  ENDIF
  COLOUR 1
  PRINT TAB(32,row%);FNrateLabel$(base%)
NEXT
base%=408+3*selected%
PRINT TAB(1,22);FNtr$("Hits ","Treffer ");FNshort$(learn%(base%));FNtr$("   Misses ","   Fehler ");FNshort$(learn%(base%+1))
PRINT TAB(1,24);FNtr$("Up/Down choose. Enter trains finger.","Auf/Ab wählen. Enter übt den Finger.")
PRINT TAB(1,26);FNtr$("Amber marks accuracy below 95%.","Gelb bei weniger als 95% Treffern.")
COLOUR 2
PRINT TAB(1,28);FNtr$("H History    7 Coach    Tab Back","H Verlauf   7 Üben    Tab Zurück")
ENDPROC

DEF FNreviewLabel$(slot%)
LOCAL due%
due%=FNreviewDay(slot%)
IF due%=0 THEN =""
IF due%<=practiceDay% THEN =FNtr$("Due now","Jetzt fällig")
IF due%=practiceDay%+1 THEN =FNtr$("Due tomorrow","Morgen fällig")
="In "+STR$(due%-practiceDay%)+FNtr$(" days"," Tagen")

DEF PROCprogressPage(cursor%)
LOCAL total%,accuracy%,i%,row%,slot%,key$,delay$,pages%,page%
page%=cursor% DIV 9
total%=learn%(1)+learn%(2)
accuracy%=0
IF total%>0 accuracy%=INT(100*(learn%(1)/total%)+0.5)
pages%=1
IF rankCount%>0 pages%=(rankCount%+8) DIV 9
CLS
COLOUR 2
PRINT TAB(1,0);FNtr$("MY PROGRESS   ","FORTSCHRITT   ");STR$(page%+1);"/";STR$(pages%)
IF rankCount%>0 PRINT TAB(22,0);FNreviewLabel$(rank%(cursor%))
COLOUR 1
PRINT TAB(1,2);FNtr$("Lessons ","Übungen ");STR$(learn%(0));FNtr$("   Clean ","   Perfekt ");STR$(learn%(5))
PRINT TAB(1,3);FNtr$("Hits ","Treffer ");FNshort$(learn%(1));FNtr$("   Misses ","   Fehler ");FNshort$(learn%(2))
PRINT TAB(1,4);FNtr$("Accuracy ","Treffer ");STR$(accuracy%);"%   ";STR$(learn%(3) DIV 100);"s"
PRINT TAB(1,5);FNtr$("Best clean rate ","Fehlerfrei ");FNshort$(learn%(4));FNtr$(" chars/min"," Zeichen/min")
COLOUR 2
PRINT TAB(1,7);FNtr$("Key     Hits   Misses   Time    Review","Taste  Treffer Fehler  Zeit    Übrig")
COLOUR 1
IF rankCount%=0 PRINT TAB(1,11);FNtr$("Start with 1 or try the coach.","Starte mit 1 oder dem Training.")
FOR i%=0 TO 8
  IF page%*9+i%<rankCount% THEN
    row%=9+i%*2:slot%=rank%(page%*9+i%)
    key$=FNkeyName$(FNslotKey$(slot%))
    delay$="--"
    IF learn%(slot%)>0 delay$=FNtimeLabel$(learn%(slot%+2))
    COLOUR 2
    IF page%*9+i%=cursor% PRINT TAB(0,row%);">"
    COLOUR 1
    IF FNpriority(slot%)>=2000 COLOUR 3
    PRINT TAB(1,row%);key$;TAB(8,row%);FNshort$(learn%(slot%));TAB(16,row%);FNshort$(learn%(slot%+1))
    PRINT TAB(24,row%);delay$;TAB(34,row%);STR$(learn%(slot%+3))
  ENDIF
NEXT
COLOUR 1
PRINT TAB(1,27);FNtr$("Review falls with each clean hit.","Übrig sinkt bei jedem Soforttreffer.")
COLOUR 2
PRINT TAB(1,26);FNtr$("H History    F Fingers    S Schedule","H Verlauf    F Finger    S Zeitplan")
COLOUR 1
IF rankCount%>0 PRINT TAB(1,28);FNtr$("Up/Down select. Enter drills that key.","Auf/Ab wählen. Enter übt diese Taste.")
COLOUR 2
PRINT TAB(1,29);FNtr$("7 Coach   P Page   X Reset   Tab Back","7 Üben  P Seite  X Löschen  Tab Menü")
ENDPROC

DEF FNshort$(n%)
IF n%>999999 THEN =STR$(n% DIV 1000)+"k"
=STR$(n%)

REM Set lang% at the top to 0 for English or 1 for Deutsch.
DEF FNtr$(en$,de$)
IF lang%=1 THEN =de$
=en$
