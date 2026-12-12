REM SPDX-License-Identifier: BSD-3-Clause
PROCmain
END
DEF PROCmain
LOCAL a$,d$,d%,ad%,v%,ae%,w%
PROCbd
v%=(Z%=&454C53)
ae%=(Z%=&454C54)
IF v% OR ae% THEN
IF U%>=0 AND U%<19 THEN
h%=U%:o%=FNo(U%)
IF v% S%=S% OR (1 << U%)
ENDIF
ENDIF
IF NOT (v% OR ae%) V%=0:T%=0:S%=0
Z%=0
PROCau
IF ae% AND Y%<>-1 THEN
IF Y%=-2 PROCt(1)
IF Y%=-3 PROCt(15)
IF Y%>=1 AND Y%<=18 PROCaf(Y%)
ELSE
IF NOT v% THEN
a$=FNav$
IF a$="q" OR a$="Q" THEN Z%=0:ON:ENDPROC
IF FNl$(a$)="G" PROCt(1)
ELSE
IF T%>0 AND T%<=18 THEN
IF T%=14 OR T%=18 THEN
T%=0:z$="Tour complete. Choose another activity."
ELSE
PROCaf(T%+1)
ENDIF
ENDIF
ENDIF
ENDIF
ad%=FALSE
REPEAT
PROCau
PROCaw
d$=FNbe$
IF d$="Q" ad%=TRUE
IF d$="N" OR d$="P" PROCag(9)
IF d$="T" PROCak
IF d$="L" OR d$="EN" OR d$="DE" THEN
IF d$<>al$ PROCaa(0)
d$=""
ENDIF
IF d$="H" PROCbf
IF d$="G" PROCt(1)
IF d$="B" PROCt(15)
IF LEFT$(d$,1)="?" THEN
w%=FNax(MID$(d$,2))
IF LEN(d$)=1 w%=h%+1
IF w%>0 THEN
a$=FNbg$(w%-1)
d$=""
IF a$=CHR$(13) OR a$=" " d$=STR$(w%)
ELSE
z$="Try ?3 or ?piano for activity help."
ENDIF
ENDIF
d%=FNax(d$)
IF d$="D" d%=18
IF d%>0 THEN
h%=d%-1:o%=FNo(h%)
IF d%=18 THEN
a$=FNav$
IF a$="q" OR a$="Q" ad%=TRUE
IF FNl$(a$)="G" PROCt(1)
ELSE
T%=0:Y%=o%:U%=h%
PROCam(e$(h%))
ENDIF
ENDIF
IF d%=0 AND d$<>"" AND INSTR("|N|P|T|H|Q|G|B|","|"+d$+"|")=0 AND LEFT$(d$,1)<>"?" z$="Unknown choice. Try a name, 1-19 or H."
UNTIL ad%
Z%=0:V%=0:U%=0:Y%=0:T%=0:S%=0
CLS
COLOUR 3
PRINT "Thanks for exploring Electron Starter."
PRINT "Try changing a few lines next time."
ON
ENDPROC
DEF PROCbd
al$="EN"
ah$="Deutsch"
DIM e$(18),j$(18),k$(18),m$(18),s%(18)
e$(0)="clock":j$(0)="Hands, digits and a shared time"
k$(0)="1 hands. 2 digits. 3 both. L lesson."
m$(0)="Set 23:59:55; watch midnight pass."
e$(1)="sketch":j$(1)="Draw in colour; undo and redo"
k$(1)="1-7 ink. 8 move. R mirror. G fill. H."
m$(1)="Draw a house, undo a line, redo it."
e$(2)="piano":j$(2)="Play, record and replay a tune"
k$(2)="Tab layout. 1 edit. 3 ear test. ? help"
m$(2)="Play A S D F G. Return to replay."
e$(3)="marslander":j$(3)="Read the instruments, land safely"
k$(3)="Z/X rotate. Space puff. B burn. L log."
m$(3)="T demo. E trek. M landing lab."
e$(4)="keyboard":j$(4)="Train the keys you find tricky"
k$(4)="7 coach. 8 course. 9 stats. 0 custom."
m$(4)="9 then S plan, F fingers, H history."
e$(5)="dodgems":j$(5)="Outsmart a rival on two courses"
k$(5)="P pause. J junction. U undo. H help."
m$(5)="T J I L F finds the split. V swaps."
e$(6)="biorhythms":j$(6)="Explore dates and sine curves"
k$(6)="Return demo. Arrows browse. 1-3 focus."
m$(6)="Try 28/02/2000 and 01/03/2000."
e$(7)="gomoku":j$(7)="Test a move or play five in a row"
k$(7)="L level. E test. Space place. V wins."
m$(7)="Try T three times, then H and E."
e$(8)="message":j$(8)="Learn the cassette controls"
k$(8)="Space flip. L practise. Q finish."
m$(8)="In the lab, stop before you flip."
e$(9)="patterns":j$(9)="Make a new kaleidoscope"
k$(9)="F family. G guides. S save. B compare."
m$(9)="Type 34, F twice, D. Count the petals."
e$(10)="bugzap":j$(10)="Aim, fire and build a hit streak"
k$(10)="Z/X move. Space fire. C test. L log."
m$(10)="T M relay. J steps. Enter advances."
e$(11)="island":j$(11)="Explore waves and sail a course"
k$(11)="W waves. S sail. T wind. H help."
m$(11)="Pause, change the waves and step."
e$(12)="planets":j$(12)="Orbits, wire spheres and depth"
k$(12)="J contact. V orbits. E ellipse. H help"
m$(12)="Try V, 4, E five times. Compare A, F."
e$(13)="greeter":j$(13)="Teach and test a greeting"
k$(13)="T teach. L moods. D rules. P predict."
m$(13)="Enter a name, then D to design rules."
e$(14)="rivergame":j$(14)="Build a puzzle or solve five"
k$(14)="L lab. B guide. H hint. U undo."
m$(14)="D to design. K to enter a code."
e$(15)="turtle":j$(15)="Draw with commands and repeats"
k$(15)="F/B steps. GRID or FREE. LIST shapes."
m$(15)="A square: REPEAT 4 [F 140; L 90]"
e$(16)="solver":j$(16)="Build a maze; step through search"
k$(16)="T walk. Enter commands. G free. P run."
m$(16)="Enter, then MAZE 7, then LAB."
e$(17)="intro":j$(17)="See the welcome demonstration"
k$(17)="G tour. Space browse. L EN/DE. Q quit."
m$(17)="Press G then H for the first steps."
e$(18)="bye":j$(18)="Code your own farewell"
k$(18)="L lab. N ideas. Space farewell."
m$(18)="In the lab edit, step, then run."
s%()=17,4,1,2,5,6,0,7,8,9,3,10,11,12,18,13,14,15,16
o%=0:h%=0:z$=""
ENDPROC
DEF PROCaw
LOCAL c%,r%,ab$
CLS
COLOUR 2:PRINT TAB(1,0);"ELECTRON STARTER"
COLOUR 2:PRINT TAB(20,0);al$;"   L ";ah$
COLOUR 3:PRINT TAB(1,1);"19 activities to play, learn and edit"
COLOUR 1:PRINT TAB(1,3);"CHOOSE AN ACTIVITY             ";o%+1;"/2"
FOR c%=o%*9 TO o%*9+8+o%
r%=5+c%-o%*9
ab$="Side A"
IF c%=3 OR (c%>=9 AND c%<=12) OR c%=18 ab$="Side B"
IF c%>=13 AND c%<=16 ab$="Book"
IF c%=17 ab$="Welcome"
COLOUR 3
IF c%=h% THEN
COLOUR 130:COLOUR 0
PRINT TAB(0,r%);">";SPC(38)
ENDIF
PRINT TAB(1,r%);RIGHT$(" "+STR$(c%+1),2);"  ";FNl$(e$(c%))
PRINT TAB(19,r%);ab$
IF (S% AND (1 << c%))<>0 PRINT TAB(30,r%);"visited"
COLOUR 128
NEXT
GCOL 0,1:LINE 32,506,1240,506
COLOUR 2:PRINT TAB(1,17);FNl$(e$(h%));"     Tab for a challenge"
COLOUR 3:PRINT TAB(1,19);j$(h%)
COLOUR 1:PRINT TAB(1,21);k$(h%)
GCOL 0,1:LINE 32,284,1240,284
COLOUR 3:PRINT TAB(1,24);"Arrows browse   Return play   Tab info"
PRINT TAB(1,25);"G tour   B book   H help   T clock"
PRINT TAB(1,26);"L language / Sprache   EN / DE"
COLOUR 1:PRINT TAB(1,27);"Type name, number or Q then Return"
COLOUR 2:PRINT TAB(1,30);z$
z$=""
COLOUR 3
ENDPROC
DEF FNo(c%)
IF c%<9 =0
=1
DEF PROCag(ay%)
IF ABS(ay%)=9 THEN
IF h%<9 THEN
h%+=9
ELSE
h%-=9
IF h%>8 h%=8
ENDIF
ELSE
h%=(h%+ay%+38) MOD 19
ENDIF
o%=FNo(h%)
ENDPROC
DEF FNbe$
LOCAL a$,b$,g%
b$=""
REPEAT
PRINT TAB(1,29);LEFT$(b$+"_"+STRING$(37," "),38)
a$=GET$:g%=ASC(a$)
IF g%=136 OR g%=137 OR g%=138 OR g%=139 THEN
IF g%=136 OR g%=137 PROCag(9)
IF g%=138 PROCag(1)
IF g%=139 PROCag(-1)
b$="":PROCaw
ENDIF
IF g%=9 THEN ="?"+STR$(h%+1)
IF g%=8 OR g%=127 THEN
IF LEN(b$)>0 b$=LEFT$(b$,LEN(b$)-1)
ENDIF
IF g%>=32 AND g%<=126 AND LEN(b$)<36 b$+=a$
UNTIL g%=13 OR g%=10
b$=FNaz$(FNl$(b$))
IF b$="" b$=STR$(h%+1)
=b$
DEF FNax(b$)
LOCAL c%,d%
b$=FNaz$(FNl$(b$))
d%=FNbh(b$)
IF d%>0 THEN =d%
FOR c%=0 TO 18
IF b$=FNl$(e$(c%)) d%=c%+1
NEXT
=d%
DEF FNaz$(b$)
WHILE LEN(b$)>0 AND LEFT$(b$,1)=" "
b$=MID$(b$,2)
ENDWHILE
WHILE LEN(b$)>0 AND RIGHT$(b$,1)=" "
b$=LEFT$(b$,LEN(b$)-1)
ENDWHILE
=b$
DEF FNbg$(c%)
LOCAL a$
CLS
COLOUR 2:PRINT TAB(1,2);FNl$(e$(c%))
COLOUR 3:PRINT TAB(1,4);j$(c%)
COLOUR 1:PRINT TAB(1,7);"CONTROLS"
COLOUR 3:PRINT TAB(1,9);k$(c%)
IF c%=17 THEN
PRINT TAB(1,11);"Q exits from the welcome screen."
ELSE
PRINT TAB(1,11);"Q returns here from the activity."
ENDIF
COLOUR 1:PRINT TAB(1,14);"TRY THIS"
COLOUR 3:PRINT TAB(1,16);m$(c%)
COLOUR 1:PRINT TAB(1,19);"EXPLORE THE CODE"
COLOUR 3:PRINT TAB(1,21);e$(c%);"-en.bas"
PRINT TAB(1,23);"Change one number and run it again."
COLOUR 2:PRINT TAB(1,27);"Return/Space play. Any other key back."
a$=GET$
=a$
DEF PROCbf
LOCAL a$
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
a$=GET$
ENDPROC
DEF PROCau
MODE 1
OFF
COLOUR 0,10,16,24
COLOUR 1,94,196,151
COLOUR 2,255,204,102
COLOUR 3,237,241,234
COLOUR 3
ENDPROC
DEF FNbh(b$)
LOCAL i%,u%
IF LEN(b$)<1 OR LEN(b$)>2 THEN =0
FOR i%=1 TO LEN(b$)
u%=ASC(MID$(b$,i%,1))
IF u%<48 OR u%>57 THEN =0
NEXT
u%=VAL(b$)
IF u%<1 OR u%>19 THEN =0
=u%
DEF FNl$(b$)
LOCAL i%,g%,an$
IF LEN(b$)=0 THEN =""
an$=""
FOR i%=1 TO LEN(b$)
g%=ASC(MID$(b$,i%,1))
IF g%>=97 AND g%<=122 g%-=32
an$+=CHR$(g%)
NEXT
=an$
DEF PROCam(bo$)
LOCAL a$
Z%=&454C53
PROCcontrollerSwitch
ENDPROC
DEF FNba(b$)
LOCAL i%,g%,ao%
IF LEN(b$)<>8 THEN =FALSE
IF MID$(b$,3,1)<>":" OR MID$(b$,6,1)<>":" THEN =FALSE
ao%=TRUE
FOR i%=1 TO 8
IF i%<>3 AND i%<>6 THEN
g%=ASC(MID$(b$,i%,1))
IF g%<48 OR g%>57 ao%=FALSE
ENDIF
NEXT
IF NOT ao% THEN =FALSE
=(VAL(LEFT$(b$,2))<24 AND VAL(MID$(b$,4,2))<60 AND VAL(RIGHT$(b$,2))<60)
DEF PROCak
LOCAL p$,ap$,aq$
CLS
PRINT TAB(1,2);"SET THE COLLECTION CLOCK"
PRINT TAB(1,5);"Enter HH:MM:SS, for example 14:30:00."
PRINT TAB(1,7);"CLOCK keeps time while you explore."
PRINT TAB(1,9);"Q cancels. Or enter just the hour,"
PRINT TAB(1,10);"then minutes and seconds separately."
REPEAT
PRINT TAB(1,12);SPC(38)
PRINT TAB(1,12);
p$=FNcontrollerLine$("")
IF FNl$(p$)="Q" ENDPROC
IF FNbb(p$,23) THEN
ap$=FNbc$("Minutes",16)
IF ap$="" ENDPROC
aq$=FNbc$("Seconds",19)
IF aq$="" ENDPROC
p$=RIGHT$("0"+p$,2)+":"+ap$+":"+aq$
ENDIF
IF NOT FNba(p$) PRINT TAB(1,15);"Use 00-23 hours and 00-59 min/sec."
UNTIL FNba(p$)
X%=VAL(LEFT$(p$,2))*3600+VAL(MID$(p$,4,2))*60+VAL(RIGHT$(p$,2))
W%=TIME:V%=&434C4B
ENDPROC
DEF FNbb(b$,bi%)
LOCAL i%
IF LEN(b$)<1 OR LEN(b$)>2 THEN =FALSE
FOR i%=1 TO LEN(b$)
IF INSTR("0123456789",MID$(b$,i%,1))=0 THEN =FALSE
NEXT
=VAL(b$)<=bi%
DEF FNbc$(bj$,r%)
LOCAL p$
REPEAT
PRINT TAB(1,r%);SPC(38)
PRINT TAB(1,r%);bj$;" (0-59) ";
p$=FNcontrollerLine$("")
IF FNl$(p$)="Q" THEN =""
UNTIL FNbb(p$,59)
=RIGHT$("0"+p$,2)
DEF PROCaa(bk%)
LOCAL a$
U%=h%:Y%=bk%:Z%=&454C54
PROCcontrollerSwitch
ENDPROC
DEF FNav$
LOCAL a$
REPEAT
PROCbl
a$=FNl$(GET$)
IF a$="L" PROCaa(-1)
IF a$="B" PROCt(15)
UNTIL a$<>"L"
=a$
DEF PROCbl
LOCAL ai%,ar%,as,at,x%,y%
CLS
GCOL 0,1
RECTANGLE 32,96,1216,896
RECTANGLE 44,108,1192,872
COLOUR 2
PRINT TAB(4,3);"WELCOME TO ELECTRON STARTER"
COLOUR 3
PRINT TAB(4,6);"A keyboard. A screen. An idea."
FOR ai%=1 TO 9
GCOL 0,1+(ai% MOD 3)
at=24+ai%*24
FOR ar%=0 TO 12
as=ar%*PI/6+ai%*PI/36
x%=640+at*COS(as)
y%=520+at*SIN(as)
IF ar%=0 THEN MOVE x%,y% ELSE DRAW x%,y%
NEXT
NEXT
SOUND 17,-8,53,2
SOUND 1,-8,69,2
SOUND 1,-8,81,3
COLOUR 2:PRINT TAB(4,23);al$;"    L  ";ah$
COLOUR 3:PRINT TAB(4,25);"19 activities    Q exits"
PRINT TAB(4,27);"G tour   B book   Space browse"
ENDPROC
DEF PROCt(f%)
LOCAL i%,a$,q%,r%
q%=14
IF f%=15 q%=18
REPEAT
CLS
COLOUR 2
IF f%=1 THEN
PRINT TAB(1,1);"CASSETTE TOUR    INTRO"
COLOUR 1:PRINT TAB(1,3);"SIDE A"
PRINT TAB(1,13);"SIDE B"
ELSE
PRINT TAB(1,1);"BOOK TOUR    Four experiments"
ENDIF
FOR i%=f% TO q%
r%=4+i%-f%
IF f%=1 AND i%>=9 r%+=2
COLOUR 3
PRINT TAB(2,r%);RIGHT$("0"+STR$(i%-f%+1),2);"  ";FNl$(e$(s%(i%)))
IF (S% AND (1 << s%(i%)))<>0 COLOUR 1:PRINT TAB(23,r%);"visited"
NEXT
COLOUR 1:PRINT TAB(1,21);"Try each activity at your own pace."
COLOUR 3:PRINT TAB(1,22);"Q in a program brings up the next."
PRINT TAB(1,23);"Use Return too at a typing prompt."
IF f%=1 THEN
IF V%=&434C4B THEN
PRINT TAB(1,25);"Clock running. T to change the time."
ELSE
PRINT TAB(1,25);"T sets a time to check later in CLOCK."
ENDIF
ENDIF
COLOUR 2:PRINT TAB(1,27);"Space start   Q menu"
IF f%=1 PRINT TAB(1,29);"2 jump to side B";TAB(21,29);"H first steps"
PRINT TAB(23,27);"L ";ah$
a$=FNl$(GET$)
IF a$="Q" ENDPROC
IF a$="L" AND f%=1 PROCaa(-2)
IF a$="L" AND f%=15 PROCaa(-3)
IF a$="T" AND f%=1 PROCak
IF a$="2" AND f%=1 PROCaf(9):ENDPROC
IF a$="H" AND f%=1 PROCbm
UNTIL a$=" " OR a$=CHR$(13)
PROCaf(f%)
ENDPROC
DEF PROCaf(n%)
LOCAL f%,q%,a$,c%
f%=1:q%=14
IF n%>=15 f%=15:q%=18
REPEAT
c%=s%(n%)
PROCbn(n%,f%,q%,c%)
a$=FNl$(GET$)
IF a$="Q" OR a$="M" T%=0:ENDPROC
IF a$="L" PROCaa(n%)
IF a$="R" AND T%>=f% AND T%<=q% THEN
n%=T%:c%=s%(n%):a$=CHR$(13)
ENDIF
IF a$=CHR$(13) OR a$=" " THEN
U%=c%:Y%=FNo(c%):T%=n%
h%=U%:o%=Y%
PROCam(e$(c%))
ENDPROC
ENDIF
IF a$=CHR$(137) OR a$="N" n%+=1
IF a$=CHR$(136) OR a$="P" n%-=1
IF n%>q% n%=f%
IF n%<f% n%=q%
UNTIL FALSE
ENDPROC
DEF PROCbn(n%,f%,q%,c%)
LOCAL i%,aj$,x%
CLS
aj$="SIDE A"
IF n%>=9 aj$="SIDE B"
IF n%>=15 aj$="BOOK"
COLOUR 1
PRINT TAB(1,1);aj$;"    ";n%-f%+1;" of ";q%-f%+1
FOR i%=f% TO q%
x%=44+(i%-f%)*84
GCOL 0,1
RECTANGLE x%,898,64,18
IF (S% AND (1 << s%(i%)))<>0 RECTANGLE FILL x%,898,64,18
IF i%=n% GCOL 0,2:RECTANGLE FILL x%,890,64,34
NEXT
COLOUR 2:PRINT TAB(1,6);FNl$(e$(c%))
COLOUR 3:PRINT TAB(1,8);j$(c%)
COLOUR 1:PRINT TAB(1,11);"KEYS"
COLOUR 3:PRINT TAB(1,12);k$(c%)
COLOUR 1:PRINT TAB(1,15);"TRY THIS"
COLOUR 3
CASE c% OF
WHEN 2:PRINT TAB(1,16);"Play C V B N M. Return to replay."
WHEN 15:PRINT TAB(1,16);"GRID: F 3; R 90; F 5 reaches (6,4)."
OTHERWISE:PRINT TAB(1,16);m$(c%)
ENDCASE
PRINT TAB(1,20);"Q in the program ends this stop."
IF T%>=f% AND T%<=q% PRINT TAB(1,22);"R replay ";FNl$(e$(s%(T%)))
COLOUR 2:PRINT TAB(1,25);"Return or Space to start"
COLOUR 3:PRINT TAB(1,27);"Left/Right browse   Q menu"
PRINT TAB(28,25);"L ";ah$
PRINT TAB(1,29);"Source  ";e$(c%);"-en.bas"
ENDPROC
DEF PROCbm
LOCAL a$,ac%,i%,x%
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
a$=FNl$(GET$)
IF a$="M" OR a$="Q" ENDPROC
UNTIL a$="1" OR a$="2"
ac%=(a$="1")
CLS
COLOUR 2:PRINT TAB(1,2);"FIRST STEPS    A loading exercise"
COLOUR 3:PRINT TAB(1,6);"INTRO is ready. If the tape keeps"
PRINT TAB(1,7);"moving we may miss the next file."
IF ac% THEN
COLOUR 1:PRINT TAB(1,10);"Press S to stop the tape."
REPEAT
a$=FNl$(GET$)
IF a$="M" OR a$="Q" ENDPROC
UNTIL a$="S"
ELSE
COLOUR 1:PRINT TAB(1,10);"The computer stops the motor."
ENDIF
COLOUR 3:PRINT TAB(1,13);"The tape can wait while we explore."
PRINT TAB(1,16);"Q usually ends an activity. At a"
PRINT TAB(1,17);"text prompt follow Q with Return."
COLOUR 1:PRINT TAB(1,20);"Practise now. Press Q."
COLOUR 2:PRINT TAB(1,29);"M index"
REPEAT
a$=FNl$(GET$)
IF a$="M" ENDPROC
UNTIL a$="Q"
CLS
COLOUR 2:PRINT TAB(1,2);"FIRST STEPS    The clock"
COLOUR 3:PRINT TAB(1,7);"Try 8:30 in the evening."
PRINT TAB(1,10);"8 + 12 gives 20 on a 24-hour clock."
PRINT TAB(1,12);"Enter 20:30:00 or 20 then 30 then 0."
PRINT TAB(1,15);"At stop six, check how much time"
PRINT TAB(1,16);"has passed while you played."
COLOUR 1:PRINT TAB(1,21);"T set time    Space skip    M index"
REPEAT
a$=FNl$(GET$)
IF a$="M" OR a$="Q" ENDPROC
UNTIL a$="T" OR a$=" "
IF a$="T" PROCak
CLS
COLOUR 2:PRINT TAB(1,2);"FIRST STEPS    Next file"
COLOUR 3:PRINT TAB(1,8);"Ready for KEYBOARD?"
IF ac% THEN
COLOUR 1:PRINT TAB(1,12);"P play the tape    M index"
ELSE
COLOUR 1:PRINT TAB(1,12);"Space start motor    M index"
ENDIF
REPEAT
a$=FNl$(GET$)
IF a$="M" OR a$="Q" ENDPROC
UNTIL (ac% AND a$="P") OR (NOT ac% AND a$=" ")
U%=s%(1):T%=1:Y%=FNo(U%)
h%=U%:o%=Y%
PROCam(e$(U%))
ENDPROC

DEF FNcontrollerLine$(prompt$)
LOCAL answer$,key%
PRINT prompt$;
answer$=""
REPEAT
  key%=GET
  IF key%=8 OR key%=127 THEN
    IF LEN(answer$)>0 THEN
      answer$=LEFT$(answer$,LEN(answer$)-1)
      VDU 8,32,8
    ENDIF
  ELSE
    IF key%>=32 AND key%<127 AND LEN(answer$)<20 THEN
      answer$=answer$+CHR$(key%)
      VDU key%
    ENDIF
  ENDIF
UNTIL key%=13 OR key%=10
PRINT
=answer$

DEF PROCcontrollerSwitch
LOCAL key$
Z%=0:T%=0
CLS
PRINT "Menu preview. Use Run Wasm on the"
PRINT "original INTRO to switch activities"
PRINT "or language. Press any key to return."
key$=GET$
ENDPROC
