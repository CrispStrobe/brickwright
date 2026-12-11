REM SPDX-License-Identifier: BSD-3-Clause
REM Original new work: a small drawing language with repeat, colour and undo.
lang%=0
PROCmain
END

DEF PROCmain
LOCAL command$
MODE 1
OFF
COLOUR 0,14,18,31
COLOUR 1,235,239,244
COLOUR 2,80,215,180
COLOUR 3,255,184,76
COLOUR 128:COLOUR 1
PROCturtleReset
IF Z%=&454C53 AND T%=17 PROCturtlePage(TRUE)
REPEAT
  PROCturtleCanvas
  PRINT TAB(0,30);">";
  command$=FNcommand$
  PROCturtleCommand(command$)
  IF turtleHelp% PROCturtleHelp
  IF turtleList% PROCturtleLibrary
UNTIL turtleQuit%
ON
ENDPROC

DEF PROCturtleReset
PRIVATE turtleAllocated%
LOCAL slot%
REM Allocate once; clear and undo never repeatedly allocate drawing storage.
IF NOT turtleAllocated% THEN
  DIM turtleFromX(511),turtleFromY(511),turtleToX(511),turtleToY(511)
  DIM turtleInk%(511),turtleHistory(31,6),turtleOps%(575),turtleArgs(575)
  DIM turtleNames$(7),turtleBodies$(7),turtleActive%(7)
  DIM otherFromX(511),otherFromY(511),otherToX(511),otherToY(511)
  DIM otherInk%(511),otherHistory(31,6)
  DIM turtleMarks%(511),turtleCells%(30,20),turtleCellInk%(30,20)
  turtleAllocated%=TRUE
ENDIF
FOR slot%=0 TO 7
  turtleNames$(slot%)="":turtleBodies$(slot%)="":turtleActive%(slot%)=FALSE
NEXT
turtleList%=FALSE:turtleEdit$=""
turtleLimit%=512:turtleGrid%=FALSE
otherX=1:otherY=1:otherAngle=90:otherPen%=TRUE:otherColour%=2
otherMark%=0:otherLines%=0:otherHistoryCount%=0:otherLast$=""
PROCturtleTarget(0)
PROCturtleFresh
ENDPROC

DEF PROCturtleHome
IF turtleGrid% THEN
  turtleX=1:turtleY=1:turtleAngle=90
ELSE
  turtleX=640:turtleY=576:turtleAngle=0
ENDIF
ENDPROC

DEF PROCturtleFresh
PROCturtleHome
turtleHistoryCount%=0:turtleMark%=0:turtlePen%=TRUE:turtleColour%=2
turtleOldX=turtleX:turtleOldY=turtleY:turtleClipped%=FALSE
turtleLines%=0:turtleFull%=FALSE:turtleQuit%=FALSE:turtleHelp%=FALSE
turtleNotice$=FNtr$("Try GRID to draw in whole steps.","GRID zeichnet in ganzen Schritten.")
turtleLast$="":turtleValid%=TRUE
ENDPROC

REM Each page has its own lines, pose, pen and undo stack.
DEF PROCturtlePage(grid%)
IF turtleGrid%<>grid% THEN
  SWAP turtleFromX(),otherFromX()
  SWAP turtleFromY(),otherFromY()
  SWAP turtleToX(),otherToX()
  SWAP turtleToY(),otherToY()
  SWAP turtleInk%(),otherInk%()
  SWAP turtleHistory(),otherHistory()
  SWAP turtleLines%,otherLines%
  SWAP turtleHistoryCount%,otherHistoryCount%
  SWAP turtleX,otherX:SWAP turtleY,otherY:SWAP turtleAngle,otherAngle
  SWAP turtlePen%,otherPen%:SWAP turtleColour%,otherColour%
  SWAP turtleLast$,otherLast$:SWAP turtleMark%,otherMark%
  turtleGrid%=grid%
  turtleOldX=turtleX:turtleOldY=turtleY
ENDIF
turtleValid%=TRUE
IF turtleGrid% THEN
  turtleNotice$=FNtr$("Try ? to see a path to the marker.","? zeigt einen Weg zur Markierung.")
  IF turtleX=1 AND turtleY=1 AND turtleAngle=90 AND turtleTarget%=0 turtleNotice$=FNtr$("Try F 3; R 90; F 5 to reach (6,4).","Mit F 3; R 90; F 5 kommst du zu (6,4).")
ELSE
  turtleNotice$=FNtr$("Free drawing. GRID keeps both pages.","Frei zeichnen. Dein GRID-Bild bleibt.")
ENDIF
ENDPROC

DEF PROCturtleTarget(index%)
turtleTarget%=index% MOD 5
CASE turtleTarget% OF
  WHEN 0:turtleGoalX%=6:turtleGoalY%=4
  WHEN 1:turtleGoalX%=21:turtleGoalY%=15
  WHEN 2:turtleGoalX%=30:turtleGoalY%=1
  WHEN 3:turtleGoalX%=1:turtleGoalY%=20
  WHEN 4:turtleGoalX%=15:turtleGoalY%=10
ENDCASE
ENDPROC

DEF FNturtleAtGoal
=(turtleX=turtleGoalX% AND turtleY=turtleGoalY%)

DEF FNturtleHeading$
CASE turtleAngle OF
  WHEN 0:=FNtr$("East","Ost")
  WHEN 45:=FNtr$("NE","NO")
  WHEN 90:=FNtr$("North","Nord")
  WHEN 135:="NW"
  WHEN 180:="West"
  WHEN 225:="SW"
  WHEN 270:=FNtr$("South","Süd")
  OTHERWISE:=FNtr$("SE","SO")
ENDCASE

DEF FNturtleLeg$(heading%,direction%,steps%)
LOCAL turn%,leg$
IF steps%=0 THEN =""
turn%=(direction%-heading%+360) MOD 360
leg$=""
IF turn%>0 AND turn%<180 leg$="L "+STR$(turn%)+"; "
IF turn%>=180 leg$="R "+STR$(360-turn%)+"; "
=leg$+"F "+STR$(ABS(steps%))

