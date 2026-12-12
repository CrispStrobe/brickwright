REM SPDX-License-Identifier: BSD-3-Clause
REM Original new work: elapsed-time clock activity.
lang%=0
PROCmain
END

DEF PROCmain
LOCAL h%,m%,s%,shown%,key$
MODE 1
COLOUR 0,9,18,30
COLOUR 1,233,239,246
COLOUR 2,98,226,190
COLOUR 3,252,95,95
COLOUR 1
OFF
clockView%=3
PROCclockRestore(TIME)
REPEAT
IF NOT clockShared% THEN
CLS
PRINT FNtr$("CLOCK - set a time","CLOCK - Uhr stellen")
PRINT FNtr$("Hours, minutes, seconds then Return.","Stunde, Minute, Sekunde. Jeweils Enter.")
PRINT FNtr$("Return now for 12:00:00. Q to finish.","Enter für 12:00:00. Q beendet.")
PRINT
h%=FNclockRead(FNtr$("Hours (0-23): ","Stunde (0-23): "),23)
IF h%=-1 ON:ENDPROC
IF h%=-2 THEN
h%=12:m%=0:s%=0
ELSE
m%=FNclockRead(FNtr$("Minutes (0-59): ","Minute (0-59): "),59)
IF m%<0 ON:ENDPROC
s%=FNclockRead(FNtr$("Seconds (0-59): ","Sekunde (0-59): "),59)
IF s%<0 ON:ENDPROC
ENDIF
PROCclockSet(h%,m%,s%,TIME)
ENDIF
shown%=-1
REPEAT
PROCclockAdvance(TIME)
IF clockSeconds%<>shown% PROCclockDraw:shown%=clockSeconds%
key$=FNclockUpper$(INKEY$(5))
IF key$>="1" AND key$<="3" clockView%=VAL(key$):shown%=-1
IF key$="L" THEN
  PROCclockLesson
  shown%=-1
  IF lessonQuit% key$="Q"
ENDIF
IF key$="4" key$="R"
IF key$=" " clockView%=clockView% MOD 3+1:shown%=-1
UNTIL key$="Q" OR key$="R"
PROCclockStore(TIME)
clockShared%=FALSE
UNTIL key$="Q"
ON
ENDPROC

DEF PROCclockRestore(tick%)
clockShared%=(Z%=&454C53 AND V%=&434C4B AND X%>=0 AND X%<86400)
IF NOT clockShared% ENDPROC
PROCclockSet(X% DIV 3600,(X% DIV 60) MOD 60,X% MOD 60,W%)
PROCclockAdvance(tick%)
ENDPROC

DEF PROCclockStore(tick%)
IF Z%<>&454C53 ENDPROC
PROCclockAdvance(tick%)
X%=clockSeconds%:V%=&434C4B
REM Retain the fraction by storing the tick at the last whole second.
W%=clockLastTick%-clockRemainder%
ENDPROC

DEF FNclockValid(h%,m%,s%)
=(h%>=0 AND h%<24 AND m%>=0 AND m%<60 AND s%>=0 AND s%<60)

DEF FNclockDigits(value$,maximum%)
LOCAL i%,valid%,code%
valid%=(LEN(value$)>0 AND LEN(value$)<=2)
FOR i%=1 TO LEN(value$)
code%=ASC(MID$(value$,i%,1))
IF code%<48 OR code%>57 valid%=FALSE
NEXT
IF valid% IF VAL(value$)>maximum% valid%=FALSE
=valid%

DEF FNclockRead(prompt$,maximum%)
LOCAL value$,valid%
REPEAT
PRINT prompt$;
INPUT LINE value$
IF FNclockUpper$(value$)="Q" =-1
IF value$="" AND maximum%=23 =-2
valid%=FNclockDigits(value$,maximum%)
IF NOT valid% PRINT FNtr$("Use a whole number in the range.","Ganze Zahl im Bereich eingeben.")
UNTIL valid%
=VAL(value$)

DEF PROCclockSet(h%,m%,s%,tick%)
clockView%=3
clockSeconds%=h%*3600+m%*60+s%
clockLastTick%=tick%
clockRemainder%=0
ENDPROC

