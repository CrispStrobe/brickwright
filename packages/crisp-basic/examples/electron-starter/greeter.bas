REM SPDX-License-Identifier: BSD-3-Clause
REM Original new work: a visitor book that learns a greeting for each name.
PROCmain
END

DEF PROCmain
LOCAL key$
MODE 1
OFF
COLOUR 0,17,30,47
COLOUR 1,250,240,211
COLOUR 2,93,221,197
COLOUR 3,255,176,97
COLOUR 128:COLOUR 1
PROCgreeterInit
greeterGuided%=(Z%=&454C53 AND T%>0)
REPEAT
  IF greeterSlot%<0 PROCgreeterMeet
  IF NOT greeterQuit% THEN
    PROCgreeterCard
    key$=FNgreeterChoice$("GNSTMFALPQ")
    CASE key$ OF
      WHEN "G":greeterLine%=(greeterLine%+1) MOD 3
      WHEN "N":greeterSlot%=-1
      WHEN "A":greeterGuided%=TRUE:greeterSlot%=-1
      WHEN "S":PROCgreeterStyle
      WHEN "T":PROCgreeterTeach
      WHEN "M":PROCgreeterMood
      WHEN "F":PROCgreeterConfirm
      WHEN "L":PROCgreeterLab
      WHEN "P":PROCgreeterPredict
    ENDCASE
  ENDIF
UNTIL greeterQuit%
ON
ENDPROC

DEF PROCgreeterInit
PRIVATE allocated%
LOCAL i%
IF NOT allocated% THEN
  DIM visitor$(7),phrase$(7),style%(7),visits%(7)
  DIM reply%(31),custom$(31),learn%(7)
  REM LEARN LOAD
  allocated%=TRUE
ENDIF
FOR i%=0 TO 7
  PROCgreeterDefaults(i%)
  visitor$(i%)="":phrase$(i%)="":style%(i%)=1:visits%(i%)=0
NEXT
greeterSlot%=-1:greeterCount%=0:greeterLine%=0
greeterGuided%=FALSE:greeterQuit%=FALSE:greeterMood%=0:greeterStreak%=0
greeterTurn%=learn%(5) MOD 60
ENDPROC

DEF FNtrim$(text$)
WHILE LEN(text$)>0 AND LEFT$(text$,1)=" "
  text$=MID$(text$,2)
ENDWHILE
WHILE LEN(text$)>0 AND RIGHT$(text$,1)=" "
  text$=LEFT$(text$,LEN(text$)-1)
ENDWHILE
=text$

DEF FNgreeterUpper$(text$)
LOCAL i%,c%,result$
result$=""
FOR i%=1 TO LEN(text$)
  c%=ASC(MID$(text$,i%,1))
  IF c%>=97 AND c%<=122 c%-=32
  IF c%=228 OR c%=246 OR c%=252 c%-=32
  result$+=CHR$(c%)
NEXT
=result$

REM Prefer an existing visitor even when a lower numbered page is empty.
DEF FNgreeterVisit(name$)
LOCAL i%,empty%,match%
name$=FNtrim$(name$)
IF name$="" OR LEN(name$)>24 =FALSE
empty%=-1:match%=-1
FOR i%=0 TO 7
  IF visitor$(i%)="" AND empty%<0 empty%=i%
  IF FNgreeterUpper$(visitor$(i%))=FNgreeterUpper$(name$) match%=i%
NEXT
IF match%<0 THEN
  IF empty%<0 =FALSE
  match%=empty%:visitor$(match%)=name$
  greeterCount%+=1
ENDIF
greeterSlot%=match%:greeterLine%=0
visits%(match%)+=1
PROCgreeterCount(0)
IF visits%(match%)>1 PROCgreeterCount(1)
PROCgreeterRecord
=TRUE

DEF PROCgreeterLearn(words$)
words$=FNtrim$(words$)
IF greeterSlot%<0 OR words$="" OR LEN(words$)>34 ENDPROC
IF words$="-" words$=""
IF phrase$(greeterSlot%)<>words$ AND words$<>"" THEN PROCgreeterCount(2):PROCgreeterRecord
phrase$(greeterSlot%)=words$
ENDPROC

