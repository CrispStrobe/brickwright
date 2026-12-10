REM SPDX-License-Identifier: BSD-3-Clause
REM Original new work: welcome, activity browser and shared clock.
PROCmain
END

DEF PROCmain
LOCAL key$,choice$,choice%,quit%,returning%,switching%,info%
PROCmenuInit
REM Static integers survive CHAIN. Reserve S..Z for this collection only.
REM S = visited mask; T = guided position; U/Y = selection/page; Z = launcher; V/W/X = clock cookie/tick/seconds.
returning%=(Z%=&454C53)
REM A language change preserves progress but does not complete an activity.
switching%=(Z%=&454C54)
IF returning% OR switching% THEN
  IF U%>=0 AND U%<19 THEN
    menuSelection%=U%:menuPage%=FNmenuPage(U%)
    IF returning% S%=S% OR (1 << U%)
  ENDIF
ENDIF
IF NOT (returning% OR switching%) V%=0:T%=0:S%=0
Z%=0
PROCmenuPalette
IF switching% AND Y%<>-1 THEN
  REM On language switches Y holds the screen to resume, not a page number.
  IF Y%=-2 PROCtourIndex(1)
  IF Y%=-3 PROCtourIndex(15)
  IF Y%>=1 AND Y%<=18 PROCtourBrowse(Y%)
ELSE
  IF NOT returning% THEN
    key$=FNwelcomeKey$
    IF key$="q" OR key$="Q" THEN Z%=0:ON:ENDPROC
    IF FNmenuUpper$(key$)="G" PROCtourIndex(1)
  ELSE
    IF T%>0 AND T%<=18 THEN
      IF T%=14 OR T%=18 THEN
        T%=0:menuNotice$="Tour complete. Choose another activity."
      ELSE
        PROCtourBrowse(T%+1)
      ENDIF
    ENDIF
  ENDIF
ENDIF
quit%=FALSE
REPEAT
  PROCmenuPalette
  PROCmenuDraw
  choice$=FNmenuRead$
  IF choice$="Q" quit%=TRUE
  IF choice$="N" OR choice$="P" PROCmenuMove(9)
  IF choice$="T" PROCmenuSetClock
  IF choice$="L" OR choice$="EN" OR choice$="DE" THEN
    IF choice$<>menuLang$ PROCswitchLanguage(0)
    choice$=""
  ENDIF
  IF choice$="H" PROCmenuHelp
  IF choice$="G" PROCtourIndex(1)
  IF choice$="B" PROCtourIndex(15)
  IF LEFT$(choice$,1)="?" THEN
    info%=FNmenuChoice(MID$(choice$,2))
    IF LEN(choice$)=1 info%=menuSelection%+1
    IF info%>0 THEN
      key$=FNmenuInfo$(info%-1)
      choice$=""
      IF key$=CHR$(13) OR key$=" " choice$=STR$(info%)
    ELSE
      menuNotice$="Try ?3 or ?piano for activity help."
    ENDIF
  ENDIF
  choice%=FNmenuChoice(choice$)
  IF choice$="D" choice%=18
  IF choice%>0 THEN
    menuSelection%=choice%-1:menuPage%=FNmenuPage(menuSelection%)
    IF choice%=18 THEN
      key$=FNwelcomeKey$
      IF key$="q" OR key$="Q" quit%=TRUE
      IF FNmenuUpper$(key$)="G" PROCtourIndex(1)
    ELSE
      T%=0:Y%=menuPage%:U%=menuSelection%
      PROClaunch(menuNames$(menuSelection%))
    ENDIF
  ENDIF
  IF choice%=0 AND choice$<>"" AND INSTR("|N|P|T|H|Q|G|B|","|"+choice$+"|")=0 AND LEFT$(choice$,1)<>"?" menuNotice$="Unknown choice. Try a name, 1-19 or H."
