REM SPDX-License-Identifier: BSD-3-Clause
PROCmain
END
DEF PROCmain
LOCAL a$,at%,cn%,dj%,dk%
MODE 1
OFF
COLOUR 0,12,16,30
COLOUR 1,50,175,95
COLOUR 2,245,80,80
COLOUR 3,240,240,225
PROCej
PROCbp
n%=TRUE
PROCco
at%=TIME
REPEAT
a$=INKEY$(1)
IF a$<>"" THEN
dj%=n%:dk%=l%
PROCek(a$)
IF dj%<>n% OR dk%<>l% OR a$="r" OR a$="R" at%=TIME
PROCco
ENDIF
cn%=TIME
IF NOT g% AND NOT n% AND cn%-at%>=FNel THEN
PROCcp
PROCco
IF cb% SOUND 1,-9,140,1
IF g% SOUND 1,-12,32,8
at%=cn%
ENDIF
UNTIL dl%
ON
COLOUR 3
CLS
PRINT "Kurier geparkt. Danke für die Fahrt!"
ENDPROC
DEF PROCej
DIM aj%(16,3),an%(3),cc%(3),dm%(3)
DIM bb%(16,3),cd%(16)
DIM bc%(18,12),e%(3),f%(3),ad%(3),ae%(3)
DIM m%(9,10),au%(7,3),dn%(139),do%(139)
DIM av%(20,14),bh%(20,14),cq%(246),cr%(246)
e%()=1,0,-1,0
f%()=0,1,0,-1
dl%=FALSE:l%=5:bq%=0
z%=FALSE:dp%=0:aa%=0:br%=FALSE
ENDPROC
DEF PROCbp
ar%=FALSE:bi%=0:bs%=0
bj%=0:bt%=(aa%<>0)
af%=1
g%=FALSE
cb%=FALSE:n%=FALSE
PROCcs
ENDPROC
DEF PROCcs
LOCAL x%,y%
bd%=0
bk%=0:ab%=0:aw%=0:av%()=0
ad%()=0,6,12,18:ae%()=0,4,8,12
IF af% MOD 3=2 ad%()=0,4,14,18:ae%()=0,5,8,12
IF af% MOD 3=0 ad%()=0,7,11,18:ae%()=0,3,9,12
FOR y%=0 TO 12
FOR x%=0 TO 18
bc%(x%,y%)=0
IF FNax(x%,y%) THEN
bc%(x%,y%)=1:av%(x%+1,y%+1)=TRUE
bd%+=1
ENDIF
NEXT
NEXT
b%=0:c%=0:s%=0:ag%=0
j%=18:k%=12:ed%=2
IF z% j%=17
ak%=0:al%=0:ah%=0:bl%=0:be%=FALSE
bc%(0,0)=0
bd%-=1
ao%=0
ENDPROC
DEF FNax(x%,y%)
IF x%<0 OR x%>18 OR y%<0 OR y%>12 THEN =FALSE
IF z% THEN
IF (x%=9 AND ABS(y%-6)>=2) OR (y%=6 AND ABS(x%-9)>=5) THEN =TRUE
IF FNct(x%,y%,0) OR FNct(x%,y%,2) OR FNct(x%,y%,4) THEN =TRUE
=FALSE
ENDIF
=FNad(x%) OR FNae(y%)
DEF FNct(x%,y%,ay%)
IF x%<ay% OR x%>18-ay% OR y%<ay% OR y%>12-ay% THEN =FALSE
=(x%=ay% OR x%=18-ay% OR y%=ay% OR y%=12-ay%)
DEF FNad(x%)
=(x%=0 OR x%=ad%(1) OR x%=ad%(2) OR x%=18)
DEF FNae(y%)
=(y%=0 OR y%=ae%(1) OR y%=ae%(2) OR y%=12)
DEF FNel
LOCAL p%
p%=30-l%*2-af%
IF p%<7 p%=7
=p%
DEF PROCbm(bn%)
l%=bn%
IF l%<1 l%=1
IF l%>9 l%=9
ENDPROC
DEF PROCek(a$)
LOCAL dq%
IF LEN(a$)=0 ENDPROC
IF a$="q" OR a$="Q" THEN dl%=TRUE:ENDPROC
IF ar% THEN PROCem(a$):ENDPROC
IF NOT br% AND NOT g% AND (a$="l" OR a$="L") THEN
ar%=TRUE:n%=TRUE:bu%=0:ac%=FNap:t%=16
IF ac%=0 ac%=1
ENDPROC
ENDIF
IF a$="h" OR a$="H" OR a$="?" THEN
br%=NOT br%:n%=TRUE
ENDPROC
ENDIF
IF br% ENDPROC
IF a$="u" OR a$="U" THEN PROCen:ENDPROC
IF a$="n" OR a$="N" THEN PROCdr(FALSE):ENDPROC
IF a$="j" OR a$="J" THEN PROCdr(TRUE):ENDPROC
IF (n% OR g%) AND (a$="V" OR a$="v") THEN
aa%=(aa%+1) MOD 4
PROCbp:n%=TRUE
ENDPROC
ENDIF
IF (n% OR g%) AND (a$="T" OR a$="t") THEN
z%=NOT z%
dq%=bq%:bq%=dp%:dp%=dq%
PROCbp:n%=TRUE
ENDIF
IF a$="r" OR a$="R" PROCbp
IF a$="p" OR a$="P" OR a$=" " n%=NOT n%
IF a$>="1" AND a$<="9" PROCbm(VAL(a$))
IF a$="+" OR a$="=" PROCbm(l%+1)
IF a$="-" PROCbm(l%-1)
IF a$="b" OR a$="B" PROCbm(5)
PROCds(a$)
ENDPROC
DEF PROCds(a$)
LOCAL az%
IF LEN(a$)=0 ENDPROC
az%=ASC(a$)
IF z% THEN
IF a$="i" OR a$="I" OR a$="x" OR a$="X" OR az%=137 al%=1
IF a$="o" OR a$="O" OR a$="z" OR a$="Z" OR az%=136 al%=-1
IF a$="k" OR a$="K" OR az%=138 al%=0
ENDPROC
ENDIF
IF a$="K" OR a$="k" ag%=s%
IF a$="d" OR a$="D" OR a$="x" OR a$="X" OR az%=137 ag%=0
IF a$="w" OR a$="W" OR a$=":" OR az%=139 ag%=1
IF a$="a" OR a$="A" OR a$="z" OR a$="Z" OR az%=136 ag%=2
IF a$="s" OR a$="S" OR a$="/" OR az%=138 ag%=3
ENDPROC
DEF FNdt
LOCAL ce%,bo%
IF l%>=7 AND ao%>0 AND FNad(b%) AND FNae(c%) THEN
ce%=(s%+1) MOD 4:bo%=(s%+3) MOD 4
IF ag%=bo% AND FNax(b%+e%(bo%),c%+f%(bo%)) THEN =bo%
IF FNax(b%+e%(ce%),c%+f%(ce%)) THEN =ce%
=bo%
ENDIF
IF FNax(b%+e%(ag%),c%+f%(ag%)) THEN =ag%
=s%
DEF FNcu(x%,y%,ak%)
LOCAL bf%
bf%=ak%*2
IF y%=bf% AND x%<18-bf% THEN =0
IF x%=18-bf% AND y%<12-bf% THEN =1
IF y%=12-bf% AND x%>bf% THEN =2
=3
DEF FNcf
LOCAL as%
IF ah%>0 THEN =bl%
as%=ak%+al%
IF l%<=4 as%+=al%
IF as%<0 as%=0
IF as%>2 as%=2
=as%
DEF PROCeo
IF ah%=0 THEN
s%=FNcu(b%,c%,ak%)
IF NOT be% AND (b%=9 OR c%=6) THEN
bl%=FNcf
ah%=2*ABS(bl%-ak%)
IF ah%>0 s%=(s%+4+al%) MOD 4
al%=0
ENDIF
ENDIF
be%=FALSE
b%+=e%(s%):c%+=f%(s%)
IF ah%>0 THEN
ah%-=1
IF ah%=0 ak%=bl%:be%=TRUE
ENDIF
IF ah%=0 s%=FNcu(b%,c%,ak%)
ENDPROC
DEF PROCbv(o%)
m%(o%,0)=b%:m%(o%,1)=c%:m%(o%,2)=s%
m%(o%,3)=ag%:m%(o%,4)=ak%:m%(o%,5)=al%
m%(o%,6)=ah%:m%(o%,7)=bl%:m%(o%,8)=be%
m%(o%,9)=ao%:m%(o%,10)=l%
ENDPROC
DEF PROCbw(o%)
b%=m%(o%,0):c%=m%(o%,1):s%=m%(o%,2)
ag%=m%(o%,3):ak%=m%(o%,4):al%=m%(o%,5)
ah%=m%(o%,6):bl%=m%(o%,7):be%=m%(o%,8)
ao%=m%(o%,9):l%=m%(o%,10)
ENDPROC
DEF FNcg
IF z% THEN =(ah%=0 AND NOT be% AND (b%=9 OR c%=6))
=FNad(b%) AND FNae(c%)
DEF PROCep
LOCAL at%
at%=(ab%+7) MOD 8
IF bk%>0 AND m%(at%,0)=b% AND m%(at%,1)=c% ENDPROC
PROCbv(ab%)
au%(ab%,0)=j%:au%(ab%,1)=k%
au%(ab%,2)=ed%:au%(ab%,3)=aw%
ab%=(ab%+1) MOD 8
IF bk%<8 bk%+=1
ENDPROC
DEF PROCen
IF bk%=0 ENDPROC
bk%-=1:ab%=(ab%+7) MOD 8
PROCbw(ab%)
j%=au%(ab%,0):k%=au%(ab%,1):ed%=au%(ab%,2)
WHILE aw%>au%(ab%,3)
aw%-=1
bc%(dn%(aw%),do%(aw%))=1
bj%-=1:bd%+=1
ENDWHILE
g%=FALSE:n%=TRUE:cb%=FALSE:bt%=TRUE
ENDPROC
DEF PROCdr(eq%)
LOCAL ox%,oy%,bx%,cv%
IF g% ENDPROC
bx%=af%:cv%=0:n%=FALSE
REPEAT
ox%=b%:oy%=c%:PROCcp:cv%+=1
UNTIL NOT eq% OR g% OR af%<>bx% OR FNcg OR (b%=ox% AND c%=oy%) OR cv%>=19
n%=TRUE
ENDPROC
DEF PROCcw
LOCAL q%,r%
IF z% THEN
PROCeo
ELSE
s%=FNdt
IF l%>=7 AND ao%>0 AND FNad(b%) AND FNae(c%) ag%=s%
q%=b%+e%(s%):r%=c%+f%(s%)
IF FNax(q%,r%) THEN
b%=q%:c%=r%
ENDIF
ENDIF
ao%+=1
ENDPROC
DEF PROCcx
LOCAL du%,dv%,dw%,dz%,ch%
du%=b%:dv%=c%:dw%=j%:dz%=k%
IF (aa%<>1 OR bi%) AND b%=j% AND c%=k% THEN
g%=TRUE
ENDPROC
ENDIF
PROCcw
ch%=(ao% MOD 2=0)
IF af%>=4 ch%=(ao% MOD 3<>1)
IF af%>=8 ch%=TRUE
IF aa%<>1 OR bi% THEN
IF ch% PROCbg
IF b%=j% AND c%=k% g%=TRUE
IF b%=dw% AND c%=dz% AND j%=du% AND k%=dv% g%=TRUE
ENDIF
ENDPROC
DEF PROCer
LOCAL rx%,ry%,rd%
PROCbv(9)
rx%=j%:ry%=k%:rd%=ed%
PROCcx
es%=g%:g%=FALSE
cy%=j%:cz%=k%:j%=rx%:k%=ry%:ed%=rd%
PROCbw(9)
ENDPROC
DEF PROCcp
IF g% OR n% ENDPROC
cb%=FALSE
IF ao%=0 OR FNcg PROCep
PROCcx
IF g% ENDPROC
IF bc%(b%,c%) THEN
dn%(aw%)=b%:do%(aw%)=c%:aw%+=1
bc%(b%,c%)=0
bd%-=1
bj%+=1
cb%=TRUE
ENDIF
IF bd%=0 THEN
bj%+=1
af%+=1
PROCcs
ENDIF
IF NOT bt% AND bj%>bq% bq%=bj%
ENDPROC
DEF FNap
IF bi%>0 THEN =bi%
IF bs%>0 THEN =bs%
IF aa%=1 THEN =0
IF aa%>1 THEN =aa%
IF af%>=4 THEN =3
IF af%>=2 THEN =2
=1
DEF PROCet(u%,v%)
LOCAL by%,bz%,x%,y%,d%,q%,r%
bh%()=999
by%=0:bz%=1
cq%(0)=u%:cr%(0)=v%:bh%(u%+1,v%+1)=0
WHILE by%<bz%
x%=cq%(by%):y%=cr%(by%):by%+=1
FOR d%=0 TO 3
q%=x%+e%(d%):r%=y%+f%(d%)
IF av%(q%+1,r%+1) AND bh%(q%+1,r%+1)=999 AND (q%<>j% OR r%<>k%) THEN
bh%(q%+1,r%+1)=1+bh%(x%+1,y%+1)
cq%(bz%)=q%:cr%(bz%)=r%:bz%+=1
ENDIF
NEXT
ENDWHILE
ENDPROC
DEF PROCas(ap%)
LOCAL i%
ea%=b%:eb%=c%
IF ap%=3 AND ABS(j%-b%)+ABS(k%-c%)>2 THEN
PROCbv(8)
FOR i%=1 TO 6:PROCcw:NEXT
IF b%<>j% OR c%<>k% ea%=b%:eb%=c%
PROCbw(8)
ENDIF
PROCet(ea%,eb%)
ENDPROC
DEF PROCbg
LOCAL ec%,d%,q%,r%,bn%,da%,ba%,db%,ap%
ap%=FNap
IF ap%=0 ENDPROC
db%=0:ba%=-1
FOR d%=0 TO 3
IF av%(j%+1+e%(d%),k%+1+f%(d%)) AND d%<>(ed%+2) MOD 4 THEN
db%+=1:ba%=d%
ENDIF
NEXT
IF db%>1 THEN
IF ap%>=2 PROCas(ap%)
da%=10000
FOR ec%=0 TO 3
d%=(ec%+ao%) MOD 4
q%=j%+e%(d%):r%=k%+f%(d%)
IF av%(q%+1,r%+1) AND d%<>(ed%+2) MOD 4 THEN
bn%=ABS(b%-q%)+ABS(c%-r%)
IF ap%>=2 bn%=bh%(q%+1,r%+1)
IF bn%<da% THEN
da%=bn%:ba%=d%
ENDIF
ENDIF
NEXT
ENDIF
IF ba%<0 ba%=(ed%+2) MOD 4
q%=j%+e%(ba%):r%=k%+f%(ba%)
IF FNax(q%,r%) THEN
j%=q%:k%=r%:ed%=ba%
ENDIF
ENDPROC
DEF PROCeu
LOCAL x%,y%,gx%,gy%,i%,w%,h%
FOR i%=0 TO 3
RECTANGLE 188+ad%(i%)*48,168,40,616
RECTANGLE 188,168+ae%(i%)*48,904,40
NEXT
FOR y%=0 TO 2
FOR x%=0 TO 2
gx%=248+ad%(x%)*48:gy%=228+ae%(y%)*48
w%=(ad%(x%+1)-ad%(x%))*48-80
h%=(ae%(y%+1)-ae%(y%))*48-80
RECTANGLE gx%,gy%,w%,h%
LINE gx%,gy%,gx%+w%,gy%+h%
NEXT
NEXT
ENDPROC
DEF PROCz
LOCAL i%,x%,y%,w%,h%,am%,d%,u%,v%,q%,r%
FOR i%=0 TO 2
x%=208+i%*96:y%=188+i%*96:w%=864-i%*192:h%=576-i%*192
RECTANGLE x%-19,y%-19,w%+38,h%+38
RECTANGLE x%+19,y%+19,w%-38,h%-38
NEXT
FOR am%=0 TO 3
u%=640+e%(am%)*432:v%=476+f%(am%)*288
FOR i%=0 TO 1
q%=u%-e%(am%)*96:r%=v%-f%(am%)*96
GCOL 0,0
IF am% MOD 2=0 THEN
RECTANGLE FILL (q%+u%) DIV 2-40,v%-18,80,36
ELSE
RECTANGLE FILL u%-18,(r%+v%) DIV 2-40,36,80
ENDIF
GCOL 0,1
FOR d%=-1 TO 1 STEP 2
x%=18*f%(am%)*d%:y%=18*e%(am%)*d%
LINE u%+x%-20*e%(am%),v%+y%-20*f%(am%),q%+x%+20*e%(am%),r%+y%+20*f%(am%)
NEXT
u%=q%:v%=r%
NEXT
NEXT
u%=b%:v%=c%
IF ah%=0 THEN
IF be% u%+=e%(s%):v%+=f%(s%)
WHILE u%<>9 AND v%<>6
d%=FNcu(u%,v%,ak%)
u%+=e%(d%):v%+=f%(d%)
ENDWHILE
ENDIF
d%=FNcf*2
IF u%=9 THEN
IF v%<6 THEN v%=d% ELSE v%=12-d%
ELSE
IF u%<9 THEN u%=d% ELSE u%=18-d%
ENDIF
GCOL 0,3
CIRCLE 208+u%*48,188+v%*48,15
ENDPROC
DEF PROCev
LOCAL x%,y%,d%,ai%,ee%,ox%,oy%
PROCbv(8)
WHILE NOT FNcg
PROCcw
ENDWHILE
x%=208+b%*48:y%=188+c%*48
ai%=FNdt:ee%=(l%>=7 AND ao%>0)
dc%=NOT FNax(b%+e%(ai%),c%+f%(ai%))
FOR d%=0 TO 3
IF FNax(b%+e%(d%),c%+f%(d%)) AND (NOT ee% OR d% MOD 2<>s% MOD 2) THEN
GCOL 0,1
IF d%=ai% OR dc% GCOL 0,3
ox%=x%+e%(d%)*34:oy%=y%+f%(d%)*34
LINE ox%,oy%,ox%-e%(d%)*10+f%(d%)*9,oy%-f%(d%)*10+e%(d%)*9
LINE ox%,oy%,ox%-e%(d%)*10-f%(d%)*9,oy%-f%(d%)*10-e%(d%)*9
IF d%=ai% LINE ox%,oy%,ox%-e%(d%)*14,oy%-f%(d%)*14
ENDIF
NEXT
IF dc% THEN
GCOL 0,2
LINE x%+e%(ai%)*25+f%(ai%)*14,y%+f%(ai%)*25+e%(ai%)*14,x%+e%(ai%)*25-f%(ai%)*14,y%+f%(ai%)*25-e%(ai%)*14
ENDIF
PROCbw(8)
ENDPROC
DEF PROCar
LOCAL aq%,i%,rx%,ry%,rd%,ef%,ci%,dd%,eg%,eh%
rx%=j%:ry%=k%:rd%=ed%:ef%=g%
PROCbv(9)
ca%=0
FOR aq%=1 TO 3
bi%=aq%:cc%(aq%)=99:dd%=0
an%(aq%)=0
FOR i%=0 TO 16
eg%=j%:eh%=k%
IF i%<>0 AND NOT g% PROCcx
IF eg%<>j% OR eh%<>k% dd%+=1
IF g% AND an%(aq%)=0 an%(aq%)=i%
ci%=ABS(b%-j%)+ABS(c%-k%)
IF g% ci%=0
IF ci%<cc%(aq%) cc%(aq%)=ci%
bb%(i%,aq%)=j%+19*k%
IF aq%=ac% THEN
cd%(i%)=(NOT g% AND FNcg)
IF i%>0 THEN
IF b%=aj%(i%-1,0) AND c%=aj%(i%-1,1) cd%(i%)=FALSE
ENDIF
aj%(i%,0)=b%:aj%(i%,1)=c%
aj%(i%,2)=j%:aj%(i%,3)=k%
ENDIF
NEXT
dm%(aq%)=dd%
j%=rx%:k%=ry%:ed%=rd%:g%=ef%
PROCbw(9)
NEXT
bi%=0
FOR i%=1 TO 16
IF bb%(i%,1)<>bb%(i%,2) OR bb%(i%,1)<>bb%(i%,3) THEN
ca%=i%
ENDPROC
ENDIF
NEXT
ENDPROC
DEF PROCew
LOCAL i%,de%
FOR i%=1 TO 17
de%=(t%+i%) MOD 17
IF cd%(de%) THEN
t%=de%
ENDPROC
ENDIF
NEXT
ENDPROC
DEF PROCbs
LOCAL df%,bx%,cj%
PROCar
cj%=t%
IF an%(ac%)>0 AND cj%>=an%(ac%) cj%=an%(ac%)-1
ar%=FALSE:bt%=TRUE:bs%=ac%
aa%=ac%
IF aa%=1 aa%=0
bx%=af%:df%=0:n%=FALSE
WHILE df%<cj% AND af%=bx% AND NOT g%
PROCcp
df%+=1
ENDWHILE
n%=TRUE
ENDPROC
DEF PROCem(a$)
IF a$="l" OR a$="L" OR a$=" " OR a$=CHR$(9) THEN
ar%=FALSE
ENDPROC
ENDIF
IF a$="e" OR a$="E" THEN PROCbs:ENDPROC
IF a$="v" OR a$="V" ac%=ac% MOD 3+1
IF a$="0" t%=0
IF a$="r" OR a$="R" t%=16
IF t%>0 AND (a$="b" OR a$="B") t%-=1
IF t%<16 AND (a$="n" OR a$="N") t%+=1
IF a$="j" OR a$="J" THEN PROCar:PROCew:ENDPROC
IF a$="f" OR a$="F" THEN
PROCar
IF ca%>0 t%=ca%
ENDPROC
ENDIF
IF a$>="1" AND a$<="9" bu%=VAL(a$)
IF a$=CHR$(13) AND bu%>0 THEN
aa%=0
PROCbp
af%=bu%:PROCcs
bt%=TRUE:n%=TRUE
ENDPROC
ENDIF
IF a$="+" OR a$="=" PROCbm(l%+1)
IF a$="-" PROCbm(l%-1)
PROCds(a$)
ENDPROC
DEF PROCez
LOCAL i%,d%,x%,y%,ck$,cl$,dg%,dh%,cm%
PROCar
CLS
COLOUR 1
PRINT TAB(1,0);"VERKEHRSLABOR  16 Schritte  V Wechsel"
COLOUR 3
IF z% THEN
cl$="I / O / K"
PRINT TAB(1,1);cl$;"    ";ak%+1;" -> ";FNcf+1;
ELSE
cl$=MID$("RECHTSOBEN  LINKS UNTEN ",ag%*6+1,6)
PRINT TAB(1,1);"WASD / K    ";cl$;
ENDIF
PRINT TAB(23,1);"+/- Tempo ";l%
dg%=ABS(aj%(t%,0)-aj%(t%,2))+ABS(aj%(t%,1)-aj%(t%,3))
dh%=(an%(ac%)>0 AND t%>=an%(ac%))
IF dh% dg%=0
PRINT TAB(1,2);"Zug ";STR$(t%);"/16";TAB(13,2);"Abst. ";STR$(dg%);
IF dh% THEN
COLOUR 2
PRINT TAB(23,2);"Unfall bei ";STR$(an%(ac%))
ELSE
IF cd%(t%) THEN PRINT TAB(23,2);"Wahlpunkt"
ENDIF
GCOL 0,1
FOR y%=0 TO 12
FOR x%=0 TO 18
IF av%(x%+1,y%+1) THEN
IF av%(x%+2,y%+1) LINE 235+45*x%,418+40*y%,280+45*x%,418+40*y%
IF av%(x%+1,y%+2) LINE 235+45*x%,418+40*y%,235+45*x%,458+40*y%
ENDIF
NEXT
NEXT
GCOL 0,2
FOR i%=1 TO 3
cm%=bb%(t%,i%)
IF cm%<>bb%(t%,ac%) THEN
RECTANGLE 223+(cm% MOD 19)*45,406+(cm% DIV 19)*40,24,24
ENDIF
NEXT
FOR d%=0 TO 2 STEP 2
GCOL 0,3-d% DIV 2
FOR i%=0 TO t%
x%=235+aj%(i%,d%)*45:y%=418+aj%(i%,d%+1)*40
IF i%=0 THEN
CIRCLE x%,y%,14
ELSE
DRAW x%,y%
CIRCLE FILL x%,y%,5
ENDIF
MOVE x%,y%
NEXT
RECTANGLE FILL x%-9,y%-9,18,18
NEXT
COLOUR 1
PRINT TAB(1,20);"GEGNER      ZÜGE     ABST.  UNFALL"
FOR i%=1 TO 3
COLOUR 3
IF i%=ac% THEN COLOUR 2:PRINT TAB(0,20+i%);">";
CASE i% OF
WHEN 1:ck$="FOLGEN"
WHEN 2:ck$="JAGD"
WHEN 3:ck$="ABFANGEN"
ENDCASE
PRINT TAB(1,20+i%);ck$;TAB(13,20+i%);dm%(i%);TAB(22,20+i%);cc%(i%);TAB(29,20+i%);
IF an%(i%) THEN PRINT STR$(an%(i%)) ELSE PRINT "-"
NEXT
COLOUR 3
PRINT TAB(1,24);"16 Züge mit kleinstem Abstand"
PRINT TAB(1,25);"B/N zurück/vor    0 Start    R Ende"
PRINT TAB(1,26);"J nächste Wahl";
IF ca%>0 THEN
PRINT TAB(17,26);"F Trennung bei ";STR$(ca%)
ELSE
PRINT TAB(17,26);"Keine Trennung"
ENDIF
PRINT TAB(1,27);"Kästchen zeigen andere Gegner"
COLOUR 1
IF bu%=0 THEN
PRINT TAB(1,28);"1-9 neue Trainingsrunde wählen"
ELSE
PRINT TAB(1,28);"Enter startet Training in Runde ";bu%
ENDIF
COLOUR 3
PRINT TAB(1,29);"E üben bis hier, vor Unfall stoppen"
PRINT TAB(1,30);"L zurück zur Pause          Q Ende"
ENDPROC
DEF PROCfa
CLS
COLOUR 1
PRINT TAB(2,1);"KURIER AUF TOUR    /    FAHRSCHULE"
COLOUR 3
PRINT TAB(2,3);"Du fährst in Weiß. Meide Rot."
PRINT TAB(2,4);"Sammle alle Punkte, dann gibt es"
PRINT TAB(2,5);"+1 und die nächste, schnellere Runde."
COLOUR 1
PRINT TAB(2,7);"TEST    N Schritt   J bis zur Wahl"
COLOUR 3
IF z% THEN
PRINT TAB(2,9);"An der Brücke geht es mit I rein"
PRINT TAB(2,10);"und mit O raus. K hebt den Plan auf."
PRINT TAB(2,11);"Erste Brücke: Drücke I, dann 4."
PRINT TAB(2,12);"Wo ist der weiße Kreis? Und bei 5?"
PRINT TAB(2,13);"N legt die Spur fest. Plane auf"
PRINT TAB(2,14);"der Brücke den nächsten Wechsel."
ELSE
PRINT TAB(2,9);"WASD oder Pfeile zum Lenken."
PRINT TAB(2,10);"K geradeaus. Weiß zeigt dein Ziel."
PRINT TAB(2,11);"Roter Strich? Wähle eine Richtung."
PRINT TAB(2,12);"Drücke J und dann 7 am ersten Halt."
PRINT TAB(2,13);"Wohin geht es? Bremse mit B und"
PRINT TAB(2,14);"achte auf den weißen Pfeil."
ENDIF
COLOUR 1
PRINT TAB(2,16);"TURNIER   Achte auf Rot"
COLOUR 3
PRINT TAB(2,18);"1 folgt dir. 2 sucht kurze Wege."
PRINT TAB(2,19);"4 denkt 6 Züge voraus. Täusche an!"
PRINT TAB(2,20);"8 zieht bei jedem Schritt mit."
COLOUR 1
PRINT TAB(2,22);"TRAINING   Keine neuen Rekorde"
COLOUR 3
PRINT TAB(2,24);"U bis zu acht Kreuzungen zurück,"
PRINT TAB(2,25);"auch nach dem Unfall. V wechselt:"
PRINT TAB(2,26);"Solo, Jagd, Abfangen, Turnier."
PRINT TAB(2,27);"T Strecke. L Gegner vergleichen."
COLOUR 1
PRINT TAB(2,29);"H zurück zur Pause     Q Ende"
ENDPROC
DEF PROCco
LOCAL x%,y%,i%,dir$,bg$
IF ar% THEN PROCez:ENDPROC
IF br% THEN PROCfa:ENDPROC
CLS
GCOL 0,1
IF z% THEN PROCz ELSE PROCeu
GCOL 0,3
FOR y%=0 TO 12
FOR x%=0 TO 18
IF bc%(x%,y%) CIRCLE FILL 208+x%*48,188+y%*48,4
NEXT
NEXT
IF NOT z% AND NOT g% PROCev
IF n% AND NOT g% AND aa%<>1 THEN
PROCer
GCOL 0,2
IF j%<>cy% OR k%<>cz% RECTANGLE 194+cy%*48,174+cz%*48,28,28
ENDIF
PROCei(b%,c%,s%,3)
IF aa%<>1 PROCei(j%,k%,ed%,2)
FOR i%=1 TO 9
GCOL 0,1
IF i%>l% THEN
RECTANGLE 1144,228+i%*40,48,20
ELSE
RECTANGLE FILL 1144,228+i%*40,48,20
ENDIF
NEXT
COLOUR 1
PRINT TAB(1,0);"KURIER AUF TOUR  L Labor H Hilfe Q aus"
COLOUR 3
PRINT TAB(1,1);"PUNKTE ";bj%;"  REKORD ";bq%;"  RUNDE ";af%
CASE FNap OF
WHEN 0:bg$="SOLO"
WHEN 1:bg$="FOLGEN"
WHEN 2:bg$="JAGD"
WHEN 3:bg$="ABFANGEN"
ENDCASE
IF bt% THEN PRINT TAB(1,2);"Training " ELSE PRINT TAB(1,2);"Turnier  "
IF aa%<>1 COLOUR 2
PRINT TAB(10,2);bg$;
COLOUR 3
PRINT TAB(21,2);"Schritte ";ao%
IF z% THEN
PRINT TAB(2,4);"REST ";bd%;"  TEMPO ";l%;"  RING ";ak%+1;" -> ";FNcf+1
COLOUR 1
IF ah%>0 THEN
PRINT TAB(2,5);"Fest ";ah%;"  Dann ";
IF al%=0 PRINT "BLEIBEN"
IF al%=1 PRINT "REIN"
IF al%=-1 PRINT "RAUS"
ELSE
IF l%<=4 THEN PRINT TAB(2,5);"Bis zu 2 Spuren. Mit 5 nur eine." ELSE PRINT TAB(2,5);"Lenkt selbst. Tempo 1-4 bis 2 Spuren."
ENDIF
ELSE
dir$=MID$("RECHTSOBEN  LINKS UNTEN ",ag%*6+1,6)
PRINT TAB(2,4);"REST ";bd%;"  TEMPO ";l%;"/9  ZIEL ";dir$
IF dc% AND NOT g% THEN
COLOUR 2:PRINT TAB(2,5);"Stopp! Wähle einen weißen Pfeil."
ELSE
IF l%>=7 THEN
COLOUR 2:PRINT TAB(2,5);"ACHTUNG! Abbiegen! B bremst auf 5."
ELSE
COLOUR 1:PRINT TAB(2,5);"Bei 7-9 immer abbiegen. B bremst."
ENDIF
ENDIF
ENDIF
COLOUR 3
IF z% THEN
PRINT TAB(1,27);"Brücke: I rein  O raus  K bleiben"
ELSE
PRINT TAB(1,27);"WASD/Pfeile oder ZX:/ zum Abbiegen"
ENDIF
PRINT TAB(1,28);"1-9 / +/- Tempo  N Schritt  J weiter"
IF n% OR g% THEN
IF z% THEN PRINT TAB(1,29);"T neu auf der Straße" ELSE PRINT TAB(1,29);"T neu auf drei Ringen"
PRINT TAB(30,29);"V Gegner"
ELSE
IF z% THEN PRINT TAB(1,29);"Der weiße Kreis zeigt dein Ziel." ELSE PRINT TAB(1,29);"Weißer Pfeil = Ziel  K geradeaus"
ENDIF
PRINT TAB(1,30);"U zurück (";bk%;")  R neu  H Hilfe"
IF n% AND NOT g% AND aa%<>1 THEN
COLOUR 2
IF es% THEN
PRINT TAB(1,3);"Gleich kracht es! Lenke oder U."
ELSE
IF j%=cy% AND k%=cz% THEN PRINT TAB(1,3);"Nächster Zug: Rot wartet" ELSE PRINT TAB(1,3);"Nächster Zug: Rot zum Quadrat"
ENDIF
COLOUR 3
ENDIF
IF g% THEN
COLOUR 2
PRINT TAB(1,6);"KRACH! U zurück zur Wahl oder R neu"
ELSE
IF n% THEN
PRINT TAB(1,6);"PAUSE    P oder Leer zum Fahren"
ELSE
PRINT TAB(1,6);"P/Leer Pause   1 je Punkt + 1/Runde"
ENDIF
ENDIF
ENDPROC
DEF PROCei(x%,y%,di%,fb%)
LOCAL gx%,gy%
gx%=208+x%*48:gy%=188+y%*48
GCOL 0,fb%
IF di% MOD 2=0 THEN
RECTANGLE FILL gx%-21,gy%-13,42,26
GCOL 0,0
RECTANGLE FILL gx%+e%(di%)*8-3,gy%-10,6,20
ELSE
RECTANGLE FILL gx%-13,gy%-21,26,42
GCOL 0,0
RECTANGLE FILL gx%-10,gy%+f%(di%)*8-3,20,6
ENDIF
ENDPROC
