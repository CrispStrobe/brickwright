REM SPDX-License-Identifier: BSD-3-Clause
REM Original new work: Fivefold, an 11 by 11 Gomoku game.
PROCmain
END

DEF PROCmain
LOCAL key$,code%,refresh%
MODE 1
OFF
COLOUR 0,12,16,30
COLOUR 1,70,230,240
COLOUR 2,245,95,160
COLOUR 3,235,240,225
PROCsetup
PROCnew
PROCdraw
REPEAT
  key$=INKEY$(1)
  refresh%=FALSE
  IF LEN(key$)>0 THEN
    code%=ASC(key$)
    IF key$="q" OR key$="Q" quit%=TRUE
    IF key$="r" OR key$="R" THEN
      PROCnew
      refresh%=TRUE
    ENDIF
    IF state%=0 AND turn%=1 THEN
      IF key$="a" OR key$="A" OR code%=136 cursorx%-=1
      IF key$="d" OR key$="D" OR code%=137 cursorx%+=1
      IF key$="w" OR key$="W" OR code%=139 cursory%-=1
      IF key$="s" OR key$="S" OR code%=138 cursory%+=1
      IF cursorx%<0 cursorx%=0
      IF cursorx%>10 cursorx%=10
      IF cursory%<0 cursory%=0
      IF cursory%>10 cursory%=10
      IF key$=" " OR code%=13 THEN
        PROCplace(cursorx%,cursory%,1)
        IF accepted% SOUND 1,-9,140,2 ELSE SOUND 1,-7,44,2
      ENDIF
      refresh%=TRUE
    ENDIF
  ENDIF
  IF refresh% PROCdraw
  IF state%=0 AND turn%=2 AND NOT quit% THEN
    COLOUR 2
    PRINT TAB(4,26);"Computer is considering a move..."
    PROCcomputer
    SOUND 1,-9,116,2
    PROCdraw
  ENDIF
UNTIL quit%
CLS
PRINT "Fivefold board closed."
ENDPROC

DEF PROCsetup
DIM board%(10,10),dx%(3),dy%(3)
dx%()=1,0,1,1
dy%()=0,1,1,-1
quit%=FALSE
ENDPROC

DEF PROCnew
LOCAL x%,y%
FOR y%=0 TO 10
  FOR x%=0 TO 10
    board%(x%,y%)=0
  NEXT
NEXT
cursorx%=5:cursory%=5
moves%=0:turn%=1:state%=0:accepted%=FALSE
lastx%=-1:lasty%=-1
ENDPROC

DEF FNinside(x%,y%)
=(x%>=0 AND x%<=10 AND y%>=0 AND y%<=10)

DEF PROCplace(x%,y%,who%)
accepted%=FALSE
IF state%<>0 OR who%<>turn% ENDPROC
IF NOT FNinside(x%,y%) ENDPROC
IF board%(x%,y%)<>0 ENDPROC
board%(x%,y%)=who%
moves%+=1:accepted%=TRUE
lastx%=x%:lasty%=y%
IF FNwin(x%,y%,who%) state%=who%
IF state%=0 AND moves%=121 state%=3
IF state%=0 turn%=3-who%
ENDPROC

DEF FNcount(x%,y%,sx%,sy%,who%)
LOCAL n%,nx%,ny%
n%=0:nx%=x%+sx%:ny%=y%+sy%
WHILE FNinside(nx%,ny%)
  IF board%(nx%,ny%)<>who% THEN =n%
  n%+=1:nx%+=sx%:ny%+=sy%
ENDWHILE
=n%

DEF FNwin(x%,y%,who%)
LOCAL axis%,n%
IF NOT FNinside(x%,y%) THEN =FALSE
IF who%<1 OR who%>2 THEN =FALSE
IF board%(x%,y%)<>who% THEN =FALSE
FOR axis%=0 TO 3
  n%=1+FNcount(x%,y%,dx%(axis%),dy%(axis%),who%)+FNcount(x%,y%,-dx%(axis%),-dy%(axis%),who%)
  IF n%>=5 THEN =TRUE
NEXT
=FALSE

DEF FNwouldwin(x%,y%,who%)
LOCAL axis%,n%
FOR axis%=0 TO 3
  n%=1+FNcount(x%,y%,dx%(axis%),dy%(axis%),who%)+FNcount(x%,y%,-dx%(axis%),-dy%(axis%),who%)
  IF n%>=5 THEN =TRUE
NEXT
=FALSE

DEF PROCcomputer
LOCAL x%,y%,chosenx%,choseny%,best%,value%
IF state%<>0 OR turn%<>2 ENDPROC
REM Winning moves outrank every defensive or positional consideration.
FOR y%=0 TO 10
  FOR x%=0 TO 10
    IF board%(x%,y%)=0 THEN
      IF FNwouldwin(x%,y%,2) THEN
        PROCplace(x%,y%,2)
        ENDPROC
      ENDIF
    ENDIF
  NEXT
