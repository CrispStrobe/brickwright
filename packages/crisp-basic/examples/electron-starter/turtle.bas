REM SPDX-License-Identifier: BSD-3-Clause
REM Original new work: a bounded turtle drawing toy.
PROCmain
END

DEF PROCmain
LOCAL command$,verb$,argument$,value,quit%,valid%
MODE 1
PROCturtleReset
PROCturtleCanvas
quit%=0
REPEAT
COLOUR 3
PRINT TAB(0,26);SPC(39)
PRINT TAB(0,26);"X ";INT(turtleX);" Y ";INT(turtleY);" Angle ";INT(turtleAngle)
PRINT TAB(0,27);SPC(39)
IF turtlePen% THEN PRINT TAB(0,27);"Pen down" ELSE PRINT TAB(0,27);"Pen up"
PRINT TAB(10,27);"U/D pen C clear H help"
PRINT TAB(0,29);SPC(39)
PRINT TAB(0,30);SPC(39)
PRINT TAB(0,29);"Command (Q + Return exits):"
PRINT TAB(0,30);">";
command$=FNcommand$
command$=FNtrim$(command$)
verb$=FNupper$(LEFT$(command$,1))
argument$=FNtrim$(MID$(command$,2))
valid%=0
IF LEN(command$)=1 THEN
IF verb$="Q" THEN quit%=-1:valid%=-1
IF verb$="U" THEN turtlePen%=0:valid%=-1
IF verb$="D" THEN turtlePen%=-1:valid%=-1
IF verb$="C" THEN PROCturtleReset:PROCturtleCanvas:valid%=-1
IF verb$="H" THEN PROCturtleHelp:quit%=turtleHelpQuit%:PROCturtleCanvas:valid%=-1
ENDIF
IF LEN(argument$)>0 THEN
IF FNisNumber(argument$) THEN
value=FNnumber(argument$)
IF ABS(value)<=10000 THEN
IF verb$="F" OR verb$="B" THEN
IF verb$="B" THEN value=-value
PROCturtleTravel(value)
PROCturtleCanvas
valid%=-1
ENDIF
IF verb$="L" THEN PROCturtleTurn(value):PROCturtleCanvas:valid%=-1
IF verb$="R" THEN PROCturtleTurn(-value):PROCturtleCanvas:valid%=-1
ENDIF
ENDIF
ENDIF
PRINT TAB(0,28);SPC(39)
IF NOT valid% THEN PRINT TAB(0,28);"Use F/B/L/R number, U/D/C/H, or Q."
IF valid% AND turtleClipped% THEN PRINT TAB(0,28);"Movement stopped at the canvas edge."
IF valid% AND turtleFull% THEN PRINT TAB(0,28);"2048 lines stored. C clears the canvas."
turtleClipped%=0:turtleFull%=0
UNTIL quit%
ENDPROC

DEF PROCturtleReset
DIM turtleFromX(2047),turtleFromY(2047),turtleToX(2047),turtleToY(2047)
turtleX=640:turtleY=576:turtleAngle=0:turtlePen%=-1
turtleOldX=turtleX:turtleOldY=turtleY:turtleClipped%=0
turtleLines%=0:turtleFull%=0
ENDPROC

DEF PROCturtleTravel(distance)
turtleFull%=0
IF turtlePen% AND turtleLines%>=2048 THEN turtleFull%=-1:ENDPROC
PROCturtleMove(distance)
IF turtlePen% AND (turtleX<>turtleOldX OR turtleY<>turtleOldY) THEN
turtleFromX(turtleLines%)=turtleOldX:turtleFromY(turtleLines%)=turtleOldY
turtleToX(turtleLines%)=turtleX:turtleToY(turtleLines%)=turtleY
turtleLines%+=1
ENDIF
ENDPROC

DEF PROCturtleMove(distance)
LOCAL dx,dy,fraction,limit
turtleOldX=turtleX:turtleOldY=turtleY
dx=distance*COS(turtleAngle*PI/180)
dy=distance*SIN(turtleAngle*PI/180)
IF ABS(dx)<0.000000001 THEN dx=0
IF ABS(dy)<0.000000001 THEN dy=0
fraction=1
IF dx>0 THEN limit=(1248-turtleX)/dx:IF limit<fraction THEN fraction=limit
IF dx<0 THEN limit=(32-turtleX)/dx:IF limit<fraction THEN fraction=limit
IF dy>0 THEN limit=(928-turtleY)/dy:IF limit<fraction THEN fraction=limit
IF dy<0 THEN limit=(224-turtleY)/dy:IF limit<fraction THEN fraction=limit
IF fraction<0 THEN fraction=0
turtleX+=dx*fraction:turtleY+=dy*fraction
turtleClipped%=(fraction<1)
ENDPROC

