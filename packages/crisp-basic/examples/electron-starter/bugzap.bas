REM SPDX-License-Identifier: BSD-3-Clause
REM Original new work: Beacon Guard, a one-bolt arcade game.
PROCmain
END

DEF PROCmain
LOCAL key$,now%,last%,debt%,steps%,paint%,before%,oldscore%
MODE 1
OFF
COLOUR 0,10,14,30
COLOUR 1,70,230,240
COLOUR 2,245,105,145
COLOUR 3,235,240,225
PROCsetup
PROCnew
PROCdraw
last%=TIME:debt%=0:paint%=TIME
REPEAT
  key$=INKEY$(1)
  IF key$="q" OR key$="Q" quit%=TRUE
  IF key$="r" OR key$="R" THEN
    PROCnew
    debt%=0:last%=TIME
    PROCdraw
  ENDIF
  before%=shot%
  PROCcontrol(key$)
  IF shot% AND NOT before% SOUND 1,-9,176,2
  now%=TIME
  debt%+=now%-last%:last%=now%
  IF debt%>20 debt%=20
  steps%=0:oldscore%=score%:before%=lost%
  WHILE debt%>=2 AND steps%<10
    PROCphysics(0.02)
    debt%-=2:steps%+=1
  ENDWHILE
  IF score%<>oldscore% SOUND 1,-12,112,4
  IF lost% AND NOT before% SOUND 1,-12,30,10
  IF now%-paint%>=5 THEN
    PROCdraw
    paint%=now%
  ENDIF
UNTIL quit%
CLS
PRINT "Beacon guard signed off."
ENDPROC

DEF PROCsetup
quit%=FALSE
ENDPROC

DEF PROCnew
score%=0
round%=1
launcher=640
movetime=0:direction%=0
lost%=FALSE
PROCround
ENDPROC

DEF PROCround
bugx=180:bugy=810:bugdir%=1
IF round% MOD 2=0 THEN
  bugx=1100:bugdir%=-1
ENDIF
bugspeed=90+round%*15
IF bugspeed>255 bugspeed=255
shot%=FALSE
ENDPROC

DEF PROCcontrol(key$)
LOCAL code%
IF LEN(key$)=0 OR lost% ENDPROC
code%=ASC(key$)
IF key$="a" OR key$="A" OR code%=136 THEN
  direction%=-1:movetime=0.18
ENDIF
IF key$="d" OR key$="D" OR code%=137 THEN
  direction%=1:movetime=0.18
ENDIF
IF key$=" " OR key$="w" OR key$="W" OR code%=139 PROCfire
ENDPROC

DEF PROCfire
IF lost% OR shot% ENDPROC
shot%=TRUE
boltx=launcher:bolty=156
ENDPROC

DEF PROCphysics(dt)
LOCAL active,oldbolt,oldbugy
IF lost% OR dt<=0 ENDPROC
active=dt
IF active>movetime active=movetime
IF active<0 active=0
launcher+=direction%*365*active
IF launcher<90 launcher=90
IF launcher>1190 launcher=1190
movetime-=dt
IF movetime<0 movetime=0
oldbugy=bugy
bugx+=bugdir%*bugspeed*dt
IF bugx>1140 THEN
  bugx=1140:bugdir%=-1:bugy-=68
ENDIF
IF bugx<140 THEN
  bugx=140:bugdir%=1:bugy-=68
ENDIF
IF shot% THEN
  oldbolt=bolty
  bolty+=620*dt
  IF ABS(boltx-bugx)<=32 AND oldbolt<=oldbugy+24 AND bolty>=bugy-24 THEN
    score%+=25*round%
    round%+=1
    PROCround
  ELSE
    IF bolty>935 shot%=FALSE
  ENDIF
ENDIF
IF bugy<=190 lost%=TRUE
ENDPROC

DEF PROCdraw
LOCAL i%,base%
CLS
GCOL 0,3
RECTANGLE 64,168,1152,704
FOR i%=0 TO 7
  base%=128+i%*144
  LINE base%,170,base%+48,190
  LINE base%+48,190,base%+96,170
NEXT
GCOL 0,1
RECTANGLE FILL launcher-35,115,70,24
RECTANGLE FILL launcher-8,139,16,24
LINE launcher-42,114,launcher+42,114
IF shot% THEN
  GCOL 0,3
  LINE boltx,bolty-18,boltx,bolty+8
  LINE boltx-3,bolty-12,boltx-3,bolty+2
ENDIF
GCOL 0,2
MOVE bugx-30,bugy
DRAW bugx-14,bugy+22
DRAW bugx+14,bugy+22
DRAW bugx+30,bugy
DRAW bugx+14,bugy-22
DRAW bugx-14,bugy-22
DRAW bugx-30,bugy
LINE bugx-16,bugy+19,bugx-32,bugy+35
LINE bugx+16,bugy+19,bugx+32,bugy+35
LINE bugx-26,bugy-8,bugx-44,bugy-21
LINE bugx+26,bugy-8,bugx+44,bugy-21
GCOL 0,3
CIRCLE FILL bugx-10,bugy+5,4
CIRCLE FILL bugx+10,bugy+5,4
COLOUR 1
PRINT TAB(12,0);"B E A C O N  G U A R D"
COLOUR 3
PRINT TAB(2,2);"SCORE ";score%;"     ROUND ";round%
PRINT TAB(2,29);"A/D or arrows move. SPACE/W fires."
PRINT TAB(2,30);"One bolt. Guard the field.  R/Q"
IF lost% THEN
  COLOUR 2
  PRINT TAB(6,25);"FIELD BREACHED! R: restart"
ENDIF
ENDPROC