REM Plan a vertical leg then a horizontal one, without changing the drawing.
DEF FNturtleRoute$
LOCAL dx%,dy%,heading%,direction%,route$
IF FNturtleAtGoal THEN =FNtr$("On target! NEXT changes the goal.","Im Ziel! NEXT setzt ein neues Ziel.")
heading%=turtleAngle
dx%=turtleGoalX%-turtleX:dy%=turtleGoalY%-turtleY
direction%=90
IF dy%<0 direction%=270
route$=FNturtleLeg$(heading%,direction%,dy%)
IF dy%<>0 heading%=direction%
IF dx%<>0 AND dy%<>0 route$+="; "
direction%=0
IF dx%<0 direction%=180
=route$+FNturtleLeg$(heading%,direction%,dx%)

DEF PROCturtleCommand(command$)
LOCAL operation%,i%,stop%,beforeX,beforeY,beforeAngle,beforePen%,beforeInk%,beforeLines%,beforeMark%
turtleHelp%=FALSE:turtleClipped%=FALSE:turtleFull%=FALSE
IF LEN(command$)>120 THEN
  turtleLast$=LEFT$(command$,39):turtleValid%=FALSE
  turtleNotice$=FNtr$("Command too long (120 characters).","Befehl zu lang (max. 120 Zeichen)."):ENDPROC
ENDIF
command$=FNupper$(FNtrim$(command$))
IF command$="" ENDPROC
IF command$="GRID" PROCturtlePage(TRUE):ENDPROC
IF command$="FREE" PROCturtlePage(FALSE):ENDPROC
IF turtleGrid% AND (command$="?" OR command$="NEXT") THEN
  IF command$="NEXT" PROCturtleTarget(turtleTarget%+1)
  turtleValid%=TRUE:turtleNotice$=FNtr$("Reach the marker. ? suggests a path.","Zur Markierung! ? zeigt einen Weg.")
  IF command$="?" turtleNotice$=FNturtleRoute$
  ENDPROC
ENDIF
turtleLast$=command$:turtleValid%=TRUE
IF command$="Q" OR command$="QUIT" turtleQuit%=TRUE:ENDPROC
IF command$="H" OR command$="HELP" turtleHelp%=TRUE:ENDPROC
IF command$="LIST" turtleList%=TRUE:ENDPROC
IF LEFT$(command$,3)="TO " OR LEFT$(command$,5)="EDIT " OR LEFT$(command$,5)="DROP " THEN
  PROCturtleDefine(command$)
  ENDPROC
ENDIF
IF command$="Z" OR command$="UNDO" PROCturtleUndo:ENDPROC
IF command$="C" OR command$="CLEAR" THEN
  PROCturtleFresh
  turtleNotice$=FNtr$("Active page and its history cleared.","Seite und Verlauf gelöscht.")
  ENDPROC
ENDIF
IF command$="SQUARE" THEN
  IF turtleGrid% THEN command$="REPEAT 4 [F 5; R 90]" ELSE command$="REPEAT 4 [F 140; L 90]"
ENDIF
IF command$="STAR" AND turtleGrid% THEN
  turtleValid%=FALSE:turtleNotice$=FNtr$("Use FREE for SPIRAL and STAR.","Wechsle für SPIRAL und STAR zu FREE."):ENDPROC
ENDIF
IF command$="STAR" command$="REPEAT 5 [F 220; R 144]"
PROCturtleParse(command$)
IF NOT turtleValid% ENDPROC
beforeX=turtleX:beforeY=turtleY:beforeAngle=turtleAngle
beforeMark%=turtleMark%:beforePen%=turtlePen%:beforeInk%=turtleColour%:beforeLines%=turtleLines%
stop%=FALSE
operation%=0
WHILE operation%<turtleOpCount% AND NOT stop%
  CASE turtleOps%(operation%) OF
    WHEN 1:PROCturtleTravel(turtleArgs(operation%))
    WHEN 2:PROCturtleTurn(turtleArgs(operation%))
    WHEN 3:turtlePen%=FALSE
    WHEN 4:turtlePen%=TRUE
    WHEN 5:turtleColour%=turtleArgs(operation%)
    WHEN 6:PROCturtleHome
    WHEN 8:turtleMark%=turtleArgs(operation%)
    WHEN 7
      i%=0
      WHILE i%<32 AND NOT turtleFull% AND NOT turtleClipped%
        PROCturtleTravel(8+i%*5)
        IF NOT turtleFull% AND NOT turtleClipped% PROCturtleTurn(89)
        i%+=1
      ENDWHILE
  ENDCASE
  stop%=turtleClipped% OR turtleFull%
  operation%+=1
ENDWHILE
IF turtleX<>beforeX OR turtleY<>beforeY OR turtleAngle<>beforeAngle OR turtlePen%<>beforePen% OR turtleColour%<>beforeInk% OR turtleLines%<>beforeLines% OR turtleMark%<>beforeMark% THEN
  PROCturtleRemember(beforeX,beforeY,beforeAngle,beforePen%,beforeInk%,beforeLines%,beforeMark%)
ENDIF
turtleNotice$=FNtr$("Done. Z undoes the whole command.","Fertig. Z nimmt den Befehl zurück.")
IF turtleGrid% AND FNturtleAtGoal turtleNotice$=FNtr$("On target! NEXT changes the goal.","Im Ziel! NEXT setzt ein neues Ziel.")
IF turtleClipped% turtleNotice$=FNtr$("Stopped at the edge. Z undoes it.","Am Rand gestoppt. Z nimmt das zurück.")
IF turtleFull% turtleNotice$=FNtr$("512 strokes full. Z undo or C clear.","512 Striche voll. Z zurück, C leeren.")
ENDPROC

REM Named recipes belong to this session, shared between the two pages.
DEF FNturtleSlot(name$)
LOCAL slot%
FOR slot%=0 TO 7
  IF turtleNames$(slot%)=name$ THEN =slot%
