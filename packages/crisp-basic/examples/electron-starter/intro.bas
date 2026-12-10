REM SPDX-License-Identifier: BSD-3-Clause
REM Original new work: welcome and collection menu.
PROCmain
END

DEF PROCmain
LOCAL key$,choice$,choice%,page%,quit%,names$(),notes$(),index%,row%
DIM names$(17),notes$(17)
names$(0)="clock":notes$(0)="Hands and a digital clock"
names$(1)="sketch":notes$(1)="Draw with a moving cursor"
names$(2)="piano":notes$(2)="Play notes on the keyboard"
names$(3)="marslander":notes$(3)="Guide a landing craft"
names$(4)="keyboard":notes$(4)="Practise accurate typing"
names$(5)="dodgems":notes$(5)="Steer around moving hazards"
names$(6)="biorhythms":notes$(6)="Dates and sine curves"
names$(7)="gomoku":notes$(7)="Make a line of five"
names$(8)="message":notes$(8)="A note about cassette sides"
names$(9)="patterns":notes$(9)="Explore geometric pictures"
names$(10)="bugzap":notes$(10)="A small arcade challenge"
names$(11)="island":notes$(11)="Watch an animated coastal scene"
names$(12)="planets":notes$(12)="An orbit-and-depth illustration"
names$(13)="greeter":notes$(13)="A scripted greeting toy"
names$(14)="rivergame":notes$(14)="Move farmer, fox and friends"
names$(15)="turtle":notes$(15)="Draw with simple commands"
names$(16)="solver":notes$(16)="Edit a maze and find a route"
names$(17)="intro":notes$(17)="This welcome and menu"
MODE 1
PROCwelcome
key$=GET$
IF key$="q" OR key$="Q" THEN ENDPROC
page%=0:quit%=0
REPEAT
CLS
PRINT "ELECTRON STARTER - new BASIC programs"
PRINT "Eighteen original programs to explore."
PRINT "First try: clock, sketch, piano, lander."
PRINT
FOR index%=page%*9 TO page%*9+8
row%=4+(index% MOD 9)*2
PRINT TAB(0,row%);index%+1;" ";names$(index%)
PRINT TAB(3,row%+1);notes$(index%)
NEXT
PRINT TAB(0,24);"N: other page   D: demo   Q: exit"
PRINT "Number, N, D or Q, then Return:"
PRINT "Programs finish at the BASIC host."
PRINT "Run INTRO again to return to this menu."
PRINT TAB(0,29);
INPUT LINE choice$
IF choice$="q" OR choice$="Q" THEN quit%=-1
IF choice$="n" OR choice$="N" THEN page%=1-page%
IF choice$="d" OR choice$="D" THEN
PROCwelcome:key$=GET$
IF key$="q" OR key$="Q" THEN quit%=-1
ENDIF
choice%=FNmenuNumber(choice$)
IF choice%>0 THEN PROClaunch(names$(choice%-1))
UNTIL quit%
ENDPROC

DEF FNmenuNumber(text$)
LOCAL i%,digit%
IF LEN(text$)<1 OR LEN(text$)>2 THEN =0
FOR i%=1 TO LEN(text$)
digit%=ASC(MID$(text$,i%,1))
IF digit%<48 OR digit%>57 THEN =0
NEXT
digit%=VAL(text$)
IF digit%<1 OR digit%>18 THEN =0
=digit%

DEF PROClaunch(name$)
LOCAL key$
ON ERROR LOCAL PRINT TAB(0,30);"Cannot load ";name$;". Press a key.";:key$=GET$:ENDPROC
CHAIN @dir$+name$+".bbc"
ENDPROC

DEF PROCwelcome
LOCAL ring%,point%,angle,radius,x%,y%
CLS
PRINT "WELCOME TO ELECTRON STARTER"
PRINT
PRINT "New programs in the spirit of learning"
PRINT "by typing, playing and changing BASIC."
PRINT "Every source is original and editable."
FOR ring%=1 TO 9
GCOL 0,1+(ring% MOD 3)
radius=24+ring%*24
FOR point%=0 TO 12
angle=point%*PI/6+ring%*PI/36
x%=640+radius*COS(angle)
y%=540+radius*SIN(angle)
IF point%=0 THEN MOVE x%,y% ELSE DRAW x%,y%
NEXT
NEXT
SOUND 1,-10,49,6
SOUND 1,-10,65,6
SOUND 1,-10,77,10
PRINT TAB(0,27);"A few lines, some colour, three notes."
PRINT "Press a key for the menu. Q exits."
ENDPROC
