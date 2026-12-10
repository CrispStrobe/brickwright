REM SPDX-License-Identifier: BSD-3-Clause
PROCmain
END
DEF PROCmain
LOCAL b$,g%,n%,af%,w%
MODE 1
COLOUR 0,14,18,31
COLOUR 1,235,239,244
COLOUR 2,80,215,180
COLOUR 3,255,184,76
COLOUR 128:COLOUR 1
g%=FNac(1,1,2000):n%=FNac(29,2,2000)
w%=TRUE:af%=FALSE
REPEAT
bb%=FALSE
g%=FNap(1,g%,0,w%)
IF g%<0 ENDPROC
IF NOT bl% THEN
IF n%<g% n%=g%
n%=FNap(2,n%,g%,FALSE)
IF n%<0 ENDPROC
ENDIF
w%=FALSE
OFF
PROCbc(g%,n%)
IF bb% THEN
IF NOT FNbd THEN ON:ENDPROC
aq%=TRUE
ENDIF
REPEAT
PROCbe
REPEAT
b$=INKEY$(10)
UNTIL b$<>""
IF b$="j" OR b$="J" THEN
c%=FNap(3,c%,g%,FALSE)
IF c%<0 ENDPROC
OFF
ELSE
IF b$="H" OR b$="h" THEN
IF NOT FNbd THEN ON:ENDPROC
ELSE
PROCbm(b$)
ENDIF
ENDIF
af%=(b$="Q" OR b$="q")
UNTIL af% OR b$="r" OR b$="R"
ON
UNTIL af%
ENDPROC
DEF FNap(ar%,bf%,g%,w%)
LOCAL l$,ag%,z%,ah$,ai$,as%
ai$="1 / Startdatum"
IF ar%=2 ai$="2 / Stichtag"
IF ar%=3 ai$="Zu einem Datum springen"
ah$=""
REPEAT
CLS
COLOUR 2
PRINT TAB(1,1);"BIORHYTHMS    /    WELLEN UND ZEIT"
COLOUR 1
PRINT TAB(1,4);"Drei Sinuskurven starten bei null."
PRINT TAB(1,5);"Wann treffen sie wieder auf null?"
PRINT TAB(1,7);"Eine Matheaufgabe. Diese Kurven sagen"
PRINT TAB(1,8);"weder Gesundheit noch Zukunft voraus."
COLOUR 2
PRINT TAB(1,11);ai$
COLOUR 1
IF ar%>1 PRINT TAB(1,13);"Start  ";FNp$(g%)
PRINT TAB(1,15);"TT/MM/JJJJ oder acht Ziffern tippen."
PRINT TAB(1,16);"Du kannst Tag, Monat und Jahr auch"
PRINT TAB(1,17);"einzeln eingeben. Jahre 0001 bis 9999."
IF w% THEN
PRINT TAB(1,19);"Enter zeigt den Schalttag im Beispiel"
PRINT TAB(1,20);"01/01/2000 bis 29/02/2000"
ELSE
PRINT TAB(1,19);"Enter behält ";FNp$(bf%)
ENDIF
COLOUR 3
PRINT TAB(1,26);ah$
COLOUR 1
PRINT TAB(1,30);"Q und Enter beenden"
PRINT TAB(1,23);
ON
l$=FNcontrollerLine$("> ")
bl%=(w% AND l$="")
IF l$="q" OR l$="Q" THEN =-1
IF l$="" THEN =bf%
as%=(LEN(l$)<=2 AND FNat(l$))
IF as% THEN
l$=FNbn$(l$)
IF l$="" THEN =-1
ENDIF
ag%=FNbo(l$)
ah$="Ungültiges Datum. Nutze TT/MM/JJJJ."
IF ag% THEN
z%=FNac(bg%,bh%,bi%)
IF z%<g% ag%=FALSE:ah$="Wähle ein Datum ab dem Starttag."
ENDIF
UNTIL ag%
IF as% bb%=TRUE
=z%
DEF FNat(f$)
LOCAL i%
IF LEN(f$)=0 THEN =FALSE
FOR i%=1 TO LEN(f$)
IF INSTR("0123456789",MID$(f$,i%,1))=0 THEN =FALSE
NEXT
=TRUE
DEF FNbn$(h$)
LOCAL a$,d$
IF VAL(h$)<1 OR VAL(h$)>31 THEN ="invalid"
PRINT TAB(1,24);
PRINT "Monat 1-12   ";:a$=FNcontrollerLine$("")
IF a$="Q" OR a$="q" THEN =""
IF LEN(a$)>2 OR NOT FNat(a$) THEN ="invalid"
IF VAL(a$)<1 OR VAL(a$)>12 THEN ="invalid"
PRINT TAB(1,25);
PRINT "Jahr 1-9999  ";:d$=FNcontrollerLine$("")
IF d$="Q" OR d$="q" THEN =""
IF LEN(d$)>4 OR NOT FNat(d$) THEN ="invalid"
=RIGHT$("0"+h$,2)+"/"+RIGHT$("0"+a$,2)+"/"+RIGHT$("000"+d$,4)
DEF FNbo(f$)
IF LEN(f$)=8 f$=LEFT$(f$,2)+"/"+MID$(f$,3,2)+"/"+RIGHT$(f$,4)
=FNbp(f$)
DEF FNbp(f$)
LOCAL i%,au%
IF LEN(f$)<>10 THEN =0
IF MID$(f$,3,1)<>"/" OR MID$(f$,6,1)<>"/" THEN =0
FOR i%=1 TO 10
IF i%<>3 AND i%<>6 THEN
au%=ASC(MID$(f$,i%,1))
IF au%<48 OR au%>57 THEN =0
ENDIF
NEXT
bg%=VAL(LEFT$(f$,2))
bh%=VAL(MID$(f$,4,2))
bi%=VAL(RIGHT$(f$,4))
=FNbj(bg%,bh%,bi%)
DEF FNbq(d%)
=(d% MOD 4=0) AND ((d% MOD 100<>0) OR (d% MOD 400=0))
DEF FNaj(a%,d%)
IF a%<1 OR a%>12 THEN =0
IF a%=2 THEN =28-FNbq(d%)
IF a%=4 OR a%=6 OR a%=9 OR a%=11 THEN =30
=31
DEF FNbj(h%,a%,d%)
IF d%<1 OR d%>9999 THEN =0
IF a%<1 OR a%>12 THEN =0
IF h%<1 OR h%>FNaj(a%,d%) THEN =0
=-1
DEF FNac(h%,a%,d%)
LOCAL ad%,av%,m%
IF NOT FNbj(h%,a%,d%) THEN =-1
ad%=d%-1
av%=365*ad%+ad% DIV 4-ad% DIV 100+ad% DIV 400+h%-1
m%=1
WHILE m%<a%
av%+=FNaj(m%,d%)
m%+=1
ENDWHILE
=av%
DEF FNaw(j%,e%)
IF e%<1 THEN =0
=SIN(2*PI*(j% MOD e%)/e%)
DEF FNp$(r%)
LOCAL s%,ak%,al%,a%,h%,am%
IF r%<0 OR r%>3652058 THEN =""
s%=1:ak%=10000
WHILE s%+1<ak%
al%=(s%+ak%) DIV 2
IF FNac(1,1,al%)<=r% s%=al% ELSE ak%=al%
ENDWHILE
h%=r%-FNac(1,1,s%)+1
a%=1:am%=FNaj(a%,s%)
WHILE h%>am%
h%-=am%:a%+=1:am%=FNaj(a%,s%)
ENDWHILE
=RIGHT$("0"+STR$(h%),2)+"/"+RIGHT$("0"+STR$(a%),2)+"/"+RIGHT$("000"+STR$(s%),4)
DEF FNbr$(j%,e%)
LOCAL t%,an$,z$
t%=INT(100*FNaw(j%,e%)+0.5)
an$="+"
IF t%<0 an$="-"
IF t%=0 an$=" "
t%=ABS(t%)
z$=STR$(t% DIV 100)+"."+RIGHT$("0"+STR$(t% MOD 100),2)
=an$+z$
DEF PROCbc(g%,n%)
o%=g%:bs%=n%:c%=n%
u%=0:k%=15:aq%=FALSE
ENDPROC
DEF PROCbm(b$)
LOCAL q%,v%
IF LEN(b$)<>1 ENDPROC
q%=ASC(b$)
v%=0
IF q%=136 v%=-1
IF q%=137 v%=1
IF q%=138 v%=-7
IF q%=139 v%=7
IF b$="n" OR b$="N" THEN
IF u%>0 v%=18+u%*5
ENDIF
IF q%=13 c%=bs%
IF q%>=48 AND q%<=51 u%=q%-48
IF b$="Z" OR b$="z" THEN
CASE k% OF
WHEN 15:k%=7
WHEN 7:k%=30
OTHERWISE:k%=15
ENDCASE
ENDIF
c%+=v%
IF c%<o% c%=o%
IF c%>3652058 c%=3652058
ENDPROC
DEF FNax$(bk%,bt%,e%)
LOCAL ay%,r%,az$
IF e%<1 THEN =""
ay%=((2*(bt%-bk%)) DIV e%+1)*e%
r%=bk%+ay% DIV 2
IF r%>3652058 THEN ="Nach 9999"
az$=" 00:00"
IF ay% MOD 2 az$=" 12:00"
=FNp$(r%)+az$
DEF FNbd
LOCAL b$
CLS
COLOUR 2
PRINT TAB(1,1);"SO LIEST DU DIE KURVEN"
COLOUR 1
PRINT TAB(1,4);"Von ";FNp$(o%);" bis ";FNp$(c%)
PRINT TAB(1,5);"Vergangene Tage   ";c%-o%
PRINT TAB(1,8);"Eine Sinuskurve geht pro Periode"
PRINT TAB(1,9);"zweimal durch null. Bei ungerader"
PRINT TAB(1,10);"Tageszahl auch genau mittags."
PRINT TAB(1,13);"Tage   Alter Name   Nächste Null"
PRINT TAB(1,15);"23     Körper       ";FNax$(o%,c%,23)
COLOUR 2
PRINT TAB(1,17);"28     Gefühl       ";FNax$(o%,c%,28)
COLOUR 3
PRINT TAB(1,19);"33     Verstand     ";FNax$(o%,c%,33)
COLOUR 1
PRINT TAB(1,22);"Die alten Namen geben eine Annahme"
PRINT TAB(1,23);"wieder. Die Kurven sagen nichts über"
PRINT TAB(1,24);"Körper, Gefühle oder Können aus."
COLOUR 2
PRINT TAB(1,28);"Leertaste zeichnet Kurven     Q Ende"
REPEAT
b$=INKEY$(10)
UNTIL b$=" " OR b$=CHR$(13) OR b$="Q" OR b$="q" OR b$="h" OR b$="H"
=(b$<>"Q" AND b$<>"q")
DEF PROCbu(j%)
PROCbc(0,j%)
PROCbe
ENDPROC
DEF PROCbe
LOCAL j%,aa%,e%,x%,y%,ab%,ae%,ao%,ba$
j%=c%-o%
ab%=-k%:ae%=k%
IF j%<k% ab%=-j%
IF c%+k%>3652058 ae%=3652058-c%
CLS
COLOUR 2
PRINT TAB(1,0);"BIORHYTHMS   /   ";MID$("Mo.Di.Mi.Do.Fr.Sa.So.",1+3*(c% MOD 7),3);" ";FNp$(c%)
COLOUR 1
PRINT TAB(1,2);"Start ";FNp$(o%);"     Tag ";j%
PRINT TAB(0,6);"+1";TAB(1,12);"0";TAB(0,18);"-1"
GCOL 0,1
FOR x%=100 TO 1180 STEP 24
MOVE x%,624:DRAW x%+4,624
NEXT
FOR y%=432 TO 816 STEP 24
MOVE 640,y%:DRAW 640,y%+4
NEXT
FOR aa%=1 TO 3
IF u%=0 OR u%=aa% THEN
e%=18+aa%*5
COLOUR aa%
PRINT TAB(1+(aa%-1)*13,4);e%;"d ";FNbr$(j%,e%)
GCOL 0,aa%
FOR ao%=ab% TO ae%
x%=640+ao%*540/k%
y%=624+INT(192*FNaw(j%+ao%,e%))
IF ao%=ab% MOVE x%,y% ELSE DRAW x%,y%
IF aq% WAIT 1
NEXT
CIRCLE FILL 640,624+INT(192*FNaw(j%,e%)),10
ENDIF
NEXT
aq%=FALSE
COLOUR 1
IF ab%=-k% PRINT TAB(1,20);FNp$(c%+ab%)
IF ae%=k% PRINT TAB(29,20);FNp$(c%+ae%)
PRINT TAB(15,20);"+/-";k%;" Tage"
COLOUR 2
ba$="1 2 3  Einzelne Kurve    0  Alle"
IF u%>0 THEN
e%=18+u%*5
ba$="Phase "+STR$(j% MOD e%)+"/"+STR$(e%)+"   N +"+STR$(e%)+" Tage   0 alle"
ENDIF
PRINT TAB(1,22);ba$
COLOUR 1
PRINT TAB(1,24);"Links/rechts -/+ Tag  Auf/ab +/- Woche"
PRINT TAB(1,25);"J Sprung   Z Zoom   Enter Stichtag"
PRINT TAB(1,26);"R Daten   H Nullstellen    Q Ende"
COLOUR 3
IF c%=3652058 THEN
PRINT TAB(1,28);"Letzter Tag im Jahr 9999."
ELSE
IF c%=o% PRINT TAB(1,28);"Am Start. Nach rechts geht es weiter."
ENDIF
COLOUR 1
PRINT TAB(1,30);"Keine Vorhersage zur Gesundheit."
ENDPROC

DEF FNcontrollerLine$(prompt$)
LOCAL answer$,key%
PRINT prompt$;
answer$=""
REPEAT
  key%=GET
  IF key%=8 OR key%=127 THEN
    IF LEN(answer$)>0 THEN
      answer$=LEFT$(answer$,LEN(answer$)-1)
      VDU 8,32,8
    ENDIF
  ELSE
    IF key%>=32 AND key%<127 AND LEN(answer$)<20 THEN
      answer$=answer$+CHR$(key%)
      VDU key%
    ENDIF
  ENDIF
UNTIL key%=13 OR key%=10
PRINT
=answer$