NEXT
=-1

DEF PROCturtleDefine(text$)
LOCAL name$,verb$,pos%,slot%,i%,oldName$,oldBody$
pos%=INSTR(text$," ")
verb$=LEFT$(text$,pos%-1):text$=FNtrim$(MID$(text$,pos%+1))
pos%=INSTR(text$+" "," ")
name$=LEFT$(text$,pos%-1):text$=FNtrim$(MID$(text$,pos%+1))
turtleValid%=FALSE:turtleNotice$=FNtr$("Use a name with 1 to 10 letters.","Namen mit 1 bis 10 Buchstaben nehmen.")
IF LEN(name$)=0 OR LEN(name$)>10 ENDPROC
FOR i%=1 TO LEN(name$)
  IF INSTR("ABCDEFGHIJKLMNOPQRSTUVWXYZ",MID$(name$,i%,1))=0 ENDPROC
NEXT
slot%=FNturtleSlot(name$)
IF verb$<>"TO" THEN
  IF slot%<0 OR text$<>"" turtleNotice$=FNtr$("Use LIST to find a name.","LIST zeigt alle Namen."):ENDPROC
  turtleValid%=TRUE
  IF verb$="EDIT" THEN
    turtleEdit$="TO "+name$+" "+turtleBodies$(slot%)
    turtleNotice$=FNtr$("Edit with arrows. Enter OK. Down cancel","Pfeile. Enter speichert. Ab verwirft.")
  ELSE
    turtleNames$(slot%)="":turtleBodies$(slot%)=""
    turtleNotice$=FNtr$("Removed ","Entfernt ")+name$
  ENDIF
  ENDPROC
ENDIF
IF text$="" turtleNotice$=FNtr$("Try TO BOX REPEAT 4 [F N; R 90]","Teste TO BOX REPEAT 4 [F N; R 90]"):ENDPROC
IF slot%<0 slot%=FNturtleSlot("")
IF slot%<0 turtleNotice$=FNtr$("8 saved. Use DROP to free a slot.","8 belegt. DROP schafft Platz."):ENDPROC
oldName$=turtleNames$(slot%):oldBody$=turtleBodies$(slot%)
turtleNames$(slot%)=name$:turtleBodies$(slot%)=text$
REM Check changes with N=1. Restore the old recipe on failure.
PROCturtleParse("DO "+name$+" 1")
IF NOT turtleValid% THEN
  turtleNames$(slot%)=oldName$:turtleBodies$(slot%)=oldBody$
  ENDPROC
ENDIF
turtleNotice$=FNtr$("Saved. Try DO ","Gespeichert. Teste DO ")+name$+" 3"
ENDPROC

DEF PROCturtleParse(text$)
turtleValid%=TRUE:turtleOpCount%=0:turtleBudget%=576
PROCturtleBlock(text$,"")
ENDPROC

REM Expand calls before moving. Even a late error leaves the canvas untouched.
DEF PROCturtleBlock(text$,size$)
LOCAL bracket%,count$,value,times%,index%,counter$,body$,parts%,part$,separator%,colon%,loop%
LOCAL guard$,then%,before%
times%=1:loop%=FALSE
IF turtleGrid% AND LEFT$(text$,11)="FOR I=1 TO " AND RIGHT$(text$,5)=":NEXT" THEN
  bracket%=INSTR(text$,":")
  IF bracket%<13 OR bracket%>=LEN(text$)-5 turtleValid%=FALSE:turtleNotice$=FNtr$("Try FOR I=1 TO 3:F I:NEXT","Teste FOR I=1 TO 3:F I:NEXT"):ENDPROC
  text$="REPEAT "+MID$(text$,12,bracket%-12)+" ["+MID$(text$,bracket%+1,LEN(text$)-bracket%-5)+"]":loop%=TRUE
ENDIF
IF LEN(text$)>120 THEN
  turtleValid%=FALSE:turtleNotice$=FNtr$("Command too long (120 characters).","Befehl zu lang (max. 120 Zeichen)."):ENDPROC
ENDIF
IF LEFT$(text$,7)="REPEAT " THEN
  text$=FNtrim$(MID$(text$,8)):bracket%=INSTR(text$,"[")
  IF bracket%<2 OR RIGHT$(text$,1)<>"]" THEN
    turtleValid%=FALSE:turtleNotice$=FNtr$("Use REPEAT 4 [F 140; L 90]","Probiere REPEAT 4 [F 140; L 90]"):ENDPROC
  ENDIF
  count$=FNtrim$(LEFT$(text$,bracket%-1))
  IF count$="N" count$=size$
  IF NOT FNisNumber(count$) THEN
    turtleValid%=FALSE:turtleNotice$=FNtr$("Repeat count must be 1 to 36.","Wiederhole 1- bis 36-mal."):ENDPROC
  ENDIF
  value=VAL(count$)
  IF value<1 OR value>36 OR value<>INT(value) THEN
    turtleValid%=FALSE:turtleNotice$=FNtr$("Repeat count must be 1 to 36.","Wiederhole 1- bis 36-mal."):ENDPROC
  ENDIF
  times%=value
  text$=FNtrim$(MID$(text$,bracket%+1,LEN(text$)-bracket%-1))
ENDIF
IF INSTR(text$,"[") OR INSTR(text$,"]") THEN
  turtleValid%=FALSE:turtleNotice$=FNtr$("Use one repeat block, without nesting.","Nur ein REPEAT, nicht verschachteln."):ENDPROC
ENDIF
IF LEN(text$)=0 THEN
  turtleValid%=FALSE:turtleNotice$=FNtr$("Put a drawing command in the brackets.","Schreibe einen Befehl in die Klammer."):ENDPROC