UNTIL quit%
Z%=0:V%=0:U%=0:Y%=0:T%=0:S%=0
CLS
COLOUR 3
PRINT "Thanks for exploring Electron Starter."
PRINT "Try changing a few lines next time."
ON
ENDPROC

DEF PROCmenuInit
menuLang$="EN"
menuOtherLanguage$="Deutsch"
menuPrefix$="":menuOther$="de-intro.bbc"
IF menuLang$="DE" menuPrefix$="de-":menuOther$="intro.bbc"
DIM menuNames$(18),menuNotes$(18),menuControls$(18),menuTry$(18),tourOrder%(18)
menuNames$(0)="clock":menuNotes$(0)="Hands, digits and a shared time"
menuControls$(0)="1 hands. 2 digits. 3 both. L lesson."
menuTry$(0)="Set 23:59:55; watch midnight pass."
menuNames$(1)="sketch":menuNotes$(1)="Draw in colour; undo and redo"
menuControls$(1)="1-7 ink. 8 move. R mirror. G fill. H."
menuTry$(1)="Draw a house, undo a line, redo it."
menuNames$(2)="piano":menuNotes$(2)="Play, record and replay a tune"
menuControls$(2)="Tab layout. 1 edit. 3 ear test. ? help"
menuTry$(2)="Play A S D F G. Return to replay."
menuNames$(3)="marslander":menuNotes$(3)="Read the instruments, land safely"
menuControls$(3)="Z/X rotate. Space puff. B burn. L log."
menuTry$(3)="Press T to ride along. L reviews."
menuNames$(4)="keyboard":menuNotes$(4)="Train the keys you find tricky"
menuControls$(4)="7 coach. 8 course. 9 stats. 0 custom."
menuTry$(4)="Try 1, type xa, press Tab, then 9."
menuNames$(5)="dodgems":menuNotes$(5)="Outsmart a rival on two courses"
menuControls$(5)="P pause. J junction. U undo. H help."
menuTry$(5)="Try T, 4, I, J. Compare 5 next time."
menuNames$(6)="biorhythms":menuNotes$(6)="Explore dates and sine curves"
menuControls$(6)="Return demo. Arrows browse. 1-3 focus."
menuTry$(6)="Try 28/02/2000 and 01/03/2000."
menuNames$(7)="gomoku":menuNotes$(7)="Test a move or play five in a row"
menuControls$(7)="L level. E test. Space place. V wins."
menuTry$(7)="Try T three times, then H and E."
menuNames$(8)="message":menuNotes$(8)="Learn the cassette controls"
menuControls$(8)="Space flip. L practise. Q finish."
menuTry$(8)="In the lab, stop before you flip."
menuNames$(9)="patterns":menuNotes$(9)="Make a new kaleidoscope"
menuControls$(9)="F family. G guides. S save. B compare."
menuTry$(9)="Type 34, F twice, D. Count the petals."
menuNames$(10)="bugzap":menuNotes$(10)="Aim, fire and build a hit streak"
menuControls$(10)="Z/X move. Space fire. C test. L log."
menuTry$(10)="Try B for Storm, then L to compare."
menuNames$(11)="island":menuNotes$(11)="Explore waves and sail a course"
menuControls$(11)="W waves. S sail. T wind. H help."
menuTry$(11)="Pause, change the waves and step."
menuNames$(12)="planets":menuNotes$(12)="Orbits, wire spheres and depth"
menuControls$(12)="J contact. V orbits. E ellipse. H help"
menuTry$(12)="Try V, 4, E five times. Compare A, F."
menuNames$(13)="greeter":menuNotes$(13)="Teach and test a greeting"
menuControls$(13)="T teach. L rules. P predict. N next."
menuTry$(13)="Enter a name, then try L and 2."
menuNames$(14)="rivergame":menuNotes$(14)="Five ways across the river"
menuControls$(14)="L lab. B guide. H hint. U undo."
menuTry$(14)="Press L and C to predict a crossing."
menuNames$(15)="turtle":menuNotes$(15)="Draw with commands and repeats"
menuControls$(15)="F/B steps. GRID or FREE. LIST shapes."
menuTry$(15)="A square: REPEAT 4 [F 140; L 90]"
menuNames$(16)="solver":menuNotes$(16)="Build a maze; step through search"
menuControls$(16)="T walk. Enter commands. G free. P run."
menuTry$(16)="Enter, then MAZE 7, then LAB."
menuNames$(17)="intro":menuNotes$(17)="See the welcome demonstration"
menuControls$(17)="G tour. Space browse. L EN/DE. Q quit."
menuTry$(17)="Press G then H for the first steps."
menuNames$(18)="bye":menuNotes$(18)="Code your own farewell"
menuControls$(18)="L lab. N ideas. Space farewell."
menuTry$(18)="In the lab edit, step, then run."
REM Welcome at zero. Stops 1-14 follow the index. Book activities 15-18.
tourOrder%()=17,4,1,2,5,6,0,7,8,9,3,10,11,12,18,13,14,15,16
menuPage%=0:menuSelection%=0:menuNotice$=""
ENDPROC