NEXT
FOR y%=0 TO 10
  FOR x%=0 TO 10
    IF board%(x%,y%)=0 THEN
      IF FNwouldwin(x%,y%,1) THEN
        PROCplace(x%,y%,2)
        ENDPROC
      ENDIF
    ENDIF
  NEXT
NEXT
best%=-1:chosenx%=-1:choseny%=-1
FOR y%=0 TO 10
  FOR x%=0 TO 10
    IF board%(x%,y%)=0 THEN
      IF FNnear(x%,y%) OR moves%=0 THEN
        value%=FNvalue(x%,y%,2)*6+FNvalue(x%,y%,1)*5+30-ABS(5-x%)-ABS(5-y%)
        IF value%>best% THEN
          best%=value%:chosenx%=x%:choseny%=y%
        ENDIF
      ENDIF
    ENDIF
  NEXT
NEXT
REM A finite fallback also handles externally prepared or nearly full boards.
IF chosenx%<0 THEN
  FOR y%=0 TO 10
    FOR x%=0 TO 10
      IF board%(x%,y%)=0 AND chosenx%<0 THEN
        chosenx%=x%:choseny%=y%
      ENDIF
    NEXT
  NEXT
ENDIF
IF chosenx%>=0 THEN
  PROCplace(chosenx%,choseny%,2)
ELSE
  state%=3
ENDIF
ENDPROC

DEF FNnear(x%,y%)
LOCAL ox%,oy%,nx%,ny%
FOR oy%=-2 TO 2
  FOR ox%=-2 TO 2
    nx%=x%+ox%:ny%=y%+oy%
    IF FNinside(nx%,ny%) THEN
      IF board%(nx%,ny%)<>0 THEN =TRUE
    ENDIF
  NEXT
NEXT
=FALSE

DEF FNopen(x%,y%)
IF NOT FNinside(x%,y%) THEN =0
IF board%(x%,y%)=0 THEN =1
=0

DEF FNvalue(x%,y%,who%)
LOCAL axis%,left%,right%,length%,open%,total%,weight%,sx%,sy%
total%=0
FOR axis%=0 TO 3
  sx%=dx%(axis%):sy%=dy%(axis%)
  left%=FNcount(x%,y%,-sx%,-sy%,who%)
  right%=FNcount(x%,y%,sx%,sy%,who%)
  length%=1+left%+right%
  open%=FNopen(x%-(left%+1)*sx%,y%-(left%+1)*sy%)+FNopen(x%+(right%+1)*sx%,y%+(right%+1)*sy%)
  weight%=0
  IF open%>0 THEN
    CASE length% OF
      WHEN 1:weight%=1
      WHEN 2:weight%=12
      WHEN 3:weight%=95
      WHEN 4:weight%=900
      OTHERWISE:weight%=9000
    ENDCASE
    IF open%=2 weight%*=3
  ENDIF
  total%+=weight%
NEXT
=total%

DEF PROCdraw
LOCAL x%,y%,gx%,gy%
CLS
GCOL 0,3
FOR x%=0 TO 10
  gx%=320+x%*64
  LINE gx%,224,gx%,864
NEXT
FOR y%=0 TO 10
  gy%=864-y%*64
  LINE 320,gy%,960,gy%
NEXT
FOR y%=0 TO 10
  FOR x%=0 TO 10
    IF board%(x%,y%)<>0 THEN
      GCOL 0,board%(x%,y%)
      CIRCLE FILL 320+x%*64,864-y%*64,23
    ENDIF
  NEXT
NEXT
IF lastx%>=0 THEN
  GCOL 0,0
  CIRCLE FILL 320+lastx%*64,864-lasty%*64,6
ENDIF
GCOL 0,3
RECTANGLE 291+cursorx%*64,835-cursory%*64,58,58
COLOUR 1
PRINT TAB(13,0);"F I V E F O L D"
COLOUR 3
PRINT TAB(3,2);"You: cyan  Computer: pink  Five wins"
PRINT TAB(3,28);"WASD/arrows move. SPACE/ENTER place."
PRINT TAB(10,30);"R: restart   Q: quit"
CASE state% OF
  WHEN 0:PRINT TAB(5,26);"Your move. Find a line of five."
  WHEN 1:COLOUR 1:PRINT TAB(6,26);"FIVE IN A ROW!  You win."
  WHEN 2:COLOUR 2:PRINT TAB(6,26);"Computer made five. R: rematch"
  WHEN 3:PRINT TAB(7,26);"Full board: a draw. R: rematch"
ENDCASE
ENDPROC
