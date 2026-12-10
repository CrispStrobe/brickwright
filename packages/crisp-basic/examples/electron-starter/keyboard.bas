REM SPDX-License-Identifier: BSD-3-Clause
REM Original new work: finger course, adaptive coaching, personal drills and timed key finding.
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
      WHEN 0:target$="a small step starts a long journey"
      WHEN 1:target$="bright stars shine over calm water"
      WHEN 2:target$="slow and steady fingers find a rhythm"
      OTHERWISE:target$="write a line and watch it come alive"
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
    WHEN 0:="With Caps Lock off, type a small a."
    WHEN 1:="Turn Caps Lock on. Type three As."
    WHEN 4:="Turn Caps Lock off. Type a small a."
    OTHERWISE:="Keep typing A without holding Shift."
  ENDCASE
ENDIF
IF next$=" " THEN ="Press the space bar between groups."
IF keyboardStage%=5 THEN
  IF keyboardReview% THEN ="Read your result. Press Space."
  ="Find the key. Either case is fine."
ENDIF
IF FNkeyboardShift(next$) THEN ="Hold Shift and press "+FNkeyboardKey$(next$)+" together."
IF keyboardStage%>=7 THEN =FNfinger$(next$)
IF keyboardStage%=2 THEN ="Release Shift for the small letter."
IF keyboardStage%=4 THEN ="Type the digit without Shift."
IF keyboardStage%=3 THEN ="Follow the line. Spaces count too."
="Caps Lock off. Type the teal key."

DEF FNkeyboardFeedback$(next$)
LOCAL message$
IF keyboardStage%=5 THEN
  IF NOT keyboardReview% THEN ="The key lights after your answer."
  IF NOT keyboardWrong% THEN ="Found "+keyboardLast$+" in "+FNtimeLabel$(typingLastTime%)+"."
  IF keyboardLast$=" " THEN ="Expected "+next$+". You pressed SPACE."
  ="Expected "+next$+". You pressed "+keyboardLast$+"."
ENDIF
IF keyboardLast$="" THEN ="Teal shows the key to press next."
IF keyboardWrong% THEN
  IF ASC(next$)>=97 AND ASC(next$)<=122 AND FNkeyboardKey$(next$)=keyboardLast$ THEN ="Try lower case. Check Caps Lock."
  IF next$=" " THEN ="A space is needed here."
  IF keyboardLast$=" " THEN ="You typed a space. Try "+next$+"."
  ="You typed "+keyboardLast$+". Try "+next$+"."
ENDIF
IF keyboardStage%=6 THEN
  IF FNkeyboardShift(keyboardLast$) THEN ="Received an upper-case letter."
  ="Received a lower-case letter."
ENDIF
IF keyboardLast$=" " THEN ="Space received. Keep going!"
message$="Matched "+keyboardLast$+"."
IF next$=" " THEN =message$+" Next is a space."
=message$+" Next is "+next$+"."

DEF PROCkeyboardMenu
CLS
COLOUR 2
PRINT TAB(1,0);"KEYBOARD         L layout   ";FNlayoutName$
COLOUR 1
PRINT TAB(1,2);"1  Find the keys     4  Symbols"
PRINT TAB(1,4);"2  Hold Shift        5  Timed hunt"
PRINT TAB(1,6);"3  Type a line       6  Caps Lock"
COLOUR 2
PRINT TAB(1,8);"7  My coach          8  Finger course"
PRINT TAB(1,10);"9  My progress       0  My own line"
COLOUR 1
PRINT TAB(1,11);"Space starts at 1      Q quits"
keyboardLast$="":keyboardWrong%=FALSE
keyboardStage%=0:typingGood%=0
PROCkeyboardDiagram("a")
COLOUR 1
IF learn%(0)=0 THEN
  PRINT TAB(1,28);"L cycles UK, US and German guides."
ELSE
  PRINT TAB(1,28);"Lessons ";STR$(learn%(0));"   Clean ";STR$(learn%(5))