ENDIF
body$=text$:index%=0
WHILE index%<times% AND turtleValid%
  index%+=1:parts%=0:text$=body$
  IF loop% counter$=STR$(index%)
  guard$="Y":before%=turtleOpCount%
  IF LEFT$(text$,3)="IF " THEN
    then%=INSTR(text$," THEN ")
    IF then%<7 turtleValid%=FALSE:turtleNotice$=FNtr$("Try IF 2+2=4 THEN F 3","Teste IF 2+2=4 THEN F 3"):ENDPROC
    guard$=FNturtleCondition$(MID$(text$,4,then%-4),size$,counter$)
    IF guard$="" turtleValid%=FALSE:turtleNotice$=FNtr$("Try IF 2+2=4 THEN F 3","Teste IF 2+2=4 THEN F 3"):ENDPROC
    text$=MID$(text$,then%+6)
  ENDIF
  REPEAT
    separator%=INSTR(text$,";")
    IF turtleGrid% THEN
      colon%=INSTR(text$,":")
      IF colon%>0 AND (separator%=0 OR colon%<separator%) separator%=colon%
    ENDIF
    part$=text$
    IF separator%>0 THEN
      part$=LEFT$(text$,separator%-1):text$=MID$(text$,separator%+1)
      IF FNtrim$(text$)="" turtleValid%=FALSE:turtleNotice$=FNtr$("Add a command after the separator.","Nach dem Trennzeichen fehlt ein Befehl."):ENDPROC
    ENDIF
    parts%+=1
    IF parts%>16 turtleValid%=FALSE:turtleNotice$=FNtr$("Use at most 16 commands in a line.","Maximal 16 Befehle pro Zeile."):ENDPROC
    part$=FNtrim$(part$)
    IF LEFT$(part$,3)="DO " THEN
      PROCturtleCall(FNtrim$(MID$(part$,4)),size$,counter$)
    ELSE
      PROCturtlePart(part$,size$,counter$)
    ENDIF
  UNTIL separator%=0 OR NOT turtleValid%
  IF guard$="N" turtleOpCount%=before%
ENDWHILE
ENDPROC

DEF PROCturtleCall(text$,size$,counter$)
LOCAL pos%,name$,slot%,number$
pos%=INSTR(text$+" "," "):name$=LEFT$(text$,pos%-1)
slot%=FNturtleSlot(name$)
IF slot%<0 turtleValid%=FALSE:turtleNotice$=FNtr$("Unknown recipe. Try LIST.","Unbekannte Figur. LIST zeigt alle."):ENDPROC
IF turtleActive%(slot%) turtleValid%=FALSE:turtleNotice$=FNtr$("A recipe cannot call itself.","Kein Aufruf der eigenen Figur."):ENDPROC
number$=FNtrim$(MID$(text$,pos%+1))
IF number$="" number$="1"
number$=FNturtleValue$(number$,size$,counter$)
IF NOT FNisNumber(number$) turtleValid%=FALSE:turtleNotice$=FNtr$("Try DO BOX 3.","Teste DO BOX 3."):ENDPROC
turtleActive%(slot%)=TRUE
PROCturtleBlock(turtleBodies$(slot%),number$)
turtleActive%(slot%)=FALSE
ENDPROC

REM Apply products before sums. Operands come only from literals, N and I.
DEF FNturtleValue$(text$,size$,counter$)
LOCAL item$,op$,c$,pos%,start%,sum,term,value
IF FNisNumber(text$) THEN =text$
IF text$="" THEN =""
sum=0:term=0:start%=1:op$="+"
FOR pos%=1 TO LEN(text$)+1
  c$=MID$(text$+"+",pos%,1)
  IF INSTR("+-*",c$)>0 THEN
    IF pos%=1 THEN
      IF c$="*" THEN =""
    ELSE
      item$=FNtrim$(MID$(text$,start%,pos%-start%))
      IF item$="N" item$=size$
      IF item$="I" item$=counter$
      IF NOT FNisNumber(item$) THEN =""
      value=VAL(item$)
      IF ABS(value)>10000 THEN =""
      IF op$="*" THEN
        term*=value
      ELSE
        sum+=term:term=value
        IF op$="-" term=-term
      ENDIF
      IF ABS(term)>10000 OR ABS(sum)>10000 THEN =""
    ENDIF
    op$=c$:start%=pos%+1
  ENDIF
NEXT
=STR$(sum+term)

REM A false guard still checks the line but discards its compiled actions.
DEF FNturtleCondition$(test$,size$,counter$)
LOCAL pos%,a$,b$
pos%=INSTR(test$,"=")
IF pos%<2 THEN =""
a$=FNturtleValue$(FNtrim$(LEFT$(test$,pos%-1)),size$,counter$)
b$=FNturtleValue$(FNtrim$(MID$(test$,pos%+1)),size$,counter$)
IF NOT FNisNumber(a$) OR NOT FNisNumber(b$) THEN =""
IF VAL(a$)=VAL(b$) THEN ="Y"
="N"

DEF PROCturtlePart(part$,size$,counter$)
LOCAL space%,verb$,argument$,opcode%,value,book%
book%=(turtleGrid% AND LEFT$(part$,4)="PROC")
IF book% part$=FNgridWords$(part$)
space%=INSTR(part$," ")
verb$=part$:argument$=""
IF space%>0 verb$=LEFT$(part$,space%-1):argument$=FNtrim$(MID$(part$,space%+1))
opcode%=0:value=0
IF verb$="F" OR verb$="FD" OR verb$="FORWARD" opcode%=1
IF verb$="B" OR verb$="BK" OR verb$="BACK" opcode%=1
IF verb$="L" OR verb$="LT" OR verb$="LEFT" opcode%=2
IF verb$="R" OR verb$="RT" OR verb$="RIGHT" opcode%=2
IF verb$="U" OR verb$="PU" OR verb$="PENUP" opcode%=3
IF verb$="D" OR verb$="PD" OR verb$="PENDOWN" opcode%=4
IF verb$="I" OR verb$="INK" opcode%=5
IF verb$="HOME" opcode%=6
IF verb$="SPIRAL" opcode%=7
IF turtleGrid% AND verb$="LINE" AND argument$="" opcode%=8
IF turtleGrid% AND verb$="PAINT" THEN
  opcode%=8
  IF LEN(argument$)=3 AND LEFT$(argument$,1)=CHR$(34) AND RIGHT$(argument$,1)=CHR$(34) argument$=MID$(argument$,2,1)
  IF LEN(argument$)<>1 OR argument$=CHR$(34) THEN
    turtleValid%=FALSE:turtleNotice$=FNtr$("PAINT needs one symbol. Try PAINT X.","PAINT braucht ein Zeichen. Etwa PAINT X")
  ELSE
    value=ASC(argument$)
  ENDIF
  argument$=""
