REM SPDX-License-Identifier: BSD-3-Clause
PROCmain
END
DEF PROCmain
LOCAL c$
MODE 1
PROCcr
PROCcs
ai%=(Z%=&454C53 AND T%>0)
REPEAT
PROCct
REPEAT
c$=INKEY$(10)
UNTIL c$<>""
PROCcu(c$)
UNTIL bp%
ON
ENDPROC
DEF PROCcu(c$)
LOCAL a%
IF LEN(c$)<>1 ENDPROC
IF ASC(c$)>=97 AND ASC(c$)<=122 c$=CHR$(ASC(c$)-32)
IF e%>0 THEN PROCcv(c$):ENDPROC
CASE c$ OF
WHEN "L":e%=1
WHEN "D":PROCbq
WHEN "Q":bp%=TRUE
WHEN "H":PROCaj
WHEN "T":ay%=NOT ay%
WHEN "B"
PROCag
ai%=NOT ai%
WHEN "X":PROCag
WHEN "U"
IF k%>0 THEN PROCag ELSE PROCcw
WHEN "R":PROCg(g%)
WHEN " ",CHR$(13)
IF k%=1 THEN
PROCbr(1-h%(0))
ELSE
IF k%=2 THEN
k%=3
ELSE
IF k%=3 THEN
a%=ak%
PROCag
PROCbs(a%)
ENDIF
ENDIF
ENDIF
WHEN "1",CHR$(136):PROCbr(0)
WHEN "2",CHR$(137):PROCbr(1)
OTHERWISE
a%=INSTR("0FCG",c$)-1
IF a%>=0 AND l%<2 THEN
IF ai% THEN PROCce(a%) ELSE PROCbs(a%)
ENDIF
ENDCASE
ENDPROC
DEF PROCag
k%=0:ak%=-1:bt%=-1
aj$="":bu%=0:bv%=-1:al$=""
ENDPROC
DEF PROCce(a%)
IF a%<0 OR a%>3 OR l%>=2 OR k%=3 ENDPROC
PROCag
IF h%(a%)<>h%(0) THEN
al$="That passenger is on the other bank."
ENDPROC
ENDIF
ak%=a%:k%=1:l%=1
bt%=FNau(FNs,a%)
ENDPROC
DEF PROCbr(p%)
IF k%<>1 ENDPROC
IF p%<0 OR p%>1 ENDPROC
IF p%=h%(0) THEN
al$="Already here. Pick the opposite bank."
ELSE
al$="":k%=2
ENDIF
ENDPROC
DEF PROCcr
OFF
COLOUR 0,13,28,40
COLOUR 1,47,124,112
COLOUR 2,245,185,83
COLOUR 3,242,238,215
COLOUR 3
ENDPROC
DEF PROCcs
PRIVATE cf%
IF NOT cf% THEN
DIM h%(3),am%(127),az%(127)
DIM bw%(15),ba%(15),av%(15),ae%(15)
DIM bb%(15)
DIM u%(7)
cf%=TRUE
ENDIF
ay%=FALSE:ai%=FALSE:bp%=FALSE:g%=0
PROCg(1)
ENDPROC
DEF PROCg(aa%)
IF aa%<1 OR aa%>6 ENDPROC
IF aa%=6 AND g%<>6 ENDPROC
g%=aa%:e%=0:bc%=0
IF aa%<>6 THEN
bd%=0:q%=15:v%=3:ab%=7
IF aa%=2 THEN v%=1:ab%=5
IF aa%=3 THEN v%=2:ab%=5
IF aa%=4 THEN q%=10:ab%=6
IF aa%=5 THEN q%=0:bd%=15
ENDIF
PROCs(bd%)
l%=1:an%=0:j%=0:cg%=FALSE
PROCag
ENDPROC
DEF FNcx
=FNcy(FNs)
DEF FNch
=(FNs=q%)
DEF FNs
=h%(0)+2*h%(1)+4*h%(2)+8*h%(3)
DEF PROCs(d%)
LOCAL b%
FOR b%=0 TO 3
h%(b%)=d% MOD 2
d%=d% DIV 2
NEXT
ENDPROC
DEF FNcy(d%)
=(FNbe(d%)=0)
DEF FNbe(d%)
=FNbk(d%,v%)
DEF FNbk(d%,ao%)
LOCAL f%
IF d% MOD 2=1 d%=15 EOR d%
f%=0
IF (d% AND 6)=6 f%+=1
IF (d% AND 12)=12 f%+=2
IF (d% AND 10)=10 f%+=4
=f% AND ao%
DEF FNau(d%,a%)
LOCAL ac%
IF d%<0 OR d%>15 OR a%<0 OR a%>3 THEN =-1
ac%=0
IF a%=1 ac%=2
IF a%=2 ac%=4
IF a%=3 ac%=8
IF ac%>0 THEN
IF (d% DIV ac%) MOD 2<>d% MOD 2 THEN =-1
ENDIF
=d% EOR 1 EOR ac%
DEF FNdl(d%,a%)
=FNci(d%,a%,v%)
DEF FNci(d%,a%,ao%)
LOCAL n%
n%=FNau(d%,a%)
IF n%<0 =-1
IF FNbk(n%,ao%)<>0 THEN =-1
=n%
DEF PROCbs(a%)
LOCAL b%
IF l%=2 OR l%=3 THEN ENDPROC
PROCag
l%=0
IF a%<0 OR a%>3 THEN ENDPROC
IF a%>0 THEN
IF h%(a%)<>h%(0) THEN ENDPROC
ENDIF
IF j%=128 THEN
FOR b%=1 TO 127
am%(b%-1)=am%(b%)
az%(b%-1)=az%(b%)
NEXT
j%=127
ENDIF
am%(j%)=FNs
az%(j%)=a%
j%+=1
h%(0)=1-h%(0)
IF a%>0 THEN h%(a%)=h%(0)
an%+=1:l%=1
IF NOT FNcx THEN l%=2
PROCap(2)
IF l%=2 PROCap(3)
IF FNch THEN
l%=3
IF NOT cg% THEN
cg%=TRUE
PROCap(0)
IF an%=ab% PROCap(1)
IF g%<=5 u%(7)=u%(7) OR (1 << (g%-1))
ENDIF
ENDIF
PROCbx
ENDPROC
DEF PROCcw
PROCag
IF j%=0 THEN al$="No crossings to undo yet.":ENDPROC
j%-=1
PROCs(am%(j%))
an%-=1:l%=1
al$="Crossing undone. Try another passenger."
ENDPROC
DEF PROCaj
PROCap(6):PROCbx
bv%=-1:bu%=0:al$=""
IF l%=2 THEN aj$="U undoes the unsafe crossing.":ENDPROC
IF FNch THEN
IF ab%=7 THEN aj$="Seven crossings is the shortest route." ELSE aj$="Fewest crossings: "+STR$(ab%)
ENDPROC
ENDIF
PROCbl(FNs)
bv%=av%(q%):bu%=ae%(q%)
aj$="Hint: "+FNaq$(bv%)+"; "+STR$(bu%)+" crossings left."
ENDPROC
DEF PROCbl(d%)
PROCcj(d%,v%)
ENDPROC
DEF PROCcj(d%,ao%)
LOCAL bm%,bf%,ar%,a%,n%,b%
FOR b%=0 TO 15
ba%(b%)=0:av%(b%)=-1:ae%(b%)=0:bb%(b%)=0
NEXT
bw%(0)=d%:ba%(d%)=1:bb%(d%)=1:bm%=0:bf%=1
WHILE bm%<bf%
ar%=bw%(bm%):bm%+=1
FOR a%=0 TO 3
n%=FNci(ar%,a%,ao%)
IF n%>=0 THEN
IF ba%(n%)=0 AND bf%<16 THEN
ba%(n%)=1:bw%(bf%)=n%:bf%+=1
ae%(n%)=ae%(ar%)+1
av%(n%)=av%(ar%)
IF ar%=d% av%(n%)=a%
ENDIF
IF ae%(n%)=ae%(ar%)+1 bb%(n%)+=bb%(ar%)
ENDIF
NEXT
ENDWHILE
ENDPROC
DEF FNaq$(a%)
IF a%=0 THEN ="0 alone"
IF a%=1 THEN ="F fox"
IF a%=2 THEN ="C chicken"
IF a%=3 THEN ="G grain"
="no safe move"
DEF FNcz$
LOCAL b%,bn%,w$
w$="Recent: "
bn%=j%-7
IF bn%<0 bn%=0
IF j%=0 THEN =w$+"your crossings appear here"
FOR b%=bn% TO j%-1
w$+=MID$("0FCG",az%(b%)+1,1)
IF am%(b%) MOD 2=0 THEN w$+="> " ELSE w$+="< "
NEXT
=w$
DEF FNda$
LOCAL as%
IF al$<>"" THEN =al$
IF k%=1 THEN ="1 Near / 2 Far / Space for opposite"
IF k%=2 THEN
as%=FNbe(bt%)
IF as%=0 THEN ="Safe. SPACE to cross, X to cancel."
IF g%=6 THEN ="Risk   "+FNaw$(as%)+" SPACE / X"
IF as% AND 1 THEN ="Risk: fox eats chicken! SPACE / X"
="Risk: chicken eats grain! SPACE / X"
ENDIF
IF k%=3 THEN ="Docked. SPACE to land, X to cancel."
IF l%=0 THEN ="Choose someone on the farmer's bank."
IF l%=2 THEN
as%=FNbe(FNs)
IF g%=6 THEN ="Unguarded   "+FNaw$(as%)+" U undoes."
IF as% AND 1 THEN ="Fox and chicken alone! U undoes."
="Chicken and grain alone! U undoes."
ENDIF
IF l%=3 THEN
IF an%=ab% THEN ="SAFE ACROSS! A shortest solution."
IF ab%<>7 THEN ="SAFE ACROSS! Try for "+STR$(ab%)+" crossings."
="SAFE ACROSS! Can you do it in seven?"
ENDIF
IF ai% THEN ="Board one passenger, or choose 0."
="Choose a passenger, or cross alone."
DEF FNo$(d%,p%)
LOCAL b%,w$
w$=""
FOR b%=0 TO 3
IF d% MOD 2=p% w$+=MID$("MFCG",b%+1,1)
d%=d% DIV 2
NEXT
IF w$="" w$="-"
=w$
DEF PROCay
LOCAL m%,t%,by$
m%=FNs:t%=m%:by$="Now"
IF k%>0 THEN
t%=bt%:by$="Plan"
ELSE
IF j%>0 m%=am%(j%-1)
ENDIF
PRINT TAB(0,2);"Before   ";FNo$(m%,0);TAB(18,2);"M=farmer";TAB(29,2);FNo$(m%,1)
PRINT TAB(0,3);by$;TAB(9,3);FNo$(t%,0);TAB(29,3);FNo$(t%,1)
ENDPROC
DEF PROCct
LOCAL b%,x%,y%,ck%,p%
CLS
IF e%>0 THEN PROCdb:ENDPROC
COLOUR 2:PRINT TAB(0,0);"RIVERGAME"
IF ai% THEN
PRINT TAB(11,0);"B Quick play"
ELSE
PRINT TAB(11,0);"B Guided boat"
ENDIF
PRINT TAB(30,0);"T Trace"
PRINT TAB(0,1);"L Lab";TAB(8,1);FNbz$(g%)
PRINT TAB(32,1);"D Build"
COLOUR 3
IF ay% THEN
PROCay
ELSE
IF g%=1 THEN
PRINT TAB(0,2);"Fox + chicken / chicken + grain need"
PRINT TAB(0,3);"the farmer nearby. Boat: one passenger."
ELSE
PRINT TAB(0,2);FNcl$
PRINT TAB(0,3);"Goal   ";FNo$(q%,0);TAB(17,3);"M=farmer";TAB(29,3);FNo$(q%,1)
ENDIF
ENDIF
PRINT TAB(3,5);"NEAR BANK":PRINT TAB(28,5);"FAR BANK"
GCOL 0,1
RECTANGLE FILL 48,256,416,560
RECTANGLE FILL 816,256,416,560
GCOL 0,2
MOVE 464,256:DRAW 464,816:MOVE 816,256:DRAW 816,816
GCOL 0,1
FOR ck%=0 TO 9
y%=288+ck%*48
MOVE 500,y%:DRAW 532,y%+8:DRAW 564,y%
MOVE 696,y%+24:DRAW 728,y%+32:DRAW 760,y%+24
NEXT
FOR b%=1 TO 3
IF b%<>ak% THEN
x%=256+h%(b%)*768:y%=732-(b%-1)*168
PROCcm(b%,x%,y%)
COLOUR 3
IF b%=1 THEN PRINT TAB(x% DIV 32-2,(1024-y%+64) DIV 32);"F FOX"
IF b%=2 THEN PRINT TAB(x% DIV 32-4,(1024-y%+64) DIV 32);"C CHICKEN"
IF b%=3 THEN PRINT TAB(x% DIV 32-3,(1024-y%+64) DIV 32);"G GRAIN"
ENDIF
NEXT
p%=h%(0)
IF k%=3 p%=1-p%
x%=548+p%*184
GCOL 0,2
IF k%>0 THEN
x%=544+p%*192
MOVE x%-144,328:MOVE x%-118,284:PLOT 85,x%+118,284
MOVE x%-144,328:MOVE x%+118,284:PLOT 85,x%+144,328
IF ak%>0 PROCcm(ak%,x%+54,382)
x%-=88
ELSE
MOVE x%-72,328:MOVE x%-44,288:PLOT 85,x%+44,288
MOVE x%-72,328:MOVE x%+44,288:PLOT 85,x%+72,328
ENDIF
GCOL 0,3
CIRCLE FILL x%,408,16
RECTANGLE FILL x%-8,344,16,48
MOVE x%-40,368:DRAW x%+40,368
MOVE x%,344:DRAW x%-24,324:MOVE x%,344:DRAW x%+24,324
GCOL 0,2
IF h%(0)=0 THEN
MOVE 568,796:DRAW 712,796:DRAW 688,820:MOVE 712,796:DRAW 688,772
ELSE
MOVE 712,796:DRAW 568,796:DRAW 592,820:MOVE 568,796:DRAW 592,772
ENDIF
COLOUR 2
CASE k% OF
WHEN 1:PRINT TAB(0,25);"1 BOARD   ";FNaq$(ak%);"   X cancel"
WHEN 2:PRINT TAB(0,25);"2 CHECK   ";FNaq$(ak%);"   Space sails"
WHEN 3:PRINT TAB(0,25);"3 ARRIVE  ";FNaq$(ak%);"   X cancel"
OTHERWISE:PRINT TAB(0,25);"Crossings ";an%;"   Undo ";j%;"   Goal ";ab%
ENDCASE
COLOUR 3
PRINT TAB(0,26);FNda$
IF aj$<>"" THEN COLOUR 2:PRINT TAB(0,27);aj$
COLOUR 3
IF k%=3 THEN
IF h%(0)=0 THEN PRINT TAB(0,28);"Near -> Far" ELSE PRINT TAB(0,28);"Far -> Near"
ELSE
PRINT TAB(0,28);"0 Alone  F Fox  C Chicken  G Grain"
ENDIF
PRINT TAB(0,29);"U Undo   H Hint   R Restart   Q Quit"
COLOUR 2:PRINT TAB(0,30);FNcz$
ENDPROC
DEF PROCcm(b%,x%,y%)
LOCAL p%,ad%
GCOL 0,2
IF b%=1 THEN
RECTANGLE FILL x%-44,y%-12,88,36
MOVE x%-52,y%:MOVE x%-100,y%+36:PLOT 85,x%-84,y%-12
MOVE x%+28,y%+20:MOVE x%+52,y%+60:PLOT 85,x%+68,y%+20
MOVE x%+44,y%+20:MOVE x%+84,y%:PLOT 85,x%+44,y%-12
RECTANGLE FILL x%-32,y%-36,12,28:RECTANGLE FILL x%+24,y%-36,12,28
GCOL 0,0:CIRCLE FILL x%+56,y%+20,4
ENDIF
IF b%=2 THEN
GCOL 0,3
CIRCLE FILL x%,y%,32:CIRCLE FILL x%+28,y%+32,20
MOVE x%-20,y%+8:MOVE x%-64,y%+32:PLOT 85,x%-36,y%-12
GCOL 0,2
MOVE x%+44,y%+36:MOVE x%+68,y%+28:PLOT 85,x%+44,y%+20
MOVE x%-12,y%-28:DRAW x%-12,y%-48:DRAW x%-24,y%-48
MOVE x%+12,y%-28:DRAW x%+12,y%-48:DRAW x%+24,y%-48
GCOL 0,0:CIRCLE FILL x%+32,y%+36,4
ENDIF
IF b%=3 THEN
FOR p%=-1 TO 1
ad%=p%*32
MOVE x%+ad%,y%-44:DRAW x%+ad%,y%+48
MOVE x%+ad%,y%+8:DRAW x%+ad%-20,y%+28
MOVE x%+ad%,y%+16:DRAW x%+ad%+20,y%+36
MOVE x%+ad%,y%+32:DRAW x%+ad%-16,y%+48
MOVE x%+ad%,y%+40:DRAW x%+ad%+16,y%+56
NEXT
GCOL 0,3:RECTANGLE FILL x%-48,y%-24,96,8
ENDIF
ENDPROC
DEF PROCap(cn%)
IF u%(cn%)<9999 u%(cn%)+=1
ENDPROC
DEF PROCbx
ENDPROC
DEF FNbz$(aa%)
CASE aa% OF
WHEN 1:="1 Everyone across"
WHEN 2:="2 Sealed grain"
WHEN 3:="3 Friendly fox"
WHEN 4:="4 Leave F + G far"
WHEN 5:="5 Everyone back"
WHEN 6:="My puzzle "+FNco$(bd%,q%,v%)
ENDCASE
=""
DEF FNcl$
IF g%=6 THEN
IF v%=0 ="No pairs need supervision."
="Guard pairs    "+FNaw$(v%)
ENDIF
IF g%=2 ="Only fox + chicken need supervision."
IF g%=3 ="Only chicken + grain need supervision."
="Guard fox + chicken, chicken + grain."
DEF FNdc$(f%)
CASE f% OF
WHEN 0:="Safe. Nobody here needs a guard."
WHEN 1:="The fox could catch the chicken."
WHEN 2:="The chicken could eat the grain."
WHEN 3:="Both pairs would be unguarded."
WHEN 4:="The fox might scatter the grain."
OTHERWISE:="Unguarded   "+FNaw$(f%)
ENDCASE
=""
DEF PROCcv(c$)
LOCAL a%,ca%
IF c$="Q" THEN bp%=TRUE:ENDPROC
IF e%=7 THEN PROCdd(c$):ENDPROC
IF c$="L" OR c$="X" THEN e%=0:ENDPROC
CASE e% OF
WHEN 1
IF c$="D" THEN PROCbq:ENDPROC
IF INSTR("12345",c$)>0 THEN PROCg(VAL(c$)):ENDPROC
IF c$="T" AND j%>0 e%=2:at%=j%-1
IF c$="C" AND l%<2 e%=3
WHEN 2
IF (c$=CHR$(136) OR c$="1") AND at%>0 at%-=1
IF (c$=CHR$(137) OR c$="2") AND at%+1<j% at%+=1
IF c$=" " e%=1
WHEN 3
a%=INSTR("0FCG",c$)-1
IF FNau(FNs,a%)>=0 THEN
bc%=a%:e%=4
ENDIF
WHEN 4
IF INSTR("0123",c$)>0 OR ((v% AND 4)<>0 AND INSTR("4567",c$)>0) THEN
ca%=VAL(c$)
de%=ca%
PROCap(5)
IF ca%=FNbe(FNau(FNs,bc%)) PROCap(4)
PROCbx
e%=5
ENDIF
WHEN 5
IF c$="C" e%=3
IF c$=" " OR c$=CHR$(13) THEN
e%=0
PROCag
IF ai% THEN PROCce(bc%) ELSE PROCbs(bc%)
ENDIF
WHEN 6:PROCdf(c$)
ENDCASE
ENDPROC
DEF PROCdb
LOCAL b%,m%,a%,t%,f%
IF e%=6 THEN PROCdg:ENDPROC
IF e%=7 THEN PROCdh:ENDPROC
COLOUR 2:PRINT TAB(1,1);"RIVER LAB";TAB(15,1);FNbz$(g%)
COLOUR 3:PRINT TAB(1,3);FNcl$
IF e%=1 THEN
COLOUR 2:PRINT TAB(1,5);"Start a new puzzle";TAB(30,5);"Solved"
FOR b%=1 TO 5
COLOUR 3:PRINT TAB(1,5+b%*2);FNbz$(b%)
IF u%(7) AND (1 << (b%-1)) THEN COLOUR 2:PRINT TAB(32,5+b%*2);"OK"
NEXT
COLOUR 2
PRINT TAB(1,16);"D  Design or load a puzzle"
IF j%>0 THEN PRINT TAB(1,18);"T  Replay each decision" ELSE PRINT TAB(1,18);"T  Replay after your first crossing"
IF l%<2 THEN PRINT TAB(1,20);"C  Predict a crossing" ELSE PRINT TAB(1,20);"Undo or restart to predict again."
COLOUR 3
PRINT TAB(1,23);"Wins ";u%(0);TAB(20,23);"Shortest ";u%(1)
PRINT TAB(1,24);"Crossings ";u%(2);TAB(20,24);"Unsafe ";u%(3)
PRINT TAB(1,25);"Correct ";u%(4);"/";u%(5);TAB(20,25);"Hints ";u%(6)
ELSE
m%=FNs:a%=bc%
IF e%=2 THEN
m%=am%(at%):a%=az%(at%)
PRINT TAB(1,5);"Replay crossing ";an%-j%+at%+1;"/";an%
ELSE
PRINT TAB(1,5);"Predict before you cross"
ENDIF
COLOUR 2
PRINT TAB(1,7);"M=farmer";TAB(14,7);"Near";TAB(28,7);"Far"
COLOUR 3
PRINT TAB(1,9);"Before";TAB(14,9);FNo$(m%,0);TAB(28,9);FNo$(m%,1)
IF e%=3 THEN
PRINT TAB(1,12);"Who goes with the farmer?"
FOR b%=0 TO 3
IF FNau(m%,b%)>=0 PRINT TAB(4,14+b%*2);FNaq$(b%)
NEXT
ELSE
t%=FNau(m%,a%):f%=FNbe(t%)
PRINT TAB(1,11);"On board    ";FNaq$(a%)
IF e%=4 THEN
PRINT TAB(1,14);"Which danger will you leave behind?"
PRINT TAB(4,17);"0  Safe"
PRINT TAB(4,19);"1  Fox + chicken"
PRINT TAB(4,21);"2  Chicken + grain"
IF v% AND 4 THEN
PRINT TAB(4,23);"4  Fox + grain"
PRINT TAB(4,25);"Add the numbers for several risks."
ELSE
PRINT TAB(4,23);"3  Both pairs"
ENDIF
ELSE
PROCdi(m%,t%,f%)
ENDIF
ENDIF
ENDIF
COLOUR 2:PRINT TAB(1,29);"L or X  Back to boat         Q Quit"
ENDPROC
DEF PROCdi(m%,t%,f%)
LOCAL cb%
PRINT TAB(1,13);"After";TAB(14,13);FNo$(t%,0);TAB(28,13);FNo$(t%,1)
COLOUR 2
IF e%=5 THEN
IF de%=f% THEN PRINT TAB(1,15);"Correct!" ELSE PRINT TAB(1,15);"Check again. Answer ";f%
ENDIF
PRINT TAB(1,17);"Left alone   ";FNo$(t%,m% MOD 2)
COLOUR 3
PRINT TAB(1,19);FNdc$(f%)
IF f%=0 THEN
PROCbl(m%):cb%=ae%(q%)
PROCbl(t%)
PRINT TAB(1,21);"Distance to goal ";cb%;" -> ";ae%(q%)
IF ae%(q%)<cb% THEN
PRINT TAB(1,23);"One step closer."
ELSE
PRINT TAB(1,23);"A safe detour. Try another passenger."
ENDIF
ELSE
IF g%=6 THEN
PROCbl(m%)
PRINT TAB(1,21);"Try   ";FNaq$(av%(q%))
ELSE
PRINT TAB(1,21);"Try taking the chicken away."
ENDIF
ENDIF
COLOUR 2
IF e%=2 THEN
PRINT TAB(1,26);"1/2 or arrows  Browse    Space  Lab"
ELSE
IF ai% THEN PRINT TAB(1,26);"Space  Board       C  Predict again" ELSE PRINT TAB(1,26);"Space  Cross       C  Predict again"
ENDIF
ENDPROC
DEF FNco$(dj%,dk%,ao%)
=RIGHT$("0"+STR$(dj%),2)+RIGHT$("0"+STR$(dk%),2)+STR$(ao%)
DEF FNaw$(ac%)
LOCAL bg$
bg$=""
IF ac% AND 1 bg$+="F+C "
IF ac% AND 2 bg$+="C+G "
IF ac% AND 4 bg$+="F+G "
=bg$
DEF PROCbq
af%=bd%:z%=q%:ah%=v%
ax%=FALSE:e%=6
PROCcc
ENDPROC
DEF PROCcc
LOCAL f%
bh%=0:cp%=0:bi$=""
f%=FNbk(af%,ah%)
IF f%<>0 THEN bi$="Unsafe start   "+FNaw$(f%):ENDPROC
f%=FNbk(z%,ah%)
IF f%<>0 THEN bi$="Unsafe goal   "+FNaw$(f%):ENDPROC
IF z%=af% THEN bi$="Start and goal are identical.":ENDPROC
PROCcj(af%,ah%)
IF ba%(z%)=0 THEN bi$="No route. Try removing a rule.":ENDPROC
bh%=ae%(z%):cp%=bb%(z%)
ENDPROC
DEF PROCdf(c$)
LOCAL cd%
CASE c$ OF
WHEN "T",CHR$(138),CHR$(139):ax%=NOT ax%:ENDPROC
WHEN "M","F","C","G"
cd%=1 << (INSTR("MFCG",c$)-1)
IF ax% THEN z%=z% EOR cd% ELSE af%=af% EOR cd%
WHEN "1","2","4":ah%=ah% EOR VAL(c$)
WHEN "R":PROCbq:ENDPROC
WHEN "K":r$="":e%=7:ENDPROC
WHEN CHR$(13)," "
IF bh%>0 THEN
bd%=af%:q%=z%:v%=ah%
ab%=bh%:g%=6
PROCg(6)
ENDIF
ENDPROC
OTHERWISE:ENDPROC
ENDCASE
PROCcc
ENDPROC
DEF PROCdd(c$)
CASE c$ OF
WHEN "X","L":e%=6
WHEN CHR$(8),CHR$(127)
IF LEN(r$)>0 r$=LEFT$(r$,LEN(r$)-1)
WHEN CHR$(13)," "
IF FNcq(r$) THEN
af%=VAL(LEFT$(r$,2)):z%=VAL(MID$(r$,3,2))
ah%=VAL(RIGHT$(r$,1))
ax%=FALSE:e%=6
PROCcc
ENDIF
OTHERWISE
IF LEN(r$)<5 AND INSTR("0123456789",c$)>0 r$+=c$
ENDCASE
ENDPROC
DEF FNcq(bj$)
LOCAL i%
IF LEN(bj$)<>5 =FALSE
FOR i%=1 TO 5
IF INSTR("0123456789",MID$(bj$,i%,1))=0 =FALSE
NEXT
=VAL(LEFT$(bj$,2))<16 AND VAL(MID$(bj$,3,2))<16 AND VAL(RIGHT$(bj$,1))<8
DEF PROCdg
LOCAL i%,bo$
COLOUR 2:PRINT TAB(1,1);"PUZZLE MAKER";TAB(23,1);"Code ";FNco$(af%,z%,ah%)
COLOUR 3:PRINT TAB(1,3);"T  Pick row. Letters switch banks."
PRINT TAB(1,4);"M  Farmer   F  Fox   C  Hen   G  Grain"
COLOUR 2:PRINT TAB(13,6);"Near";TAB(26,6);"Far"
IF NOT ax% THEN PRINT TAB(1,8);">" ELSE COLOUR 3
PRINT TAB(3,8);"Start";TAB(13,8);FNo$(af%,0);TAB(26,8);FNo$(af%,1)
COLOUR 3
IF ax% THEN COLOUR 2:PRINT TAB(1,10);">"
PRINT TAB(3,10);"Goal";TAB(13,10);FNo$(z%,0);TAB(26,10);FNo$(z%,1)
COLOUR 2:PRINT TAB(1,12);"1 2 4  Which pairs need the farmer?"
FOR i%=1 TO 3
COLOUR 3
IF i%=1 bo$="Fox + chicken"
IF i%=2 bo$="Chicken + grain"
IF i%=3 bo$="Fox + grain"
PRINT TAB(3,13+i%);1 << (i%-1);"   ";bo$
IF ah% AND (1 << (i%-1)) THEN COLOUR 2:PRINT TAB(27,13+i%);"[X]" ELSE PRINT TAB(27,13+i%);"[ ]"
NEXT
COLOUR 2
IF bh%>0 THEN
PRINT TAB(1,19);"Fewest crossings: ";bh%
PRINT TAB(1,20);"Shortest routes   ";cp%
PRINT TAB(1,23);"Enter  Play and replace this journey"
ELSE
PRINT TAB(1,19);bi$
PRINT TAB(1,23);"Change a bank or a rule to play."
ENDIF
COLOUR 3
PRINT TAB(1,25);"K  Load a code    R  Reset design"
PRINT TAB(1,27);"Share the five digits with a friend."
PRINT TAB(1,29);"X  Cancel changes              Q Quit"
ENDPROC
DEF PROCdh
COLOUR 2:PRINT TAB(1,1);"LOAD A PUZZLE"
COLOUR 3:PRINT TAB(1,5);"Type all five digits, including 0."
PRINT TAB(1,7);"Start 00-15    Goal 00-15   Rules 0-7"
PRINT TAB(1,9);"1 F+C   2 C+G   4 F+G   Add to mix."
COLOUR 2:PRINT TAB(1,12);"Try 00155. Who has to go first?"
PRINT TAB(1,14);"Try 00157. Can you fix this one?"
COLOUR 3:PRINT TAB(1,18);"> ";r$;STRING$(5-LEN(r$),"_")
IF LEN(r$)=5 THEN
COLOUR 2
IF FNcq(r$) THEN PRINT TAB(1,20);"Enter  Inspect this design" ELSE PRINT TAB(1,20);"Check the number ranges above."
ENDIF
COLOUR 3:PRINT TAB(1,25);"Backspace  Delete the last digit"
PRINT TAB(1,29);"X  Back to design              Q Quit"
ENDPROC