DEF PROCmenuDraw
LOCAL index%,row%,group$
CLS
COLOUR 2:PRINT TAB(1,0);"ELECTRON STARTER"
COLOUR 2:PRINT TAB(20,0);menuLang$;"   L ";menuOtherLanguage$
COLOUR 3:PRINT TAB(1,1);"19 activities to play, learn and edit"
COLOUR 1:PRINT TAB(1,3);"CHOOSE AN ACTIVITY             ";menuPage%+1;"/2"
FOR index%=menuPage%*9 TO menuPage%*9+8+menuPage%
  row%=5+index%-menuPage%*9
  group$="Side A"
  IF index%=3 OR (index%>=9 AND index%<=12) OR index%=18 group$="Side B"
  IF index%>=13 AND index%<=16 group$="Book"
  IF index%=17 group$="Welcome"
  COLOUR 3
  IF index%=menuSelection% THEN
    COLOUR 130:COLOUR 0
    PRINT TAB(0,row%);">";SPC(38)
  ENDIF
  PRINT TAB(1,row%);RIGHT$(" "+STR$(index%+1),2);"  ";FNmenuUpper$(menuNames$(index%))
  PRINT TAB(19,row%);group$
  IF (S% AND (1 << index%))<>0 PRINT TAB(30,row%);"visited"
  COLOUR 128
NEXT
GCOL 0,1:LINE 32,506,1240,506
COLOUR 2:PRINT TAB(1,17);FNmenuUpper$(menuNames$(menuSelection%));"     Tab for a challenge"
COLOUR 3:PRINT TAB(1,19);menuNotes$(menuSelection%)
COLOUR 1:PRINT TAB(1,21);menuControls$(menuSelection%)
GCOL 0,1:LINE 32,284,1240,284
COLOUR 3:PRINT TAB(1,24);"Arrows browse   Return play   Tab info"
PRINT TAB(1,25);"G tour   B book   H help   T clock"
PRINT TAB(1,26);"L language / Sprache   EN / DE"
COLOUR 1:PRINT TAB(1,27);"Type name, number or Q then Return"
COLOUR 2:PRINT TAB(1,30);menuNotice$
menuNotice$=""
COLOUR 3
ENDPROC

DEF FNmenuPage(index%)
IF index%<9 =0
=1

DEF PROCmenuMove(delta%)
IF ABS(delta%)=9 THEN
  IF menuSelection%<9 THEN
    menuSelection%+=9
  ELSE
    menuSelection%-=9
    IF menuSelection%>8 menuSelection%=8
  ENDIF
ELSE
  menuSelection%=(menuSelection%+delta%+38) MOD 19
ENDIF
menuPage%=FNmenuPage(menuSelection%)
ENDPROC