ENDIF
IF opcode%=0 THEN
  turtleValid%=FALSE:turtleNotice$=FNtr$("Unknown command. H lists the words.","Unbekannter Befehl. H zeigt die Liste.")
ELSE
  IF opcode%=1 OR opcode%=2 OR opcode%=5 THEN
    argument$=FNturtleValue$(argument$,size$,counter$)
    IF NOT FNisNumber(argument$) THEN
      turtleValid%=FALSE:turtleNotice$=FNtr$("A movement or ink needs a number.","Schritte, Winkel und Farbe als Zahl.")
    ELSE
      value=FNnumber(argument$)
      IF book% THEN
        value=INT(value)
        IF value<1 turtleValid%=FALSE:turtleNotice$=FNtr$("Use a positive distance or angle.","Nimm eine positive Zahl ab 1.")
      ENDIF
      IF ABS(value)>10000 turtleValid%=FALSE:turtleNotice$=FNtr$("Use a number from -10000 to 10000.","Zahlen von -10000 bis 10000 erlaubt.")
      IF opcode%=5 AND (value<1 OR value>3 OR value<>INT(value)) THEN
        turtleValid%=FALSE:turtleNotice$=FNtr$("INK 1 white, INK 2 teal, INK 3 amber.","INK 1 weiß, 2 türkis, 3 goldgelb.")
      ENDIF
      IF verb$="B" OR verb$="BK" OR verb$="BACK" OR verb$="R" OR verb$="RT" OR verb$="RIGHT" value=-value
    ENDIF
  ELSE
    IF argument$<>"" turtleValid%=FALSE:turtleNotice$=FNtr$("That command takes no number.","Dieser Befehl braucht keine Zahl.")
  ENDIF
ENDIF
IF turtleGrid% AND turtleValid% THEN
  IF opcode%=1 AND value<>INT(value) THEN
    turtleValid%=FALSE:turtleNotice$=FNtr$("GRID uses whole steps. Try F 3.","In GRID nur ganze Schritte, etwa F 3.")
  ENDIF
  IF opcode%=2 AND value/45<>INT(value/45) THEN
    turtleValid%=FALSE:turtleNotice$=FNtr$("GRID turns in multiples of 45 degrees.","In GRID um 45, 90, 135 ... Grad drehen.")
  ENDIF
  IF opcode%=7 THEN
    turtleValid%=FALSE:turtleNotice$=FNtr$("Use FREE for SPIRAL and STAR.","Wechsle für SPIRAL und STAR zu FREE.")
  ENDIF
ENDIF
IF NOT turtleValid% ENDPROC
turtleBudget%-=1
IF turtleBudget%<0 turtleValid%=FALSE:turtleNotice$=FNtr$("Too many moves. Limit 576.","Zu viele Befehle. Maximal 576."):ENDPROC
turtleOps%(turtleOpCount%)=opcode%:turtleArgs(turtleOpCount%)=value
turtleOpCount%+=1
ENDPROC

DEF PROCturtleRemember(x,y,angle,pen%,ink%,lines%,mark%)
LOCAL i%,field%
IF turtleHistoryCount%=32 THEN
  FOR i%=0 TO 30
    FOR field%=0 TO 6
      turtleHistory(i%,field%)=turtleHistory(i%+1,field%)
    NEXT
  NEXT
  turtleHistoryCount%=31
ENDIF
turtleHistory(turtleHistoryCount%,0)=x
turtleHistory(turtleHistoryCount%,1)=y
turtleHistory(turtleHistoryCount%,2)=angle
turtleHistory(turtleHistoryCount%,3)=pen%
turtleHistory(turtleHistoryCount%,4)=ink%
turtleHistory(turtleHistoryCount%,5)=lines%
turtleHistory(turtleHistoryCount%,6)=mark%
turtleHistoryCount%+=1
ENDPROC

DEF PROCturtleUndo
IF turtleHistoryCount%=0 THEN
  turtleNotice$=FNtr$("Nothing to undo. Try a drawing first.","Noch nichts zum Zurücknehmen.")
  ENDPROC
ENDIF
turtleHistoryCount%-=1
turtleX=turtleHistory(turtleHistoryCount%,0)
turtleY=turtleHistory(turtleHistoryCount%,1)
turtleAngle=turtleHistory(turtleHistoryCount%,2)
turtlePen%=turtleHistory(turtleHistoryCount%,3)
turtleColour%=turtleHistory(turtleHistoryCount%,4)
turtleLines%=turtleHistory(turtleHistoryCount%,5)
turtleMark%=turtleHistory(turtleHistoryCount%,6)
turtleOldX=turtleX:turtleOldY=turtleY
turtleClipped%=FALSE:turtleFull%=FALSE
turtleNotice$=FNtr$("Undone: picture, position and pen.","Bild, Ort und Stift wiederhergestellt.")
ENDPROC

DEF PROCturtleTravel(distance)
turtleFull%=FALSE
IF turtlePen% AND turtleLines%>=turtleLimit% THEN turtleFull%=TRUE:ENDPROC
PROCturtleMove(distance)
IF turtlePen% AND (turtleX<>turtleOldX OR turtleY<>turtleOldY) THEN
  turtleFromX(turtleLines%)=turtleOldX:turtleFromY(turtleLines%)=turtleOldY
  turtleToX(turtleLines%)=turtleX:turtleToY(turtleLines%)=turtleY
  turtleInk%(turtleLines%)=turtleColour%
  IF turtleGrid% turtleMarks%(turtleLines%)=turtleMark%
  turtleLines%+=1
