REM SPDX-License-Identifier: BSD-3-Clause
PROCmain
END
DEF PROCmain
LOCAL a$,w%,j%,g%,co%,ag%,bz%,dl%
MODE 1
OFF
COLOUR 0,0,0,0
COLOUR 1,235,235,235
COLOUR 2,255,224,80
COLOUR 3,255,255,255
PROCew
PROCav
PROCt
j%=TIME:g%=0:ag%=TIME
REPEAT
a$=INKEY$(1)
IF a$="t" OR a$="T" THEN
PROCex
PROCt
g%=0:j%=TIME:ag%=j%
ENDIF
IF a$="l" OR a$="L" THEN
PROCey
PROCt
j%=TIME:ag%=j%
ENDIF
IF a$="q" OR a$="Q" aw%=TRUE
IF a$="c" OR a$="C" THEN
l%=FALSE:r%=NOT r%
PROCav
g%=0:j%=TIME
PROCt
ENDIF
IF a$="b" OR a$="B" THEN
r%=FALSE:l%=NOT l%
PROCav
g%=0:j%=TIME
PROCt
ENDIF
IF a$="r" OR a$="R" THEN
PROCav
g%=0:j%=TIME
PROCt
ENDIF
IF a$="p" OR a$="P" THEN
IF NOT ak% AND NOT z% aa%=NOT aa%
g%=0:j%=TIME
PROCt
ENDIF
IF a$="h" OR a$="H" THEN
PROCez
g%=0:j%=TIME
PROCt
ENDIF
IF a$="1" OR a$="2" OR a$="3" THEN
PROCf(VAL(a$))
g%=0:j%=TIME
PROCt
ENDIF
bz%=e%
PROCfa(a$)
IF e% AND NOT bz% SOUND 1,-9,176,2
w%=TIME
IF NOT aa% g%+=w%-j%
j%=w%
IF g%>20 g%=20
co%=0:dl%=u%:bz%=m%
WHILE g%>=2 AND co%<10
PROCfb(0.02)
g%-=2:co%+=1
ENDWHILE
IF u%<>dl% SOUND 18,-10,112,3
IF m% AND NOT bz% SOUND 17,-10,30,6
IF w%-ag%>=5 THEN
PROCt
ag%=w%
ENDIF
UNTIL aw%
SOUND OFF
ON
CLS
PRINT "Bugzap beendet."
ENDPROC
DEF PROCew
al%=0:dm%=0
aw%=FALSE:cp%=0:ca%=FALSE
dn=220
ah%=FALSE:ax%=0:ad%=0
DIM bl%(6),ay%(6),cq%(6),cr%(6)
f%=2:r%=FALSE:l%=FALSE
e%=FALSE
DIM do%(23),cb%(23),dp%(23),dq%(23),bm%(23)
DIM cc%(23),cs%(23),ct%(23),cu%(23),cv%(23)
DIM cd%(3),dr%(3),cw%(3)
ENDPROC
DEF PROCav
IF e% THEN
IF NOT m% PROCbn(2)
ENDIF
dm%+=1
cx%=0:fc%=f%
IF r% cx%=1
IF l% cx%=2
u%=0:p%=1:bo%=0:bp%=0:s%=0
ai=0:ce%=0:ak%=FALSE
ds%=FALSE:du%=0:dv%=0
z%=FALSE:bq$="":cy%=0
d=640
ar=0:cz%=0
m%=FALSE:aa%=FALSE
PROCp
ENDPROC
DEF PROCp
b=180:c=810:aj%=1:q%=0
IF p% MOD 2=0 THEN
b=1100:aj%=-1
ENDIF
az=90+p%*15
IF az>255 az=255
IF f%=1 az*=0.65
IF f%=3 az*=1.25
e%=FALSE
ba%=0
PROCdw
ENDPROC
DEF PROCdw
as%=0
bb=4.6-0.65*f%-0.07*p%
IF bb<1.3 bb=1.3
ENDPROC
DEF PROCl(v)
IF as%=2 THEN
cf+=v/fd
IF cf>=1 THEN
IF ABS(d-am)<=32 THEN
ds%=TRUE:m%=TRUE
ELSE
du%+=1
IF ba%<30 ba%+=10
PROCdw
ENDIF
ENDIF
ENDPROC
ENDIF
bb-=v
IF bb>0 ENDPROC
IF as%=0 THEN
am=d:as%=1
bb=1.25-0.2*f%
ELSE
as%=2:dx=b:da=c:cf=0
fd=0.35+(da-148)/840
ENDIF
ENDPROC
DEF PROCfe
LOCAL x,y
IF as%=0 OR m% ENDPROC
GCOL 0,2
LINE am-32,118,am-32,161
LINE am+32,118,am+32,161
IF as%=1 THEN
CIRCLE b,c,32
LINE b,c,am,148
ENDPROC
ENDIF
x=dx+cf*(am-dx)
y=da+cf*(148-da)
CIRCLE FILL x,y,10
LINE x-18,y,x+18,y
LINE x,y-18,x,y+18
ENDPROC
DEF PROCf(ab%)
IF ab%<1 OR ab%>3 ENDPROC
f%=ab%
PROCav
ENDPROC
DEF PROCez
IF ak% THEN
ak%=FALSE:aa%=ff%
ELSE
ff%=aa%:ak%=TRUE:aa%=TRUE
ENDIF
ENDPROC
DEF FNdy
=FNbc(s%-1)
DEF FNbc(an%)
IF an%<0 an%=0
IF an%>4 an%=4
=an%*5
DEF PROCfa(a$)
LOCAL bd%
IF LEN(a$)=0 OR m% OR z% OR aa% ENDPROC
bd%=ASC(a$)
IF a$="a" OR a$="A" OR a$="z" OR a$="Z" OR bd%=136 THEN
cz%=-1:ar=0.18
ENDIF
IF a$="d" OR a$="D" OR a$="x" OR a$="X" OR bd%=137 THEN
cz%=1:ar=0.18
ENDIF
IF a$=" " OR a$="w" OR a$="W" OR bd%=139 PROCfg
ENDPROC
DEF PROCfg
IF m% OR z% OR e% OR aa% ENDPROC
e%=TRUE:bo%+=1
ao=d:ac=156
ENDPROC
DEF FNfh
IF bo%=0 THEN =100
=INT(bp%*100/bo%)
DEF FNfi
LOCAL tx,ty,db,dir%
tx=b:ty=c:db=156:dir%=aj%
WHILE db<ty
tx+=dir%*az*0.02
IF tx>1140 tx=1140:dir%=-1:ty-=68
IF tx<140 tx=140:dir%=1:ty-=68
IF ty<=190 THEN =0
db+=620*0.02
ENDWHILE
=tx
DEF FNfj(dz,ea,eb)
LOCAL ec%,be,br,cg,ch,t0,t1,bf,bg,ed
t0=0:t1=1
FOR ec%=0 TO 1
IF ec%=0 THEN
be=ao-dz:br=dz-b:cg=-22:ch=22
ELSE
be=eb-ea:br=(ac-eb)-(c-ea)
cg=-18:ch=dn+18
ENDIF
IF br=0 THEN
IF be<cg OR be>ch THEN =FALSE
ELSE
bf=(cg-be)/br:bg=(ch-be)/br
IF bf>bg THEN
ed=bf:bf=bg:bg=ed
ENDIF
IF bf>t0 t0=bf
IF bg<t1 t1=bg
IF t0>t1 THEN =FALSE
ENDIF
NEXT
=(t0<=1 AND t1>=0)
DEF FNap
=25*p%+q%+FNbc(s%)+ba%
DEF FNbh(v)
LOCAL ee,ef,eg
ef=b:eg=c
b+=aj%*az*v
IF b>1140 THEN
b=1140:aj%=-1:c-=68:q%+=5
ENDIF
IF b<140 THEN
b=140:aj%=1:c-=68:q%+=5
ENDIF
IF e% THEN
ee=ac
ac+=620*v
IF FNfj(ef,eg,ee) THEN =1
IF ac>935 THEN =2
ENDIF
=0
DEF PROCfb(v)
LOCAL bi,bh%
IF m% OR z% OR v<=0 OR aa% ENDPROC
ai-=v
IF ai<0 ai=0
bi=v
IF bi>ar bi=ar
IF bi<0 bi=0
d+=cz%*365*bi
IF d<90 d=90
IF d>1190 d=1190
ar-=v
IF ar<0 ar=0
bh%=FNbh(v)
IF bh%=1 THEN
eh%=q%:dv%=ba%
PROCbn(1)
ce%=FNap:s%+=1
u%+=ce%:bp%+=1
dc=b:dd=c:ai=0.45
IF s%>cy% cy%=s%
IF l% THEN
IF u%>cw%(f%) cw%(f%)=u%
ELSE
IF u%>cp% AND NOT r% cp%=u%
ENDIF
IF r% bq$+="+"
p%+=1
PROCp
ENDIF
IF bh%=2 THEN
PROCbn(0)
e%=FALSE:s%=0
IF r% bq$+="-"
IF l% THEN
c-=68:q%+=5
ENDIF
ENDIF
IF r% AND LEN(bq$)=10 THEN
z%=TRUE:ai=0
IF u%>cd%(f%) THEN
cd%(f%)=u%:dr%(f%)=bp%
ENDIF
ELSE
IF c<=190 m%=TRUE
IF l% AND NOT m% PROCl(v)
IF m% AND e% PROCbn(2)
ENDIF
ENDPROC
DEF PROCt
LOCAL ci,bs%,i%,ei%,ej%,bj,o$,cj$,aq
CLS
GCOL 0,1
FOR i%=0 TO 35
ei%=48+(i%*167 MOD 1184):ej%=240+(i%*109 MOD 592)
PLOT 69,ei%,ej%
NEXT
GCOL 0,2
FOR i%=80 TO 1200 STEP 64
LINE i%,190,i%+24,190
NEXT
GCOL 0,3
LINE 80,112,1200,112
FOR i%=80 TO 1200 STEP 80
LINE i%,104,i%,112
NEXT
LINE d-20,122,d,148
LINE d,148,d+20,122
LINE d-20,122,d+20,122
RECTANGLE FILL d-3,146,6,14
IF NOT e% AND NOT m% AND NOT z% THEN
GCOL 0,2
LINE d-6,165,d+6,165
IF f%=1 OR ca% THEN
aq=FNfi
IF aq>0 THEN
LINE aq-15,210,aq,195
LINE aq+15,210,aq,195
IF ABS(d-aq)<=22 CIRCLE aq,202,18
ENDIF
ENDIF
ENDIF
GCOL 0,3
IF e% THEN
ci=ac-dn
IF ci<156 ci=156
LINE ao,ci,ao,ac
ENDIF
IF c<330 THEN GCOL 0,2
MOVE b-18,c
DRAW b-9,c+12
DRAW b+9,c+12
DRAW b+18,c
DRAW b+9,c-12
DRAW b-9,c-12
DRAW b-18,c
FOR bs%=-1 TO 1 STEP 2
LINE b+bs%*10,c+10,b+bs%*23,c+23
LINE b+bs%*15,c-5,b+bs%*28,c-16
NEXT
CIRCLE FILL b-6,c+3,2
CIRCLE FILL b+6,c+3,2
IF l% PROCfe
IF ai>0 THEN
GCOL 0,2
bj=18+(0.45-ai)*70
CIRCLE dc,dd,bj
FOR i%=0 TO 7
LINE dc+bj*COS(i%*PI/4),dd+bj*SIN(i%*PI/4),dc+(bj+12)*COS(i%*PI/4),dd+(bj+12)*SIN(i%*PI/4)
NEXT
ENDIF
GCOL 0,0
RECTANGLE FILL 0,864,1280,160
RECTANGLE FILL 0,0,1280,96
IF ca% THEN PROCfk:ENDPROC
COLOUR 2
PRINT TAB(0,0);"BUGZAP  PUNKTE ";u%;"  RUNDE ";p%;TAB(33,0);"L Log"
COLOUR 3
IF r% THEN
PRINT TAB(0,1);"10 MAL     ";bq$;STRING$(10-LEN(bq$),".");"  REKORD ";cd%(f%)
ELSE
IF l% THEN
PRINT TAB(0,1);"STURM Rekord ";cw%(f%);"   Entkommen ";du%
ELSE
PRINT TAB(0,1);"REKORD ";cp%;"  TREFFER ";FNfh;"%"
ENDIF
ENDIF
IF f%=1 THEN o$="ÜBUNG"
IF f%=2 THEN o$="NORMAL"
IF f%=3 THEN o$="SCHNELL"
IF NOT z% AND NOT m% THEN
IF l% THEN
PRINT TAB(0,2);"Wert ";FNap;"  D+";q%;" R+";FNbc(s%);" E+";ba%
ELSE
PRINT TAB(0,2);"Wert ";FNap;"   Fall +";q%;"  Serie +";FNbc(s%)
ENDIF
ENDIF
IF e% THEN cj$="STRAHL AKTIV" ELSE cj$="BEREIT"
IF z% cj$="FERTIG"
COLOUR 2
PRINT TAB(0,3);o$;"  SERIE ";s%;"  ";cj$
IF NOT ak% PROCfl
COLOUR 3
IF l% THEN
PRINT TAB(0,29);"Z/X Leer feuern P Pause H Hilfe B aus"
ELSE
PRINT TAB(0,29);"Z/X Leer feuern P Pause H Hilfe B Sturm"
ENDIF
PRINT TAB(0,30);"123 Tempo R neu T Labor Q Ende ";
IF r% THEN PRINT "C endlos" ELSE PRINT "C 10 Mal"
IF z% THEN
GCOL 0,0:RECTANGLE FILL 64,320,1152,416
GCOL 0,2:RECTANGLE 64,320,1152,416
COLOUR 2:PRINT TAB(4,11);"10 VERSUCHE   ";o$
COLOUR 3:PRINT TAB(4,13);"Treffer ";bp%;"/10   Beste Serie ";cy%
PRINT TAB(4,15);"Punkte ";u%;"    Rekord ";cd%(f%)
PRINT TAB(4,17);"Im besten Spiel ";dr%(f%);" Treffer."
COLOUR 2:PRINT TAB(4,19);"R noch mal    C endlos"
PRINT TAB(4,20);"1/2/3 neues Tempo   Q Ende"
ENDIF
IF m% THEN
GCOL 0,0:RECTANGLE FILL 96,256,1088,160
COLOUR 2
IF ds% THEN
PRINT TAB(5,20);"FUNKE TRIFFT DICH - R NEU"
ELSE
PRINT TAB(5,20);"LINIE ERREICHT - R NEUSTART"
ENDIF
COLOUR 3
PRINT TAB(5,22);bp%;" Treffer bei ";bo%;" Versuchen."
ENDIF
IF aa% AND NOT ak% THEN
GCOL 0,0:RECTANGLE FILL 256,520,768,96
COLOUR 2:PRINT TAB(9,13);"PAUSE - P weiter"
ENDIF
IF ak% PROCfm
ENDPROC
DEF PROCfl
IF z% THEN PRINT TAB(0,4);"+ Treffer   - vorbei":ENDPROC
IF ai>0 THEN
IF l% THEN
PRINT TAB(0,4);"TREFFER +";ce%;"  D+";eh%;" R+";FNdy;" E+";dv%
ELSE
PRINT TAB(0,4);"TREFFER +";ce%;"  Fall +";eh%;"  Serie +";FNdy
ENDIF
ENDPROC
ENDIF
IF m% ENDPROC
IF l% THEN
IF as%>0 THEN
IF ABS(d-am)<=32 THEN
PRINT TAB(0,4);"AUSWEICHEN! Raus aus der Markierung."
ELSE
PRINT TAB(0,4);"Warte, bis der Funke landet."
ENDIF
ENDPROC
ENDIF
PRINT TAB(0,4);"Ziel in ";INT(bb*10+0.99)/10;" s  Daneben = Fall  H Hilfe"
ENDPROC
ENDIF
IF c<330 THEN PRINT TAB(0,4);"ACHTUNG! Vor der Linie treffen!":ENDPROC
IF f%=1 THEN PRINT TAB(0,4);"Auf V zielen. Beim Kreis feuern." ELSE PRINT TAB(0,4);"Je Fall +5. Wie lange wartest du?"
ENDPROC
DEF PROCfm
GCOL 0,0:RECTANGLE FILL 64,264,1152,616
GCOL 0,2:RECTANGLE 64,264,1152,616
COLOUR 2
PRINT TAB(4,5);"BUGZAP / ANLEITUNG"
COLOUR 3
PRINT TAB(4,7);"Mit Z/X oder Pfeilen bewegen."
PRINT TAB(4,8);"Leer sendet einen Lichtstrahl."
PRINT TAB(4,9);"Bei 1 auf V an der Linie zielen."
PRINT TAB(4,11);"Wert = 25 x Runde plus Boni"
PRINT TAB(4,12);"D Fall +5   R Serie +5 bis +20"
PRINT TAB(4,13);"Daneben? Die Serie endet."
PRINT TAB(4,14);"T Zeitlabor. Startet neu."
COLOUR 2
PRINT TAB(4,15);"B Sturm / normal"
COLOUR 3
PRINT TAB(4,16);"Sturm: Weiche dem Funken aus."
PRINT TAB(4,17);"Daneben? Bug sinkt! E Ausweichen"
PRINT TAB(4,18);"+10 bis +30 beim nächsten Treffer."
PRINT TAB(4,20);"C startet 10 Mal oder endlos."
PRINT TAB(4,21);"1 Übung / 2 normal / 3 schnell"
PRINT TAB(4,22);"H zurück. P Pause. Q Ende."
ENDPROC
DEF PROCey
LOCAL a$,at%,ck%
at%=al%:ck%=al%-24+1
IF ck%<1 ck%=1
REPEAT
PROCfn(at%)
a$=GET$
IF a$=CHR$(136) AND at%>ck% at%-=1
IF a$=CHR$(137) AND at%<al% at%+=1
IF a$="q" OR a$="Q" aw%=TRUE
UNTIL a$="l" OR a$="L" OR a$=" " OR aw%
ENDPROC
DEF PROCbn(ek%)
LOCAL k%
k%=al% MOD 24:al%+=1
do%(k%)=dm%:cb%(k%)=cx%:dp%(k%)=fc%
dq%(k%)=bo%:bm%(k%)=p%:cc%(k%)=ek%
cs%(k%)=q%:ct%(k%)=FNbc(s%):cu%(k%)=ba%
cv%(k%)=u%
IF ek%=1 cv%(k%)+=FNap
ENDPROC
DEF PROCfn(at%)
LOCAL k%,ab%,de%,i%,bk%,o$
CLS
COLOUR 2:PRINT TAB(1,1);"BUGZAP / RÜCKBLICK";TAB(24,1);at%;"/";al%
COLOUR 3
IF e% AND NOT m% PRINT TAB(1,3);"Aktueller Versuch läuft noch."
IF at%=0 THEN
PRINT TAB(1,9);"Noch keine Versuche."
PRINT TAB(1,12);"C startet zehn Versuche."
PRINT TAB(1,14);"Drücke nach dem letzten Versuch L."
ELSE
k%=(at%-1) MOD 24
o$="Endlos"
IF cb%(k%)=1 o$="Zehn Mal"
IF cb%(k%)=2 o$="Sturm"
PRINT TAB(1,5);"Spiel ";do%(k%);TAB(14,5);o$;TAB(28,5);"Tempo ";dp%(k%)
PRINT TAB(1,7);"Versuch ";dq%(k%);TAB(14,7);"Runde ";bm%(k%)
ab%=25*bm%(k%)+cs%(k%)+ct%(k%)+cu%(k%)
de%=0
COLOUR 2
CASE cc%(k%) OF
WHEN 1:PRINT TAB(1,9);"Treffer":de%=ab%
WHEN 0:PRINT TAB(1,9);"Daneben. Die Serie endet."
WHEN 2:PRINT TAB(1,9);"Vor dem Ergebnis abgebrochen."
ENDCASE
COLOUR 3
PRINT TAB(1,12);"Basis 25 x ";bm%(k%);TAB(25,12);25*bm%(k%)
PRINT TAB(1,13);"Sinken";TAB(24,13);"+";cs%(k%)
PRINT TAB(1,14);"Serie";TAB(24,14);"+";ct%(k%)
PRINT TAB(1,15);"Ausweichen";TAB(24,15);"+";cu%(k%)
PRINT TAB(1,17);"Wert ";ab%;TAB(21,17);"Erzielt ";de%
COLOUR 2:PRINT TAB(1,19);"Punkte danach ";cv%(k%)
IF cc%(k%)=0 AND cb%(k%)=2 PRINT TAB(1,21);"Im Sturm sinkt er bei Fehlschuss."
bk%=al%-23
IF bk%<1 bk%=1
FOR i%=bk% TO al%
COLOUR 3
IF i%=at% THEN COLOUR 2:PRINT TAB(2+i%-bk%,23);"v"
PRINT TAB(2+i%-bk%,24);MID$("-+.",cc%((i%-1) MOD 24)+1,1);
NEXT
COLOUR 3:PRINT TAB(1,25);"+ Treffer   - daneben   . Abbruch"
ENDIF
COLOUR 3:PRINT TAB(1,27);"Links älter  Rechts neuer   Letzte 24"
COLOUR 2:PRINT TAB(1,29);"L oder Leer zurück          Q Ende"
ENDPROC
DEF PROCex
LOCAL a$,el%,em%,en%,j%,w%,g%,ag%
el%=f%:em%=l%:en%=r%
IF e% AND NOT m% PROCbn(2)
PROCbt(1):PROCt
j%=TIME:ag%=j%:g%=0
REPEAT
a$=INKEY$(1)
w%=TIME
IF ae% g%+=w%-j%
j%=w%
IF g%>20 g%=20
IF g%>=2 PROCdf(g% DIV 2):g%=g% MOD 2
IF a$="q" OR a$="Q" aw%=TRUE
IF a$=" " AND NOT e% AND h%=0 SOUND 1,-9,176,2
IF a$<>"" PROCfo(a$)
IF NOT ae% g%=0
IF a$<>"" OR (ae% AND w%-ag%>=5) OR dg% THEN
PROCt
ag%=w%:dg%=FALSE
ENDIF
UNTIL aw% OR a$="t" OR a$="T"
ca%=FALSE:ah%=FALSE:l%=em%:r%=en%
e%=FALSE:f%=el%
PROCav
ENDPROC
DEF PROCbt(dh%)
ca%=TRUE:ah%=FALSE:ae%=FALSE:dg%=FALSE
di%=dh%:af%=0:h%=0
l%=FALSE:r%=FALSE:ak%=FALSE:ai=0
z%=FALSE:m%=FALSE:aa%=FALSE
s%=0:f%=2:p%=dh%*2-1
PROCp
ao=0:ac=0
CASE dh% OF
WHEN 1:b=375:d=640
WHEN 2:b=1100:c=674:q%=10:d=1120
WHEN 3:b=1060:c=198:q%=45:d=1140
ENDCASE
ENDPROC
DEF PROCeo
n%=1:bu%=0:bv%=0:dj%=0
ep%=FALSE
PROCeq
ENDPROC
DEF PROCeq
PROCbt(1+((n%-1) MOD 3))
ah%=TRUE:s%=bv%
CASE di% OF
WHEN 1:ad%=90
WHEN 2:ad%=45
WHEN 3:ad%=22
ENDCASE
IF n%>3 THEN
b=1280-b:d=1280-d:aj%=-aj%
ad%=ad%*4 DIV 5
ENDIF
ay%(n%)=-1
ENDPROC
DEF PROCfp
LOCAL i%
cq%(n%)=h%
bl%(n%)=0
IF h%=1 THEN
bl%(n%)=FNap
bu%+=bl%(n%)
bv%+=1:dj%+=1
ELSE
bv%=0
ENDIF
IF n%=6 AND bu%>ax% THEN
ax%=bu%:ep%=TRUE
FOR i%=1 TO 6
cr%(i%)=-1
IF cq%(i%)=1 cr%(i%)=ay%(i%)
NEXT
ENDIF
ENDPROC
DEF PROCfo(a$)
IF a$="m" OR a$="M" THEN
IF ah% THEN PROCbt(1) ELSE PROCeo
ENDPROC
ENDIF
IF ah% THEN
IF a$="r" OR a$="R" THEN PROCeo:ENDPROC
IF a$="1" OR a$="2" OR a$="3" ENDPROC
IF a$=CHR$(13) AND h%<>0 AND n%<6 THEN
n%+=1:PROCeq
ENDPROC
ENDIF
ENDIF
IF a$="r" OR a$="R" THEN PROCbt(di%):ENDPROC
IF a$="1" OR a$="2" OR a$="3" THEN PROCbt(VAL(a$)):ENDPROC
IF h%<>0 ENDPROC
IF a$="p" OR a$="P" ae%=NOT ae%
IF a$="n" OR a$="N" ae%=FALSE:PROCdf(1)
IF a$="j" OR a$="J" ae%=FALSE:PROCdf(10)
IF e% OR h%<>0 ENDPROC
IF a$="z" OR a$="Z" OR a$=CHR$(136) d-=20
IF a$="x" OR a$="X" OR a$=CHR$(137) d+=20
IF d<90 d=90
IF d>1190 d=1190
IF a$=" " THEN
e%=TRUE:ao=d:ac=156
IF ah% ay%(n%)=af%
ENDIF
ENDPROC
DEF FNaf
LOCAL au%
au%=FNbh(0.02)
IF au%<>1 AND c<=190 THEN =3
=au%
DEF PROCdf(an%)
WHILE an%>0 AND h%=0
af%+=1:an%-=1
h%=FNaf
IF ah% AND NOT e% AND af%>=ad% h%=4
IF h%<>0 THEN
ae%=FALSE:dg%=TRUE
IF ah% PROCfp
ENDIF
ENDWHILE
ENDPROC
DEF PROCfq
LOCAL x,y,dir%,er%,es%,bx,by
x=b:y=c:dir%=aj%:er%=q%
es%=e%:bx=ao:by=ac
IF NOT e% e%=TRUE:ao=d:ac=156
et%=0
REPEAT
et%+=1
eu%=FNaf
UNTIL eu%<>0
fr=b:fs=c:ft%=FNap
b=x:c=y:aj%=dir%:q%=er%
e%=es%:ao=bx:ac=by
ENDPROC
DEF PROCfk
LOCAL cl$,au%,ab%,cm$,bw$
IF ah% THEN PROCfu:ENDPROC
cm$="PAUSE"
IF ae% cm$="LÄUFT"
IF h%<>0 cm$="ZIEL"
COLOUR 2
PRINT TAB(0,0);"ZEITLABOR ";di%;"  ";cm$;TAB(25,0);"Bild ";af%
COLOUR 3
PRINT TAB(0,1);"1 Warten  2 Wende  3 Fall  M Staffel"
IF h%=0 THEN
PROCfq
au%=eu%:ab%=ft%
cl$="Jetzt"
IF e% cl$="Im Flug"
GCOL 0,2
CIRCLE fr,fs,25
PRINT TAB(0,2);"Ring zeigt Ziel am Ende der Aktion."
ELSE
au%=h%:ab%=FNap:cl$="Ergebnis"
PRINT TAB(0,2);"Übung ohne Eintrag in die Rekorde."
ENDIF
COLOUR 2
CASE au% OF
WHEN 1:bw$="Treffer +"+STR$(ab%)
WHEN 2:bw$="Daneben"
WHEN 3:bw$="Zu tief"
ENDCASE
IF h%=0 bw$+=" in "+STR$(et%*20)+" ms"
PRINT TAB(0,3);cl$;"   ";bw$
COLOUR 3
IF h%<>0 THEN
CASE h% OF
WHEN 1:PRINT TAB(0,4);"Basis ";p%*25;"   Fall +";q%;"   R neu"
WHEN 2:PRINT TAB(0,4);"Nochmal. Auf V zielen oder warten."
WHEN 3:PRINT TAB(0,4);"Zu spät. Versuche es früher."
ENDCASE
ELSE
IF e% THEN
PRINT TAB(0,4);"N Einzelbild oder P für den Flug."
ELSE
IF c<330 THEN
PRINT TAB(0,4);"Letzte Chance vor dem nächsten Fall!"
ELSE
PRINT TAB(0,4);"Z/X zum V. Leer startet den Strahl."
ENDIF
ENDIF
ENDIF
PRINT TAB(0,29);"N Schritt J +10 P Start/Pause R neu"
PRINT TAB(0,30);"Z/X zielen  Leer feuern  T neu  Q Ende"
ENDPROC
DEF FNev$(bd%)
CASE bd% OF
WHEN 1:="Treffer"
WHEN 2:="Daneben"
WHEN 3:="Zu tief"
WHEN 4:="Zeit um"
ENDCASE
=""
DEF PROCfv
LOCAL x%,cn%
GCOL 0,1:RECTANGLE 48,842,1184,13
x%=1180*(ad%-af%) DIV ad%
GCOL 0,2:RECTANGLE FILL 50,844,x%,9
cn%=cr%(n%)
IF ax%>0 AND cn%>=0 THEN
x%=1230-1180*cn% DIV ad%
GCOL 0,3:RECTANGLE FILL x%-2,837,4,23
PRINT TAB(27,2);"Bestbild ";cn%
ENDIF
ENDPROC
DEF PROCfu
LOCAL o$,i%,dk$
IF h%<>0 AND n%=6 THEN
CLS
COLOUR 2:PRINT TAB(1,1);"STAFFELERGEBNIS";TAB(24,1);"Treffer ";dj%;"/6"
COLOUR 3:PRINT TAB(1,4);"Lauf   Startbild   Ergebnis   Punkte"
FOR i%=1 TO 6
dk$="-"
IF ay%(i%)>=0 dk$=STR$(ay%(i%))
PRINT TAB(2,4+i%*2);i%;TAB(10,4+i%*2);dk$;TAB(20,4+i%*2);FNev$(cq%(i%));TAB(32,4+i%*2);bl%(i%)
NEXT
COLOUR 2:PRINT TAB(1,19);"Gesamt ";bu%;TAB(20,19);"Rekord ";ax%
IF ep% PRINT TAB(1,21);"Neuer Rekord in dieser Sitzung!"
COLOUR 3
IF ax%>0 THEN
PRINT TAB(1,24);"Striche zeigen deine Rekordtreffer."
ELSE
PRINT TAB(1,24);"Versuche ein anderes Startbild."
ENDIF
PRINT TAB(1,26);"R alle sechs neu  M einzeln üben"
PRINT TAB(1,28);"T neues Spiel   Q Ende"
ENDPROC
ENDIF
o$="PAUSE"
IF ae% o$="LÄUFT"
IF h%<>0 o$="ZIEL"
COLOUR 2:PRINT TAB(0,0);"STAFFEL ";n%;"/6  ";o$;TAB(24,0);"Bild ";af%
COLOUR 3:PRINT TAB(0,1);"Gesamt ";bu%;TAB(14,1);"Rekord ";ax%;TAB(28,1);"Treffer ";dj%
IF h%<>0 THEN
COLOUR 2:PRINT TAB(0,2);FNev$(h%);" +";bl%(n%);"  Serie ";bv%
COLOUR 3
IF h%=1 THEN
PRINT TAB(0,3);"Basis ";p%*25;" Fall +";q%;" Serie +";FNbc(s%)
ELSE
PRINT TAB(0,3);"Vor Null feuern. Ziele auf das V."
ENDIF
COLOUR 2:PRINT TAB(0,4);"Enter für den nächsten Lauf"
ELSE
IF e% THEN
PRINT TAB(0,2);"Start in Bild ";ay%(n%)
PRINT TAB(0,3);"P zuschauen oder J zehn Bilder vor"
ELSE
PRINT TAB(0,2);"Zeitfenster in Bildern ";ad%-af%
PROCfv
IF n%>3 THEN
PRINT TAB(0,3);"Gespiegelt! Z/X zum V. Leer feuert."
ELSE
PRINT TAB(0,3);"Z/X zum V. Vor Null feuern."
ENDIF
ENDIF
COLOUR 2:PRINT TAB(0,4);"Trefferwert ";FNap;"  Serie ";bv%
ENDIF
COLOUR 3:PRINT TAB(0,29);"P Start/Pause N +1 J +10 Leer feuern"
PRINT TAB(0,30);"R neu   M einzeln   T Spiel   Q Ende"
ENDPROC