ENDIF
PRINT TAB(1,30);"Tab returns here during practice."
ENDPROC

DEF PROCkeyboardDraw(elapsed%,finished%)
LOCAL heading$,next$,feedback$,action$
CLS
COLOUR 2
PRINT TAB(1,0);"KEYBOARD                    ";FNlayoutName$
COLOUR 1
CASE keyboardStage% OF
  WHEN 1:heading$="1 / FIND     Home row and digits"
  WHEN 2:heading$="2 / CASE     Shift for one letter"
  WHEN 3:heading$="3 / TYPE     Try a sentence"
  WHEN 4:heading$="4 / SYMBOLS  Two signs on one key"
  WHEN 5:heading$="5 / HUNT     Find twelve keys"
  WHEN 6:heading$="6 / LOCK     Capitals in a row"
  WHEN 7:heading$="7 / COACH    "+coachAim$
  WHEN 8:heading$="8 / FINGERS  "+STR$(courseStep%+1)+"/10  "+FNcourseName$(courseStep%)
  WHEN 10:heading$="0 / COPY     Your own text"
ENDCASE
PRINT TAB(1,2);heading$
next$=MID$(typingTarget$,typingGood%+1,1)
IF keyboardReview% AND NOT keyboardWrong% next$=keyboardLast$
IF finished% THEN
  IF keyboardStage%=8 THEN
    IF coursePassed% THEN
      IF courseStep%=9 THEN
        PRINT TAB(1,4);"Course complete! Space restarts."
      ELSE
        PRINT TAB(1,4);"Passed! Next drill unlocked."
      ENDIF
    ELSE
      PRINT TAB(1,4);"Try again. Aim for 95% accuracy."
    ENDIF
  ELSE
    PRINT TAB(1,4);"Lesson complete. Check your results."
  ENDIF
ELSE
  PRINT TAB(1,4);FNkeyboardHint$(next$)
ENDIF
IF keyboardStage%=5 AND NOT finished% THEN
  PRINT TAB(1,6);"Find    ";next$
  COLOUR 2
  PRINT TAB(1,7);"So far  ";LEFT$(typingTarget$,typingGood%)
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
  PRINT TAB(1,11);"Streak ";STR$(roundStreak%);"   Best run ";STR$(roundBest%)
ENDIF
PROCkeyboardDiagram(next$)
COLOUR 1
IF finished% THEN
  action$="next lesson"
  IF keyboardStage%=3 action$="next sentence"
  IF keyboardStage%=5 action$="new keys"
  IF keyboardStage%=7 action$="new drill"
  IF keyboardStage%=8 AND NOT coursePassed% action$="retry"
  IF keyboardStage%=8 AND courseStep%=9 AND coursePassed% action$="restart"
  IF keyboardStage%=10 action$="menu"
  COLOUR 2
  PRINT TAB(1,28);"Space ";action$;"     R repeat"
  COLOUR 1
  PRINT TAB(1,30);"Tab lessons    Q quit"
ELSE
  feedback$=FNkeyboardFeedback$(next$)
  IF keyboardWrong% COLOUR 3
  PRINT TAB(1,28);LEFT$(feedback$,38)
  COLOUR 1
  IF keyboardStage%>=7 THEN
    PRINT TAB(1,30);"Tab lessons    You can type Q here"
  ELSE
    PRINT TAB(1,30);"Tab lessons    Q quit"
  ENDIF
ENDIF
ENDPROC

DEF PROCkeyboardStats(elapsed%)
LOCAL last$,average$,row$
COLOUR 1
row$="Correct "+STR$(typingGood%)+"/"+STR$(LEN(typingTarget$))+"   Errors "+STR$(typingErrors%)+"   "+STR$(elapsed% DIV 100)+"s"
PRINT TAB(1,9);LEFT$(row$+STRING$(38," "),38)
IF keyboardStage%=5 THEN
  last$="--":average$="--"
  IF typingGood%>0 last$=FNtimeLabel$(typingLastTime%):average$=FNtimeLabel$(FNmeanTime)
  row$="Last "+last$+"     Average "+average$