ENDIF
ENDPROC

DEF PROCturtleMove(distance)
LOCAL dx,dy,fraction,limit
turtleOldX=turtleX:turtleOldY=turtleY
IF turtleGrid% THEN
  REM Diagonal steps change both coordinates by one. Stop at the first edge.
  dx=0:dy=0
  IF turtleAngle<90 OR turtleAngle>270 dx=SGN(distance)
  IF turtleAngle>90 AND turtleAngle<270 dx=-SGN(distance)
  IF turtleAngle>0 AND turtleAngle<180 dy=SGN(distance)
  IF turtleAngle>180 dy=-SGN(distance)
  limit=ABS(distance)
  IF dx>0 limit=FNbound(limit,0,30-turtleX)
  IF dx<0 limit=FNbound(limit,0,turtleX-1)
  IF dy>0 limit=FNbound(limit,0,20-turtleY)
  IF dy<0 limit=FNbound(limit,0,turtleY-1)
  turtleX+=dx*limit:turtleY+=dy*limit
  turtleClipped%=(limit<ABS(distance))
  ENDPROC
ENDIF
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
LOCAL i%,digit%,dots%,character%,valid%
IF LEN(text$)=0 OR LEN(text$)>12 THEN =FALSE
i%=1:digit%=0:dots%=0:valid%=TRUE
IF LEFT$(text$,1)="-" OR LEFT$(text$,1)="+" THEN i%=2
WHILE i%<=LEN(text$) AND valid%
  character%=ASC(MID$(text$,i%,1))
  IF character%=46 THEN
    dots%+=1
    IF dots%>1 valid%=FALSE
  ELSE
    IF character%<48 OR character%>57 valid%=FALSE
    digit%+=1
  ENDIF
  i%+=1
ENDWHILE
=(digit%>0 AND valid%)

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
LOCAL i%,code%,result$
IF LEN(text$)=0 THEN =""
FOR i%=1 TO LEN(text$)
  code%=ASC(MID$(text$,i%,1))
  IF code%>=97 AND code%<=122 code%-=32
  result$+=CHR$(code%)
NEXT
=result$

DEF FNcommand$
LOCAL text$,key$,code%,overflow%,cursor%
text$=turtleEdit$:turtleEdit$="":cursor%=LEN(text$)
PROCcommandDraw(text$,overflow%,cursor%)
REPEAT
  key$=GET$:code%=ASC(key$)
  IF code%=139 AND LEN(text$)=0 text$=turtleLast$:cursor%=LEN(text$)
  IF code%=138 THEN =""
  IF code%=136 AND cursor%>0 cursor%-=1
  IF code%=137 AND cursor%<LEN(text$) cursor%+=1
  IF code%=8 OR code%=127 THEN
    IF overflow%>0 THEN
      overflow%-=1
    ELSE
      IF cursor%>0 text$=LEFT$(text$,cursor%-1)+MID$(text$,cursor%+1):cursor%-=1
    ENDIF
  ENDIF
  IF code%>=32 AND code%<=126 THEN
    REM Keep one excess character so Return refuses an overlong command.
    REM Further characters are counted, so Backspace cannot hide overflow.
    IF LEN(text$)<121 THEN text$=LEFT$(text$,cursor%)+key$+MID$(text$,cursor%+1):cursor%+=1 ELSE overflow%+=1
  ENDIF
  IF code%<>13 AND code%<>10 PROCcommandDraw(text$,overflow%,cursor%)
UNTIL code%=13 OR code%=10
=text$

DEF PROCcommandDraw(text$,overflow%,cursor%)
LOCAL prompt$,tooLong%,start%
start%=FNbound(cursor%-36,0,120)
tooLong%=(LEN(text$)>120 OR overflow%>0)
prompt$=">"
IF start%>0 prompt$="<"
IF tooLong% prompt$="!"
COLOUR 1
PRINT TAB(0,30);SPC(39)
PRINT TAB(0,30);prompt$;MID$(text$,start%+1,37);
COLOUR 130:COLOUR 0
PRINT TAB(1+cursor%-start%,30);MID$(text$+" ",cursor%+1,1);
COLOUR 128
IF tooLong% THEN
  COLOUR 3
  PRINT TAB(0,27);FNtr$("120 characters max; Backspace to edit. ","Max. 120 Zeichen. Rücktaste löscht.    ");
ELSE
  COLOUR 2
  IF NOT turtleValid% COLOUR 3
  PRINT TAB(0,27);SPC(39)
  PRINT TAB(0,27);LEFT$(turtleNotice$,39);
ENDIF
COLOUR 1
PRINT TAB(1+cursor%-start%,30);
ENDPROC

DEF PROCturtleGuide
LOCAL column%,row%,x%,y%,label$
COLOUR 2
PRINT TAB(0,0);FNtr$("GRID   30 x 20     FREE switches page","GRID   30 x 20    FREE andere Seite")
COLOUR 1
PRINT TAB(0,1);FNtr$("F steps  L/R 45/90   ? route  NEXT goal","F gehen  L/R 45/90   ? Weg  NEXT Ziel")
GCOL 0,2
RECTANGLE 144,272,992,672
GCOL 0,1
FOR row%=1 TO 20
  y%=272+32*row%
  IF row%=1 OR row% MOD 5=0 THEN
    label$=STR$(row%)
    PRINT TAB(3-LEN(label$),23-row%);label$
  ENDIF
  FOR column%=1 TO 30
    x%=144+32*column%
    PLOT 69,x%,y%
  NEXT
NEXT
FOR column%=1 TO 30
  IF column%=1 OR column% MOD 5=0 THEN
    label$=STR$(column%)
    PRINT TAB(5+column%-LEN(label$),24);label$
  ENDIF
NEXT
x%=144+turtleGoalX%*32:y%=272+turtleGoalY%*32
GCOL 0,3
MOVE x%,y%+18:DRAW x%+18,y%:DRAW x%,y%-18:DRAW x%-18,y%:DRAW x%,y%+18
ENDPROC

