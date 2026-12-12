REM SPDX-License-Identifier: BSD-3-Clause
PROCmain
END
DEF PROCmain
LOCAL b$,br%,u%,ac%,cv%,bs%,dv%,dw%
MODE 1
OFF
COLOUR 0,0,0,0
COLOUR 1,210,48,32
COLOUR 2,255,224,64
COLOUR 3,240,240,224
PROCfb
PROCbt
PROCai
u%=TIME:ac%=0:bs%=TIME
REPEAT
b$=INKEY$(1)
IF b$="m" OR b$="M" THEN
PROCfc
PROCai
u%=TIME:bs%=u%
ENDIF
IF b$="l" OR b$="L" THEN
PROCfd
PROCai
u%=TIME:bs%=u%
ENDIF
IF b$="q" OR b$="Q" bh%=TRUE
IF b$="r" OR b$="R" THEN
PROCbt
ac%=0:u%=TIME
PROCai
ENDIF
IF b$="e" OR b$="E" THEN
PROCbt
ba%=TRUE:af%=1
PROCcw
ac%=0:u%=TIME
PROCai
ENDIF
IF b$="s" OR b$="S" THEN
PROCfe
ac%=0:u%=TIME
PROCai
ENDIF
IF b$="t" OR b$="T" THEN
IF an% THEN
an%=FALSE
ELSE
PROCbt
an%=TRUE:cc%=TRUE
ENDIF
ac%=0:u%=TIME
PROCai
ENDIF
IF b$="p" OR b$="P" THEN
IF NOT bb% ad%=NOT ad%
ac%=0:u%=TIME
PROCai
ENDIF
IF b$="h" OR b$="H" THEN
PROCff
ac%=0:u%=TIME
PROCai
ENDIF
IF NOT ad% AND NOT an% THEN
IF b$="n" OR b$="N" THEN
PROCdz
ac%=0:u%=TIME
ENDIF
PROCbc(b$)
ENDIF
br%=TIME
IF NOT ad% ac%+=br%-u%
u%=br%
IF ac%>20 ac%=20
cv%=0
dv%=e%:dw%=(j<20)
WHILE ac%>=2 AND cv%<10
PROCfg
ac%-=2:cv%+=1
ENDWHILE
IF NOT dw% AND j<20 AND e%=0 SOUND 17,-8,45,4
IF e%<>dv% AND e%<>0 THEN
IF e%=1 OR e%=3 THEN
SOUND 17,-10,101,4
ELSE
SOUND 17,-10,28,6
ENDIF
ENDIF
IF br%-bs%>=5 THEN
PROCai
bs%=br%
ENDIF
UNTIL bh%
SOUND OFF
ON
CLS
PRINT "Marskurier beendet."
ENDPROC
DEF PROCfb
bi%=0:ea%=0
DIM eb%(11),cz%(11),cd%(11),ce%(11)
DIM ec(11),ed(11),ee(11),ef(11),da(11)
DIM db%(11),dc(11),eg(11)
DIM dd%(11),eh%(11),ei$(11),ej%(11)
DIM q(12),ty(12),bj%(4)
bh%=FALSE
de%=0:bb%=FALSE:af%=0
ENDPROC
DEF PROCbt
ea%+=1
ba%=FALSE:r%=TRUE:an%=FALSE:cc%=FALSE
au%=0:df%=0
dg%=10:bd%=2:ao%=0:af%=0
bj%()=0,0,0,0,0
q()=0,120,220,410,535,670,805,1020,1120,1200,1280
ty()=255,305,170,170,340,285,225,225,335,290,365
av=300
bu%=0:ek%=1:aj%=0
bk=-10000:cf%=1:el%=0
ad%=FALSE:ak%=0:bb%=FALSE
PROCfh
ENDPROC
DEF PROCfe
LOCAL em%
em%=af% MOD 3+1
PROCbt
af%=em%
PROCcw
ENDPROC
DEF PROCcw
ao%=0:bj%()=0,0,0,0,0
h=0:ag=0:ap%=FALSE:v%=FALSE:bl%=FALSE
e%=0:el%=0:ak%=0:bk=-10000
r%=FALSE:dg%=12:bd%=4
q()=0,80,225,310,390,515,610,740,860,945,1045,1195,1280
ty()=310,195,195,348,230,230,305,185,185,360,255,255,310
x=170:y=815:m=150:t=8
IF af%=2 THEN
q()=0,100,220,330,425,535,640,760,870,970,1080,1180,1280
ty()=280,285,285,370,185,185,365,225,225,410,210,210,280
x=1110:m=-150
ENDIF
IF af%=3 THEN
q()=0,124,196,320,446,514,605,764,836,966,1088,1152,1280
ty()=360,230,230,440,190,190,350,270,270,380,250,250,360
x=388:m=170
ENDIF
av=0
ENDPROC
DEF PROCfg
IF ad% ENDPROC
IF an% PROCfi
PROCfj(0.02)
ENDPROC
DEF PROCfi
LOCAL cg%,aw%,dh%,i%,ch$,di$
IF e%<>0 THEN
IF e%<>1 OR aj%>=3 THEN an%=FALSE:ENDPROC
df%+=1
IF df%<120 ENDPROC
PROCdz
df%=0:au%=0
ENDIF
au%+=1
IF aj%=0 THEN
IF au%=280 PROCbc("B")
IF v% AND t>= -5 PROCbc("B")
ENDPROC
ENDIF
IF aj%=1 THEN
dh%=6:cg%=82:aw%=376:ch$="X":di$="Z"
ELSE
dh%=5:cg%=80:aw%=451:ch$="Z":di$="X"
ENDIF
IF au%=1 OR au%=aw%+1 THEN
IF au%>1 ch$=di$
FOR i%=1 TO dh%:PROCbc(ch$):NEXT
PROCbc("B")
ENDIF
IF au%=cg%+1 OR au%=aw%+cg%+1 THEN
PROCbc("B"):PROCbc("0")
ENDIF
ENDPROC
DEF PROCfh
x=315:y=820:m=0:t=-8
IF ek% MOD 2=0 x=912
h=0:j=100:ag=0
e%=0:bl%=FALSE:al$="":v%=FALSE:ap%=FALSE
ENDPROC
DEF PROCdz
IF ad% OR (e%<>1 AND e%<>3) ENDPROC
IF j<=0 THEN al$="Tank leer. R oder S startet neu.":e%=2:ENDPROC
IF ba% AND ao%=4 THEN
IF af%=3 ENDPROC
af%+=1
PROCcw
ENDPROC
ENDIF
IF e%=1 ek%+=1
e%=0:h=0:m=0:t=28:ak%=0
ag=0.55:bl%=FALSE:v%=FALSE
y=FNbm(x)+22
ENDPROC
DEF PROCbc(b$)
LOCAL be%
IF LEN(b$)=0 OR e%<>0 OR ad% ENDPROC
be%=ASC(b$)
IF b$="v" OR b$="V" THEN
IF r% ENDPROC
IF ap% THEN PROCdj:ENDPROC
IF j>0 AND ABS(m)>1.3 THEN
ap%=TRUE:v%=TRUE:ag=0
IF m>0 THEN h=-63 ELSE h=63
ENDIF
ENDPROC
ENDIF
IF ap% THEN
IF INSTR("aAyYzZdDxXbBwW 0",b$) OR be%=136 OR be%=137 OR be%=139 THEN
PROCdj
IF b$="b" OR b$="B" ENDPROC
ENDIF
ENDIF
IF b$="a" OR b$="A" OR b$="y" OR b$="Y" OR b$="z" OR b$="Z" OR be%=136 h-=7
IF b$="d" OR b$="D" OR b$="x" OR b$="X" OR be%=137 h+=7
IF h< -65 h=-65
IF h>65 h=65
IF b$="b" OR b$="B" THEN
IF j>0 v%=NOT v%
ag=0
ENDIF
IF b$="w" OR b$="W" OR b$=" " OR be%=139 THEN
v%=FALSE:ag=0.20
ENDIF
IF b$="0" h=0
ENDPROC
DEF PROCdj
ap%=FALSE:v%=FALSE:h=0
ENDPROC
DEF FNfk
=FNbv(x+m*ABS(m)/(144*SIN(63*PI/180)))
DEF PROCff
IF bb% THEN
bb%=FALSE:ad%=fl%
ELSE
fl%=ad%:bb%=TRUE:ad%=TRUE
ENDIF
ENDPROC
DEF FNen
LOCAL ae
ae=y-16-FNbm(x)
IF ae<0 ae=0
=INT(ae)
DEF FNbn(p%)
IF r% THEN =4*p%-2
=3*p%-2
DEF FNbf(p%)
=(q(FNbn(p%))+q(FNbn(p%)+1))/2
DEF FNbv(w)
=w-1280*INT(w/1280)
DEF FNbg(eo)
IF r% THEN =eo
=FNbv(eo+640)-640
DEF FNbo(p%)
IF r% THEN =(p%=cf%)
IF ao%=0 AND ba% THEN =TRUE
IF aj%=0 THEN =TRUE
=ABS(FNbg(FNbf(p%)-bk))>=av
DEF FNah
LOCAL i%,dk,ah%,dl
IF r% THEN =cf%
dl=1281
FOR i%=1 TO bd%
dk=ABS(FNbg(FNbf(i%)-x))
IF FNbo(i%) AND dk<dl THEN
ah%=i%:dl=dk
ENDIF
NEXT
=ah%
DEF FNfm
IF NOT r% THEN =FNbf(FNah)
IF cf%=1 THEN =315
=912
DEF FNfn(g%)
LOCAL c,dm,dn
c=h*PI/180
dm=x-16*SIN(c):dn=10*COS(c)
=(FNg(dm-dn)=g% AND FNg(dm+dn)=g%)
DEF FNep
=FNeq(-t,m,h)
DEF FNeq(l,s,o)
=(ABS(o)<=10 AND ABS(s)<=22 AND l<50 AND l>=0)
DEF FNfo
LOCAL er
IF t>= -40 THEN =0
er=72*COS(h*PI/180)-24
=-INT(-(t*t-1600)/(2*er))
DEF FNbm(w)
LOCAL i%,f
IF NOT r% w=FNbv(w)
IF w<=0 THEN =ty(0)
IF w>=1280 THEN =ty(dg%)
i%=0
WHILE w>q(i%+1)
i%+=1
ENDWHILE
f=(w-q(i%))/(q(i%+1)-q(i%))
=ty(i%)+(ty(i%+1)-ty(i%))*f
DEF FNg(w)
LOCAL p%,a%
IF NOT r% w=FNbv(w)
FOR p%=1 TO bd%
a%=FNbn(p%)
IF w>=q(a%) AND w<=q(a%+1) THEN =p%
NEXT
=0
DEF FNdo(l,s,o)
LOCAL az%
az%=INT(5000-100*SQR(l*l+s*s)+0.5)
IF az%<0 az%=0
=az%
DEF FNdp(g%)
IF r% THEN =FALSE
=(ao%=4 OR NOT bj%(g%))
DEF FNes(aq%,l,s,o)
LOCAL ci%
ci%=30
IF NOT r% AND l<=20 AND ABS(s)<=10 AND ABS(o)<=5 ci%+=10
IF aq% AND ba% ci%+=20
=ci%
DEF FNbw(g%)
IF bk=-10000 OR g%=0 THEN =-1
=ABS(FNbg(FNbf(g%)-bk))
DEF PROCfp(g%)
LOCAL bz,aq%
bz=j
cj%=0:bw=FNbw(g%):et=av
el%=g%:ak%=0:al$=""
e%=3
IF FNbo(g%) THEN
e%=1:aj%+=1
ak%=FNdo(t,m,h)
aq%=FNdp(g%)
cj%=FNes(aq%,-t,m,h)
j+=cj%
IF r% THEN
bk=x:cf%=3-g%
ELSE
IF ao%=4 THEN ao%=0:bj%()=0,0,0,0,0
IF aq% THEN
bj%(g%)=TRUE:ao%+=1:ak%+=500
ENDIF
bk=FNbf(g%)
av=230
IF aj% MOD 3=2 av=350
IF aj% MOD 3=0 av=500
ENDIF
IF j>100 j=100
bu%+=ak%
IF NOT cc% AND bu%>de% de%=bu%
ENDIF
PROCeu(g%,bz)
h=0:m=0:t=0:ag=0:bl%=FALSE
y=FNbm(x)+16
ENDPROC
DEF PROCfj(dt)
LOCAL ck,cl,am,c,cm,ev,cn,ew,ex,n%,i%,f,z,cy,ar%,co%,cp%
IF e%<>0 OR dt<=0 OR ad% ENDPROC
ck=x:cl=y
am=0
IF (v% OR ag>0) AND j>0 THEN
am=dt
IF NOT v% AND am>ag am=ag
IF am>j/10 am=j/10
ENDIF
ag-=dt
IF ag<0 ag=0
j-=am*10
IF j<0.000001 j=0:v%=FALSE:ap%=FALSE
bl%=(am>0)
c=h*PI/180
m+=72*SIN(c)*am
t+=72*COS(c)*am-24*dt
x+=m*dt:y+=t*dt
cm=-10*COS(c)-16*SIN(c)
ev=10*SIN(c)-16*COS(c)
cn=10*COS(c)-16*SIN(c)
ew=-10*SIN(c)-16*COS(c)
ex=ABS(x-ck)+ABS(y-cl)
n%=INT(ex)+1
cp%=FALSE
FOR i%=0 TO n%
IF NOT cp% THEN
f=i%/n%
z=ck+(x-ck)*f:cy=cl+(y-cl)*f
IF (r% AND (z+cm<0 OR z+cn>1280)) OR cy>940 THEN
e%=2:cp%=TRUE
al$="Fluggebiet verlassen."
x=z:y=cy
ELSE
IF cy+ev<=FNbm(z+cm) OR cy+ew<=FNbm(z+cn) THEN
x=z:y=cy
ar%=FNg(z+cm):co%=FNg(z+cn)
e%=2
al$="Beide Füße auf einem Platz landen."
IF ar%<>0 AND ar%=co% THEN
al$="Sinktempo unter 50 bringen."
IF t>0 al$="Im Sinkflug aufsetzen."
IF ABS(m)>22 al$="Seitliches Tempo auf 22 begrenzen."
IF ABS(h)>10 al$="Neigung auf höchstens 10 Grad senken."
ENDIF
IF ar%<>0 AND ar%=co% AND FNep THEN
ca=m:cb=t:dq=h
PROCfp(ar%)
ENDIF
cp%=TRUE
ENDIF
ENDIF
ENDIF
NEXT
IF NOT r% x=FNbv(x)
IF e%=2 THEN
ca=m:cb=t:dq=h
IF ar%<>co% ar%=0
PROCeu(ar%,j)
bl%=FALSE
ENDIF
IF ap% AND ABS(m)<=1.3 AND e%=0 PROCdj
IF e%<>0 THEN
v%=FALSE:ap%=FALSE
ey=SQR(ca*ca+cb*cb)
ENDIF
ENDPROC
DEF PROCfq
LOCAL dr$,cq$,aw%,ah%,bg
IF e%<>0 THEN
PRINT TAB(0,27);"TEMPO ";INT(ey*10+0.5)/10;"  DRIFT ";INT(ca);"  AB ";INT(-cb)
COLOUR 2
PRINT TAB(0,28);"WINKEL ";INT(dq);"  PUNKTE +";ak%;
IF e%<>2 THEN
IF ABS(cb)<=20 AND ABS(ca)<=10 AND ABS(dq)<=5 THEN
PRINT "  SANFT"
ELSE
IF ey<=35 THEN PRINT "  RUHIG" ELSE PRINT "  HART"
ENDIF
ENDIF
ENDPROC
ENDIF
PRINT TAB(0,27);"HÖHE ";FNen;"  DRIFT ";INT(m);"  AB ";INT(-t)
COLOUR 2
IF FNep THEN dr$="BEREIT" ELSE dr$="REGELN":COLOUR 1
PRINT TAB(0,28);"WINKEL ";INT(h);"  LANDUNG ";dr$;
COLOUR 2
ah%=FNah
bg=FNbg(FNfm-x)
IF bg<0 THEN cq$=" < ZIEL " ELSE cq$=" > ZIEL "
IF FNfn(ah%) cq$=" AM ZIEL "
PRINT cq$;ah%
COLOUR 3
IF j=0 THEN PRINT TAB(0,29);"TANK LEER - zum Ziel gleiten.":ENDPROC
aw%=FNfo
IF ap% THEN PRINT TAB(0,29);"Drift bremsen. V bricht ab.":ENDPROC
IF v% THEN
COLOUR 2:PRINT TAB(0,29);"VOLLSCHUB! B zum Abschalten."
ELSE
IF aw%>0 AND FNen<=aw%-0.6*t THEN
COLOUR 2:PRINT TAB(0,29);"JETZT BREMSEN! B für Vollschub."
ELSE
IF j<20 THEN
PRINT TAB(0,29);"TANK FAST LEER - zum Tanken landen."
ELSE
IF NOT r% AND ABS(m)>22 THEN
PRINT TAB(0,29);"V bremst Drift bis zum weißen Pfeil"
ELSE
PRINT TAB(0,29);"Drift <=22  Ab <50  Winkel <=10"
ENDIF
ENDIF
ENDIF
ENDIF
ENDPROC
DEF PROCai
LOCAL i%,c,ax,ay,bx,by,z,cy,dx,dy,as%,bp%,ae%,ez%,fa%
CLS
GCOL 0,3
FOR i%=0 TO 35
ez%=32+(i%*211 MOD 1216):fa%=410+(i%*97 MOD 510)
PLOT 69,ez%,fa%
NEXT
GCOL 0,1
FOR i%=0 TO dg%-1
MOVE q(i%),0
MOVE q(i%),ty(i%)
PLOT 85,q(i%+1),0
MOVE q(i%),ty(i%)
MOVE q(i%+1),ty(i%+1)
PLOT 85,q(i%+1),0
NEXT
FOR i%=1 TO bd%
as%=q(FNbn(i%)):ae%=ty(FNbn(i%))
bp%=q(FNbn(i%)+1)-as%
GCOL 0,3
IF FNbo(i%) GCOL 0,2
RECTANGLE FILL as%,ae%-6,bp%,6
LINE as%,ae%,as%,ae%+30
LINE as%+bp%,ae%,as%+bp%,ae%+30
COLOUR 3
IF FNbo(i%) COLOUR 2
IF ABS(x-as%-bp%/2)>70 OR y>ae%+125 THEN
PRINT TAB((as%+bp%/2) DIV 32-1,(1024-ae%) DIV 32-2);"0";i%;
IF bj%(i%) PRINT "*"
ENDIF
NEXT
IF NOT r% AND ABS(m)>22 AND e%=0 AND j>0 THEN
GCOL 0,3
ax=FNfk:ay=FNbm(ax)+74
MOVE ax-16,ay+18:DRAW ax,ay:DRAW ax+16,ay+18
LINE ax,ay,ax,ay+46
ENDIF
c=h*PI/180
ax=x+18*SIN(c):ay=y+18*COS(c)
bx=x-12*COS(c)-8*SIN(c):by=y+12*SIN(c)-8*COS(c)
z=x+12*COS(c)-8*SIN(c):cy=y-12*SIN(c)-8*COS(c)
GCOL 0,2
MOVE ax,ay:MOVE bx,by:PLOT 85,z,cy
dx=x-10*COS(c)-16*SIN(c):dy=y+10*SIN(c)-16*COS(c)
LINE bx,by,dx,dy
LINE dx-5,dy,dx+5,dy
dx=x+10*COS(c)-16*SIN(c):dy=y-10*SIN(c)-16*COS(c)
LINE z,cy,dx,dy
LINE dx-5,dy,dx+5,dy
IF bl% AND e%=0 AND NOT ad% THEN
GCOL 0,3
MOVE bx,by:DRAW x-33*SIN(c),y-33*COS(c):DRAW z,cy
ENDIF
IF e%=2 THEN
GCOL 0,2
CIRCLE x,y,29
LINE x-38,y-24,x+38,y+24
LINE x-38,y+24,x+38,y-24
ENDIF
GCOL 0,0
RECTANGLE FILL 0,0,1280,160
RECTANGLE FILL 0,944,1280,80
COLOUR 2
PRINT TAB(0,0);"MARSLANDER  PUNKTE ";bu%;"  REKORD ";de%
COLOUR 3
PRINT TAB(0,1);"AUFTRAG ";aj%+1;"   TANK ";INT(j);"%";TAB(24,1);"L Log"
GCOL 0,3
RECTANGLE 928,966,320,18
GCOL 0,2
IF j<20 GCOL 0,1
IF j>0 RECTANGLE FILL 932,970,3.12*j,10
COLOUR 3
IF NOT r% THEN
IF ba% THEN PRINT TAB(0,2);"TOUR "; ELSE PRINT TAB(0,2);"KARTE ";
PRINT STR$(af%);"  ";ao%;"/4  MIN ";av;"  * ERFASST"
ELSE
IF cc% THEN
IF an% AND e%=0 THEN
IF NOT v% THEN
PRINT TAB(0,2);"Gleitflug. T: selbst fliegen"
ELSE
IF h=0 THEN
PRINT TAB(0,2);"B: bremsen. T: selbst fliegen"
ELSE
IF h*m>0 THEN
PRINT TAB(0,2);"Neigung + B: Tempo. T: selbst fliegen"
ELSE
PRINT TAB(0,2);"Gegenlenken + B. T: selbst fliegen"
ENDIF
ENDIF
ENDIF
ELSE
IF an% AND aj%<3 THEN
PRINT TAB(0,2);"N: Start. T: selbst fliegen"
ELSE
PRINT TAB(0,2);"Training. R: mit Wertung"
ENDIF
ENDIF
ELSE
PRINT TAB(0,2);"T: Flug ansehen  S: Karte  E: Tour"
ENDIF
ENDIF
PROCfq
COLOUR 3
IF e%=1 THEN
IF ba% AND ao%=4 THEN
IF af%=3 THEN
PRINT TAB(0,29);"Alle 12 erfasst! L Log  E neue Tour"
ELSE
PRINT TAB(0,29);"N zur Karte ";af%+1;". Tank und Punkte bleiben!"
ENDIF
ELSE
IF an% AND aj%<3 THEN
PRINT TAB(0,29);"Lieferung +";ak%;". Gleich geht es weiter"
ELSE
PRINT TAB(0,29);"Lieferung +";ak%;". N zum Abheben"
ENDIF
ENDIF
ENDIF
IF e%=2 PRINT TAB(0,29);al$
IF e%=3 PRINT TAB(0,29);"Zu nah. Keine Punkte. N zum Abheben"
PRINT TAB(0,30);"Z/Y links X rechts Leer Schub 0 gerade"
PRINT TAB(0,31);"B Vollschub P Pause H Hilfe R neu Q aus";
IF ad% AND NOT bb% THEN
GCOL 0,0:RECTANGLE FILL 256,520,768,96
COLOUR 2:PRINT TAB(9,13);"PAUSE - P weiter"
ENDIF
IF bb% PROCfr
ENDPROC
DEF PROCfr
GCOL 0,0:RECTANGLE FILL 64,220,1152,660
GCOL 0,2:RECTANGLE 64,220,1152,660
COLOUR 2
PRINT TAB(4,5);"MARSKURIER / FLUGHILFE"
COLOUR 3
PRINT TAB(4,7);"T zeigt 3 Flüge. T: selber fliegen"
PRINT TAB(4,8);"Z/Y links. X rechts. 0 aufrecht."
PRINT TAB(4,9);"Leer oder W für kurzen Schub."
PRINT TAB(4,10);"B Vollschub an und aus."
PRINT TAB(4,11);"V bremst Drift im Kartenmodus."
PRINT TAB(4,12);"Bremswarnung für ebenen Boden."
PRINT TAB(4,13);"Bei AB nahe 0 Schub beenden."
PRINT TAB(4,14);"Beide Füße aufs gelbe Ziel."
PRINT TAB(4,16);"Drift <=22, ab <50, Winkel <=10."
PRINT TAB(4,17);"N startet. Je Ziel 30 Treibstoff."
PRINT TAB(4,18);"S Karten. E Tour. Rand umlaufend."
PRINT TAB(4,19);"Gelb: Abstand reicht aus (MIN)."
PRINT TAB(4,20);"Neu +500. Sanft +10 Treibstoff"
PRINT TAB(4,21);"bis 20 ab, 10 Drift, 5 Neigung."
PRINT TAB(4,22);"E: 12 Ziele. Je neuem Ziel +20."
PRINT TAB(4,23);"M Landelabor. L Flugbuch."
PRINT TAB(4,24);"H zurück. P Pause. Q Ende."
ENDPROC
DEF PROCfc
LOCAL b$,g%,l%,s%,o%,aa%
g%=FNah:l%=20:s%=0:o%=0:aa%=INT(j)
REPEAT
PROCfs(g%,l%,s%,o%,aa%)
b$=GET$
IF b$>="a" AND b$<="z" b$=CHR$(ASC(b$)-32)
IF INSTR("1234",b$)>0 AND VAL(b$)<=bd% g%=VAL(b$)
CASE b$ OF
WHEN CHR$(138):IF l%<60 l%+=5
WHEN CHR$(139):IF l%>0 l%-=5
WHEN CHR$(136):IF s%> -24 s%-=2
WHEN CHR$(137):IF s%<24 s%+=2
WHEN "Z":IF o%> -15 o%-=5
WHEN "X":IF o%<15 o%+=5
WHEN "F":aa%-=10:IF aa%<0 aa%=100
WHEN "G":aa%+=10:IF aa%>100 aa%=0
WHEN "R":g%=FNah:l%=20:s%=0:o%=0:aa%=INT(j)
WHEN "Q":bh%=TRUE
ENDCASE
UNTIL b$="M" OR b$=" " OR bh%
ENDPROC
DEF PROCfs(g%,l%,s%,o%,aa%)
LOCAL p%,d,aq%,cr%,bq%,az%,cs%,ab%
CLS:COLOUR 2
PRINT TAB(1,0);"LANDELABOR     Flug angehalten"
COLOUR 3
PRINT TAB(1,2);"Beide Füße auf dem gewählten Ziel."
IF r% THEN
PRINT TAB(1,4);"Liefere am markierten Ziel."
ELSE
PRINT TAB(1,4);"Mindestabstand ";STR$(av)
ENDIF
COLOUR 2
PRINT TAB(1,5);"Ziel Abstand  Punkte    Kartenbonus"
FOR p%=1 TO bd%
ab%=5+p%:COLOUR 3
IF p%=g% THEN COLOUR 2:PRINT TAB(0,ab%);">"
PRINT TAB(2,ab%);STR$(p%)
d=FNbw(p%)
IF d>=0 AND NOT r% THEN PRINT TAB(6,ab%);STR$(d) ELSE PRINT TAB(6,ab%);"-"
IF FNbo(p%) THEN
PRINT TAB(15,ab%);"Ja"
IF FNdp(p%) PRINT TAB(25,ab%);"+500"
ELSE
PRINT TAB(15,ab%);"Nein"
ENDIF
NEXT
COLOUR 3
PRINT TAB(1,11);"Ab ";STR$(l%);"  Drift ";STR$(s%);"  Neigung ";STR$(o%)
PRINT TAB(1,13);"Tank bei Kontakt ";STR$(aa%)
COLOUR 2
IF NOT FNeq(l%,s%,o%) THEN
COLOUR 1:PRINT TAB(1,15);"Absturz! Prüfe alle drei Grenzen."
PRINT TAB(1,17);"Ab <50  Drift +/-22  Neigung +/-10"
ELSE
IF NOT FNbo(g%) THEN
PRINT TAB(1,15);"Sicher. Kein Auftrag, kein Tanken."
ELSE
aq%=FNdp(g%)
cr%=FNes(aq%,l%,s%,o%)
bq%=cr%:IF aa%+bq%>100 bq%=100-aa%
az%=FNdo(l%,s%,o%):cs%=0
IF aq% cs%=500
PRINT TAB(1,15);"Punkte ";STR$(az%);" + ";STR$(cs%);" = ";STR$(az%+cs%)
PRINT TAB(1,17);"Angebot ";STR$(cr%);"   Getankt ";STR$(bq%)
PRINT TAB(1,18);"Verfallen ";STR$(cr%-bq%);"   Tank ";STR$(aa%+bq%);"/100"
IF NOT r% PRINT TAB(1,20);"Sanft +10 bis 20 / 10 / 5."
IF ba% PRINT TAB(1,21);"Neue Ziele bringen 20 extra."
ENDIF
ENDIF
COLOUR 3
PRINT TAB(1,23);"1-";STR$(bd%);" Ziel    Auf/Ab für Sinktempo"
PRINT TAB(1,24);"Links/Rechts Drift    Z/X Neigung"
PRINT TAB(1,25);"F/G Tank   R neu   Punkte unverändert"
COLOUR 2
PRINT TAB(1,28);"M oder Leer zurück           Q Ende"
ENDPROC
DEF PROCfd
LOCAL b$,at%,ct%
at%=bi%:ct%=bi%-12+1
IF ct%<1 ct%=1
REPEAT
PROCft(at%)
b$=GET$
IF b$=CHR$(136) AND at%>ct% at%-=1
IF b$=CHR$(137) AND at%<bi% at%+=1
IF b$="q" OR b$="Q" bh%=TRUE
UNTIL b$="l" OR b$="L" OR b$=" " OR bh%
ENDPROC
DEF PROCeu(bf%,bz)
LOCAL k%
k%=bi% MOD 12:bi%+=1
eb%(k%)=ea%:cz%(k%)=bf%:cd%(k%)=af%
ce%(k%)=e%:ej%(k%)=cc%
ec(k%)=-t:ed(k%)=m:ee(k%)=h
ef(k%)=bz:da(k%)=j-bz
IF e%=2 THEN cj%=0:bw=-1:et=0
db%(k%)=cj%:dc(k%)=bw:eg(k%)=et
dd%(k%)=ak%:eh%(k%)=bu%:ei$(k%)=al$
ENDPROC
DEF PROCds(ab%,fu$,fv,fw$,fx%)
COLOUR 3
PRINT TAB(1,ab%);fu$;TAB(10,ab%);INT(fv*100+0.5)/100;TAB(21,ab%);fw$
IF fx% THEN COLOUR 2:PRINT TAB(34,ab%);"OK" ELSE COLOUR 1:PRINT TAB(34,ab%);"!"
ENDPROC
DEF PROCft(at%)
LOCAL k%,du%,l,cu,o
CLS
COLOUR 2:PRINT TAB(1,1);"MARS / FLUGBUCH";TAB(24,1);at%;"/";bi%
COLOUR 3
IF at%=0 THEN
PRINT TAB(1,7);"Noch keine Einträge."
PRINT TAB(1,10);"T zeigt dir drei Landungen."
PRINT TAB(1,12);"Vergleiche dann Tempo und Punkte."
ELSE
k%=(at%-1) MOD 12
l=ec(k%):cu=ed(k%):o=ee(k%)
PRINT TAB(1,3);"Flug ";eb%(k%);TAB(13,3);
IF ej%(k%) THEN
PRINT "Übung"
ELSE
IF cd%(k%)=0 THEN PRINT "Kurier" ELSE PRINT "Karte ";cd%(k%)
ENDIF
COLOUR 2
IF cz%(k%)>0 PRINT TAB(28,3);"Platz ";cz%(k%)
CASE ce%(k%) OF
WHEN 1:PRINT TAB(1,5);"Geliefert"
WHEN 2:PRINT TAB(1,5);ei$(k%)
WHEN 3:PRINT TAB(1,5);"Sicher, aber nicht am Lieferziel."
ENDCASE
COLOUR 3:PRINT TAB(1,8);"Kontakt";TAB(10,8);"Messwert";TAB(21,8);"Grenzen"
PROCds(10,"Sinken",l,"0 bis <50",l>=0 AND l<50)
PROCds(12,"Drift",cu,"-22 .. 22",ABS(cu)<=22)
PROCds(14,"Neigung",o,"-10 .. 10",ABS(o)<=10)
COLOUR 3
PRINT TAB(1,17);"Tank ";INT(ef(k%)*10+0.5)/10;" + ";INT(da(k%)*10+0.5)/10
PRINT TAB(1,18);"Angebot ";STR$(db%(k%));"   Verfallen ";STR$(INT((db%(k%)-da(k%))*10+0.5)/10)
IF cd%(k%)>0 AND dc(k%)>=0 PRINT TAB(1,23);"Abstand ";STR$(dc(k%));"   Min ";STR$(eg(k%))
PRINT TAB(1,19);"Punkte +";dd%(k%);TAB(21,19);"Gesamt ";eh%(k%)
COLOUR 2
IF ce%(k%)=1 THEN
du%=FNdo(l,cu,o)
PRINT TAB(1,21);"Tempowert ";du%;"   Karte +";dd%(k%)-du%
PRINT TAB(1,24);"Weniger Tempo bringt mehr Punkte."
ELSE
IF ce%(k%)=3 THEN
PRINT TAB(1,24);"Versuche es mit einem gelben Ziel."
ELSE
PRINT TAB(1,24);"Prüfe jedes ! und beide Füße."
ENDIF
ENDIF
ENDIF
COLOUR 3:PRINT TAB(1,27);"Links älter  Rechts neuer   Letzte 12"
COLOUR 2:PRINT TAB(1,29);"L oder Leer zurück          Q Ende"
ENDPROC