DEF PROCturtleTurn(degrees)
turtleAngle+=degrees
turtleAngle-=360*INT(turtleAngle/360)
ENDPROC

DEF FNisNumber(text$)
LOCAL i%,digit%,dots%,character%
IF LEN(text$)=0 OR LEN(text$)>12 THEN =0
i%=1:digit%=0:dots%=0
IF LEFT$(text$,1)="-" OR LEFT$(text$,1)="+" THEN i%=2
WHILE i%<=LEN(text$)
character%=ASC(MID$(text$,i%,1))
IF character%=46 THEN
dots%+=1
IF dots%>1 THEN =0
ELSE
IF character%<48 OR character%>57 THEN =0
digit%+=1
ENDIF
i%+=1
ENDWHILE
=(digit%>0)

DEF FNnumber(text$)
IF NOT FNisNumber(text$) THEN =0
=VAL(text$)

DEF FNtrim$(text$)
WHILE LEN(text$)>0 AND LEFT$(text$,1)=" "
text$=MID$(text$,2)
ENDWHILE
WHILE LEN(text$)>0 AND RIGHT$(text$,1)=" "
text$=LEFT$(text$,LEN(text$)-1)
ENDWHILE
=text$

DEF FNupper$(text$)
IF LEN(text$)=0 THEN =""
IF ASC(text$)>=97 AND ASC(text$)<=122 THEN =CHR$(ASC(text$)-32)
=text$

DEF FNcommand$
LOCAL text$,key$,code%
REPEAT
key$=GET$:code%=ASC(key$)
IF code%=8 OR code%=127 THEN
IF LEN(text$)>0 THEN text$=LEFT$(text$,LEN(text$)-1):VDU 8,32,8
ENDIF
IF code%>=32 AND code%<=126 AND LEN(text$)<32 THEN text$+=key$:PRINT key$;
UNTIL code%=13 OR code%=10
PRINT
=text$

DEF PROCturtleCanvas
LOCAL line%
CLS
PRINT "TURTLE - draw by giving commands"
PRINT "F 100 forward     L 90 left turn"
PRINT "B 50 back         R 90 right turn"
GCOL 0,3
MOVE 32,224:DRAW 1248,224:DRAW 1248,928:DRAW 32,928:DRAW 32,224
GCOL 0,2
line%=0
WHILE line%<turtleLines%
MOVE turtleFromX(line%),turtleFromY(line%)
DRAW turtleToX(line%),turtleToY(line%)
line%+=1
ENDWHILE
PROCturtleCursor
ENDPROC

DEF PROCturtleCursor
LOCAL point%,angle,x,y
GCOL 0,3
FOR point%=0 TO 3
angle=turtleAngle
IF point%=1 THEN angle+=140
IF point%=2 THEN angle-=140
x=FNbound(turtleX+16*COS(angle*PI/180),32,1248)
y=FNbound(turtleY+16*SIN(angle*PI/180),224,928)
IF point%=0 THEN MOVE x,y ELSE DRAW x,y
NEXT
ENDPROC

DEF FNbound(value,minimum,maximum)
IF value<minimum THEN =minimum
IF value>maximum THEN =maximum
=value

DEF PROCturtleHelp
LOCAL key$
CLS
PRINT "TURTLE - a small command language"
PRINT
PRINT "F number: forward   B number: backward"
PRINT "L number: left      R number: right"
PRINT "U: lift pen         D: lower pen"
PRINT "C: clear and centre H: this help"
PRINT "Q: exit"
PRINT
PRINT "Start with F 160, then L 90."
PRINT "Repeat those two commands four times"
PRINT "to trace a square."
PRINT
PRINT "For a spiral, turn the same amount"
PRINT "after each line, but make each new"
PRINT "forward distance a little longer."
PRINT
PRINT "Movement stops at the first edge."
PRINT "Heading 0 is right; 90 is up."
PRINT "Up to 2048 lines can be stored."
PRINT "Press a key to return to your drawing."
PRINT "Q exits."
key$=GET$
turtleHelpQuit%=(key$="q" OR key$="Q")
ENDPROC
