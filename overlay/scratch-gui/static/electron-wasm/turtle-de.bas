REM SPDX-License-Identifier: BSD-3-Clause
PROCmain
END
DEF PROCmain
LOCAL g$
MODE 1
OFF
COLOUR 0,14,18,31
COLOUR 1,235,239,244
COLOUR 2,80,215,180
COLOUR 3,255,184,76
COLOUR 128:COLOUR 1
PROCem
IF Z%=&454C53 AND T%=17 PROCcp(TRUE)
REPEAT
PROCen
PRINT TAB(0,30);">";
g$=FNg$
PROCeo(g$)
IF bh% PROCbh
IF cq% PROCep
UNTIL cc%
ON
ENDPROC
DEF PROCem
PRIVATE do%
LOCAL h%
IF NOT do% THEN
DIM bt(511),bu(511),bi(511),bj(511)
DIM cd%(511),ab(31,6),dp%(575),bv(575)
DIM bb$(7),ao$(7),ce%(7)
DIM eq(511),er(511),es(511),et(511)
DIM eu%(511),ev(31,6)
DIM cr%(511),cs%(30,20),dq%(30,20)
do%=TRUE
ENDIF
FOR h%=0 TO 7
bb$(h%)="":ao$(h%)="":ce%(h%)=FALSE
NEXT
cq%=FALSE:ct$=""
ew%=512:q%=FALSE
ex=1:ey=1:ez=90:fa%=TRUE:fb%=2
fc%=0:fd%=0:fe%=0:ff$=""
PROCbk(0)
PROCdr
ENDPROC
DEF PROCds
IF q% THEN
n=1:o=1:s=90
ELSE
n=640:o=576:s=0
ENDIF
ENDPROC
DEF PROCdr
PROCds
w%=0:as%=0:ap%=TRUE:bc%=2
bw=n:bx=o:at%=FALSE
ag%=0:au%=FALSE:cc%=FALSE:bh%=FALSE
e$="GRID zeichnet in ganzen Schritten."
bl$="":f%=TRUE
ENDPROC
DEF PROCcp(dt%)
IF q%<>dt% THEN
SWAP bt(),eq()
SWAP bu(),er()
SWAP bi(),es()
SWAP bj(),et()
SWAP cd%(),eu%()
SWAP ab(),ev()
SWAP ag%,fd%
SWAP w%,fe%
SWAP n,ex:SWAP o,ey:SWAP s,ez
SWAP ap%,fa%:SWAP bc%,fb%
SWAP bl$,ff$:SWAP as%,fc%
q%=dt%
bw=n:bx=o
ENDIF
f%=TRUE
IF q% THEN
e$="? zeigt einen Weg zur Markierung."
IF n=1 AND o=1 AND s=90 AND bk%=0 e$="Mit F 3; R 90; F 5 kommst du zu (6,4)."
ELSE
e$="Frei zeichnen. Dein GRID-Bild bleibt."
ENDIF
ENDPROC
DEF PROCbk(bm%)
bk%=bm% MOD 5
CASE bk% OF
WHEN 0:av%=6:aw%=4
WHEN 1:av%=21:aw%=15
WHEN 2:av%=30:aw%=1
WHEN 3:av%=1:aw%=20
WHEN 4:av%=15:aw%=10
ENDCASE
ENDPROC
DEF FNdu
=(n=av% AND o=aw%)
DEF FNfg$
CASE s OF
WHEN 0:="Ost"
WHEN 45:="NO"
WHEN 90:="Nord"
WHEN 135:="NW"
WHEN 180:="West"
WHEN 225:="SW"
WHEN 270:="Süd"
OTHERWISE:="SO"
ENDCASE
DEF FNdv$(bn%,aq%,dw%)
LOCAL bo%,cf$
IF dw%=0 THEN =""
bo%=(aq%-bn%+360) MOD 360
cf$=""
IF bo%>0 AND bo%<180 cf$="L "+STR$(bo%)+"; "
IF bo%>=180 cf$="R "+STR$(360-bo%)+"; "
=cf$+"F "+STR$(ABS(dw%))
DEF FNfh$
LOCAL t%,r%,bn%,aq%,cu$
IF FNdu THEN ="Im Ziel! NEXT setzt ein neues Ziel."
bn%=s
t%=av%-n:r%=aw%-o
aq%=90
IF r%<0 aq%=270
cu$=FNdv$(bn%,aq%,r%)
IF r%<>0 bn%=aq%
IF t%<>0 AND r%<>0 cu$+="; "
aq%=0
IF t%<0 aq%=180
=cu$+FNdv$(bn%,aq%,t%)
DEF PROCeo(g$)
LOCAL ax%,i%,cv%,cw,cx,cy,cz%,da%,db%,dc%
bh%=FALSE:at%=FALSE:au%=FALSE
IF LEN(g$)>120 THEN
bl$=LEFT$(g$,39):f%=FALSE
e$="Befehl zu lang (max. 120 Zeichen).":ENDPROC
ENDIF
g$=FNfi$(FNaf$(g$))
IF g$="" ENDPROC
IF g$="GRID" PROCcp(TRUE):ENDPROC
IF g$="FREE" PROCcp(FALSE):ENDPROC
IF q% AND (g$="?" OR g$="NEXT") THEN
IF g$="NEXT" PROCbk(bk%+1)
f%=TRUE:e$="Zur Markierung! ? zeigt einen Weg."
IF g$="?" e$=FNfh$
ENDPROC
ENDIF
bl$=g$:f%=TRUE
IF g$="Q" OR g$="QUIT" cc%=TRUE:ENDPROC
IF g$="H" OR g$="HELP" bh%=TRUE:ENDPROC
IF g$="LIST" cq%=TRUE:ENDPROC
IF LEFT$(g$,3)="TO " OR LEFT$(g$,5)="EDIT " OR LEFT$(g$,5)="DROP " THEN
PROCfj(g$)
ENDPROC
ENDIF
IF g$="Z" OR g$="UNDO" PROCfk:ENDPROC
IF g$="C" OR g$="CLEAR" THEN
PROCdr
e$="Seite und Verlauf gelöscht."
ENDPROC
ENDIF
IF g$="SQUARE" THEN
IF q% THEN g$="REPEAT 4 [F 5; R 90]" ELSE g$="REPEAT 4 [F 140; L 90]"
ENDIF
IF g$="STAR" AND q% THEN
f%=FALSE:e$="Wechsle für SPIRAL und STAR zu FREE.":ENDPROC
ENDIF
IF g$="STAR" g$="REPEAT 5 [F 220; R 144]"
PROCdz(g$)
IF NOT f% ENDPROC
cw=n:cx=o:cy=s
dc%=as%:cz%=ap%:da%=bc%:db%=ag%
cv%=FALSE
ax%=0
WHILE ax%<bp% AND NOT cv%
CASE dp%(ax%) OF
WHEN 1:PROCea(bv(ax%))
WHEN 2:PROCeb(bv(ax%))
WHEN 3:ap%=FALSE
WHEN 4:ap%=TRUE
WHEN 5:bc%=bv(ax%)
WHEN 6:PROCds
WHEN 8:as%=bv(ax%)
WHEN 7
i%=0
WHILE i%<32 AND NOT au% AND NOT at%
PROCea(8+i%*5)
IF NOT au% AND NOT at% PROCeb(89)
i%+=1
ENDWHILE
ENDCASE
cv%=at% OR au%
ax%+=1
ENDWHILE
IF n<>cw OR o<>cx OR s<>cy OR ap%<>cz% OR bc%<>da% OR ag%<>db% OR as%<>dc% THEN
PROCfl(cw,cx,cy,cz%,da%,db%,dc%)
ENDIF
e$="Fertig. Z nimmt den Befehl zurück."
IF q% AND FNdu e$="Im Ziel! NEXT setzt ein neues Ziel."
IF at% e$="Am Rand gestoppt. Z nimmt das zurück."
IF au% e$="512 Striche voll. Z zurück, C leeren."
ENDPROC
DEF FNdd(ad$)
LOCAL h%
FOR h%=0 TO 7
IF bb$(h%)=ad$ THEN =h%
NEXT
=-1
DEF PROCfj(d$)
LOCAL ad$,j$,u%,h%,i%,ec$,ed$
u%=INSTR(d$," ")
j$=LEFT$(d$,u%-1):d$=FNaf$(MID$(d$,u%+1))
u%=INSTR(d$+" "," ")
ad$=LEFT$(d$,u%-1):d$=FNaf$(MID$(d$,u%+1))
f%=FALSE:e$="Namen mit 1 bis 10 Buchstaben nehmen."
IF LEN(ad$)=0 OR LEN(ad$)>10 ENDPROC
FOR i%=1 TO LEN(ad$)
IF INSTR("ABCDEFGHIJKLMNOPQRSTUVWXYZ",MID$(ad$,i%,1))=0 ENDPROC
NEXT
h%=FNdd(ad$)
IF j$<>"TO" THEN
IF h%<0 OR d$<>"" e$="LIST zeigt alle Namen.":ENDPROC
f%=TRUE
IF j$="EDIT" THEN
ct$="TO "+ad$+" "+ao$(h%)
e$="Pfeile. Enter speichert. Ab verwirft."
ELSE
bb$(h%)="":ao$(h%)=""
e$="Entfernt "+ad$
ENDIF
ENDPROC
ENDIF
IF d$="" e$="Teste TO BOX REPEAT 4 [F N; R 90]":ENDPROC
IF h%<0 h%=FNdd("")
IF h%<0 e$="8 belegt. DROP schafft Platz.":ENDPROC
ec$=bb$(h%):ed$=ao$(h%)
bb$(h%)=ad$:ao$(h%)=d$
PROCdz("DO "+ad$+" 1")
IF NOT f% THEN
bb$(h%)=ec$:ao$(h%)=ed$
ENDPROC
ENDIF
e$="Gespeichert. Teste DO "+ad$+" 3"
ENDPROC
DEF PROCdz(d$)
f%=TRUE:bp%=0:ee%=576
PROCef(d$,"")
ENDPROC
DEF PROCef(d$,ai$)
LOCAL ak%,by$,k,de%,bm%,aj$,eg$,df%,m$,ay%,cg%,dg%
LOCAL ch$,ci%,eh%
de%=1:dg%=FALSE
IF q% AND LEFT$(d$,11)="FOR I=1 TO " AND RIGHT$(d$,5)=":NEXT" THEN
ak%=INSTR(d$,":")
IF ak%<13 OR ak%>=LEN(d$)-5 f%=FALSE:e$="Teste FOR I=1 TO 3:F I:NEXT":ENDPROC
d$="REPEAT "+MID$(d$,12,ak%-12)+" ["+MID$(d$,ak%+1,LEN(d$)-ak%-5)+"]":dg%=TRUE
ENDIF
IF LEN(d$)>120 THEN
f%=FALSE:e$="Befehl zu lang (max. 120 Zeichen).":ENDPROC
ENDIF
IF LEFT$(d$,7)="REPEAT " THEN
d$=FNaf$(MID$(d$,8)):ak%=INSTR(d$,"[")
IF ak%<2 OR RIGHT$(d$,1)<>"]" THEN
f%=FALSE:e$="Probiere REPEAT 4 [F 140; L 90]":ENDPROC
ENDIF
by$=FNaf$(LEFT$(d$,ak%-1))
IF by$="N" by$=ai$
IF NOT FNaz(by$) THEN
f%=FALSE:e$="Wiederhole 1- bis 36-mal.":ENDPROC
ENDIF
k=VAL(by$)
IF k<1 OR k>36 OR k<>INT(k) THEN
f%=FALSE:e$="Wiederhole 1- bis 36-mal.":ENDPROC
ENDIF
de%=k
d$=FNaf$(MID$(d$,ak%+1,LEN(d$)-ak%-1))
ENDIF
IF INSTR(d$,"[") OR INSTR(d$,"]") THEN
f%=FALSE:e$="Nur ein REPEAT, nicht verschachteln.":ENDPROC
ENDIF
IF LEN(d$)=0 THEN
f%=FALSE:e$="Schreibe einen Befehl in die Klammer.":ENDPROC
ENDIF
eg$=d$:bm%=0
WHILE bm%<de% AND f%
bm%+=1:df%=0:d$=eg$
IF dg% aj$=STR$(bm%)
ch$="Y":eh%=bp%
IF LEFT$(d$,3)="IF " THEN
ci%=INSTR(d$," THEN ")
IF ci%<7 f%=FALSE:e$="Teste IF 2+2=4 THEN F 3":ENDPROC
ch$=FNfm$(MID$(d$,4,ci%-4),ai$,aj$)
IF ch$="" f%=FALSE:e$="Teste IF 2+2=4 THEN F 3":ENDPROC
d$=MID$(d$,ci%+6)
ENDIF
REPEAT
ay%=INSTR(d$,";")
IF q% THEN
cg%=INSTR(d$,":")
IF cg%>0 AND (ay%=0 OR cg%<ay%) ay%=cg%
ENDIF
m$=d$
IF ay%>0 THEN
m$=LEFT$(d$,ay%-1):d$=MID$(d$,ay%+1)
IF FNaf$(d$)="" f%=FALSE:e$="Nach dem Trennzeichen fehlt ein Befehl.":ENDPROC
ENDIF
df%+=1
IF df%>16 f%=FALSE:e$="Maximal 16 Befehle pro Zeile.":ENDPROC
m$=FNaf$(m$)
IF LEFT$(m$,3)="DO " THEN
PROCfn(FNaf$(MID$(m$,4)),ai$,aj$)
ELSE
PROCfo(m$,ai$,aj$)
ENDIF
UNTIL ay%=0 OR NOT f%
IF ch$="N" bp%=eh%
ENDWHILE
ENDPROC
DEF PROCfn(d$,ai$,aj$)
LOCAL u%,ad$,h%,ae$
u%=INSTR(d$+" "," "):ad$=LEFT$(d$,u%-1)
h%=FNdd(ad$)
IF h%<0 f%=FALSE:e$="Unbekannte Figur. LIST zeigt alle.":ENDPROC
IF ce%(h%) f%=FALSE:e$="Kein Aufruf der eigenen Figur.":ENDPROC
ae$=FNaf$(MID$(d$,u%+1))
IF ae$="" ae$="1"
ae$=FNcj$(ae$,ai$,aj$)
IF NOT FNaz(ae$) f%=FALSE:e$="Teste DO BOX 3.":ENDPROC
ce%(h%)=TRUE
PROCef(ao$(h%),ae$)
ce%(h%)=FALSE
ENDPROC
DEF FNcj$(d$,ai$,aj$)
LOCAL bd$,op$,c$,u%,am%,ck,ba,k
IF FNaz(d$) THEN =d$
IF d$="" THEN =""
ck=0:ba=0:am%=1:op$="+"
FOR u%=1 TO LEN(d$)+1
c$=MID$(d$+"+",u%,1)
IF INSTR("+-*",c$)>0 THEN
IF u%=1 THEN
IF c$="*" THEN =""
ELSE
bd$=FNaf$(MID$(d$,am%,u%-am%))
IF bd$="N" bd$=ai$
IF bd$="I" bd$=aj$
IF NOT FNaz(bd$) THEN =""
k=VAL(bd$)
IF ABS(k)>10000 THEN =""
IF op$="*" THEN
ba*=k
ELSE
ck+=ba:ba=k
IF op$="-" ba=-ba
ENDIF
IF ABS(ba)>10000 OR ABS(ck)>10000 THEN =""
ENDIF
op$=c$:am%=u%+1
ENDIF
NEXT
=STR$(ck+ba)
DEF FNfm$(dh$,ai$,aj$)
LOCAL u%,a$,b$
u%=INSTR(dh$,"=")
IF u%<2 THEN =""
a$=FNcj$(FNaf$(LEFT$(dh$,u%-1)),ai$,aj$)
b$=FNcj$(FNaf$(MID$(dh$,u%+1)),ai$,aj$)
IF NOT FNaz(a$) OR NOT FNaz(b$) THEN =""
IF VAL(a$)=VAL(b$) THEN ="Y"
="N"
DEF PROCfo(m$,ai$,aj$)
LOCAL cl%,j$,ac$,v%,k,di%
di%=(q% AND LEFT$(m$,4)="PROC")
IF di% m$=FNfp$(m$)
cl%=INSTR(m$," ")
j$=m$:ac$=""
IF cl%>0 j$=LEFT$(m$,cl%-1):ac$=FNaf$(MID$(m$,cl%+1))
v%=0:k=0
IF j$="F" OR j$="FD" OR j$="FORWARD" v%=1
IF j$="B" OR j$="BK" OR j$="BACK" v%=1
IF j$="L" OR j$="LT" OR j$="LEFT" v%=2
IF j$="R" OR j$="RT" OR j$="RIGHT" v%=2
IF j$="U" OR j$="PU" OR j$="PENUP" v%=3
IF j$="D" OR j$="PD" OR j$="PENDOWN" v%=4
IF j$="I" OR j$="INK" v%=5
IF j$="HOME" v%=6
IF j$="SPIRAL" v%=7
IF q% AND j$="LINE" AND ac$="" v%=8
IF q% AND j$="PAINT" THEN
v%=8
IF LEN(ac$)=3 AND LEFT$(ac$,1)=CHR$(34) AND RIGHT$(ac$,1)=CHR$(34) ac$=MID$(ac$,2,1)
IF LEN(ac$)<>1 OR ac$=CHR$(34) THEN
f%=FALSE:e$="PAINT braucht ein Zeichen. Etwa PAINT X"
ELSE
k=ASC(ac$)
ENDIF
ac$=""
ENDIF
IF v%=0 THEN
f%=FALSE:e$="Unbekannter Befehl. H zeigt die Liste."
ELSE
IF v%=1 OR v%=2 OR v%=5 THEN
ac$=FNcj$(ac$,ai$,aj$)
IF NOT FNaz(ac$) THEN
f%=FALSE:e$="Schritte, Winkel und Farbe als Zahl."
ELSE
k=FNae(ac$)
IF di% THEN
k=INT(k)
IF k<1 f%=FALSE:e$="Nimm eine positive Zahl ab 1."
ENDIF
IF ABS(k)>10000 f%=FALSE:e$="Zahlen von -10000 bis 10000 erlaubt."
IF v%=5 AND (k<1 OR k>3 OR k<>INT(k)) THEN
f%=FALSE:e$="INK 1 weiß, 2 türkis, 3 goldgelb."
ENDIF
IF j$="B" OR j$="BK" OR j$="BACK" OR j$="R" OR j$="RT" OR j$="RIGHT" k=-k
ENDIF
ELSE
IF ac$<>"" f%=FALSE:e$="Dieser Befehl braucht keine Zahl."
ENDIF
ENDIF
IF q% AND f% THEN
IF v%=1 AND k<>INT(k) THEN
f%=FALSE:e$="In GRID nur ganze Schritte, etwa F 3."
ENDIF
IF v%=2 AND k/45<>INT(k/45) THEN
f%=FALSE:e$="In GRID um 45, 90, 135 ... Grad drehen."
ENDIF
IF v%=7 THEN
f%=FALSE:e$="Wechsle für SPIRAL und STAR zu FREE."
ENDIF
ENDIF
IF NOT f% ENDPROC
ee%-=1
IF ee%<0 f%=FALSE:e$="Zu viele Befehle. Maximal 576.":ENDPROC
dp%(bp%)=v%:bv(bp%)=k
bp%+=1
ENDPROC
DEF PROCfl(x,y,ar,bz%,fq%,fr%,fs%)
LOCAL i%,dj%
IF w%=32 THEN
FOR i%=0 TO 30
FOR dj%=0 TO 6
ab(i%,dj%)=ab(i%+1,dj%)
NEXT
NEXT
w%=31
ENDIF
ab(w%,0)=x
ab(w%,1)=y
ab(w%,2)=ar
ab(w%,3)=bz%
ab(w%,4)=fq%
ab(w%,5)=fr%
ab(w%,6)=fs%
w%+=1
ENDPROC
DEF PROCfk
IF w%=0 THEN
e$="Noch nichts zum Zurücknehmen."
ENDPROC
ENDIF
w%-=1
n=ab(w%,0)
o=ab(w%,1)
s=ab(w%,2)
ap%=ab(w%,3)
bc%=ab(w%,4)
ag%=ab(w%,5)
as%=ab(w%,6)
bw=n:bx=o
at%=FALSE:au%=FALSE
e$="Bild, Ort und Stift wiederhergestellt."
ENDPROC
DEF PROCea(an)
au%=FALSE
IF ap% AND ag%>=ew% THEN au%=TRUE:ENDPROC
PROCft(an)
IF ap% AND (n<>bw OR o<>bx) THEN
bt(ag%)=bw:bu(ag%)=bx
bi(ag%)=n:bj(ag%)=o
cd%(ag%)=bc%
IF q% cr%(ag%)=as%
ag%+=1
ENDIF
ENDPROC
DEF PROCft(an)
LOCAL t,r,ah,p
bw=n:bx=o
IF q% THEN
t=0:r=0
IF s<90 OR s>270 t=SGN(an)
IF s>90 AND s<270 t=-SGN(an)
IF s>0 AND s<180 r=SGN(an)
IF s>180 r=-SGN(an)
p=ABS(an)
IF t>0 p=FNbe(p,0,30-n)
IF t<0 p=FNbe(p,0,n-1)
IF r>0 p=FNbe(p,0,20-o)
IF r<0 p=FNbe(p,0,o-1)
n+=t*p:o+=r*p
at%=(p<ABS(an))
ENDPROC
ENDIF
t=an*COS(s*PI/180)
r=an*SIN(s*PI/180)
IF ABS(t)<0.000000001 THEN t=0
IF ABS(r)<0.000000001 THEN r=0
ah=1
IF t>0 THEN p=(1248-n)/t:IF p<ah THEN ah=p
IF t<0 THEN p=(32-n)/t:IF p<ah THEN ah=p
IF r>0 THEN p=(928-o)/r:IF p<ah THEN ah=p
IF r<0 THEN p=(224-o)/r:IF p<ah THEN ah=p
IF ah<0 THEN ah=0
n+=t*ah:o+=r*ah
at%=(ah<1)
ENDPROC
DEF PROCeb(fu)
s+=fu
s-=360*INT(s/360)
ENDPROC
DEF FNaz(d$)
LOCAL i%,dk%,dl%,cm%,ca%
IF LEN(d$)=0 OR LEN(d$)>12 THEN =FALSE
i%=1:dk%=0:dl%=0:ca%=TRUE
IF LEFT$(d$,1)="-" OR LEFT$(d$,1)="+" THEN i%=2
WHILE i%<=LEN(d$) AND ca%
cm%=ASC(MID$(d$,i%,1))
IF cm%=46 THEN
dl%+=1
IF dl%>1 ca%=FALSE
ELSE
IF cm%<48 OR cm%>57 ca%=FALSE
dk%+=1
ENDIF
i%+=1
ENDWHILE
=(dk%>0 AND ca%)
DEF FNae(d$)
IF NOT FNaz(d$) THEN =0
=VAL(d$)
DEF FNaf$(d$)
WHILE LEN(d$)>0 AND LEFT$(d$,1)=" "
d$=MID$(d$,2)
ENDWHILE
WHILE LEN(d$)>0 AND RIGHT$(d$,1)=" "
d$=LEFT$(d$,LEN(d$)-1)
ENDWHILE
=d$
DEF FNfi$(d$)
LOCAL i%,aa%,ei$
IF LEN(d$)=0 THEN =""
FOR i%=1 TO LEN(d$)
aa%=ASC(MID$(d$,i%,1))
IF aa%>=97 AND aa%<=122 aa%-=32
ei$+=CHR$(aa%)
NEXT
=ei$
DEF FNg$
LOCAL d$,al$,aa%,bf%,z%
d$=ct$:ct$="":z%=LEN(d$)
PROCej(d$,bf%,z%)
REPEAT
al$=GET$:aa%=ASC(al$)
IF aa%=139 AND LEN(d$)=0 d$=bl$:z%=LEN(d$)
IF aa%=138 THEN =""
IF aa%=136 AND z%>0 z%-=1
IF aa%=137 AND z%<LEN(d$) z%+=1
IF aa%=8 OR aa%=127 THEN
IF bf%>0 THEN
bf%-=1
ELSE
IF z%>0 d$=LEFT$(d$,z%-1)+MID$(d$,z%+1):z%-=1
ENDIF
ENDIF
IF aa%>=32 AND aa%<=126 THEN
IF LEN(d$)<121 THEN d$=LEFT$(d$,z%)+al$+MID$(d$,z%+1):z%+=1 ELSE bf%+=1
ENDIF
IF aa%<>13 AND aa%<>10 PROCej(d$,bf%,z%)
UNTIL aa%=13 OR aa%=10
=d$
DEF PROCej(d$,bf%,z%)
LOCAL cn$,dm%,am%
am%=FNbe(z%-36,0,120)
dm%=(LEN(d$)>120 OR bf%>0)
cn$=">"
IF am%>0 cn$="<"
IF dm% cn$="!"
COLOUR 1
PRINT TAB(0,30);SPC(39)
PRINT TAB(0,30);cn$;MID$(d$,am%+1,37);
COLOUR 130:COLOUR 0
PRINT TAB(1+z%-am%,30);MID$(d$+" ",z%+1,1);
COLOUR 128
IF dm% THEN
COLOUR 3
PRINT TAB(0,27);"Max. 120 Zeichen. Rücktaste löscht.    ";
ELSE
COLOUR 2
IF NOT f% COLOUR 3
PRINT TAB(0,27);SPC(39)
PRINT TAB(0,27);LEFT$(e$,39);
ENDIF
COLOUR 1
PRINT TAB(1+z%-am%,30);
ENDPROC
DEF PROCfv
LOCAL bg%,bq%,x%,y%,br$
COLOUR 2
PRINT TAB(0,0);"GRID   30 x 20    FREE andere Seite"
COLOUR 1
PRINT TAB(0,1);"F gehen  L/R 45/90   ? Weg  NEXT Ziel"
GCOL 0,2
RECTANGLE 144,272,992,672
GCOL 0,1
FOR bq%=1 TO 20
y%=272+32*bq%
IF bq%=1 OR bq% MOD 5=0 THEN
br$=STR$(bq%)
PRINT TAB(3-LEN(br$),23-bq%);br$
ENDIF
FOR bg%=1 TO 30
x%=144+32*bg%
PLOT 69,x%,y%
NEXT
NEXT
FOR bg%=1 TO 30
IF bg%=1 OR bg% MOD 5=0 THEN
br$=STR$(bg%)
PRINT TAB(5+bg%-LEN(br$),24);br$
ENDIF
NEXT
x%=144+av%*32:y%=272+aw%*32
GCOL 0,3
MOVE x%,y%+18:DRAW x%+18,y%:DRAW x%,y%-18:DRAW x%-18,y%:DRAW x%,y%+18
ENDPROC
DEF PROCfw(l%)
LOCAL x%,y%,t%,r%
x%=bt(l%):y%=bu(l%)
t%=SGN(bi(l%)-x%):r%=SGN(bj(l%)-y%)
WHILE x%<>bi(l%) OR y%<>bj(l%)
cs%(x%,y%)=cr%(l%)
dq%(x%,y%)=cd%(l%)
x%+=t%:y%+=r%
ENDWHILE
ENDPROC
DEF PROCfx
LOCAL x%,y%,dn%
VDU 5
FOR y%=1 TO 20
FOR x%=1 TO 30
dn%=cs%(x%,y%)
IF dn%>32 THEN
GCOL 0,dq%(x%,y%)
MOVE 128+x%*32,288+y%*32
PRINT CHR$(dn%);
ENDIF
NEXT
NEXT
VDU 4
ENDPROC
DEF PROCen
LOCAL l%,bz$
CLS
IF q% THEN
PROCfv
cs%()=0
ELSE
COLOUR 2
PRINT TAB(0,0);"TURTLE    GRID öffnet zweite Seite"
COLOUR 1
PRINT TAB(0,1);"Probiere REPEAT 4 [F 140; L 90]"
PRINT TAB(0,2);"SQUARE STAR SPIRAL   H Hilfe   Q Ende"
GCOL 0,1
RECTANGLE 32,224,1216,704
ENDIF
l%=0
WHILE l%<ag%
GCOL 0,cd%(l%)
IF q% THEN
IF cr%(l%)=0 THEN
MOVE 144+32*bt(l%),272+32*bu(l%)
DRAW 144+32*bi(l%),272+32*bj(l%)
ELSE
PROCfw(l%)
ENDIF
ELSE
MOVE bt(l%),bu(l%)
DRAW bi(l%),bj(l%)
ENDIF
l%+=1
ENDWHILE
IF q% PROCfx
PROCfy
COLOUR 1
IF q% THEN
COLOUR 3
PRINT TAB(0,25);"Bei (";n;",";o;") ";FNfg$;TAB(21,25);"Ziel (";av%;",";aw%;")"
COLOUR 1
ELSE
PRINT TAB(0,25);"X ";INT(n);"  Y ";INT(o);"  Winkel ";INT(s)
ENDIF
bz$="hoch"
IF ap% bz$="ab"
PRINT TAB(0,26);"Stift ";bz$;" Farbe ";bc%;" Striche ";ag%;"/512";
IF q% AND as%<>0 PRINT "  [";CHR$(as%);"]";
COLOUR 2
IF NOT f% COLOUR 3
PRINT TAB(0,27);LEFT$(e$,39)
COLOUR 1
IF bl$="" THEN PRINT TAB(0,28);"LIST zum Entwerfen eigener Figuren" ELSE PRINT TAB(0,28);LEFT$(bl$,39)
IF q% THEN
PRINT TAB(0,29);"PAINT X  LINE  Z zurück H Hilfe Q Ende"
ELSE
PRINT TAB(0,29);"Z zurück  C leeren  INK 1/2/3  HOME"
ENDIF
ENDPROC
DEF PROCfy
LOCAL co%,ar,x,y
GCOL 0,3
FOR co%=0 TO 3
ar=s
IF co%=1 THEN ar+=140
IF co%=2 THEN ar-=140
IF q% THEN
x=144+n*32+16*COS(ar*PI/180)
y=272+o*32+16*SIN(ar*PI/180)
ELSE
x=FNbe(n+16*COS(ar*PI/180),32,1248)
y=FNbe(o+16*SIN(ar*PI/180),224,928)
ENDIF
IF co%=0 THEN MOVE x,y ELSE DRAW x,y
NEXT
ENDPROC
DEF FNbe(k,ek,el)
IF k<ek THEN =ek
IF k>el THEN =el
=k
DEF FNfp$(m$)
LOCAL cb%,bs$,ae$
IF m$="PROCPENUP" THEN ="PENUP"
IF m$="PROCPENDOWN" THEN ="PENDOWN"
cb%=INSTR(m$,"(")
IF cb%<6 OR RIGHT$(m$,1)<>")" THEN =m$
bs$=MID$(m$,5,cb%-5)
ae$=FNaf$(MID$(m$,cb%+1,LEN(m$)-cb%-1))
IF bs$="CHANGEPAINT" AND LEN(ae$)=3 AND LEFT$(ae$,1)=CHR$(34) AND RIGHT$(ae$,1)=CHR$(34) ="PAINT "+ae$
IF bs$<>"FORWARD" AND bs$<>"LEFT" AND bs$<>"RIGHT" THEN =m$
=bs$+" "+ae$
DEF PROCbh
LOCAL al$
CLS
COLOUR 2
PRINT "TURTLE - eine kleine Zeichensprache"
COLOUR 1
PRINT
PRINT "F / FD / FORWARD Zahl vorwärts"
PRINT "B / BK / BACK Zahl rückwärts"
PRINT "L / LEFT Winkel nach links"
PRINT "R / RIGHT Winkel nach rechts"
PRINT "U / PENUP Stift hoch   D / PENDOWN ab"
PRINT "INK 1 weiß / 2 türkis / 3 goldgelb"
PRINT "HOME zum Start, ohne zu zeichnen"
PRINT "Z / UNDO nimmt einen Befehl zurück"
PRINT "CLEAR löscht nur die aktuelle Seite."
COLOUR 2
PRINT "GRID und FREE haben eigene Bilder."
COLOUR 1
PRINT "GRID startet bei (1,1) nach Norden."
PRINT "Mit F 3; R 90; F 5 kommst du zu (6,4)."
PRINT "Ganze Schritte. R 45 zeigt diagonal."
PRINT "? zeigt den Weg. NEXT ändert das Ziel."
PRINT "Teste PROCRIGHT(45):PROCFORWARD(3)"
PRINT "PAINT X stempelt. LINE zieht Linien."
PRINT "Oder PROCCHANGEPAINT(";CHR$(34);"X";CHR$(34);"). Hoch: Zeile"
COLOUR 2
PRINT "FREE startet in der Mitte nach Osten."
COLOUR 1
PRINT "  F 100; L 90; F 100"
PRINT "Einen Block 1- bis 36-mal wiederholen"
PRINT "  REPEAT 4 [F 140; L 90]"
PRINT "  REPEAT 5 [F 220; R 144]"
PRINT "Oder probiere SQUARE, STAR, SPIRAL."
PRINT "LIST erklärt eigene Figuren."
PRINT "Am ersten Rand hält die Figur an."
PRINT "512 Striche. Z bis zu 32 Befehle."
PRINT "Q Ende. Andere Taste zum Bild."
al$=GET$
fz%=(al$="q" OR al$="Q")
cc%=fz%:bh%=FALSE
ENDPROC
DEF PROCep
LOCAL h%,l%,al$
CLS:COLOUR 2
PRINT "TURTLE    Deine Figuren"
COLOUR 1
PRINT "TO BOX REPEAT 4 [F N; R 90]"
PRINT "DO BOX 3   zeichnet mit Größe N = 3."
PRINT "REPEAT 5 [DO BOX 2; F 3]"
PRINT "Figuren können andere aufrufen."
PRINT "In GRID geht auch diese Schleife"
PRINT "FOR I=1 TO 4:PROCFORWARD(I):NEXT"
PRINT "Teste F N*2 oder IF N=3 THEN F 2+3*2"
COLOUR 3
PRINT "EDIT BOX zum Bearbeiten. DROP BOX"
PRINT "zum Löschen. CLEAR behält Figuren."
l%=11
FOR h%=0 TO 7
COLOUR 2:PRINT TAB(0,l%);STR$(h%+1);" ";bb$(h%)
COLOUR 1:PRINT TAB(2,l%+1);LEFT$(ao$(h%),36);
IF LEN(ao$(h%))>36 PRINT ">";
l%+=2
NEXT
COLOUR 3
PRINT TAB(0,28);"Bis zum Ende bleiben bis zu 8 Figuren."
PRINT "Q Ende. Andere Taste zum Bild."
al$=GET$:cq%=FALSE
IF al$="q" OR al$="Q" cc%=TRUE
ENDPROC