DEF PROCgreeterForget
IF greeterSlot%<0 ENDPROC
PROCgreeterDefaults(greeterSlot%)
visitor$(greeterSlot%)="":phrase$(greeterSlot%)=""
style%(greeterSlot%)=1:visits%(greeterSlot%)=0
greeterCount%-=1:greeterSlot%=-1:greeterMood%=0
ENDPROC

DEF PROCgreeterMeet
LOCAL name$,ready%,notice$
greeterMood%=0:ready%=FALSE:notice$=""
IF greeterGuided% PROCgreeterMood
WHILE NOT ready% AND NOT greeterQuit%
  PROCgreeterBook(notice$)
  name$=FNgreeterRead$(24)
  IF name$="" AND NOT greeterQuit% THEN
    greeterGuided%=NOT greeterGuided%
    greeterMood%=0:notice$=""
    IF greeterGuided% PROCgreeterMood
  ELSE
    IF NOT greeterQuit% ready%=FNgreeterVisit(name$)
    IF NOT ready% notice$="Full. Type a listed name, then use F."
  ENDIF
ENDWHILE
IF greeterQuit% ENDPROC
IF greeterGuided% AND visits%(greeterSlot%)=1 PROCgreeterTeach
ENDPROC

DEF PROCgreeterBook(notice$)
LOCAL i%,line%
PROCgreeterHeading("Visitor book")
COLOUR 1
PRINT TAB(2,7);"Type a name and press Return."
PRINT TAB(2,8);"Names and words stay in this book."
COLOUR 2
PRINT TAB(2,11);"THIS SESSION ONLY"
IF greeterCount%=0 THEN
  COLOUR 1
  PRINT TAB(2,13);"Teach me a line for each visitor."
  PRINT TAB(2,15);"Come back with the same name"
  PRINT TAB(2,16);"and see what I say."
ELSE
  line%=12
  FOR i%=0 TO 7
    IF visitor$(i%)<>"" THEN
      COLOUR 1
      PRINT TAB(2,line%);visitor$(i%)
      COLOUR 3
      IF phrase$(i%)<>"" PRINT TAB(29,line%);"learned"
      line%+=1
    ENDIF
  NEXT
ENDIF
COLOUR 3
PRINT TAB(2,21);notice$
COLOUR 2
PRINT TAB(2,23);"Your name (up to 24 characters)"
IF greeterGuided% THEN
  PRINT TAB(2,28);"Blank + Return for quick greetings."
ELSE
  PRINT TAB(2,28);"Blank + Return for a guided chat."
ENDIF
ENDPROC

DEF PROCgreeterMood
LOCAL key$
PROCgreeterHeading("How is today going?")
COLOUR 1
PRINT TAB(2,8);"Pick a feeling for this visit."
PRINT TAB(2,10);"1   Full of energy"
PRINT TAB(2,12);"2   Curious"
PRINT TAB(2,14);"3   A little tired"
PRINT TAB(2,16);"0   Skip this question"
COLOUR 2
PRINT TAB(2,20);"My responses are written rules."
PRINT TAB(2,21);"L lets you change what I say"
PRINT TAB(2,22);"for each feeling and visitor."
PRINT TAB(2,29);"0-3 choose                  Q quit"
key$=FNgreeterChoice$("0123Q")
IF NOT greeterQuit% greeterMood%=VAL(key$)
ENDPROC

DEF PROCgreeterTeach
LOCAL words$
PROCgreeterHeading("Teach me a greeting")
COLOUR 1
PRINT TAB(2,7);"When this name comes back..."
COLOUR 2
PRINT TAB(2,9);visitor$(greeterSlot%)
COLOUR 1
PRINT TAB(2,12);"What should I say?"
PRINT TAB(2,14);"Try   Ready for another adventure?"
IF phrase$(greeterSlot%)<>"" THEN
  COLOUR 3
  PRINT TAB(2,17);"Current greeting"
  PRINT TAB(2,18);phrase$(greeterSlot%)