DEF FNmenuRead$
LOCAL key$,text$,code%
text$=""
REPEAT
  PRINT TAB(1,29);LEFT$(text$+"_"+STRING$(37," "),38)
  key$=GET$:code%=ASC(key$)
  IF code%=136 OR code%=137 OR code%=138 OR code%=139 THEN
    IF code%=136 OR code%=137 PROCmenuMove(9)
    IF code%=138 PROCmenuMove(1)
    IF code%=139 PROCmenuMove(-1)
    text$="":PROCmenuDraw
  ENDIF
  IF code%=9 THEN ="?"+STR$(menuSelection%+1)
  IF code%=8 OR code%=127 THEN
    IF LEN(text$)>0 text$=LEFT$(text$,LEN(text$)-1)
  ENDIF
  IF code%>=32 AND code%<=126 AND LEN(text$)<36 text$+=key$
UNTIL code%=13 OR code%=10
text$=FNmenuTrim$(FNmenuUpper$(text$))
IF text$="" text$=STR$(menuSelection%+1)
=text$

DEF FNmenuChoice(text$)
LOCAL index%,choice%
text$=FNmenuTrim$(FNmenuUpper$(text$))
choice%=FNmenuNumber(text$)
IF choice%>0 THEN =choice%
FOR index%=0 TO 18
  IF text$=FNmenuUpper$(menuNames$(index%)) choice%=index%+1
NEXT
=choice%

DEF FNmenuTrim$(text$)
WHILE LEN(text$)>0 AND LEFT$(text$,1)=" "
  text$=MID$(text$,2)
ENDWHILE
WHILE LEN(text$)>0 AND RIGHT$(text$,1)=" "
  text$=LEFT$(text$,LEN(text$)-1)
ENDWHILE
=text$

DEF FNmenuInfo$(index%)
LOCAL key$
CLS
COLOUR 2:PRINT TAB(1,2);FNmenuUpper$(menuNames$(index%))
COLOUR 3:PRINT TAB(1,4);menuNotes$(index%)
COLOUR 1:PRINT TAB(1,7);"CONTROLS"
COLOUR 3:PRINT TAB(1,9);menuControls$(index%)
IF index%=17 THEN
  PRINT TAB(1,11);"Q exits from the welcome screen."
ELSE
  PRINT TAB(1,11);"Q returns here from the activity."
ENDIF
COLOUR 1:PRINT TAB(1,14);"TRY THIS"
COLOUR 3:PRINT TAB(1,16);menuTry$(index%)
COLOUR 1:PRINT TAB(1,19);"EXPLORE THE CODE"
COLOUR 3:PRINT TAB(1,21);menuPrefix$;menuNames$(index%);".bas"
PRINT TAB(1,23);"Change one number and run it again."
COLOUR 2:PRINT TAB(1,27);"Return/Space play. Any other key back."
key$=GET$
=key$

DEF PROCmenuHelp
LOCAL key$
CLS
COLOUR 2:PRINT TAB(1,2);"YOUR FIRST FIVE MINUTES"
COLOUR 3
PRINT TAB(1,5);"1  KEYBOARD: get comfortable typing."
PRINT TAB(1,8);"2  SKETCH or PIANO: make something."
PRINT TAB(1,11);"3  RIVERGAME: reason through a puzzle."
PRINT TAB(1,14);"4  TURTLE: give the computer commands."
COLOUR 1:PRINT TAB(1,18);"FIND YOUR WAY"
COLOUR 3
PRINT TAB(1,20);"Arrows browse; Return starts a program."
PRINT TAB(1,22);"Tab or ?piano shows an activity card."
PRINT TAB(1,24);"Names and numbers work on either page."
PRINT TAB(1,25);"G cassette tour. B book. T set clock."
PRINT TAB(1,26);"N/P turn page. D repeats the welcome."
PRINT TAB(1,27);"Q in an activity returns to INTRO."
COLOUR 2:PRINT TAB(1,29);"Press any key to return to the menu."
key$=GET$
ENDPROC