DEF PROCclockAdvance(tick%)
LOCAL elapsed,total,whole%
elapsed=1.0*tick%-clockLastTick%
IF elapsed<0 elapsed=elapsed+4294967296
total=clockRemainder%+elapsed
whole%=INT(total/100)
clockRemainder%=total-whole%*100.0
clockSeconds%=(clockSeconds%+whole%) MOD 86400
clockLastTick%=tick%
ENDPROC

DEF FNclockTwo$(number%)
=RIGHT$("0"+STR$(number%),2)

DEF FNclockText$
=FNclockTwo$(clockSeconds% DIV 3600)+":"+FNclockTwo$((clockSeconds% DIV 60) MOD 60)+":"+FNclockTwo$(clockSeconds% MOD 60)

DEF PROCclockDraw
CLS
COLOUR 2
PRINT TAB(1,0);FNtr$("CLOCK - follow the hands","CLOCK - Folge den Zeigern")
COLOUR 1
PRINT TAB(1,2);FNtr$("1 hands   2 digits   3 both   4 set","1 Zeiger  2 Ziffern  3 beide  4 Zeit")
IF clockView%=2 THEN
  PROCclockDigital
ELSE
  IF clockView%<>1 COLOUR 2:PRINT TAB(16,4);FNclockText$
  PROCclockFace(clockSeconds%,TRUE)
  COLOUR 1:PRINT TAB(2,28);FNtr$("Hour","Stunde")
  COLOUR 2:PRINT TAB(12,28);"Minute"
  COLOUR 3:PRINT TAB(25,28);FNtr$("Second","Sekunde")
ENDIF
COLOUR 1:PRINT TAB(0,30);FNtr$("Space cycle   L lesson   R set   Q quit","Leer Ansicht  L Übung  R stellen  Q aus")
ENDPROC

DEF PROCclockFace(value%,showSecond%)
LOCAL i%,r%,angle,hours,minutes,seconds,x%,y%,label$
  GCOL 0,2
  CIRCLE 640,480,332
  FOR i%=0 TO 59
    r%=308
    IF i% MOD 5=0 r%=292
    angle=2*PI*i%/60
    MOVE 640+r%*SIN(angle),480+r%*COS(angle)
    DRAW 640+318*SIN(angle),480+318*COS(angle)
  NEXT
  GCOL 0,1
  VDU 5
  FOR i%=1 TO 12
    angle=PI*i%/6:label$=STR$(i%)
    x%=640+258*SIN(angle)-16*LEN(label$)
    y%=496+258*COS(angle)
    MOVE x%,y%:PRINT label$;
  NEXT
  VDU 4
  seconds=value% MOD 60
  minutes=(value% DIV 60) MOD 60+seconds/60
  hours=(value% DIV 3600) MOD 12+minutes/60
  PROCclockHand(hours*PI/6,152,1)
  PROCclockHand(minutes*PI/30,224,2)
  IF showSecond% PROCclockHand(seconds*PI/30,284,3)
  GCOL 0,1:CIRCLE FILL 640,480,11
ENDPROC

DEF PROCclockDigital
LOCAL i%,x%,text$,digit$
text$=FNclockText$:x%=96
GCOL 0,2
RECTANGLE 44,316,1192,392
FOR i%=1 TO 8
  digit$=MID$(text$,i%,1)
  IF digit$=":" THEN
    GCOL 0,1
    CIRCLE FILL x%+32,558,14
    CIRCLE FILL x%+32,456,14
    x%+=80
  ELSE
    PROCclockDigit(x%,VAL(digit$)):x%+=156
  ENDIF
NEXT
COLOUR 2
PRINT TAB(6,24);FNtr$("HOURS","STUNDEN")
PRINT TAB(16,24);FNtr$("MINUTES","MINUTEN")
PRINT TAB(28,24);FNtr$("SECONDS","SEKUNDEN")
ENDPROC

DEF PROCclockDigit(x%,digit%)
LOCAL mask%
REM Seven segment bits run clockwise from the top, then across the middle.
mask%=VAL(MID$("063006091079102109125007127111",digit%*3+1,3))
GCOL 0,2
IF mask% AND 1 RECTANGLE FILL x%+16,624,94,16
IF mask% AND 2 RECTANGLE FILL x%+110,520,16,104
IF mask% AND 4 RECTANGLE FILL x%+110,400,16,104
IF mask% AND 8 RECTANGLE FILL x%+16,384,94,16
IF mask% AND 16 RECTANGLE FILL x%,400,16,104
IF mask% AND 32 RECTANGLE FILL x%,520,16,104
IF mask% AND 64 RECTANGLE FILL x%+16,504,94,16
ENDPROC