ENDIF
COLOUR 2
PRINT TAB(2,23);"New greeting (up to 34 characters)"
PRINT TAB(2,28);"Blank keeps it. A single - clears it."
words$=FNgreeterRead$(34)
IF NOT greeterQuit% PROCgreeterLearn(words$)
ENDPROC

DEF PROCgreeterStyle
LOCAL key$
PROCgreeterHeading("Choose a voice")
COLOUR 1
PRINT TAB(2,8);"1   Warm      A cosy welcome"
PRINT TAB(2,11);"2   Formal    The royal treatment"
PRINT TAB(2,14);"3   Playful   Let the parade begin!"
COLOUR 2
PRINT TAB(2,20);"Only changes this visitor's voice."
PRINT TAB(2,29);"1-3 choose                  Q quit"
key$=FNgreeterChoice$("123Q")
IF NOT greeterQuit% style%(greeterSlot%)=VAL(key$):greeterLine%=0
ENDPROC

DEF PROCgreeterConfirm
LOCAL key$
PROCgreeterHeading("Forget a visitor?")
COLOUR 3
PRINT TAB(2,10);visitor$(greeterSlot%)
COLOUR 1
PRINT TAB(2,13);"Remove this page, its greeting,"
PRINT TAB(2,14);"rules, voice and visit count?"
COLOUR 2
PRINT TAB(2,20);"Y forget    N keep    Q quit"
key$=FNgreeterChoice$("YNQ")
IF key$="Y" PROCgreeterForget
ENDPROC

DEF PROCgreeterCard
LOCAL i%,voice$
i%=greeterSlot%
voice$="Warm"
IF style%(i%)=2 voice$="Formal"
IF style%(i%)=3 voice$="Playful"
IF visits%(i%)=1 THEN
  PROCgreeterHeading("A new visitor")
ELSE
  PROCgreeterHeading("I remember you!")
ENDIF
COLOUR 2
PRINT TAB(2,7);voice$;" voice   /   Visit ";visits%(i%)
COLOUR 1
PROCgreet(visitor$(i%),style%(i%),greeterLine%)
COLOUR 3
IF phrase$(i%)<>"" THEN
  PRINT TAB(2,13);phrase$(i%)
ELSE
  PRINT TAB(2,13);"T teaches me your own greeting."
ENDIF
COLOUR 1
PRINT TAB(2,16);FNgreeterReply$(greeterMood%)
GCOL 0,2:MOVE 64,430:DRAW 1216,430
COLOUR 2
PRINT TAB(2,20);"T  Teach or edit    N  Next visitor"
PRINT TAB(2,22);"S  Style            G  Greet again"
PRINT TAB(2,24);"M  Mood             F  Forget"
PRINT TAB(2,26);"L  Rules and trace  P  Predict"
PRINT TAB(2,28);"A  Guided chat      Q  Quit"
COLOUR 1
PRINT TAB(2,30);"Closing the book clears every page."
ENDPROC

DEF PROCgreet(name$,voice%,number%)
CASE voice% OF
  WHEN 1
    PRINT TAB(2,9);"Hello, ";name$;"!"
    CASE number% MOD 3 OF
      WHEN 0:PRINT TAB(2,10);"I kept a window seat for you."
      WHEN 1:PRINT TAB(2,10);"Shall we put the kettle on?"
      WHEN 2:PRINT TAB(2,10);"The last biscuit is yours."
    ENDCASE
  WHEN 2
    PRINT TAB(2,9);"Welcome, ";name$;"."
    CASE number% MOD 3 OF
      WHEN 0:PRINT TAB(2,10);"Your carriage awaits."
      WHEN 1:PRINT TAB(2,10);"I have reserved the west tower."
      WHEN 2:PRINT TAB(2,10);"Your name is in the royal register."
    ENDCASE
  WHEN 3
    PRINT TAB(2,9);"Cheers for ";name$;"!"
    CASE number% MOD 3 OF
      WHEN 0:PRINT TAB(2,10);"Strike up the kazoo orchestra!"
      WHEN 1:PRINT TAB(2,10);"Here comes a parade of tiny robots."
      WHEN 2:PRINT TAB(2,10);"A shower of commas for our guest!"
    ENDCASE
ENDCASE
ENDPROC