DEF PROCmenuPalette
MODE 1
OFF
COLOUR 0,10,16,24
COLOUR 1,94,196,151
COLOUR 2,255,204,102
COLOUR 3,237,241,234
COLOUR 3
ENDPROC

DEF FNmenuNumber(text$)
LOCAL i%,digit%
IF LEN(text$)<1 OR LEN(text$)>2 THEN =0
FOR i%=1 TO LEN(text$)
  digit%=ASC(MID$(text$,i%,1))
  IF digit%<48 OR digit%>57 THEN =0
NEXT
digit%=VAL(text$)
IF digit%<1 OR digit%>19 THEN =0
=digit%

DEF FNmenuUpper$(text$)
LOCAL i%,code%,result$
IF LEN(text$)=0 THEN =""
result$=""
FOR i%=1 TO LEN(text$)
  code%=ASC(MID$(text$,i%,1))
  IF code%>=97 AND code%<=122 code%-=32
  result$+=CHR$(code%)
NEXT
=result$

DEF PROClaunch(name$)
LOCAL key$
ON ERROR LOCAL Z%=0:T%=0:PRINT TAB(0,30);"Cannot load ";name$;". Press a key.";:key$=GET$:ENDPROC
Z%=&454C53
CHAIN @dir$+"menu/"+menuPrefix$+name$+".bbc"
ENDPROC

DEF FNmenuClockValid(text$)
LOCAL i%,code%,valid%
IF LEN(text$)<>8 THEN =FALSE
IF MID$(text$,3,1)<>":" OR MID$(text$,6,1)<>":" THEN =FALSE
valid%=TRUE
FOR i%=1 TO 8
  IF i%<>3 AND i%<>6 THEN
    code%=ASC(MID$(text$,i%,1))
    IF code%<48 OR code%>57 valid%=FALSE
  ENDIF
NEXT
IF NOT valid% THEN =FALSE
=(VAL(LEFT$(text$,2))<24 AND VAL(MID$(text$,4,2))<60 AND VAL(RIGHT$(text$,2))<60)

DEF PROCmenuSetClock
LOCAL value$,minute$,second$
CLS
PRINT TAB(1,2);"SET THE COLLECTION CLOCK"
PRINT TAB(1,5);"Enter HH:MM:SS, for example 14:30:00."
PRINT TAB(1,7);"CLOCK keeps time while you explore."
PRINT TAB(1,9);"Q cancels. Or enter just the hour,"
PRINT TAB(1,10);"then minutes and seconds separately."
REPEAT
  PRINT TAB(1,12);SPC(38)
  PRINT TAB(1,12);
  ON:INPUT LINE value$:OFF
  IF FNmenuUpper$(value$)="Q" ENDPROC
  IF FNmenuField(value$,23) THEN
    minute$=FNmenuTimePart$("Minutes",16)
    IF minute$="" ENDPROC
    second$=FNmenuTimePart$("Seconds",19)
    IF second$="" ENDPROC
    value$=RIGHT$("0"+value$,2)+":"+minute$+":"+second$
  ENDIF
  IF NOT FNmenuClockValid(value$) PRINT TAB(1,15);"Use 00-23 hours and 00-59 min/sec."
UNTIL FNmenuClockValid(value$)
X%=VAL(LEFT$(value$,2))*3600+VAL(MID$(value$,4,2))*60+VAL(RIGHT$(value$,2))
W%=TIME:V%=&434C4B
ENDPROC

DEF FNmenuField(text$,maximum%)
LOCAL i%
IF LEN(text$)<1 OR LEN(text$)>2 THEN =FALSE
FOR i%=1 TO LEN(text$)
  IF INSTR("0123456789",MID$(text$,i%,1))=0 THEN =FALSE
NEXT
=VAL(text$)<=maximum%