REM Each painted stroke stamps every cell it leaves, including its origin.
REM Keep only the latest mark on a cell. Rebuild on undo from retained strokes.
DEF PROCturtleStamp(line%)
LOCAL x%,y%,dx%,dy%
x%=turtleFromX(line%):y%=turtleFromY(line%)
dx%=SGN(turtleToX(line%)-x%):dy%=SGN(turtleToY(line%)-y%)
WHILE x%<>turtleToX(line%) OR y%<>turtleToY(line%)
  turtleCells%(x%,y%)=turtleMarks%(line%)
  turtleCellInk%(x%,y%)=turtleInk%(line%)
  x%+=dx%:y%+=dy%
ENDWHILE
ENDPROC

DEF PROCturtlePrintStamps
LOCAL x%,y%,cell%
VDU 5
FOR y%=1 TO 20
  FOR x%=1 TO 30
    cell%=turtleCells%(x%,y%)
    IF cell%>32 THEN
      GCOL 0,turtleCellInk%(x%,y%)
      MOVE 128+x%*32,288+y%*32
      PRINT CHR$(cell%);
    ENDIF
  NEXT
NEXT
VDU 4
ENDPROC

DEF PROCturtleCanvas
LOCAL line%,pen$
CLS
IF turtleGrid% THEN
  PROCturtleGuide
  turtleCells%()=0
ELSE
  COLOUR 2
  PRINT TAB(0,0);FNtr$("TURTLE    GRID opens a second page","TURTLE    GRID öffnet zweite Seite")
  COLOUR 1
  PRINT TAB(0,1);FNtr$("Try REPEAT 4 [F 140; L 90]","Probiere REPEAT 4 [F 140; L 90]")
  PRINT TAB(0,2);FNtr$("SQUARE STAR SPIRAL   H help   Q quit","SQUARE STAR SPIRAL   H Hilfe   Q Ende")
  GCOL 0,1
  RECTANGLE 32,224,1216,704
ENDIF
line%=0
WHILE line%<turtleLines%
  GCOL 0,turtleInk%(line%)
  IF turtleGrid% THEN
    IF turtleMarks%(line%)=0 THEN
      MOVE 144+32*turtleFromX(line%),272+32*turtleFromY(line%)
      DRAW 144+32*turtleToX(line%),272+32*turtleToY(line%)
    ELSE
      PROCturtleStamp(line%)
    ENDIF
  ELSE
    MOVE turtleFromX(line%),turtleFromY(line%)
    DRAW turtleToX(line%),turtleToY(line%)
  ENDIF
  line%+=1
ENDWHILE
IF turtleGrid% PROCturtlePrintStamps
PROCturtleCursor
COLOUR 1
IF turtleGrid% THEN
  COLOUR 3
  PRINT TAB(0,25);FNtr$("At (","Bei (");turtleX;",";turtleY;") ";FNturtleHeading$;TAB(21,25);FNtr$("Goal (","Ziel (");turtleGoalX%;",";turtleGoalY%;")"
  COLOUR 1
ELSE
  PRINT TAB(0,25);"X ";INT(turtleX);"  Y ";INT(turtleY);FNtr$("  Angle ","  Winkel ");INT(turtleAngle)
ENDIF
pen$=FNtr$("up","hoch")
IF turtlePen% pen$=FNtr$("down","ab")
PRINT TAB(0,26);FNtr$("Pen ","Stift ");pen$;FNtr$("  Ink "," Farbe ");turtleColour%;FNtr$("  Lines "," Striche ");turtleLines%;"/512";
IF turtleGrid% AND turtleMark%<>0 PRINT "  [";CHR$(turtleMark%);"]";
COLOUR 2
IF NOT turtleValid% COLOUR 3
PRINT TAB(0,27);LEFT$(turtleNotice$,39)
COLOUR 1
IF turtleLast$="" THEN PRINT TAB(0,28);FNtr$("LIST to design and edit your own shapes","LIST zum Entwerfen eigener Figuren") ELSE PRINT TAB(0,28);LEFT$(turtleLast$,39)
IF turtleGrid% THEN
  PRINT TAB(0,29);FNtr$("PAINT X  LINE  Z undo   H help   Q quit","PAINT X  LINE  Z zurück H Hilfe Q Ende")
ELSE
  PRINT TAB(0,29);FNtr$("Z undo  C clear  INK 1/2/3  HOME","Z zurück  C leeren  INK 1/2/3  HOME")
ENDIF
ENDPROC

DEF PROCturtleCursor
LOCAL point%,angle,x,y
GCOL 0,3
FOR point%=0 TO 3
  angle=turtleAngle
  IF point%=1 THEN angle+=140
  IF point%=2 THEN angle-=140
  IF turtleGrid% THEN
    x=144+turtleX*32+16*COS(angle*PI/180)
    y=272+turtleY*32+16*SIN(angle*PI/180)
  ELSE
    x=FNbound(turtleX+16*COS(angle*PI/180),32,1248)
    y=FNbound(turtleY+16*SIN(angle*PI/180),224,928)
  ENDIF
  IF point%=0 THEN MOVE x,y ELSE DRAW x,y
NEXT
ENDPROC

DEF FNbound(value,minimum,maximum)
IF value<minimum THEN =minimum
IF value>maximum THEN =maximum
=value

REM Translate GRID spellings to ordinary Turtle words.
REM The existing numeric checks and atomic command validation still apply.
DEF FNgridWords$(part$)
LOCAL opening%,word$,number$
IF part$="PROCPENUP" THEN ="PENUP"
IF part$="PROCPENDOWN" THEN ="PENDOWN"
opening%=INSTR(part$,"(")
IF opening%<6 OR RIGHT$(part$,1)<>")" THEN =part$
word$=MID$(part$,5,opening%-5)
number$=FNtrim$(MID$(part$,opening%+1,LEN(part$)-opening%-1))
IF word$="CHANGEPAINT" AND LEN(number$)=3 AND LEFT$(number$,1)=CHR$(34) AND RIGHT$(number$,1)=CHR$(34) ="PAINT "+number$
IF word$<>"FORWARD" AND word$<>"LEFT" AND word$<>"RIGHT" THEN =part$
=word$+" "+number$