DEF PROCgreeterHeading(title$)
LOCAL x%
CLS
COLOUR 2
PRINT TAB(2,1);"G R E E T E R    ";greeterCount%;"/8"
COLOUR 3
PRINT TAB(2,4);title$
REM A little postage stamp above the visitor's card.
GCOL 0,1:RECTANGLE 976,850,222,142
GCOL 0,3:CIRCLE FILL 1126,946,22
GCOL 0,2
MOVE 988,868:DRAW 1050,944:DRAW 1100,886:DRAW 1138,910:DRAW 1186,868
FOR x%=988 TO 1180 STEP 24
  MOVE x%,858:DRAW x%+10,858
NEXT
ENDPROC

DEF FNgreeterChoice$(options$)
LOCAL key$
REPEAT
  key$=FNgreeterUpper$(INKEY$(10))
UNTIL LEN(key$)=1 AND INSTR(options$,key$)>0
IF key$="Q" greeterQuit%=TRUE
=key$

REM Keep the line within the card. An overflow must be edited before Return.
DEF FNgreeterRead$(limit%)
LOCAL words$,key$,extra%,ready%
words$="":extra%=0:ready%=FALSE
REPEAT
  COLOUR 1
  PRINT TAB(2,25);SPC(37)
  PRINT TAB(2,25);">";words$;"_"
  COLOUR 3
  IF extra%>0 THEN
    PRINT TAB(2,30);SPC(36)
    PRINT TAB(2,30);"Backspace to remove excess: ";extra%
  ELSE
    PRINT TAB(2,30);"Return accepts. Q + Return quits.  "
  ENDIF
  REPEAT
    key$=INKEY$(10)
  UNTIL key$<>""
  CASE ASC(key$) OF
    WHEN 8,127
      IF extra%>0 THEN
        extra%-=1
      ELSE
        IF LEN(words$)>0 words$=LEFT$(words$,LEN(words$)-1)
      ENDIF
    WHEN 13:ready%=(extra%=0)
    OTHERWISE
      REM Accept German Latin-1 letters, keeping cursor and function codes out.
      IF (ASC(key$)>=32 AND ASC(key$)<=126) OR INSTR(CHR$(196)+CHR$(214)+CHR$(220)+CHR$(223)+CHR$(228)+CHR$(246)+CHR$(252),key$)>0 THEN
        IF LEN(words$)<limit% THEN words$+=key$ ELSE extra%+=1
      ENDIF
  ENDCASE
UNTIL ready%
words$=FNtrim$(words$)
IF FNgreeterUpper$(words$)="Q" greeterQuit%=TRUE
=words$

REM Each visitor owns four IF/THEN rules. Only anonymous counters can
REM leave this activity. A forgotten page reverts to the original rules.
DEF PROCgreeterDefaults(slot%)
LOCAL mood%,index%
FOR mood%=0 TO 3
  index%=slot%*4+mood%
  reply%(index%)=mood%:custom$(index%)=""
NEXT
ENDPROC

DEF PROCgreeterCount(index%)
IF learn%(index%)<9999 learn%(index%)+=1
ENDPROC

DEF PROCgreeterRecord
REM LEARN SAVE
ENDPROC

DEF FNgreeterFeeling$(mood%)
CASE mood% OF
  WHEN 1:="Lively"
  WHEN 2:="Curious"
  WHEN 3:="Tired"
ENDCASE
="Skipped"

DEF FNgreeterAction$(number%)
CASE number% OF
  WHEN 1:="1 Music"
  WHEN 2:="2 Experiment"
  WHEN 3:="3 Quiet"
  WHEN 4:="T My own reply"
ENDCASE
="0 Return visit"

DEF FNgreeterReply$(mood%)
LOCAL index%
index%=greeterSlot%*4+mood%
CASE reply%(index%) OF
  WHEN 1:="Let's put that energy into a tune."
  WHEN 2:="What happens if you change my words?"
  WHEN 3:="We can sit quietly for a while."
  WHEN 4:=custom$(index%)
ENDCASE
="Try N and type this name again."