DEF FNmenuTimePart$(prompt$,row%)
LOCAL value$
REPEAT
  PRINT TAB(1,row%);SPC(38)
  PRINT TAB(1,row%);prompt$;" (0-59) ";
  ON:INPUT LINE value$:OFF
  IF FNmenuUpper$(value$)="Q" THEN =""
UNTIL FNmenuField(value$,59)
=RIGHT$("0"+value$,2)

DEF PROCswitchLanguage(resume%)
LOCAL key$
ON ERROR LOCAL Z%=0:PRINT TAB(1,30);"Language unavailable. Press a key.";:key$=GET$:ENDPROC
U%=menuSelection%:Y%=resume%:Z%=&454C54
CHAIN @dir$+menuOther$
ENDPROC

DEF FNwelcomeKey$
LOCAL key$
REPEAT
  PROCwelcome
  key$=FNmenuUpper$(GET$)
  IF key$="L" PROCswitchLanguage(-1)
  IF key$="B" PROCtourIndex(15)
UNTIL key$<>"L"
=key$

DEF PROCwelcome
LOCAL ring%,point%,angle,radius,x%,y%
CLS
GCOL 0,1
RECTANGLE 32,96,1216,896
RECTANGLE 44,108,1192,872
COLOUR 2
PRINT TAB(4,3);"WELCOME TO ELECTRON STARTER"
COLOUR 3
PRINT TAB(4,6);"A keyboard. A screen. An idea."
FOR ring%=1 TO 9
  GCOL 0,1+(ring% MOD 3)
  radius=24+ring%*24
  FOR point%=0 TO 12
    angle=point%*PI/6+ring%*PI/36
    x%=640+radius*COS(angle)
    y%=520+radius*SIN(angle)
    IF point%=0 THEN MOVE x%,y% ELSE DRAW x%,y%
  NEXT
NEXT
SOUND 17,-8,53,2
SOUND 1,-8,69,2
SOUND 1,-8,81,3
COLOUR 2:PRINT TAB(4,23);menuLang$;"    L  ";menuOtherLanguage$
COLOUR 3:PRINT TAB(4,25);"19 activities    Q exits"
PRINT TAB(4,27);"G tour   B book   Space browse"
ENDPROC

DEF PROCtourIndex(first%)
LOCAL i%,key$,last%,row%
last%=14
IF first%=15 last%=18
REPEAT
  CLS
  COLOUR 2
  IF first%=1 THEN
    PRINT TAB(1,1);"CASSETTE TOUR    INTRO"
    COLOUR 1:PRINT TAB(1,3);"SIDE A"
    PRINT TAB(1,13);"SIDE B"
  ELSE
    PRINT TAB(1,1);"BOOK TOUR    Four experiments"
  ENDIF
  FOR i%=first% TO last%
    row%=4+i%-first%
    IF first%=1 AND i%>=9 row%+=2
    COLOUR 3
    PRINT TAB(2,row%);RIGHT$("0"+STR$(i%-first%+1),2);"  ";FNmenuUpper$(menuNames$(tourOrder%(i%)))
    IF (S% AND (1 << tourOrder%(i%)))<>0 COLOUR 1:PRINT TAB(23,row%);"visited"
  NEXT
  COLOUR 1:PRINT TAB(1,21);"Try each activity at your own pace."
  COLOUR 3:PRINT TAB(1,22);"Q in a program brings up the next."
  PRINT TAB(1,23);"Use Return too at a typing prompt."
  IF first%=1 THEN
    IF V%=&434C4B THEN
      PRINT TAB(1,25);"Clock running. T to change the time."
    ELSE
      PRINT TAB(1,25);"T sets a time to check later in CLOCK."
    ENDIF
  ENDIF
  COLOUR 2:PRINT TAB(1,27);"Space start   Q menu"
  IF first%=1 PRINT TAB(1,29);"2 jump to side B";TAB(21,29);"H first steps"
  PRINT TAB(23,27);"L ";menuOtherLanguage$
  key$=FNmenuUpper$(GET$)
  IF key$="Q" ENDPROC
  IF key$="L" AND first%=1 PROCswitchLanguage(-2)
  IF key$="L" AND first%=15 PROCswitchLanguage(-3)
  IF key$="T" AND first%=1 PROCmenuSetClock
  IF key$="2" AND first%=1 PROCtourBrowse(9):ENDPROC
  IF key$="H" AND first%=1 PROCfirstTape