DEF PROCturtleHelp
LOCAL key$
CLS
COLOUR 2
PRINT FNtr$("TURTLE - a small drawing language","TURTLE - eine kleine Zeichensprache")
COLOUR 1
PRINT
PRINT FNtr$("F / FD / FORWARD number: go forward","F / FD / FORWARD Zahl vorwärts")
PRINT FNtr$("B / BK / BACK number: go backwards","B / BK / BACK Zahl rückwärts")
PRINT FNtr$("L / LEFT number: turn left","L / LEFT Winkel nach links")
PRINT FNtr$("R / RIGHT number: turn right","R / RIGHT Winkel nach rechts")
PRINT FNtr$("U / PENUP    D / PENDOWN","U / PENUP Stift hoch   D / PENDOWN ab")
PRINT FNtr$("INK 1 white / 2 teal / 3 amber","INK 1 weiß / 2 türkis / 3 goldgelb")
PRINT FNtr$("HOME: return to start without drawing","HOME zum Start, ohne zu zeichnen")
PRINT FNtr$("Z / UNDO: undo one complete command","Z / UNDO nimmt einen Befehl zurück")
PRINT FNtr$("CLEAR resets only the active page.","CLEAR löscht nur die aktuelle Seite.")
COLOUR 2
PRINT FNtr$("GRID and FREE keep separate pictures.","GRID und FREE haben eigene Bilder.")
COLOUR 1
PRINT FNtr$("GRID starts north at (1,1). Try","GRID startet bei (1,1) nach Norden.")
PRINT FNtr$("F 3; R 90; F 5 to arrive at (6,4).","Mit F 3; R 90; F 5 kommst du zu (6,4).")
PRINT FNtr$("Whole steps. R 45 points diagonally.","Ganze Schritte. R 45 zeigt diagonal.")
PRINT FNtr$("? suggests a route. NEXT moves goal.","? zeigt den Weg. NEXT ändert das Ziel.")
PRINT FNtr$("Try PROCRIGHT(45):PROCFORWARD(3)","Teste PROCRIGHT(45):PROCFORWARD(3)")
PRINT FNtr$("PAINT X stamps cells. LINE draws again.","PAINT X stempelt. LINE zieht Linien.")
PRINT FNtr$("Or PROCCHANGEPAINT(","Oder PROCCHANGEPAINT(");CHR$(34);"X";CHR$(34);FNtr$("). Up recalls.","). Hoch: Zeile")
COLOUR 2
PRINT FNtr$("FREE: centre start facing east","FREE startet in der Mitte nach Osten.")
COLOUR 1
PRINT "  F 100; L 90; F 100"
PRINT FNtr$("Repeat a block (1 to 36 times):","Einen Block 1- bis 36-mal wiederholen")
PRINT "  REPEAT 4 [F 140; L 90]"
PRINT "  REPEAT 5 [F 220; R 144]"
PRINT FNtr$("Or try SQUARE, STAR or SPIRAL.","Oder probiere SQUARE, STAR, SPIRAL.")
PRINT FNtr$("LIST shows how to make your own shapes.","LIST erklärt eigene Figuren.")
PRINT FNtr$("Movement stops at the first edge.","Am ersten Rand hält die Figur an.")
PRINT FNtr$("512 strokes; the last 32 commands undo.","512 Striche. Z bis zu 32 Befehle.")
PRINT FNtr$("Q exits; any other key returns.","Q Ende. Andere Taste zum Bild.")
key$=GET$
turtleHelpQuit%=(key$="q" OR key$="Q")
turtleQuit%=turtleHelpQuit%:turtleHelp%=FALSE
ENDPROC

DEF PROCturtleLibrary
LOCAL slot%,line%,key$
CLS:COLOUR 2
PRINT FNtr$("TURTLE    Your shape library","TURTLE    Deine Figuren")
COLOUR 1
PRINT "TO BOX REPEAT 4 [F N; R 90]"
PRINT FNtr$("DO BOX 3   draws it with size N = 3.","DO BOX 3   zeichnet mit Größe N = 3.")
PRINT "REPEAT 5 [DO BOX 2; F 3]"
PRINT FNtr$("A shape can call other shapes.","Figuren können andere aufrufen.")
PRINT FNtr$("GRID accepts this counted loop","In GRID geht auch diese Schleife")
PRINT "FOR I=1 TO 4:PROCFORWARD(I):NEXT"
PRINT FNtr$("Try F N*2 or IF N=3 THEN F 2+3*2","Teste F N*2 oder IF N=3 THEN F 2+3*2")
COLOUR 3
PRINT FNtr$("EDIT BOX loads the line. DROP BOX","EDIT BOX zum Bearbeiten. DROP BOX")
PRINT FNtr$("removes it. CLEAR keeps your shapes.","zum Löschen. CLEAR behält Figuren.")
line%=11
FOR slot%=0 TO 7
  COLOUR 2:PRINT TAB(0,line%);STR$(slot%+1);" ";turtleNames$(slot%)
  COLOUR 1:PRINT TAB(2,line%+1);LEFT$(turtleBodies$(slot%),36);
  IF LEN(turtleBodies$(slot%))>36 PRINT ">";
  line%+=2
NEXT
COLOUR 3
PRINT TAB(0,28);FNtr$("Saved until you quit. 8 shapes maximum.","Bis zum Ende bleiben bis zu 8 Figuren.")
PRINT FNtr$("Q exits; any other key returns.","Q Ende. Andere Taste zum Bild.")
key$=GET$:turtleList%=FALSE
IF key$="q" OR key$="Q" turtleQuit%=TRUE
ENDPROC

REM Set lang% at the top to 0 for English or 1 for Deutsch.
DEF FNtr$(en$,de$)
IF lang%=1 THEN =de$
=en$