ELSE
  row$="Accuracy "+STR$(INT(FNtypingAccuracy*100+0.5))+"%     "+STR$(INT(FNtypingRate(elapsed%)))+" chars/min"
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
PROCkeyboardCap(528,184,456,"SPACE",colour%)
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
DEF PROClearnInit
PRIVATE ready%
LOCAL i%,j%
IF ready% ENDPROC
DIM learn%(327),rank%(80)
REM LEARN LOAD
FOR i%=0 TO 327
  IF learn%(i%)<0 OR learn%(i%)>99999999 learn%(i%)=0
NEXT
IF learn%(6)>9 learn%(6)=0
IF learn%(7)>2 learn%(7)=0
FOR j%=8 TO 324 STEP 4
  IF learn%(j%+2)>6000 learn%(j%+2)=0
  IF learn%(j%+3)>12 learn%(j%+3)=0
NEXT
keySet$="fjdk slaghwertyuiopzxcvbnmq1234567890;,.!$%&()-ABCDEFGHIJKLMNOPQRSTUVWXYZ"
keyboardStage%=0:courseStep%=0:coursePassed%=FALSE:ownLine$="":focusKey$="":ready%=TRUE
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
IF key$=" " THEN ="SPACE"
=key$

REM Errors dominate. If no misses remain, polish slow keys and add new ones.
DEF FNpriority(slot%)
LOCAL hits%,ticks%,credit%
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
    IF key$=focusKey$ score%=200000
    IF INSTR(keys$,key$)=0 AND score%>best% THEN
      best%=score%:pick$=key$
    ENDIF
  NEXT
  IF j%=1 THEN
    coachAim$="Explore new keys"
    IF best%>10000 coachAim$="Retry "+FNkeyName$(pick$)
    IF best%>=2000 AND best%<10000 coachAim$="Build speed on "+FNkeyName$(pick$)
    IF best%<1500 coachAim$="Polish "+FNkeyName$(pick$)
    IF focusKey$<>"" coachAim$="Focus on "+FNkeyName$(pick$):focusKey$=""
  ENDIF
  keys$+=pick$
NEXT
REM Interleave the four choices with progressively longer recall intervals.
out$=""
FOR i%=1 TO 16
  out$+=MID$(keys$,VAL(MID$("1213141231423412",i%,1)),1)
NEXT
=out$

DEF FNcourseName$(step%)
CASE step% OF
  WHEN 0:="Index fingers"
  WHEN 1:="Home row"
  WHEN 2:="Middle reaches"
  WHEN 3:="Upper row"
  WHEN 4:="Lower row"
  WHEN 5:="Alternating hands"
  WHEN 6:="Numbers"
  WHEN 7:="Shift"
  WHEN 8:="Punctuation"
  OTHERWISE:="Final challenge"
ENDCASE

DEF FNcourseLine$(step%)
CASE step% OF
  WHEN 0:="fj jf ff jj fjfj jfjf"
  WHEN 1:="asdf jkl fdsa lkj fall flask"
  WHEN 2
    IF FNkeyboardLayout(0)=2 THEN ="fg jh rt zu vb nm hug grunt"
    ="fg jh rt yu vb nm hug grunt"
  WHEN 3
    IF FNkeyboardLayout(0)=2 THEN ="qwer tzui op quiet tower"
    ="qwer tyui op quiet tower"
  WHEN 4
    IF FNkeyboardLayout(0)=2 THEN ="yxcv bnm zoom mix van box"
    ="zxcv bnm zoom mix van box"
  WHEN 5:="ask him to jump over the gate"
  WHEN 6:="f4 j7 15 60 28 39 0123456789"
  WHEN 7:="aA fF kK zZ Quiz Jazz Walk"
  WHEN 8:="Wait, stop. Go! 50% (1-2)"
  OTHERWISE:="Quick, 7 birds fly 42 miles!"
ENDCASE

