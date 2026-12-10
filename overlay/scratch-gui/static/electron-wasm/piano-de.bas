REM SPDX-License-Identifier: BSD-3-Clause
PROCmain
END
DEF PROCmain
LOCAL a$
MODE 1
OFF
COLOUR 0,245,240,222
COLOUR 1,26,32,45
COLOUR 2,35,135,130
COLOUR 3,215,95,40
COLOUR 128
COLOUR 1
PROCcu
IF Z%=&454C53 AND T%=3 u%=TRUE
PROCby(-1)
REPEAT
a$=INKEY$(1)
PROCcv(a$)
IF j% PROCcw(TIME)
PROCcx
IF k% PROCby(ab%)
UNTIL bz%
SOUND OFF
ON
ENDPROC
DEF PROCcx
IF ac% AND o%<0 SOUND 17,0,0,1
IF o%>=0 SOUND 17,-12,o%,FNcy
ENDPROC
DEF PROCcu
DIM p%(95),bm%(95)
DIM bn%(23),bo%(23),bp%(23)
u%=FALSE:bc%=FALSE:an%=1:ar%=1
h%=4:aj%=TRUE:q%=150
bz%=FALSE:k%=TRUE
as%=FALSE:at%=FALSE:ca%=FALSE
PROCcb
ENDPROC
DEF PROCcb
ag%=0:ad%=0:c%=0:d%=0
l%=-1:ax%=FALSE
ab%=-1:ak%=h%:ao%=FALSE
j%=FALSE:au%=0:ap%=-1
o%=-1:k%=TRUE:ac%=TRUE
bq%=FALSE
ENDPROC
DEF PROCcv(a$)
LOCAL b%,v%
k%=FALSE:o%=-1:ac%=FALSE
IF LEN(a$)<>1 ENDPROC
a$=FNcc$(a$):v%=ASC(a$)
IF a$="Q" bz%=TRUE:j%=FALSE:ac%=TRUE:ENDPROC
IF bc% bc%=FALSE:k%=TRUE:ENDPROC
IF a$="?" THEN
PROCz:bc%=TRUE
ENDPROC
ENDIF
IF v%=9 THEN
u%=NOT u%:k%=TRUE
IF u% AND h%<4 h%=4
ENDPROC
ENDIF
IF a$="[" OR v%=138 PROCh(-1)
IF a$="]" OR v%=139 PROCh(1)
IF a$="+" OR a$="=" PROCq(10)
IF a$="-" PROCq(-10)
IF a$="3" THEN
PROCz
at%=NOT at%
IF at% THEN PROCcd ELSE PROCaq(d%)
ENDPROC
ENDIF
IF at% THEN
IF a$="9" PROCcd:ENDPROC
IF v%=8 OR v%=127 PROCcz:ENDPROC
IF v%=13 THEN
IF j% THEN PROCz ELSE PROCbd
ENDPROC
ENDIF
IF ah%>w% ENDPROC
IF a$=" " PROCz:PROCce(-1):ENDPROC
IF u% THEN
b%=INSTR("ZSXCFVGBNJMK,L./:",a$)
IF b%>0 PROCbe(b%-4)
ELSE
b%=FNcf(a$)
IF b%>=0 PROCbe(b%)
ENDIF
ENDPROC
ENDIF
IF a$="5" PROCda:ENDPROC
IF a$="6" PROCl:ENDPROC
IF a$="7" THEN
IF j% THEN
PROCz
ELSE
PROCbd:ax%=j%
ENDIF
ENDPROC
ENDIF
IF a$="1" PROCaq(0):ENDPROC
IF a$="9" PROCaq(c%):ENDPROC
IF v%=136 PROCaq(d%-1):ENDPROC
IF v%=137 PROCaq(d%+1):ENDPROC
IF a$="R" as%=NOT as%:k%=TRUE:ENDPROC
IF a$="8" OR a$="4" OR a$="2" PROCan(8 DIV VAL(a$)):ENDPROC
IF v%=8 OR v%=127 PROCcg:ENDPROC
IF a$="0" OR (NOT u% AND a$="C") THEN
IF c%>0 PROCay
PROCcb
ENDPROC
ENDIF
IF a$=" " THEN
j%=FALSE:ap%=-1:ac%=TRUE
ab%=-1:ao%=TRUE:ar%=an%
PROCch(-1)
k%=TRUE
ENDPROC
ENDIF
IF u% THEN
IF a$="O" OR a$="P" aj%=(a$="P"):k%=TRUE:ENDPROC
b%=INSTR("ZSXCFVGBNJMK,L./:",a$)
IF b%>0 PROCbe(b%-4):ENDPROC
ELSE
IF a$="N" aj%=NOT aj%:k%=TRUE:ENDPROC
IF a$="Z" PROCcg:ENDPROC
b%=FNcf(a$)
IF b%>=0 PROCbe(b%):ENDPROC
ENDIF
IF a$="P" OR v%=13 THEN
IF j% THEN
PROCz
ELSE
PROCbd
ENDIF
k%=TRUE:ac%=TRUE
ENDIF
ENDPROC
DEF PROCbe(b%)
LOCAL g%
g%=h%
IF b%<0 b%+=12:g%-=1
IF b%>12 b%-=12:g%+=1
j%=FALSE:ap%=-1:ac%=TRUE
ao%=FALSE:ar%=an%
ab%=b%:ak%=g%
o%=FNav(b%,g%)
IF at% THEN PROCce(o%) ELSE PROCci(b%,g%)
k%=TRUE
ENDPROC
DEF PROCcd
PROCbd
ah%=m%:cj%=0:ck%=0
al$="Spiele die Melodie nach."
ENDPROC
DEF FNcl
LOCAL am%
am%=p%(ah%)
=FNav(am% MOD 16-1,am% DIV 16 MOD 16)
DEF PROCce(br%)
LOCAL bf%
bf%=FNcl
IF br%=bf% THEN
ah%+=1:al$="Richtig! Was kommt jetzt?"
ELSE
cj%+=1
IF br%<bf% THEN al$="Versuch es höher." ELSE al$="Versuch es tiefer."
IF br%=-1 al$="Spiele einen Ton."
IF bf%=-1 al$="Pause. Drücke die Leertaste."
ENDIF
ENDPROC
DEF PROCcz
IF ah%>w% ENDPROC
PROCz
PROCaz(ah%)
o%=FNcl:ck%+=1
al$="Achte auf "+FNcm$(ab%,ak%)
IF ao% al$="Pause. Drücke die Leertaste."
ENDPROC
DEF PROCh(bs%)
h%=h%+bs%
IF h%<3 h%=3
IF u% AND h%<4 h%=4
IF h%>7 h%=7
k%=TRUE
ENDPROC
DEF PROCq(bs%)
q%+=bs%
IF q%<40 q%=40
IF q%>240 q%=240
k%=TRUE
ENDPROC
DEF FNcn
=3000*ar%/q%
DEF FNcy
=-INT(-600*ar%/q%)
DEF PROCz
j%=FALSE:ax%=FALSE:ac%=TRUE
o%=-1:ap%=-1:k%=TRUE
PROCba(d%)
ENDPROC
DEF PROCba(f%)
LOCAL i%,am%
IF f%>=c% f%=c%-1
IF f%<0 f%=0
IF f%<ad% ad%=f%
IF f%>=ad%+24 ad%=f%-23
ag%=c%-ad%
IF ag%>24 ag%=24
IF ag%=0 ENDPROC
FOR i%=0 TO ag%-1
am%=p%(ad%+i%)
bn%(i%)=am% MOD 16-1
bo%(i%)=am% DIV 16 MOD 16
bp%(i%)=am% DIV 256
NEXT
ENDPROC
DEF PROCaz(f%)
LOCAL i%
PROCba(f%)
ap%=f%:i%=f%-ad%
ab%=bn%(i%):ak%=bo%(i%)
ao%=(ab%=-1):ar%=bp%(i%)
ENDPROC
DEF PROCaq(f%)
PROCz
IF f%<0 f%=0
IF f%>c% f%=c%
d%=f%
IF f%=c% THEN
ab%=-1:ao%=FALSE
PROCba(f%)
ENDPROC
ENDIF
PROCaz(f%)
o%=FNav(ab%,ak%)
ENDPROC
DEF PROCl
PROCz
IF l%>=0 l%=-1:ENDPROC
IF c%=0 ENDPROC
l%=d%
IF l%=c% l%-=1
ENDPROC
DEF PROCay
LOCAL i%
ca%=TRUE:co%=c%
cp%=d%:cq%=l%
IF c%=0 ENDPROC
FOR i%=0 TO c%-1
bm%(i%)=p%(i%)
NEXT
ENDPROC
DEF PROCda
LOCAL i%,aa%
IF NOT ca% ENDPROC
FOR i%=0 TO 95
aa%=bm%(i%):bm%(i%)=p%(i%):p%(i%)=aa%
NEXT
aa%=c%:c%=co%:co%=aa%
aa%=d%:d%=cp%:cp%=aa%
aa%=l%:l%=cq%:cq%=aa%
PROCaq(d%)
ENDPROC
DEF PROCan(bt%)
an%=bt%:k%=TRUE
IF d%=c% OR NOT aj% ENDPROC
IF p%(d%) DIV 256=bt% ENDPROC
PROCay
p%(d%)=p%(d%) MOD 256+256*bt%
PROCaq(d%)
ENDPROC
DEF PROCcg
LOCAL i%
PROCz
IF c%=0 ENDPROC
PROCay
IF d%=c% d%-=1
c%-=1:l%=-1
IF d%<c% THEN
FOR i%=d% TO c%-1
p%(i%)=p%(i%+1)
NEXT
ENDIF
ab%=-1:ao%=FALSE
IF d%<c% PROCaz(d%):ENDPROC
IF c%>0 THEN PROCaz(c%-1) ELSE PROCba(0)
ENDPROC
DEF PROCdo(b%)
IF b%<0 OR b%>12 ENDPROC
PROCch(b%)
ENDPROC
DEF PROCch(b%)
PROCci(b%,h%)
ENDPROC
DEF PROCci(b%,g%)
LOCAL i%
IF NOT aj% OR b%< -1 OR b%>12 ENDPROC
IF as% OR d%=c% THEN
IF c%=96 ENDPROC
PROCay
IF d%<c% THEN
FOR i%=c% TO d%+1 STEP -1
p%(i%)=p%(i%-1)
NEXT
ENDIF
c%+=1
ELSE
PROCay
ENDIF
p%(d%)=b%+1+16*g%+256*an%
ap%=d%:d%+=1:l%=-1
PROCba(d%)
ENDPROC
DEF PROCbu
LOCAL aa%
m%=d%:w%=c%-1
IF m%=c% m%=0
IF l%<0 ENDPROC
m%=l%
IF d%<c% w%=d%
IF w%<m% aa%=w%:w%=m%:m%=aa%
ENDPROC
DEF PROCbd
PROCbu
j%=(c%>0):ax%=FALSE
au%=m%:ap%=-1:o%=-1
bq%=FALSE:ac%=TRUE:k%=TRUE
ENDPROC
DEF PROCcw(bg%)
LOCAL ai
o%=-1:ac%=FALSE
IF NOT j% ENDPROC
IF NOT bq% THEN
db%=bg%:bh=0:bq%=TRUE
ENDIF
ai=FNdc(bg%,db%)
IF ai>=bh THEN
IF ai-bh>FNcn bh=ai
PROCdd
bh+=FNcn
ENDIF
ENDPROC
DEF PROCdd
o%=-1
IF NOT j% ENDPROC
IF au%>w% THEN
IF NOT ax% PROCz:ENDPROC
au%=m%
ENDIF
PROCaz(au%)
ac%=TRUE
o%=FNav(ab%,ak%)
au%+=1:k%=TRUE
ENDPROC
DEF FNdc(bg%,de%)
LOCAL ai
ai=bg%-de%
IF ai<0 ai+=4294967296
=ai
DEF FNcf(a$)
LOCAL bv%
IF LEN(a$)<>1 =-1
a$=FNcc$(a$)
bv%=INSTR("AWSEDFTGYHUJK",a$)
IF bv%=0 =-1
=bv%-1
DEF FNdp(e%)
=FNav(e%,4)
DEF FNav(e%,g%)
IF g%=8 AND e%=1 =249
IF e%<0 OR e%>12 OR g%<3 OR g%>7 =-1
=53+(g%-4)*48+4*e%
DEF FNdf$(e%)
IF e%<0 OR e%>12 =""
=MID$("C C#D D#E F F#G G#A A#H C ",e%*2+1,2)
DEF FNcm$(e%,g%)
LOCAL r$
r$=FNdf$(e%)
IF r$="" =""
IF RIGHT$(r$,1)=" " r$=LEFT$(r$,1)
IF e%=12 g%+=1
=r$+STR$(g%)
DEF FNdg(e%)
IF e%<0 OR e%>12 =-1
=VAL(MID$("0011233445567",e%+1,1))
DEF FNdh(e%)
IF e%<0 OR e%>12 =FALSE
=(e%=1 OR e%=3 OR e%=6 OR e%=8 OR e%=10)
DEF PROCby(b%)
LOCAL r$,n$
CLS
COLOUR 1
IF bc% PROCdi:ENDPROC
IF at% PROCdj:ENDPROC
IF u% THEN
PRINT TAB(0,0);"P I A N O     Electron     Tab Wechsel"
PRINT TAB(0,2);"Auf/ab Oktave  +/- Tempo  P an O aus"
PRINT TAB(0,3);"Enter Start/Stopp  Leer Pause  0 neu"
ELSE
PRINT TAB(0,0);"P I A N O     Studio       Tab Wechsel"
PRINT TAB(0,2);"Auf/ab Oktave  +/- Tempo  N Aufnahme"
PRINT TAB(0,3);"P Start/Stopp Leer Pause Z weg C neu"
ENDIF
PRINT TAB(0,4);"2/4/8 Dauer  Rücktaste löscht  ? Hilfe"
PRINT TAB(0,5);"1 Start 9 Ende  Links/rechts 5 zurück"
n$="AUS"
IF aj% n$="AN"
PRINT TAB(0,6);"C";h%;"  ";q%;" BPM  Aufn. ";n$;"  ";c%;"/96  1/";8 DIV an%
PROCdk
PROCdl
COLOUR 1
IF u% THEN
PROCbi("ZXCVBNM,./","S FG JKL :",b%)
r$="C ist der Grundton. Z und X darunter."
ELSE
PROCbi("ASDFGHJK","WE TYU  ",b%)
r$="A W S E D F T G Y H U J K zum Spielen"
ENDIF
IF b%>=0 r$="Ton "+FNcm$(b%,ak%)+"   Tonhöhe "+STR$(FNav(b%,ak%))
IF ao% r$="PAUSE   1/"+STR$(8 DIV ar%)
IF j% r$="Spiele "+STR$(au%)+"/"+STR$(c%)+"  "+STR$(q%)+" BPM  Enter stoppt"
PRINT TAB(0,30);r$
COLOUR 2
PRINT TAB(0,31);"6 Marke  7 Schleife  3 Hörtest  Q Ende";
ENDPROC
DEF PROCdj
COLOUR 2
PRINT TAB(0,0);"NACH GEHÖR    3 Noten    Q Ende"
COLOUR 1
IF u% THEN
PRINT TAB(0,2);"Electron    Tab Wechsel    Auf/ab C";h%
PROCbi("ZXCVBNM,./","S FG JKL :",-1)
ELSE
PRINT TAB(0,2);"Studio      Tab Wechsel    Auf/ab C";h%
PROCbi("ASDFGHJK","WE TYU  ",-1)
ENDIF
IF c%=0 THEN
PRINT TAB(2,9);"Mit 3 zurück zu den Noten."
PRINT TAB(2,11);"Nimm ein paar Töne auf, dann 3."
ENDPROC
ENDIF
PRINT TAB(0,4);"Enter Start/Stopp    +/- ";q%;" BPM"
PRINT TAB(0,5);"Rücktaste Tipp    9 Neustart"
COLOUR 2
PRINT TAB(2,8);"Richtig ";ah%-m%;"/";w%-m%+1
GCOL 0,2
RECTANGLE 64,696,1152,24
IF ah%>m% RECTANGLE FILL 64,696,1152*(ah%-m%) DIV (w%-m%+1),24
COLOUR 1
PRINT TAB(2,11);"Fehler ";cj%;"    Tipps ";ck%
COLOUR 3
IF j% THEN
PRINT TAB(2,14);"Hör zu..."
ELSE
IF ah%>w% THEN
PRINT TAB(2,14);"Geschafft! 9 zum Wiederholen."
ELSE
PRINT TAB(2,14);al$
ENDIF
ENDIF
COLOUR 1
PRINT TAB(2,17);"Töne und Pausen in deinem Tempo."
PRINT TAB(2,18);"Deine Aufnahme bleibt erhalten."
PRINT TAB(0,30);"Leer Pause    3 zurück zu den Noten"
ENDPROC
DEF PROCdk
LOCAL n$
COLOUR 2
n$="Neu"
IF d%<c% THEN
n$="Ändern"
IF as% n$="Einfügen"
n$=n$+" "+STR$(d%+1)
ENDIF
IF NOT aj% n$="Üben"
IF aj% AND c%=96 AND (d%=96 OR as%) n$="Voll"
IF j% THEN
n$="Abspiel"
IF ax% n$="Schleife"
ENDIF
PRINT TAB(0,7);n$;
IF ag%>0 PRINT "  ";ad%+1;"-";ad%+ag%;
IF l%>=0 THEN
PROCbu
PRINT "  * ";m%+1;"-";w%+1;"  6 aus"
ELSE
IF as% THEN PRINT "   R ersetzen" ELSE PRINT "   R einfügen"
ENDIF
ENDPROC
DEF PROCdl
LOCAL i%,cr%,x%,y%,f%
FOR cr%=0 TO 1
FOR i%=0 TO 4
GCOL 0,2
y%=680-cr%*200+i%*12
LINE 32,y%,1248,y%
NEXT
NEXT
IF ag%=0 THEN
COLOUR 2
PRINT TAB(3,12);"Leertaste setzt eine Pause."
PRINT TAB(3,18);"Enter spielt ab. Rücktaste löscht."
ENDPROC
ENDIF
PROCbu
FOR i%=0 TO ag%-1
f%=i%+ad%
x%=80+(i% MOD 12)*96:y%=668-(i% DIV 12)*200
bj%=bp%(i%)
IF l%>=0 AND f%>=m% AND f%<=w% GCOL 0,2:RECTANGLE FILL x%-46,y%-97,92,4
IF NOT j% AND f%=d% GCOL 0,3:RECTANGLE x%-47,y%-90,94,188
PROCcs(bn%(i%),bo%(i%),x%,y%,f%=ap%)
NEXT
ENDPROC
DEF PROCbi(bw$,dm$,b%)
LOCAL i%,x%,ae%,bk%,aw%,bl%,bx$
ae%=128:bk%=128:aw%=0
IF u% ae%=112:bk%=80:aw%=-3
FOR i%=1 TO LEN(bw$)
x%=bk%+(i%-1)*ae%
GCOL 0,1:RECTANGLE x%,100,ae%-4,264
VDU 5:MOVE x%+ae%/2-16,136
PRINT MID$(bw$,i%,1);
VDU 4
NEXT
bl%=-100
IF b%>=0 bl%=b%+(ak%-h%)*12
FOR i%=1 TO LEN(bw$)
x%=bk%+(i%-1)*ae%
IF aw%=bl% GCOL 0,3:CIRCLE FILL x%+ae%/2,178,18
aw%+=1
bx$=MID$(dm$,i%,1)
IF bx$<>" " THEN
GCOL 0,1:RECTANGLE FILL x%+ae%-38,228,72,136
GCOL 0,0
VDU 5:MOVE x%+ae%-16,286:PRINT bx$;:VDU 4
IF aw%=bl% GCOL 0,3:CIRCLE FILL x%+ae%-2,324,17
aw%+=1
ENDIF
NEXT
ENDPROC
DEF PROCdi
COLOUR 2
PRINT TAB(1,1);"EINE MELODIE, ZWEI TASTATUREN"
COLOUR 1
PRINT TAB(1,4);"Tab wechselt. Die Noten bleiben."
PRINT TAB(1,6);"Studio     A S D F G H J K"
PRINT TAB(1,7);"Electron   C V B N M , . /"
PRINT TAB(1,8);"Beide Reihen spielen C-Dur."
PRINT TAB(1,9);"Dunkle Tasten spielen erhöhte Töne."
PRINT TAB(1,10);"Auf/ab wechselt die Oktave."
PRINT TAB(1,11);"O oder N beendet die Aufnahme."
PRINT TAB(1,12);"P oder N nimmt auf. 3 übt das Gehör."
COLOUR 2
PRINT TAB(1,14);"BEARBEITEN   96 Plätze, 24 sichtbar"
COLOUR 1
PRINT TAB(1,16);"8 Achtel   4 Viertel   2 Halbe"
PRINT TAB(1,17);"Leer setzt eine gleich lange Pause."
PRINT TAB(1,18);"Links/rechts wählt. 1 Anfang, 9 Ende."
PRINT TAB(1,19);"Spiele zum Ersetzen. R fügt ein."
PRINT TAB(1,20);"2/4/8 ändert die Dauer der Auswahl."
PRINT TAB(1,21);"Rücktaste löscht. 5 zurück/vor."
PRINT TAB(1,22);"Enter spielt ab hier. 7 wiederholt."
PRINT TAB(1,23);"6 markiert den Start. Wähle das Ende."
PRINT TAB(1,24);"Teste 1 6 rechts rechts 7. Enter hält."
PRINT TAB(1,25);"6 hebt die Marke auf. 9 hängt an."
PRINT TAB(1,26);"Über H5 gilt die Oktavziffer."
COLOUR 2
PRINT TAB(1,28);"Jede Taste zurück    Q Ende"
ENDPROC
DEF FNdn(e%,g%)
LOCAL af%
af%=FNdg(e%)
IF e%=12 g%+=1:af%=0
IF g%>5 g%=5
=af%+(g%-4)*7
DEF PROCcs(b%,g%,x%,s%,ct%)
LOCAL y%,af%,bb%,t%,i%
IF b%< -1 OR b%>12 ENDPROC
bb%=1
IF ct% bb%=3
GCOL 0,bb%
IF ct% AND j% RECTANGLE x%-47,s%-90,94,188
IF b%=-1 THEN
CIRCLE FILL x%+10,s%+60,8
LINE x%+16,s%+60,x%-4,s%+12
LINE x%-4,s%+12,x%-12,s%+8
VDU 5:MOVE x%-24,s%-60:PRINT "-";8 DIV bj%;:VDU 4
ENDPROC
ENDIF
af%=FNdn(b%,g%):y%=s%+af%*6
GCOL 0,2
IF af%<=0 THEN
FOR i%=0 TO af% STEP -2
LINE x%-20,s%+6*i%,x%+20,s%+6*i%
NEXT
ENDIF
IF af%>=12 LINE x%-20,s%+72,x%+20,s%+72
IF bj%=4 THEN
GCOL 0,0:CIRCLE FILL x%,y%,9
GCOL 0,bb%:CIRCLE x%,y%,9
ELSE
GCOL 0,bb%:CIRCLE FILL x%,y%,9
ENDIF
t%=1
IF af%>=6 t%=-1
LINE x%+9*t%,y%,x%+9*t%,y%+38*t%
IF bj%=1 THEN
LINE x%+9*t%,y%+38*t%,x%+9*t%+14,y%+26*t%
LINE x%+9*t%+14,y%+26*t%,x%+9*t%+10,y%+16*t%
ENDIF
IF FNdh(b%) THEN
LINE x%-26,y%-12,x%-26,y%+12
LINE x%-36,y%-12,x%-36,y%+12
LINE x%-42,y%-4,x%-20,y%-4
LINE x%-42,y%+4,x%-20,y%+4
ENDIF
IF b%=12 g%+=1
VDU 5
MOVE x%-12,s%-60
PRINT STR$(g%);
VDU 4
ENDPROC
DEF PROCdq(b%)
bj%=1
PROCcs(b%,h%,608,668,TRUE)
ENDPROC
DEF FNcc$(a$)
IF LEN(a$)<>1 =a$
IF ASC(a$)>=97 AND ASC(a$)<=122 =CHR$(ASC(a$)-32)
=a$
