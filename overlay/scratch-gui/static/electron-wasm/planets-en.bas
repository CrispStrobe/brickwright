REM SPDX-License-Identifier: BSD-3-Clause
PROCmain
END
DEF PROCmain
LOCAL g$,bh%,bi%,ad,bj%
MODE 9
COLOUR 0,8,14,30
COLOUR 1,82,215,246
COLOUR 2,255,196,76
COLOUR 3,229,237,255
COLOUR 4,102,127,177
COLOUR 5,180,153,250
COLOUR 6,96,242,173
COLOUR 7,255,126,133
COLOUR 8,41,52,90
COLOUR 128:COLOUR 3
OFF
PROCcn
PROCbw
bh%=TIME:bj%=TRUE
REPEAT
IF bj% AND NOT aj% THEN
PROCco(h%)
PROCcp
ENDIF
g$=FNbx$(INKEY$(5))
bi%=TIME
ad=1.0*bi%-bh%:bh%=bi%
IF ad<0 ad+=4294967296
IF g$="" PROCcq(ad)
PROCcr(g$)
IF g$="V" OR g$="H" THEN
IF aj% THEN PROCcs ELSE PROCbw
ENDIF
bj%=(g$<>"" OR NOT m%)
UNTIL g$="Q"
ON
ENDPROC
DEF PROCcn
LOCAL i%
DIM ao(4),by(4),av(4),ae(4),o(4),aw(4),ax%(4),p%(4)
DIM v%(4),bk%(4),af%(4),ap(4),bl(4)
aj%=FALSE:n%=1:ag%=3
ak%=1:h%=0:m%=FALSE:w%=1
aa%=15:al%=TRUE
ao(0)=0
ax%(0)=44
ae(0)=640
o(0)=492
aw(0)=0
FOR i%=1 TO 4
v%(i%)=4800 DIV (5-i%)
ao(i%)=440*(v%(i%)/4800)^(2/3)
bk%(i%)=i%*v%(i%) DIV 4
av(i%)=2*PI/v%(i%)
by(i%)=bk%(i%)*av(i%)
af%(i%)=0:ax%(i%)=12+i%*5
NEXT
ENDPROC
DEF PROCcr(g$)
LOCAL q%
IF LEN(g$)<>1 ENDPROC
g$=FNbx$(g$):q%=ASC(g$)
IF g$="H" aj%=NOT aj%:ENDPROC
IF g$="V" ak%=1-ak%:ENDPROC
IF aj% ENDPROC
IF q%=136 h%=(h%+4750) MOD 4800:m%=TRUE
IF q%=137 h%=(h%+50) MOD 4800:m%=TRUE
IF ak%=1 THEN
IF q%=138 AND aa%>0 aa%-=5
IF q%=139 AND aa%<40 aa%+=5
IF g$="1" h%=0:m%=TRUE
IF g$="2" h%=600:m%=TRUE
IF g$="J" PROCay
ELSE
IF q%>=49 AND q%<=52 n%=q%-48
IF q%=138 AND ag%>0 ag%-=1
IF q%=139 AND ag%<4 ag%+=1
IF g$="E" af%(n%)=(af%(n%)+1) MOD 6
IF g$="A" PROCbz(0)
IF g$="F" PROCbz(1)
ENDIF
IF g$="G" al%=NOT al%
IF g$="P" OR g$=" " m%=NOT m%
IF g$="R" h%=0
IF g$="+" OR g$="=" w%+=1
IF g$="-" w%-=1
IF w%<1 w%=1
IF w%>4 w%=4
ENDPROC
DEF PROCcq(ad)
IF ad<=0 OR m% OR aj% ENDPROC
h%=(h%+ad*w%) MOD 4800
ENDPROC
DEF PROCcu(k,bm)
am=640+k*COS(bm)
aq=492+0.30*k*SIN(bm)
az=-k*SIN(bm)
ENDPROC
DEF PROCbz(cv%)
LOCAL ar%,ca%
ar%=v%(n%)
ca%=(ar%+cv%*ar% DIV 2-bk%(n%)) MOD ar%
h%=h%-h% MOD ar%+ca%
m%=TRUE
ENDPROC
DEF PROCcb(f%,u)
LOCAL e,a,z
e=af%(f%)/10:a=ao(f%)
PROCcu(a,u-PI/2)
am=640+(am-640)*SQR(1-e*e)
z=az-a*e
aq=492-z*ag%/10
az=z*SQR(1-(ag%/10)^2)
ENDPROC
DEF PROCcc(f%,ab%)
LOCAL e,u,bn,j%,ba
e=af%(f%)/10
bn=by(f%)+(ab% MOD v%(f%))*av(f%)
u=bn
IF e>0 THEN
FOR j%=1 TO 5
u-=(u-e*SIN(u)-bn)/(1-e*COS(u))
NEXT
ENDIF
ba=1-e*COS(u)
cw=ao(f%)*ba
cz=100*ao(f%)*av(f%)*SQR((2-ba)/ba)
PROCcb(f%,u)
ENDPROC
DEF PROCco(ab%)
LOCAL i%
FOR i%=1 TO 4
PROCcc(i%,ab%)
ae(i%)=am:o(i%)=aq:aw(i%)=az
ap(i%)=cw:bl(i%)=cz
NEXT
PROCp
PROCda(ab%)
ENDPROC
DEF FNay(ab%)
LOCAL c,d2
c=COS((ab% MOD 1200)*PI/600)*COS(aa%*PI/180)
d2=344*344*(1-c*c)
IF d2>=292*292 =0
IF d2<=148*148 =2
=1
DEF PROCay
LOCAL cd%
cd%=FNay(h%)
REPEAT
h%=(h%+1) MOD 4800
UNTIL FNay(h%)<>cd%
m%=TRUE
ENDPROC
DEF FNah(d)
LOCAL a,b,ce
IF d<=148 =1
IF d>=292 =0
a=(d*d+72*72-220*220)/(2*d*72)
b=(d*d+220*220-72*72)/(2*d*220)
ce=72*72*ACS(a)+220*220*ACS(b)-d*72*SQR(1-a*a)
=ce/(PI*72*72)
DEF PROCda(ab%)
LOCAL l,ai
l=(ab% MOD 1200)*PI/600
bb=SIN(aa%*PI/180):bo=COS(aa%*PI/180)
bp=640+344*SIN(l)
bq=492-344*bb*COS(l)
as=344*bo*COS(l)
ai=SQR((bp-640)^2+(bq-492)^2)
db=INT(ai*10+0.5)/10
ah%=INT(100*FNah(ai)+0.5)
br$=STR$(ah%)
IF ah%=100 AND ai>148 br$=">99"
IF ah%=0 AND ai<292 br$="<1"
cf%=(as<0 AND ai+72<=220)
at$="Far side"
IF as>=0 at$="Near side"
IF ai<292 THEN
IF as>=0 THEN at$="In front" ELSE at$="Partly hidden"
ENDIF
IF cf% at$="Hidden behind"
ENDPROC
DEF PROCp
LOCAL i%,j%,cg%
FOR i%=0 TO 4
p%(i%)=i%
NEXT
FOR i%=1 TO 4
FOR j%=0 TO 4-i%
IF aw(p%(j%))>aw(p%(j%+1)) cg%=p%(j%):p%(j%)=p%(j%+1):p%(j%+1)=cg%
NEXT
NEXT
ENDPROC
DEF PROCbw
CLS
COLOUR 1
PRINT TAB(0,0);"PLANETS"
COLOUR 3
IF ak%=0 THEN
PRINT TAB(10,0);"ORBIT VIEW"
PRINT TAB(0,2);"1-4 select   E stretch    Up/down tilt"
PRINT TAB(0,3);"A closest    F farthest   G time dots"
ELSE
PRINT TAB(10,0);"MOON"
PRINT TAB(0,2);"1 near pass    2 far pass    G path"
PRINT TAB(0,3);"Up/down tilt    J next contact"
ENDIF
PRINT TAB(0,29);"Left/right step  P pause/run  +/- speed"
PRINT TAB(0,30);"V view   R zero time   H help   Q quit"
ENDPROC
DEF PROCcs
CLS
COLOUR 1
IF ak%=0 THEN
PRINT TAB(0,0);"PLANETS / ORBIT LAB"
COLOUR 3
PRINT TAB(0,3);"Each dot marks an eighth of a lap."
PRINT TAB(0,5);"Tilt can make equal gaps look uneven."
PRINT TAB(0,7);"1-4 picks a planet. E stretches its"
PRINT TAB(0,8);"orbit from a circle to an ellipse."
PRINT TAB(0,10);"The star stays at one focus."
COLOUR 6
PRINT TAB(0,13);"Try planet 4. Set e to 0.5."
PRINT TAB(0,15);"A jumps to its closest approach."
PRINT TAB(0,17);"F jumps to its most distant point."
PRINT TAB(0,19);"Can you find a threefold change?"
COLOUR 3
PRINT TAB(0,22);"Tilt changes the view, not the orbit."
PRINT TAB(0,24);"Distances use model units. Only the"
PRINT TAB(0,25);"star attracts the planets in this lab."
ELSE
PRINT TAB(0,0);"PLANETS / HIDE THE MOON"
COLOUR 3
PRINT TAB(0,3);"The planet has radius 220. The moon"
PRINT TAB(0,4);"has radius 72. Gap measures how far"
PRINT TAB(0,5);"apart their centres look on screen."
PRINT TAB(0,8);"Below 292 the two discs overlap."
PRINT TAB(0,10);"At 148 or less one fits in the other."
PRINT TAB(0,12);"Only the rear moon can disappear."
COLOUR 6
PRINT TAB(0,15);"Try 2. Tilt up until a sliver shows."
PRINT TAB(0,17);"What is the smallest tilt that works?"
PRINT TAB(0,19);"Now try 1 at the same tilt."
COLOUR 3
PRINT TAB(0,22);"J stops at the next change in overlap."
PRINT TAB(0,24);"Use left or right for half a second."
PRINT TAB(0,25);"Overlap is the share of the moon's"
PRINT TAB(0,26);"disc inside the larger disc, rounded."
ENDIF
COLOUR 1
PRINT TAB(0,29);"H resume    V other lesson    Q quit"
ENDPROC
DEF PROCdc
LOCAL i%,x%,y%
FOR i%=1 TO 124
x%=24+(i%*557+i%*i%*19) MOD 1232
y%=196+(i%*277+i%*i%*31) MOD 624
GCOL 0,4
IF i% MOD 7=0 GCOL 0,3
PLOT 69,x%,y%
IF i% MOD 17=0 THEN
LINE x%-5,y%,x%+5,y%
LINE x%,y%-5,x%,y%+5
ENDIF
NEXT
ENDPROC
DEF PROCch(dd%)
LOCAL i%,l,x%,y%
GCOL 0,4
FOR i%=-24 TO 24 STEP 2
l=i%*PI/48
IF NOT dd% l+=PI
x%=640+344*SIN(l)
y%=492-344*bb*COS(l)
CIRCLE FILL x%,y%,2
NEXT
ENDPROC
DEF PROCde
LOCAL bs$
bs$="off"
IF al% bs$="on"
COLOUR 3
PRINT TAB(0,27);SPC(39)
PRINT TAB(0,27);"Tilt ";aa%;" deg";TAB(15,27);"Path ";bs$;TAB(26,27);"Gap ";db
PRINT TAB(0,28);"Overlap ";br$;"%  "
GCOL 0,4
RECTANGLE FILL 512,108,704,10
GCOL 0,6
IF ah%>0 RECTANGLE FILL 512,108,INT(7.04*ah%),10
COLOUR 2
PRINT TAB(25,0);SPC(14)
PRINT TAB(25,0);at$
PROCbc(898,594,148,-h%*PI/800,5)
IF al% PROCch(FALSE)
IF as<0 AND NOT cf% PROCbc(bp,bq,72,h%*PI/300,2)
PROCbc(640,492,220,h%*PI/1200,1)
IF al% PROCch(TRUE)
IF as>=0 PROCbc(bp,bq,72,h%*PI/300,2)
ENDPROC
DEF PROCcp
LOCAL i%,j%,f%
GCOL 0,0
RECTANGLE FILL 0,172,1279,660
PROCdc
COLOUR 3
PRINT TAB(0,5);"Speed ";w%;"x   ";
IF m% THEN PRINT "PAUSED   "; ELSE PRINT "RUNNING  ";
PRINT TAB(22,5);"Time ";h%/100;" s    "
IF ak%=1 PROCde:ENDPROC
PROCdf
PROCci(FALSE)
FOR i%=0 TO 4
f%=p%(i%)
PROCdg(f%)
IF f%=0 PROCci(TRUE)
NEXT
f%=n%
GCOL 0,6
FOR i%=-1 TO 1 STEP 2
j%=ae(f%)+i%*(ax%(f%)+12)
LINE j%,o(f%)-10,j%,o(f%)+10
LINE j%,o(f%),j%+i%*10,o(f%)
NEXT
ENDPROC
DEF PROCdf
LOCAL f%
f%=n%
COLOUR 6
PRINT TAB(25,0);"Planet ";f%
PRINT TAB(0,6);SPC(39)
PRINT TAB(0,6);"e = ";af%(f%)/10;TAB(11,6);"Lap ";v%(f%)/100;" s";TAB(23,6);"Tilt ";ag%*10;"%"
COLOUR 3
PRINT TAB(0,25);SPC(39)
PRINT TAB(0,25);"Distance ";INT(ap(f%)+0.5);TAB(18,25);"Speed ";INT(bl(f%)+0.5);" /s"
GCOL 0,4
RECTANGLE FILL 0,244,512,8
RECTANGLE FILL 576,244,512,8
GCOL 0,6
RECTANGLE FILL 0,244,INT(ap(f%)*512/660),8
RECTANGLE FILL 576,244,INT(bl(f%)*512/160),8
PRINT TAB(0,27);"Model units. Sizes vary freely."
ENDPROC
DEF PROCdh(k,r,s)
PROCbt(k,r,s,COS(0.32),SIN(0.32))
ENDPROC
DEF PROCbt(k,r,s,ct,st)
LOCAL x,y,z
x=k*COS(r)*SIN(s)
y=k*SIN(r)
z=k*COS(r)*COS(s)
bd=x
be=y*ct+z*st
cj=z*ct-y*st
ENDPROC
DEF PROCbc(cx,cy,k,l,t%)
LOCAL bf%,bg%,ac%,r,s
GCOL 0,0
CIRCLE FILL cx,cy,k+4
GCOL 0,t%
CIRCLE cx,cy,k
FOR bf%=-2 TO 2
r=bf%*PI/6:ac%=FALSE
FOR bg%=0 TO 32
s=bg%*PI/16+l
PROCbt(k,r,s,bo,-bb)
IF cj>=0 THEN
IF ac% THEN DRAW cx+bd,cy+be ELSE MOVE cx+bd,cy+be
ac%=TRUE
ELSE
ac%=FALSE
ENDIF
NEXT
NEXT
FOR bf%=0 TO 7
s=bf%*PI/4+l:ac%=FALSE
FOR bg%=0 TO 24
r=-PI/2+bg%*PI/24
PROCbt(k,r,s,bo,-bb)
IF cj>=0 THEN
IF ac% THEN DRAW cx+bd,cy+be ELSE MOVE cx+bd,cy+be
ac%=TRUE
ELSE
ac%=FALSE
ENDIF
NEXT
NEXT
ENDPROC
DEF PROCci(ck%)
LOCAL i%,j%,au,bu,bv
FOR i%=1 TO 4
au=ACS(af%(i%)/10)
bu=au:bv=2*PI-2*au
IF ck% bu=-au:bv=2*au
GCOL 0,4
IF i%=n% GCOL 0,6
FOR j%=0 TO 32
PROCcb(i%,bu+bv*j%/32)
IF j%=0 THEN MOVE am,aq ELSE DRAW am,aq
NEXT
NEXT
IF NOT al% ENDPROC
GCOL 0,3
FOR j%=0 TO 7
PROCcc(n%,j%*v%(n%) DIV 8)
IF (az>=0)=ck% CIRCLE FILL am,aq,6
NEXT
ENDPROC
DEF PROCdg(f%)
LOCAL t%,an%,cl,cm
t%=1
IF f%=2 t%=5
IF f%=3 t%=7
IF f%=4 t%=3
IF f%=n% t%=6
IF f%=0 t%=2
an%=ax%(f%)
GCOL 0,0
CIRCLE FILL ae(f%),o(f%),an%+4
GCOL 0,t%
CIRCLE FILL ae(f%),o(f%),an%
IF f%=0 THEN
GCOL 0,3
CIRCLE FILL 640,492,31
ENDPROC
ENDIF
cl=(ae(f%)-640)/ap(f%)
cm=(o(f%)-492)/ap(f%)
GCOL 0,8
CIRCLE FILL ae(f%)+cl*an%*0.24,o(f%)+cm*an%*0.24,an%*0.7
ENDPROC
DEF FNbx$(g$)
IF LEN(g$)<>1 =g$
IF ASC(g$)>=97 AND ASC(g$)<=122 =CHR$(ASC(g$)-32)
=g$