DEF PROCgreeterRule(mood%,number%,words$)
LOCAL index%
IF greeterSlot%<0 OR mood%<0 OR mood%>3 OR number%<0 OR number%>4 ENDPROC
index%=greeterSlot%*4+mood%
words$=FNtrim$(words$)
IF number%=4 THEN
  IF words$="" OR LEN(words$)>34 ENDPROC
  IF words$="-" THEN number%=mood%:words$=""
ELSE
  words$=""
ENDIF
IF reply%(index%)=number% AND custom$(index%)=words$ ENDPROC
reply%(index%)=number%:custom$(index%)=words$
PROCgreeterCount(3):PROCgreeterRecord
ENDPROC

DEF PROCgreeterLab
LOCAL mood%,i%,key$,words$,done%
mood%=greeterMood%:done%=FALSE
REPEAT
  PROCgreeterHeading("Rules for this visitor")
  COLOUR 1:PRINT TAB(2,6);visitor$(greeterSlot%)
  COLOUR 2:PRINT TAB(2,8);"IF mood";TAB(19,8);"THEN reply"
  FOR i%=0 TO 3
    COLOUR 1
    IF i%=mood% THEN COLOUR 3:PRINT TAB(1,10+i%);">"
    PRINT TAB(3,10+i%);i%;" ";FNgreeterFeeling$(i%);TAB(19,10+i%);FNgreeterAction$(reply%(greeterSlot%*4+i%))
  NEXT
  COLOUR 2:PRINT TAB(2,15);"Result for ";FNgreeterFeeling$(mood%)
  COLOUR 1:PRINT TAB(2,16);FNgreeterReply$(mood%)
  PRINT TAB(2,18);"Visits ";learn%(0);TAB(20,18);"Returns ";learn%(1)
  PRINT TAB(2,19);"Phrases ";learn%(2);TAB(20,19);"Rules edited ";learn%(3)
  PRINT TAB(2,20);"Trials ";learn%(7);TAB(20,20);"Best streak ";learn%(6)
  PRINT TAB(2,21);"Predictions ";learn%(4);"/";learn%(5)
  COLOUR 2
  PRINT TAB(2,23);"0-3  Edit a mood     G  Try on card"
  PRINT TAB(2,25);"Arrows  Test another feeling"
  PRINT TAB(2,27);"Space  Back to card          Q Quit"
  key$=FNgreeterChoice$("0123G Q"+CHR$(138)+CHR$(139)+CHR$(136)+CHR$(137))
  CASE key$ OF
    WHEN " ","Q":done%=TRUE
    WHEN "G":greeterMood%=mood%:done%=TRUE
    WHEN CHR$(138),CHR$(137):mood%=(mood%+1) MOD 4
    WHEN CHR$(139),CHR$(136):mood%=(mood%+3) MOD 4
    OTHERWISE
      mood%=VAL(key$)
      PROCgreeterHeading("Change one rule")
      COLOUR 2:PRINT TAB(2,7);"IF ";FNgreeterFeeling$(mood%);" THEN"
      COLOUR 1:PRINT TAB(2,9);FNgreeterReply$(mood%)
      FOR i%=0 TO 4
        PRINT TAB(4,12+i%*2);FNgreeterAction$(i%)
      NEXT
      COLOUR 2
      PRINT TAB(2,23);"0-3 or T replaces the reply."
      PRINT TAB(2,26);"Space  Keep it               Q Quit"
      key$=FNgreeterChoice$("0123T Q")
      IF key$="T" THEN
        PROCgreeterHeading("Write your own reply")
        PRINT TAB(2,8);"IF ";FNgreeterFeeling$(mood%);" THEN"
        COLOUR 1:PRINT TAB(2,10);FNgreeterReply$(mood%)
        PRINT TAB(2,14);"Try   Shall we start a puzzle?"
        PRINT TAB(2,21);"Blank keeps it. - restores default."
        COLOUR 2:PRINT TAB(2,23);"Reply (up to 34 characters)"
        words$=FNgreeterRead$(34)
        IF NOT greeterQuit% PROCgreeterRule(mood%,4,words$)
      ELSE
        IF INSTR("0123",key$)>0 PROCgreeterRule(mood%,VAL(key$),"")
      ENDIF
  ENDCASE
  IF NOT done% AND NOT greeterQuit% THEN PROCgreeterCount(7):PROCgreeterRecord