UNTIL key$=" " OR key$=CHR$(13)
PROCtourBrowse(first%)
ENDPROC

DEF PROCtourBrowse(stop%)
LOCAL first%,last%,key$,index%
first%=1:last%=14
IF stop%>=15 first%=15:last%=18
REPEAT
  index%=tourOrder%(stop%)
  PROCtourCard(stop%,first%,last%,index%)
  key$=FNmenuUpper$(GET$)
  IF key$="Q" OR key$="M" T%=0:ENDPROC
  IF key$="L" PROCswitchLanguage(stop%)
  IF key$="R" AND T%>=first% AND T%<=last% THEN
    stop%=T%:index%=tourOrder%(stop%):key$=CHR$(13)
  ENDIF
  IF key$=CHR$(13) OR key$=" " THEN
    U%=index%:Y%=FNmenuPage(index%):T%=stop%
    menuSelection%=U%:menuPage%=Y%
    PROClaunch(menuNames$(index%))
    ENDPROC
  ENDIF
  IF key$=CHR$(137) OR key$="N" stop%+=1
  IF key$=CHR$(136) OR key$="P" stop%-=1
  IF stop%>last% stop%=first%
  IF stop%<first% stop%=last%
UNTIL FALSE
ENDPROC

DEF PROCtourCard(stop%,first%,last%,index%)
LOCAL i%,part$,x%
CLS
part$="SIDE A"
IF stop%>=9 part$="SIDE B"
IF stop%>=15 part$="BOOK"
COLOUR 1
PRINT TAB(1,1);part$;"    ";stop%-first%+1;" of ";last%-first%+1
FOR i%=first% TO last%
  x%=44+(i%-first%)*84
  GCOL 0,1
  RECTANGLE x%,898,64,18
  IF (S% AND (1 << tourOrder%(i%)))<>0 RECTANGLE FILL x%,898,64,18
  IF i%=stop% GCOL 0,2:RECTANGLE FILL x%,890,64,34
NEXT
COLOUR 2:PRINT TAB(1,6);FNmenuUpper$(menuNames$(index%))
COLOUR 3:PRINT TAB(1,8);menuNotes$(index%)
COLOUR 1:PRINT TAB(1,11);"KEYS"
COLOUR 3:PRINT TAB(1,12);menuControls$(index%)
COLOUR 1:PRINT TAB(1,15);"TRY THIS"
COLOUR 3
CASE index% OF
  WHEN 2:PRINT TAB(1,16);"Play C V B N M. Return to replay."
  WHEN 15:PRINT TAB(1,16);"GRID: F 3; R 90; F 5 reaches (6,4)."
  OTHERWISE:PRINT TAB(1,16);menuTry$(index%)
ENDCASE
PRINT TAB(1,20);"Q in the program ends this stop."
IF T%>=first% AND T%<=last% PRINT TAB(1,22);"R replay ";FNmenuUpper$(menuNames$(tourOrder%(T%)))
COLOUR 2:PRINT TAB(1,25);"Return or Space to start"
COLOUR 3:PRINT TAB(1,27);"Left/Right browse   Q menu"
PRINT TAB(28,25);"L ";menuOtherLanguage$
PRINT TAB(1,29);"Source  ";menuPrefix$;menuNames$(index%);".bas"
ENDPROC

