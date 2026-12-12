REM SPDX-License-Identifier: BSD-3-Clause
PROCmain
END
DEF PROCmain
LOCAL a$
MODE 9
COLOUR 0,0
COLOUR 1,255,96,100
COLOUR 2,126,222,134
COLOUR 3,255,205,75
COLOUR 4,91,156,255
COLOUR 5,238,132,229
COLOUR 6,78,222,218
COLOUR 7,237,242,250
COLOUR 128:COLOUR 7
OFF
PROCbu
PROCbi
PROCbj
REPEAT
a$=FNbk$(INKEY$(5))
IF a$<>"" AND a$<>"Q" PROCbv(a$)
UNTIL a$="Q"
IF NOT aa% AND e%>0 PROCbl:PROCaz
IF NOT aa% PROCat
ON
ENDPROC
DEF PROCbu
PRIVATE bm%
ba%=512
IF NOT bm% DIM h%(511,7):bm%=TRUE
b%=640:c%=480
q%=b%:r%=c%
ak%=b%:al%=c%
ab%=TRUE:l%=1:j%=16
s%=FALSE:ai%=FALSE:f%=0:au%=0
e%=0:am%=FALSE:aa%=FALSE:ac%=0
ad%=FALSE:ae%=FALSE:af%=FALSE
o%=0:aj%=0:bn%=FALSE
d$="Enter makes a dot. H shows a lesson."
ENDPROC
DEF FNav(bb%,bo%,bp%)
IF bb%<bo% =bo%
IF bb%>bp% =bp%
=bb%
DEF PROCz(dx%,dy%)
LOCAL bc%,bd%
ak%=b%:al%=c%
bc%=FNav(b%+dx%,64,1216)
bd%=FNav(c%+dy%,160,800)
s%=ab% AND e%=0 AND (bc%<>b% OR bd%<>c%)
IF s% AND f%>=ba% THEN
s%=FALSE
d$="Picture full: U undo, C clear, P lift."
ENDPROC
ENDIF
b%=bc%:c%=bd%
IF s% THEN
IF ae% AND l%>0 THEN
PROCaw(ak%,al%,6)
ELSE
PROCaw(ak%,al%,0)
ENDIF
ENDIF
ENDPROC
DEF PROCaw(x%,y%,g%)
h%(f%,0)=x%:h%(f%,1)=y%
h%(f%,2)=b%:h%(f%,3)=c%
h%(f%,4)=l%:h%(f%,5)=g%
h%(f%,6)=o%:h%(f%,7)=aj%
f%+=1:au%=f%:ac%=0
s%=TRUE
ENDPROC
DEF FNbq
IF e%=5 =7
IF e%=4 =8+ABS(am%)
IF am% AND e%>1 =e%+2
=e%
DEF FNbe
IF e%=5 =l%>0
IF e%=1 =b%<>q% OR c%<>r%
=b%<>q% AND c%<>r%
DEF PROCbw(g%)
IF f%>=ba% THEN
d$="Picture full: U undo, C clear, P lift."
ENDPROC
ENDIF
IF e%=0 q%=b%:r%=c%
e%=g%
d$="Move to size. Enter draws. X cancels."
ENDPROC
DEF PROCbx
IF e%=5 AND l%=0 d$="Choose an ink from 1 to 7 first.":ENDPROC
IF NOT FNbe THEN
d$="Move across AND down or up for area."
IF e%=1 d$="Move away from the start of the line."
ENDPROC
ENDIF
PROCaw(q%,r%,FNbq)
e%=0
d$="Shape drawn. U removes the whole shape."
ENDPROC
DEF PROCbl
b%=q%:c%=r%
e%=0
d$="Cancelled. Back at the starting point."
ENDPROC
DEF PROCby(a$)
LOCAL t%,g%
a$=FNbk$(a$)
s%=FALSE:ai%=(e%<>0)
IF LEN(a$)<>1 ENDPROC
IF aa% THEN
aa%=FALSE:ai%=TRUE
ENDPROC
ENDIF
IF a$="H" OR a$="?" aa%=TRUE:ENDPROC
t%=ASC(a$)
IF a$="W" OR t%=139 PROCz(0,j%)
IF a$="A" OR t%=136 PROCz(-j%,0)
IF a$="S" OR t%=138 PROCz(0,-j%)
IF (a$="D" AND NOT ad%) OR t%=137 PROCz(j%,0)
IF a$="J" PROCz(-j%,j%)
IF a$="K" PROCz(j%,j%)
IF a$="N" PROCz(-j%,-j%)
IF a$="M" PROCz(j%,-j%)
IF a$=" " AND e%=0 THEN
ad%=NOT ad%
d$="WASD or arrows. F toggles line / fill."
IF ad% d$="Arrows move. D draws. F fills a row."
ENDIF
IF a$="D" AND ad% ae%=FALSE:d$="Draw lines. F selects row fill."
IF a$="F" THEN
ae%=NOT ae%
IF ad% ae%=TRUE
d$="Line mode. F switches to row fill."
IF ae% d$="Move to fill a row. Ink stops at ink."
ENDIF
IF a$="8" THEN
ab%=FALSE:af%=TRUE
d$="Move only. Pick ink 0-7 to draw again."
ENDIF
IF a$="P" THEN
ab%=NOT ab%:af%=FALSE
d$="Pen lifted. You can still add shapes."
IF ab% d$="Pen down. Move to draw freehand."
ENDIF
IF INSTR("01234567",a$)>0 THEN
IF af% ab%=TRUE:af%=FALSE
l%=VAL(a$)
d$="Ink: "+FNbz$(l%)
IF l%=0 d$="Eraser: draw over ink. U restores it."
ENDIF
IF a$="+" OR a$="=" OR a$="]" j%=FNav(j%*2,4,64)
IF a$="-" OR a$="[" j%=FNav(j% DIV 2,4,64)
IF a$="R" o%=(o%+1) MOD 4:d$="R cycles symmetry. U undoes one mark."
IF a$="E" aj%=(aj%+1) MOD 3:d$="E sets the width of lines and dots."
g%=INSTR("LBOTG",a$)
IF g%>0 PROCbw(g%)
IF e%<>0 THEN
IF a$=" " AND e%>1 AND e%<5 am%=NOT am%
IF t%=13 PROCbx
IF a$="X" OR t%=8 OR t%=127 PROCbl
IF a$="U" OR a$="Y" OR a$="C" d$="Enter to finish first, or X to cancel."
ENDPROC
ENDIF
IF t%=13 THEN
IF f%>=ba% d$="Picture full: U undo, C clear, P lift.":ENDPROC
PROCaw(b%,c%,0)
d$="Dot placed. E changes its size."
ENDIF
IF a$="U" PROCca
IF a$="Y" PROCcb
IF a$="C" PROCbr
ENDPROC
DEF PROCca
s%=FALSE
IF ac%>0 THEN
au%=ac%:f%=ac%:ac%=0
ai%=TRUE:d$="Picture restored. C clears it again."
ENDPROC
ENDIF
IF f%=0 THEN
d$="Nothing to undo. Draw a line first."
ENDPROC
ENDIF
f%-=1
b%=h%(f%,0)
c%=h%(f%,1)
ak%=b%:al%=c%
ai%=TRUE
d$="Last mark removed. Y restores it."
ENDPROC
DEF PROCcb
s%=FALSE
IF f%>=au% THEN
d$="Nothing to redo. U undoes a mark."
ENDPROC
ENDIF
b%=h%(f%,2)
c%=h%(f%,3)
ak%=b%:al%=c%
f%+=1:ai%=TRUE
d$="Mark restored with its original ink."
ENDPROC
DEF PROCbr
IF f%>0 ac%=f%
f%=0:au%=0:s%=FALSE:ai%=TRUE
d$="Canvas cleared. Pen settings kept."
IF ac%>0 d$="U restores the picture until you draw."
ENDPROC
DEF PROCbv(a$)
LOCAL bs%
bs%=aa%
PROCby(a$)
IF aa% PROCcc:ENDPROC
IF bs% THEN
PROCbi
ELSE
PROCat
PROCaz
ENDIF
PROCbj
ENDPROC
DEF PROCbi
CLS
COLOUR 6
PRINT TAB(0,0);"SKETCH - make your own picture"
COLOUR 3
PRINT TAB(32,0);"H help"
GCOL 0,6
RECTANGLE 48,144,1184,672
PROCat
PROCaz
ENDPROC
DEF PROCch
PROCbr
PROCat
ENDPROC
DEF PROCat
LOCAL i%
GCOL 0,0
RECTANGLE FILL 50,146,1180,668
FOR i%=0 TO f%-1
PROCcd(i%)
NEXT
IF e%>0 AND FNbe THEN
GCOL 0,l%
PROCbt(q%,r%,b%,c%,FNbq,o%,aj%)
ENDIF
ENDPROC
DEF PROCcd(p%)
IF p%<0 OR p%>=f% ENDPROC
GCOL 0,h%(p%,4)
PROCbt(h%(p%,0),h%(p%,1),h%(p%,2),h%(p%,3),h%(p%,5),h%(p%,6),h%(p%,7))
ENDPROC
DEF PROCbt(x%,y%,m%,n%,g%,u%,k%)
PROCax(x%,y%,m%,n%,g%,k%)
IF (u% AND 1)<>0 PROCax(1280-x%,y%,1280-m%,n%,g%,k%)
IF (u% AND 2)<>0 PROCax(x%,960-y%,m%,960-n%,g%,k%)
IF u%=3 PROCax(1280-x%,960-y%,1280-m%,960-n%,g%,k%)
ENDPROC
DEF FNce(x%,y%)
IF bn% =TRUE
ON ERROR LOCAL IF ERR=255 THEN bn%=TRUE:=TRUE ELSE RESTORE ERROR:ERROR ERR,REPORT$
=POINT(x%,y%)=0
DEF PROCax(x%,y%,v%,w%,g%,k%)
LOCAL ag%,ah%
IF g%=6 PLOT 77,v%,w%:ENDPROC
IF g%=7 THEN
IF FNce(v%,w%) PLOT 133,v%,w%
ENDPROC
ENDIF
IF g%>=8 THEN
MOVE x%,y%
IF g%=9 THEN
MOVE v%,y%:PLOT 85,x%,w%
ELSE
DRAW v%,y%:DRAW x%,w%:DRAW x%,y%
ENDIF
ENDPROC
ENDIF
IF g%<2 THEN
PROCcf(x%,y%,v%,w%,k%)
ENDPROC
ENDIF
ag%=ABS(v%-x%):ah%=ABS(w%-y%)
IF v%<x% x%=v%
IF w%<y% y%=w%
IF g%=2 RECTANGLE x%,y%,ag%,ah%
IF g%=4 RECTANGLE FILL x%,y%,ag%,ah%
IF g%=3 ELLIPSE x%+ag%/2,y%+ah%/2,ag%/2,ah%/2
IF g%=5 ELLIPSE FILL x%+ag%/2,y%+ah%/2,ag%/2,ah%/2
ENDPROC
DEF PROCcf(x%,y%,m%,n%,k%)
LOCAL an%,bf,ao%,ap%
IF k%=0 THEN
IF x%=m% AND y%=n% PLOT 69,x%,y%:ENDPROC
MOVE x%,y%:DRAW m%,n%
ENDPROC
ENDIF
an%=k%*6
CIRCLE FILL x%,y%,an%
IF x%=m% AND y%=n% ENDPROC
bf=SQR((m%-x%)^2+(n%-y%)^2)
ao%=INT((n%-y%)*an%/bf+0.5)
ap%=INT((x%-m%)*an%/bf+0.5)
MOVE x%+ao%,y%+ap%:MOVE x%-ao%,y%-ap%
PLOT 85,m%+ao%,n%+ap%:PLOT 85,m%-ao%,n%-ap%
CIRCLE FILL m%,n%,an%
ENDPROC
DEF FNbz$(cg%)
=MID$("ERASE  RED    GREEN  YELLOW BLUE   MAGENTACYAN   WHITE  ",cg%*7+1,7)
DEF PROCaz
LOCAL aq$,i%,bg$,ay%,ar$,as$,u$,k$
COLOUR 6
PRINT TAB(0,1);SPC(39)
IF e%=0 THEN
PRINT TAB(0,1);"G bucket    T triangle    Enter dot"
ELSE
PRINT TAB(0,1);"Preview    Enter draws    X cancels"
ENDIF
u$="off"
IF o%=1 u$="left-right"
IF o%=2 u$="top-bottom"
IF o%=3 u$="both axes"
k$="fine"
IF aj%=1 k$="medium"
IF aj%=2 k$="bold"
PRINT TAB(0,5);SPC(39)
PRINT TAB(0,5);"R mirror ";u$;TAB(21,5);"E line ";k$
COLOUR 7
PRINT TAB(0,2);SPC(39)
PRINT TAB(0,2);"X ";b%;"  Y ";c%;"  STEP ";j%;"  MARKS ";f%;"/512"
PRINT TAB(0,3);SPC(39)
PRINT TAB(0,4);SPC(39)
COLOUR 3
as$=d$
IF e%=0 THEN
aq$="LINE"
IF ae% aq$="ROW FILL"
IF l%=0 aq$="ERASE"
IF NOT ab% aq$="MOVE"
PRINT TAB(0,3);aq$;
IF ad% THEN
PRINT TAB(9,3);"Arrows D line F fill Space: PC"
ELSE
PRINT TAB(9,3);"WASD/arrows F fill Space: tape"
ENDIF
ELSE
IF e%=5 THEN
PRINT TAB(0,3);"BUCKET   Move onto black. Pick 1-7."
as$="Check the area before pressing Enter."
IF l%=0 as$="Choose an ink from 1 to 7 first."
ELSE
ar$="LINE"
IF e%=2 ar$="BOX"
IF e%=3 ar$="OVAL"
IF e%=4 ar$="TRIANGLE"
PRINT TAB(0,3);ar$;" ";ABS(b%-q%);" x ";ABS(c%-r%)
IF e%>1 THEN
bg$="Space to fill"
IF am% bg$="Space for outline"
PRINT TAB(20,3);bg$
ENDIF
IF FNbe as$="0-7 ink. Arrows adjust the preview."
ENDIF
ENDIF
COLOUR 7
PRINT TAB(0,4);as$
PRINT TAB(0,28);SPC(39)
PRINT TAB(0,28);" 0 Rub"
IF l%=0 AND NOT af% PRINT TAB(0,28);">"
FOR i%=1 TO 7
ay%=6+(i%-1)*4
COLOUR i%
PRINT TAB(ay%,28);" ";i%
IF l%=i% AND NOT af% PRINT TAB(ay%,28);">"
GCOL 0,i%
RECTANGLE FILL ay%*32+68,104,20,16
NEXT
COLOUR 7
PRINT TAB(33,28);" 8 Move"
IF af% PRINT TAB(33,28);">"
PRINT TAB(0,29);"P pen    +/- step    U undo    Y redo"
PRINT TAB(0,30);"L line  B box  O oval  C clear  Q quit"
ENDPROC
DEF PROCbj
IF (o% AND 1)<>0 AND b%<>640 PROCbh(1280-b%,c%)
IF (o% AND 2)<>0 AND c%<>480 PROCbh(b%,960-c%)
IF o%=3 AND b%<>640 AND c%<>480 PROCbh(1280-b%,960-c%)
GCOL 0,0
IF e%>0 RECTANGLE q%-8,r%-8,16,16
RECTANGLE FILL b%-12,c%-2,8,4
RECTANGLE FILL b%+4,c%-2,8,4
RECTANGLE FILL b%-2,c%-12,4,8
RECTANGLE FILL b%-2,c%+4,4,8
GCOL 0,7
IF e%>0 RECTANGLE q%-10,r%-10,20,20
LINE b%-12,c%,b%-4,c%
LINE b%+4,c%,b%+12,c%
LINE b%,c%-12,b%,c%-4
LINE b%,c%+4,b%,c%+12
GCOL 0,l%
ENDPROC
DEF PROCbh(x%,y%)
GCOL 0,0:CIRCLE x%,y%,12
GCOL 0,3:CIRCLE x%,y%,8
ENDPROC
DEF PROCcc
CLS
COLOUR 6
PRINT TAB(1,1);"SKETCH    /    Drawing with the keys"
COLOUR 7
PRINT TAB(1,3);"Arrows move. +/- changes step size."
PRINT TAB(1,4);"J K up-left/right, N M down-left/right"
PRINT TAB(1,5);"0 erases. 1-7 draw in colour."
PRINT TAB(1,6);"8 moves until you choose an ink."
PRINT TAB(1,7);"P lifts or lowers the pen manually."
PRINT TAB(1,8);"E changes width. Enter adds a dot."
PRINT TAB(1,9);"R mirrors marks at the gold circles."
PRINT TAB(1,10);"F fills a row. F again draws lines."
PRINT TAB(1,11);"Space switches to cassette controls."
PRINT TAB(1,12);"There D draws lines. F fills rows."
COLOUR 3
PRINT TAB(1,14);"Make a stained glass window"
COLOUR 7
PRINT TAB(1,15);"1. Start at centre. Press R 3 times."
PRINT TAB(1,16);"2. Try + + 6 T K K K and Enter."
PRINT TAB(1,17);"3. Press 8 N N to move inside."
PRINT TAB(1,18);"4. Try 5 G to preview a bucket fill."
PRINT TAB(1,19);"5. Enter paints all four panes."
PRINT TAB(1,21);"G only spreads through black."
PRINT TAB(1,22);"X cancels and goes back to the start."
PRINT TAB(1,23);"B box, O oval, T triangle or L line."
PRINT TAB(1,24);"Space fills shapes or outlines them."
PRINT TAB(1,26);"U undoes a mark. Y redoes it."
PRINT TAB(1,27);"C clears. U restores before you draw."
COLOUR 6
PRINT TAB(1,29);"Q quit    Any other key to return"
ENDPROC
DEF FNbk$(a$)
IF LEN(a$)<>1 =a$
IF ASC(a$)>=97 AND ASC(a$)<=122 =CHR$(ASC(a$)-32)
=a$