UNTIL done% OR greeterQuit%
ENDPROC

REM Ask about real data. Predictions never change the current visitor.
DEF PROCgreeterPredict
LOCAL kind%,mood%,presses%,key$,expected$,options$,done%,i%
done%=FALSE
REPEAT
  kind%=greeterTurn% MOD 3
  mood%=(greeterMood%+greeterTurn% DIV 3) MOD 4
  presses%=1+(greeterTurn% DIV 3) MOD 5
  PROCgreeterHeading("What will I say?")
  COLOUR 1:PRINT TAB(2,6);visitor$(greeterSlot%)
  options$="123"
  CASE kind% OF
    WHEN 0
      PRINT TAB(2,8);"Suppose my visitor chose"
      COLOUR 3:PRINT TAB(2,10);FNgreeterFeeling$(mood%)
      COLOUR 1:PRINT TAB(2,12);"Which reply would I use?"
      FOR i%=0 TO 4
        PRINT TAB(4,14+i%);FNgreeterAction$(i%)
      NEXT
      options$="0123T"
      expected$=MID$(options$,reply%(greeterSlot%*4+mood%)+1,1)
    WHEN 1
      PRINT TAB(2,8);"My three greetings repeat in order."
      PRINT TAB(2,10);"Current line ";greeterLine%+1
      COLOUR 3:PRINT TAB(2,12);"Number of G presses ";presses%
      COLOUR 1:PRINT TAB(2,14);"Which line will come up?"
      PRINT TAB(2,16);"1   First    2   Second    3   Third"
      expected$=STR$(1+(greeterLine%+presses%) MOD 3)
    WHEN 2
      PRINT TAB(2,8);"Now someone types this name"
      COLOUR 3:PRINT TAB(2,10);FNgreeterUpper$(visitor$(greeterSlot%))
      COLOUR 1:PRINT TAB(2,12);"Which voice will they hear?"
      PRINT TAB(2,15);"1  Warm     2  Formal     3  Playful"
      expected$=STR$(style%(greeterSlot%))
  ENDCASE
  COLOUR 2:PRINT TAB(2,29);"Choose or Space to leave     Q Quit"
  key$=FNgreeterChoice$(options$+" Q")
  IF key$=" " OR greeterQuit% THEN
    done%=TRUE
  ELSE
    PROCgreeterMark(key$=expected$)
    IF key$=expected$ THEN PRINT TAB(2,20);"Correct!" ELSE PRINT TAB(2,20);"Check again. Answer ";expected$
    COLOUR 1
    CASE kind% OF
      WHEN 0
        PRINT TAB(2,22);FNgreeterFeeling$(mood%);" -> ";FNgreeterAction$(reply%(greeterSlot%*4+mood%))
        PRINT TAB(2,23);FNgreeterReply$(mood%)
      WHEN 1
        PRINT TAB(2,22);"After 3 we go back to line 1."
        PRINT TAB(2,23);greeterLine%+1;" + ";presses%;" -> ";expected$
      WHEN 2
        PRINT TAB(2,22);"Case does not matter in this book."
        PRINT TAB(2,23);"Page ";greeterSlot%+1;" -> ";visitor$(greeterSlot%)
    ENDCASE
    COLOUR 3
    PRINT TAB(2,26);"Correct ";learn%(4);"/";learn%(5);TAB(23,26);"Streak ";greeterStreak%
    COLOUR 2:PRINT TAB(2,29);"P  Next   Space  Back        Q Quit"
    key$=FNgreeterChoice$("P Q")
    done%=(key$<>"P")
  ENDIF
UNTIL done%
ENDPROC

DEF PROCgreeterMark(correct%)
greeterTurn%=(greeterTurn%+1) MOD 60
PROCgreeterCount(5)
IF correct% THEN
  PROCgreeterCount(4)
  IF greeterStreak%<9999 greeterStreak%+=1
  IF greeterStreak%>learn%(6) learn%(6)=greeterStreak%
ELSE
  greeterStreak%=0
ENDIF
PROCgreeterRecord
ENDPROC