DEF PROCclockHand(angle,length%,colour%)
GCOL 0,colour%
MOVE 640,480
DRAW 640+length%*SIN(angle),480+length%*COS(angle)
ENDPROC

DEF FNclockUpper$(key$)
IF LEN(key$)<>1 =key$
IF ASC(key$)>=97 AND ASC(key$)<=122 =CHR$(ASC(key$)-32)
=key$

REM Each exercise uses a separate dial. The collection clock never pauses.
DEF PROCclockLesson
LOCAL key$
PROClessonStart(0)
REPEAT
  PROClessonDraw
  key$=FNclockUpper$(GET$)
  PROClessonAct(key$)
UNTIL lessonQuit% OR lessonExit%
ENDPROC

DEF PROClessonStart(offset%)
lessonScore%=0:lessonQuit%=FALSE:lessonExit%=FALSE
lessonOffset%=offset% MOD 12
PROClessonRound(1)
ENDPROC

DEF PROClessonRound(round%)
lessonRound%=round%:lessonTyped$="":lessonHint%=FALSE
lessonChecked%=FALSE:lessonRight%=FALSE:lessonTries%=0:lessonInvalid%=FALSE
lessonDelta%=0:lessonSet%=FALSE:lessonRevealed%=FALSE
CASE round% OF
  WHEN 1:lessonStart%=9*60+15:lessonSet%=TRUE
  WHEN 2:lessonStart%=14*60+35
  WHEN 3:lessonStart%=12*60+50:lessonDelta%=25
  WHEN 4:lessonStart%=6*60+7:lessonDelta%=-20
  WHEN 5:lessonStart%=18*60+53:lessonSet%=TRUE
  WHEN 6:lessonStart%=23*60+48:lessonDelta%=37
  OTHERWISE:ENDPROC
ENDCASE
IF round%<6 lessonStart%=(lessonStart%+lessonOffset%*60) MOD 1440
lessonAnswer%=(1440+lessonStart%+lessonDelta%) MOD 1440
lessonGuess%=(lessonStart% DIV 60)*60
ENDPROC

DEF FNlessonTime$(minutes%)
=FNclockTwo$(minutes% DIV 60)+":"+FNclockTwo$(minutes% MOD 60)

DEF PROClessonAct(key$)
LOCAL change%,h%,m%,code%
IF key$="Q" lessonQuit%=TRUE:ENDPROC
IF key$="L" lessonExit%=TRUE:ENDPROC
IF lessonRound%=7 THEN
  IF key$=" " OR key$=CHR$(13) PROClessonStart(lessonOffset%+1)
  ENDPROC
ENDIF
IF key$="N" OR ((key$=" " OR key$=CHR$(13)) AND lessonRight%) PROClessonRound(lessonRound%+1):ENDPROC
IF lessonRight% OR key$="" ENDPROC
IF key$="H" lessonHint%=NOT lessonHint%:ENDPROC
IF key$="A" THEN
  lessonRevealed%=TRUE:lessonGuess%=lessonAnswer%:lessonTyped$=""
  lessonRight%=TRUE:lessonChecked%=TRUE:lessonInvalid%=FALSE:ENDPROC
ENDIF
code%=ASC(key$):change%=0
IF code%=136 change%=-1
IF code%=137 change%=1
IF code%=138 change%=-60
IF code%=139 change%=60
IF change%<>0 THEN
  lessonGuess%=(lessonGuess%+1440+change%) MOD 1440
  lessonTyped$="":lessonInvalid%=FALSE:lessonChecked%=FALSE:ENDPROC
ENDIF
IF code%=8 OR code%=127 THEN
  IF LEN(lessonTyped$)>0 lessonTyped$=LEFT$(lessonTyped$,LEN(lessonTyped$)-1)
  lessonInvalid%=FALSE:lessonChecked%=FALSE:ENDPROC
ENDIF
IF INSTR("0123456789",key$)>0 THEN
  IF LEN(lessonTyped$)=4 lessonTyped$=""
  lessonTyped$+=key$:lessonInvalid%=FALSE:lessonChecked%=FALSE:ENDPROC