DEF FNfinger$(next$)
LOCAL key$
key$=FNkeyboardKey$(next$)
IF FNkeyboardLayout(0)=2 THEN
  IF key$="Y" THEN ="Left little finger. Return to A."
  IF key$="Z" THEN ="Right index finger. Return to J."
ENDIF
IF INSTR("1QAZ",key$)>0 THEN ="Left little finger. Return to A."
IF INSTR("2WSX",key$)>0 THEN ="Left ring finger. Return to S."
IF INSTR("3EDC",key$)>0 THEN ="Left middle finger. Return to D."
IF INSTR("45RTFGVB",key$)>0 THEN ="Left index finger. Return to F."
IF INSTR("67YUHJNM",key$)>0 THEN ="Right index finger. Return to J."
IF INSTR("8IK,",key$)>0 THEN ="Right middle finger. Return to K."
IF INSTR("9OL.",key$)>0 THEN ="Right ring finger. Return to L."
="Right little finger. Reach past L."

DEF PROCownLine
LOCAL key$,notice%
ownLine$="":notice%=FALSE
CLS
COLOUR 2
PRINT TAB(1,1);"MY OWN LINE     Up to 36 characters"
COLOUR 1
PRINT TAB(1,4);"Write a phrase you want to practise."
PRINT TAB(1,6);"Letters A-Z, digits and spaces"
PRINT TAB(1,7);"Punctuation    ;,.!$%&()-"
PRINT TAB(1,17);"Backspace erases one character."
PRINT TAB(1,19);"Enter starts practice. Tab cancels."
PRINT TAB(1,22);"Your line stays in this session."
REPEAT
  COLOUR 2
  PRINT TAB(1,11);LEFT$(ownLine$+"_"+STRING$(36," "),37)
  COLOUR 3
  PRINT TAB(1,14);STRING$(37," ")
  IF notice% PRINT TAB(1,14);"Use the keys above. Limit 36."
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
LOCAL key$,cursor%,i%
reportAction$="":cursor%=0
PROCrankKeys
REPEAT
  PROCprogressPage(cursor%)
  REPEAT
    key$=FNkeyboardKey$(INKEY$(10))
  UNTIL key$<>""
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
  IF key$="X" THEN
    COLOUR 3
    PRINT TAB(1,30);"Erase all practice data? Y yes / N no"
    REPEAT
      key$=FNkeyboardKey$(INKEY$(10))
    UNTIL key$="Y" OR key$="N" OR key$=CHR$(9)
    IF key$="Y" THEN
      FOR i%=0 TO 327
        IF i%<>7 learn%(i%)=0
      NEXT
      PROClearnSave
      PROCrankKeys:cursor%=0
    ENDIF
  ENDIF
  IF key$="Q" OR key$="7" reportAction$=key$
UNTIL key$=CHR$(9) OR reportAction$<>""
ENDPROC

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
PRINT TAB(1,0);"MY PROGRESS   ";STR$(page%+1);"/";STR$(pages%)
COLOUR 1
PRINT TAB(1,2);"Lessons ";STR$(learn%(0));"   Clean ";STR$(learn%(5))
PRINT TAB(1,3);"Hits ";FNshort$(learn%(1));"   Misses ";FNshort$(learn%(2))
PRINT TAB(1,4);"Accuracy ";STR$(accuracy%);"%   ";STR$(learn%(3) DIV 100);"s"
PRINT TAB(1,5);"Best clean rate ";FNshort$(learn%(4));" chars/min"
COLOUR 2
PRINT TAB(1,7);"Key     Hits   Misses   Time    Review"
COLOUR 1
IF rankCount%=0 PRINT TAB(1,11);"Start with 1 or try the coach."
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
PRINT TAB(1,27);"Review falls with each clean hit."
IF rankCount%>0 PRINT TAB(1,28);"Up/Down select. Enter drills that key."
COLOUR 2
PRINT TAB(1,29);"7 Coach   P Page   X Reset   Tab Back"
ENDPROC

DEF FNshort$(n%)
IF n%>999999 THEN =STR$(n% DIV 1000)+"k"
=STR$(n%)