REM An optional tape lesson. M returns to the index at every decision.
DEF PROCfirstTape
LOCAL key$,manual%,i%,x%
CLS
COLOUR 2:PRINT TAB(1,1);"FIRST STEPS    Who stops the tape?"
GCOL 0,1:RECTANGLE 124,510,1032,360
FOR i%=0 TO 1
  x%=388+i%*504
  GCOL 0,1:CIRCLE x%,690,122
  GCOL 0,3:CIRCLE x%,690,96-i%*34
  GCOL 0,2:CIRCLE FILL x%,690,20
NEXT
GCOL 0,3:LINE 388,594,892,628
COLOUR 3:PRINT TAB(1,18);"Some recorders let the computer"
PRINT TAB(1,19);"start and stop the motor. Others"
PRINT TAB(1,20);"needed someone at the buttons."
COLOUR 1:PRINT TAB(1,23);"1  I control the recorder"
PRINT TAB(1,25);"2  The computer controls it"
COLOUR 2:PRINT TAB(1,29);"M index"
REPEAT
  key$=FNmenuUpper$(GET$)
  IF key$="M" OR key$="Q" ENDPROC
UNTIL key$="1" OR key$="2"
manual%=(key$="1")
CLS
COLOUR 2:PRINT TAB(1,2);"FIRST STEPS    A loading exercise"
COLOUR 3:PRINT TAB(1,6);"INTRO is ready. If the tape keeps"
PRINT TAB(1,7);"moving we may miss the next file."
IF manual% THEN
  COLOUR 1:PRINT TAB(1,10);"Press S to stop the tape."
  REPEAT
    key$=FNmenuUpper$(GET$)
    IF key$="M" OR key$="Q" ENDPROC
  UNTIL key$="S"
ELSE
  COLOUR 1:PRINT TAB(1,10);"The computer stops the motor."
ENDIF
COLOUR 3:PRINT TAB(1,13);"The tape can wait while we explore."
PRINT TAB(1,16);"Q usually ends an activity. At a"
PRINT TAB(1,17);"text prompt follow Q with Return."
COLOUR 1:PRINT TAB(1,20);"Practise now. Press Q."
COLOUR 2:PRINT TAB(1,29);"M index"
REPEAT
  key$=FNmenuUpper$(GET$)
  IF key$="M" ENDPROC
UNTIL key$="Q"
CLS
COLOUR 2:PRINT TAB(1,2);"FIRST STEPS    The clock"
COLOUR 3:PRINT TAB(1,7);"Try 8:30 in the evening."
PRINT TAB(1,10);"8 + 12 gives 20 on a 24-hour clock."
PRINT TAB(1,12);"Enter 20:30:00 or 20 then 30 then 0."
PRINT TAB(1,15);"At stop six, check how much time"
PRINT TAB(1,16);"has passed while you played."
COLOUR 1:PRINT TAB(1,21);"T set time    Space skip    M index"
REPEAT
  key$=FNmenuUpper$(GET$)
  IF key$="M" OR key$="Q" ENDPROC
UNTIL key$="T" OR key$=" "
IF key$="T" PROCmenuSetClock
CLS
COLOUR 2:PRINT TAB(1,2);"FIRST STEPS    Next file"
COLOUR 3:PRINT TAB(1,8);"Ready for KEYBOARD?"
IF manual% THEN
  COLOUR 1:PRINT TAB(1,12);"P play the tape    M index"
ELSE
  COLOUR 1:PRINT TAB(1,12);"Space start motor    M index"
ENDIF
REPEAT
  key$=FNmenuUpper$(GET$)
  IF key$="M" OR key$="Q" ENDPROC
UNTIL (manual% AND key$="P") OR (NOT manual% AND key$=" ")
U%=tourOrder%(1):T%=1:Y%=FNmenuPage(U%)
menuSelection%=U%:menuPage%=Y%
PROClaunch(menuNames$(U%))
ENDPROC