ENDIF
IF key$<>CHR$(13) AND key$<>" " ENDPROC
IF LEN(lessonTyped$)>0 THEN
  h%=VAL(LEFT$(lessonTyped$,2)):m%=VAL(RIGHT$(lessonTyped$,2))
  lessonInvalid%=(LEN(lessonTyped$)<>4 OR NOT FNclockValid(h%,m%,0))
  IF lessonInvalid% ENDPROC
  lessonGuess%=60*h%+m%:lessonTyped$=""
ENDIF
lessonTries%+=1:lessonChecked%=TRUE
lessonRight%=(lessonAnswer%=lessonGuess%)
IF lessonRight% AND lessonTries%=1 lessonScore%+=1
ENDPROC

DEF PROClessonDraw
LOCAL dial%,label$,words$
CLS
COLOUR 2:PRINT TAB(1,0);FNtr$("CLOCK LAB    ","UHRÜBUNG     ");lessonScore%;" / 6"
IF lessonRound%=7 THEN
  COLOUR 1:PRINT TAB(2,9);FNtr$("Six rounds complete.","Sechs Runden geschafft.")
  PRINT TAB(2,12);FNtr$("First try","Auf Anhieb");"   ";lessonScore%;" / 6"
  COLOUR 2:PRINT TAB(2,17);FNtr$("Space for six more    L live time","Leer neue Runde    L zur Uhr")
  ENDPROC
ENDIF
COLOUR 1:PRINT TAB(26,0);FNtr$("Round ","Runde ");lessonRound%;"/6"
label$=FNtr$("AM","vorm.")
IF lessonStart%>=720 label$=FNtr$("PM","nachm.")
words$=FNtr$("Read the dial","Lies die Uhr ab")
IF lessonDelta%>0 words$=STR$(lessonDelta%)+FNtr$(" minutes later"," Minuten später")
IF lessonDelta%<0 words$=STR$(-lessonDelta%)+FNtr$(" minutes earlier"," Minuten früher")
IF lessonSet% THEN
  dial%=lessonGuess%:words$=FNtr$("Set the hands to ","Stell die Zeiger auf ")+FNlessonTime$(lessonAnswer%)
ELSE
  dial%=lessonStart%:words$=words$+"   ("+label$+")"
ENDIF
PRINT TAB(1,2);words$
IF lessonHint% THEN
  COLOUR 2:PRINT TAB(1,3);FNtr$("One mark = 1 min. One number = 5 min.","Ein Strich = 1 Min. Eine Zahl = 5 Min.")
ELSE
  PRINT TAB(1,3);FNtr$("Type HHMM or use arrows. Enter checks.","SSMM oder Pfeile. Enter zum Prüfen.")
ENDIF
COLOUR 2:PRINT TAB(1,4);FNtr$("Guess  ","Tipp   ");
IF LEN(lessonTyped$)>0 THEN PRINT LEFT$(lessonTyped$+"____",4); ELSE PRINT FNlessonTime$(lessonGuess%);
IF lessonInvalid% COLOUR 3:PRINT TAB(16,4);FNtr$("Use 0000 to 2359","0000 bis 2359 eingeben")
IF lessonChecked% AND NOT lessonRight% COLOUR 3:PRINT TAB(16,4);FNtr$("Try again","Versuch es erneut")
IF lessonRight% THEN
  IF lessonRevealed% THEN PRINT TAB(16,4);FNtr$("Answer. Enter next","Lösung. Enter weiter") ELSE PRINT TAB(16,4);FNtr$("Correct! Enter next","Richtig! Enter weiter")
ENDIF
PROCclockFace(dial%*60,FALSE)
COLOUR 1:PRINT TAB(1,28);FNtr$("Up/down hours   Left/right minutes","Auf/ab Stunden   Links/rechts Minuten")
COLOUR 2:PRINT TAB(1,29);FNtr$("H hint   A answer   N skip","H Tipp   A Lösung   N weiter")
COLOUR 1:PRINT TAB(1,30);FNtr$("L live time   Q finish","L zur Uhr   Q Ende")
ENDPROC

REM Set lang% at the top to 0 for English or 1 for Deutsch.
DEF FNtr$(en$,de$)
IF lang%=1 THEN =de$
=en$
