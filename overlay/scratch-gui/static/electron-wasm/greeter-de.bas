REM SPDX-License-Identifier: BSD-3-Clause
PROCmain
END
DEF PROCmain
LOCAL b$
MODE 1
OFF
COLOUR 0,17,30,47
COLOUR 1,250,240,211
COLOUR 2,93,221,197
COLOUR 3,255,176,97
COLOUR 128:COLOUR 1
PROCby
ae%=(Z%=&454C53 AND T%>0)
REPEAT
IF e%<0 PROCbz
IF NOT k% THEN
PROCca
b$=FNn$("GNSTMFALPDQ")
CASE b$ OF
WHEN "G":af%=(af%+1) MOD 3
WHEN "N":e%=-1
WHEN "A":ae%=TRUE:e%=-1
WHEN "S":PROCcb
WHEN "T":PROCbn
WHEN "M":PROCq
WHEN "F":PROCcc
WHEN "L":PROCcd
WHEN "D":PROCbo
WHEN "P":PROCce
ENDCASE
ENDIF
UNTIL k%
ON
ENDPROC
DEF PROCby
PRIVATE bp%
LOCAL i%
IF NOT bp% THEN
DIM r$(7),ad$(7),y%(7),w%(7)
DIM an%(31),ay$(31),o%(7)
DIM z%(23),aa%(23),ab%(23),t$(23),az%(3)
bp%=TRUE
ENDIF
FOR i%=0 TO 7
PROCbq(i%)
r$(i%)="":ad$(i%)="":y%(i%)=1:w%(i%)=0
NEXT
e%=-1:p%=0:af%=0
ae%=FALSE:k%=FALSE:q%=0:ao%=0
at%=o%(5) MOD 60
ENDPROC
DEF FNau$(u$)
WHILE LEN(u$)>0 AND LEFT$(u$,1)=" "
u$=MID$(u$,2)
ENDWHILE
WHILE LEN(u$)>0 AND RIGHT$(u$,1)=" "
u$=LEFT$(u$,LEN(u$)-1)
ENDWHILE
=u$
DEF FNav$(u$)
LOCAL i%,c%,bh$
bh$=""
FOR i%=1 TO LEN(u$)
c%=ASC(MID$(u$,i%,1))
IF c%>=97 AND c%<=122 c%-=32
IF c%=228 OR c%=246 OR c%=252 c%-=32
bh$+=CHR$(c%)
NEXT
=bh$
DEF FNcf(s$)
LOCAL i%,aw%,ag%
s$=FNau$(s$)
IF s$="" OR LEN(s$)>24 =FALSE
aw%=-1:ag%=-1
FOR i%=0 TO 7
IF r$(i%)="" AND aw%<0 aw%=i%
IF FNav$(r$(i%))=FNav$(s$) ag%=i%
NEXT
IF ag%<0 THEN
IF aw%<0 =FALSE
ag%=aw%:r$(ag%)=s$
p%+=1
ENDIF
e%=ag%:af%=0
w%(ag%)+=1
PROCp(0)
IF w%(ag%)>1 PROCp(1)
PROCah
=TRUE
DEF PROCcg(d$)
d$=FNau$(d$)
IF e%<0 OR d$="" OR LEN(d$)>34 ENDPROC
IF d$="-" d$=""
IF ad$(e%)<>d$ AND d$<>"" THEN PROCp(2):PROCah
ad$(e%)=d$
ENDPROC
DEF PROCch
IF e%<0 ENDPROC
PROCbq(e%)
r$(e%)="":ad$(e%)=""
y%(e%)=1:w%(e%)=0
p%-=1:e%=-1:q%=0
ENDPROC
DEF PROCbz
LOCAL s$,ai%,ap$
q%=0:ai%=FALSE:ap$=""
IF ae% PROCq
WHILE NOT ai% AND NOT k%
PROCci(ap$)
s$=FNba$(24)
IF s$="" AND NOT k% THEN
ae%=NOT ae%
q%=0:ap$=""
IF ae% PROCq
ELSE
IF NOT k% ai%=FNcf(s$)
IF NOT ai% ap$="Voll. Namen eingeben und F drücken."
ENDIF
ENDWHILE
IF k% ENDPROC
IF ae% AND w%(e%)=1 PROCbn
ENDPROC
DEF PROCci(ap$)
LOCAL i%,bb%
PROCv("Gästebuch")
COLOUR 1
PRINT TAB(2,7);"Tippe einen Namen und drücke Enter."
PRINT TAB(2,8);"Namen und Sätze bleiben im Buch."
COLOUR 2
PRINT TAB(2,11);"NUR IN DIESER RUNDE"
IF p%=0 THEN
COLOUR 1
PRINT TAB(2,13);"Lehre mich pro Gast einen Satz."
PRINT TAB(2,15);"Komm mit demselben Namen wieder"
PRINT TAB(2,16);"und schau, was ich sage."
ELSE
bb%=12
FOR i%=0 TO 7
IF r$(i%)<>"" THEN
COLOUR 1
PRINT TAB(2,bb%);r$(i%)
COLOUR 3
IF ad$(i%)<>"" PRINT TAB(29,bb%);"gelernt"
bb%+=1
ENDIF
NEXT
ENDIF
COLOUR 3
PRINT TAB(2,21);ap$
COLOUR 2
PRINT TAB(2,23);"Dein Name (max. 24 Zeichen)"
IF ae% THEN
PRINT TAB(2,28);"Nur Enter für den schnellen Gruß."
ELSE
PRINT TAB(2,28);"Nur Enter für ein Gespräch."
ENDIF
ENDPROC
DEF PROCq
LOCAL b$
PROCv("Wie geht es dir heute?")
COLOUR 1
PRINT TAB(2,8);"Wie fühlst du dich gerade?"
PRINT TAB(2,10);"1   Voller Energie"
PRINT TAB(2,12);"2   Neugierig"
PRINT TAB(2,14);"3   Etwas müde"
PRINT TAB(2,16);"0   Frage überspringen"
COLOUR 2
PRINT TAB(2,20);"Ich antworte nach festen Regeln."
PRINT TAB(2,21);"Mit L änderst du meine Antworten"
PRINT TAB(2,22);"für jeden Gast und jede Stimmung."
PRINT TAB(2,29);"0-3 wählen                  Q Ende"
b$=FNn$("0123Q")
IF NOT k% q%=VAL(b$)
ENDPROC
DEF PROCbn
LOCAL d$
PROCv("Bring mir einen Gruß bei")
COLOUR 1
PRINT TAB(2,7);"Wenn dieser Name wieder auftaucht..."
COLOUR 2
PRINT TAB(2,9);r$(e%)
COLOUR 1
PRINT TAB(2,12);"Was soll ich sagen?"
PRINT TAB(2,14);"Etwa   Bereit fürs Abenteuer?"
IF ad$(e%)<>"" THEN
COLOUR 3
PRINT TAB(2,17);"Bisheriger Gruß"
PRINT TAB(2,18);ad$(e%)
ENDIF
COLOUR 2
PRINT TAB(2,23);"Neuer Gruß (max. 34 Zeichen)"
PRINT TAB(2,28);"Leer lassen zum Behalten. - löscht."
d$=FNba$(34)
IF NOT k% PROCcg(d$)
ENDPROC
DEF PROCcb
LOCAL b$
PROCv("Wähle einen Tonfall")
COLOUR 1
PRINT TAB(2,8);"1   Herzlich   Wie zu Hause"
PRINT TAB(2,11);"2   Förmlich  Wie am Königshof"
PRINT TAB(2,14);"3   Verspielt  Die Parade beginnt!"
COLOUR 2
PRINT TAB(2,20);"Gilt nur für diesen Gast."
PRINT TAB(2,29);"1-3 wählen                  Q Ende"
b$=FNn$("123Q")
IF NOT k% y%(e%)=VAL(b$):af%=0
ENDPROC
DEF PROCcc
LOCAL b$
PROCv("Einen Gast vergessen?")
COLOUR 3
PRINT TAB(2,10);r$(e%)
COLOUR 1
PRINT TAB(2,13);"Die Seite mit Gruß, Regeln,"
PRINT TAB(2,14);"Tonfall und Besuchszahl löschen?"
COLOUR 2
PRINT TAB(2,20);"Y vergessen    N behalten    Q Ende"
b$=FNn$("YNQ")
IF b$="Y" PROCch
ENDPROC
DEF PROCca
LOCAL i%,g$
i%=e%
g$=FNbc$(y%(i%))
IF w%(i%)=1 THEN
PROCv("Neuer Gast")
ELSE
PROCv("Ich kenne dich schon!")
ENDIF
COLOUR 2
PRINT TAB(2,7);g$;"   /   Besuch ";w%(i%)
COLOUR 1
PROCcj(r$(i%),y%(i%),af%)
COLOUR 3
IF ad$(i%)<>"" THEN
PRINT TAB(2,13);ad$(i%)
ELSE
PRINT TAB(2,13);"Mit T lerne ich deinen Gruß."
ENDIF
COLOUR 1
PRINT TAB(2,16);FNbr$(q%)
COLOUR 2:PRINT TAB(2,17);"D  Regeln bauen   ";FNbi$(FNaq(q%,w%(i%),y%(i%)))
GCOL 0,2:MOVE 64,430:DRAW 1216,430
COLOUR 2
PRINT TAB(2,20);"T  Gruß ändern     N  Nächster Gast"
PRINT TAB(2,22);"S  Tonfall         G  Neuer Gruß"
PRINT TAB(2,24);"M  Stimmung        F  Vergessen"
PRINT TAB(2,26);"L  Regeln          P  Vorhersagen"
PRINT TAB(2,28);"A  Gespräch        Q  Ende"
COLOUR 1
PRINT TAB(2,30);"Beim Schließen leere ich das Buch."
ENDPROC
DEF PROCcj(s$,g%,l%)
CASE g% OF
WHEN 1
PRINT TAB(2,9);"Hallo, ";s$;"!"
CASE l% MOD 3 OF
WHEN 0:PRINT TAB(2,10);"Am Fenster ist noch ein Platz frei."
WHEN 1:PRINT TAB(2,10);"Wollen wir Tee kochen?"
WHEN 2:PRINT TAB(2,10);"Der letzte Keks ist für dich."
ENDCASE
WHEN 2
PRINT TAB(2,9);"Willkommen, ";s$;"."
CASE l% MOD 3 OF
WHEN 0:PRINT TAB(2,10);"Eure Kutsche wartet."
WHEN 1:PRINT TAB(2,10);"Der Westturm ist für Euch bereit."
WHEN 2:PRINT TAB(2,10);"Euer Name steht im Hofregister."
ENDCASE
WHEN 3
PRINT TAB(2,9);"Hoch lebe ";s$;"!"
CASE l% MOD 3 OF
WHEN 0:PRINT TAB(2,10);"Lasst das Kazoo-Orchester spielen!"
WHEN 1:PRINT TAB(2,10);"Hier kommt die Parade der Minibots."
WHEN 2:PRINT TAB(2,10);"Ein Kommaregen für unseren Gast!"
ENDCASE
ENDCASE
ENDPROC
DEF PROCv(ck$)
LOCAL x%
CLS
COLOUR 2
PRINT TAB(2,1);"G R E E T E R    ";p%;"/8"
COLOUR 3
PRINT TAB(2,4);ck$
GCOL 0,1:RECTANGLE 976,850,222,142
GCOL 0,3:CIRCLE FILL 1126,946,22
GCOL 0,2
MOVE 988,868:DRAW 1050,944:DRAW 1100,886:DRAW 1138,910:DRAW 1186,868
FOR x%=988 TO 1180 STEP 24
MOVE x%,858:DRAW x%+10,858
NEXT
ENDPROC
DEF FNn$(ar$)
LOCAL b$
REPEAT
b$=FNav$(INKEY$(10))
UNTIL LEN(b$)=1 AND INSTR(ar$,b$)>0
IF b$="Q" k%=TRUE
=b$
DEF FNba$(cl%)
LOCAL d$,b$,al%,ai%
d$="":al%=0:ai%=FALSE
REPEAT
COLOUR 1
PRINT TAB(2,25);SPC(37)
PRINT TAB(2,25);">";d$;"_"
COLOUR 3
IF al%>0 THEN
PRINT TAB(2,30);SPC(36)
PRINT TAB(2,30);"Per Rücktaste entfernen: ";al%
ELSE
PRINT TAB(2,30);"Enter bestätigt. Q und Enter Ende. "
ENDIF
REPEAT
b$=INKEY$(10)
UNTIL b$<>""
CASE ASC(b$) OF
WHEN 8,127
IF al%>0 THEN
al%-=1
ELSE
IF LEN(d$)>0 d$=LEFT$(d$,LEN(d$)-1)
ENDIF
WHEN 13:ai%=(al%=0)
OTHERWISE
IF (ASC(b$)>=32 AND ASC(b$)<=126) OR INSTR(CHR$(196)+CHR$(214)+CHR$(220)+CHR$(223)+CHR$(228)+CHR$(246)+CHR$(252),b$)>0 THEN
IF LEN(d$)<cl% THEN d$+=b$ ELSE al%+=1
ENDIF
ENDCASE
UNTIL ai%
d$=FNau$(d$)
IF FNav$(d$)="Q" k%=TRUE
=d$
DEF PROCbq(bj%)
LOCAL a%,f%
FOR a%=0 TO 3
f%=bj%*4+a%
an%(f%)=a%:ay$(f%)=""
NEXT
FOR f%=bj%*3 TO bj%*3+2
z%(f%)=4:aa%(f%)=0:ab%(f%)=0:t$(f%)=""
NEXT
ENDPROC
DEF PROCp(f%)
IF o%(f%)<9999 o%(f%)+=1
ENDPROC
DEF PROCah
ENDPROC
DEF FNaj$(a%)
CASE a% OF
WHEN 1:="Munter"
WHEN 2:="Neugierig"
WHEN 3:="Müde"
ENDCASE
="Keine Angabe"
DEF FNbd$(l%)
CASE l% OF
WHEN 1:="1 Musik"
WHEN 2:="2 Experiment"
WHEN 3:="3 Ruhe"
WHEN 4:="T Eigene Antwort"
ENDCASE
="0 Neuer Besuch"
DEF FNbr$(a%)
=FNbs$(a%,w%(e%),y%(e%))
DEF FNbe$(a%)
LOCAL f%
f%=e%*4+a%
CASE an%(f%) OF
WHEN 1:="Mit so viel Schwung ab ans Klavier!"
WHEN 2:="Was, wenn du meinen Gruß änderst?"
WHEN 3:="Wir können eine Weile still sein."
WHEN 4:=ay$(f%)
ENDCASE
="Drücke N und tippe den Namen erneut."
DEF PROCbt(a%,l%,d$)
LOCAL f%
IF e%<0 OR a%<0 OR a%>3 OR l%<0 OR l%>4 ENDPROC
f%=e%*4+a%
d$=FNau$(d$)
IF l%=4 THEN
IF d$="" OR LEN(d$)>34 ENDPROC
IF d$="-" THEN l%=a%:d$=""
ELSE
d$=""
ENDIF
IF an%(f%)=l% AND ay$(f%)=d$ ENDPROC
an%(f%)=l%:ay$(f%)=d$
PROCp(3):PROCah
ENDPROC
DEF PROCcd
LOCAL a%,i%,b$,d$,ac%
a%=q%:ac%=FALSE
REPEAT
PROCv("Regeln für diesen Gast")
COLOUR 1:PRINT TAB(2,6);r$(e%)
COLOUR 2:PRINT TAB(2,8);"WENN Stimmung";TAB(19,8);"DANN Antwort"
FOR i%=0 TO 3
COLOUR 1
IF i%=a% THEN COLOUR 3:PRINT TAB(1,10+i%);">"
PRINT TAB(3,10+i%);i%;" ";FNaj$(i%);TAB(19,10+i%);FNbd$(an%(e%*4+i%))
NEXT
COLOUR 2:PRINT TAB(2,15);"Ergebnis für ";FNaj$(a%)
COLOUR 1:PRINT TAB(2,16);FNbe$(a%)
PRINT TAB(2,18);"Besuche ";o%(0);TAB(20,18);"Wieder da ";o%(1)
PRINT TAB(2,19);"Grüße ";o%(2);TAB(20,19);"Geändert ";o%(3)
PRINT TAB(2,20);"Versuche ";o%(7);TAB(20,20);"Serie ";o%(6)
PRINT TAB(2,21);"Prognosen ";o%(4);"/";o%(5)
COLOUR 2
PRINT TAB(2,23);"0-3  Ändern      G  Auf Karte testen"
PRINT TAB(2,25);"Pfeile  Andere Stimmung testen"
PRINT TAB(2,27);"Leer  Zur Karte               Q Ende"
PRINT TAB(2,29);"D  Regeln mit Vorrang bearbeiten."
b$=FNn$("0123DG Q"+CHR$(138)+CHR$(139)+CHR$(136)+CHR$(137))
CASE b$ OF
WHEN " ","Q":ac%=TRUE
WHEN "G":q%=a%:ac%=TRUE
WHEN "D":PROCbo
WHEN CHR$(138),CHR$(137):a%=(a%+1) MOD 4
WHEN CHR$(139),CHR$(136):a%=(a%+3) MOD 4
OTHERWISE
a%=VAL(b$)
PROCv("Eine Regel ändern")
COLOUR 2:PRINT TAB(2,7);"WENN ";FNaj$(a%);" DANN"
COLOUR 1:PRINT TAB(2,9);FNbe$(a%)
FOR i%=0 TO 4
PRINT TAB(4,12+i%*2);FNbd$(i%)
NEXT
COLOUR 2
PRINT TAB(2,23);"0-3 oder T ersetzt die Antwort."
PRINT TAB(2,26);"Leer  Behalten                Q Ende"
b$=FNn$("0123T Q")
IF b$="T" THEN
PROCv("Eigene Antwort schreiben")
PRINT TAB(2,8);"WENN ";FNaj$(a%);" DANN"
COLOUR 1:PRINT TAB(2,10);FNbe$(a%)
PRINT TAB(2,14);"Etwa   Lust auf ein Rätsel?"
PRINT TAB(2,21);"Leer behält sie. - für Standard."
COLOUR 2:PRINT TAB(2,23);"Antwort (max. 34 Zeichen)"
d$=FNba$(34)
IF NOT k% PROCbt(a%,4,d$)
ELSE
IF INSTR("0123",b$)>0 PROCbt(a%,VAL(b$),"")
ENDIF
ENDCASE
IF NOT ac% AND NOT k% THEN PROCp(7):PROCah
UNTIL ac% OR k%
ENDPROC
DEF PROCce
LOCAL bk%,a%,bf%,b$,am$,ar$,ac%,i%,bg%,m%
ac%=FALSE
REPEAT
bk%=at% MOD 3
a%=(q%+at% DIV 3) MOD 4
bf%=1+(at% DIV 3) MOD 5
PROCv("Was werde ich sagen?")
COLOUR 1:PRINT TAB(2,6);r$(e%)
ar$="123"
CASE bk% OF
WHEN 0
PRINT TAB(2,8);"Mein Gast wählt diese Stimmung"
COLOUR 3:PRINT TAB(2,10);FNaj$(a%)
COLOUR 1:PRINT TAB(2,12);"Wie würde ich antworten?"
FOR i%=0 TO 4
PRINT TAB(4,14+i%);FNbd$(i%)
NEXT
ar$="0123T"
m%=FNaq(a%,w%(e%),y%(e%))
bg%=an%(e%*4+a%)
IF m%>0 bg%=4
am$=MID$(ar$,bg%+1,1)
PRINT TAB(2,11);FNbc$(y%(e%));"   /   Besuch ";w%(e%)
WHEN 1
PRINT TAB(2,8);"Meine drei Grüße wechseln sich ab."
PRINT TAB(2,10);"Aktuelle Zeile ";af%+1
COLOUR 3:PRINT TAB(2,12);"So oft drückst du G ";bf%
COLOUR 1:PRINT TAB(2,14);"Welche Zeile kommt dann?"
PRINT TAB(2,16);"1   Erste    2   Zweite    3   Dritte"
am$=STR$(1+(af%+bf%) MOD 3)
WHEN 2
PRINT TAB(2,8);"Nun tippt jemand diesen Namen"
COLOUR 3:PRINT TAB(2,10);FNav$(r$(e%))
COLOUR 1:PRINT TAB(2,12);"Welchen Tonfall wähle ich?"
PRINT TAB(2,15);"1 Herzlich  2 Förmlich  3 Verspielt"
am$=STR$(y%(e%))
ENDCASE
COLOUR 2:PRINT TAB(2,29);"Wählen oder Leer zurück       Q Ende"
b$=FNn$(ar$+" Q")
IF b$=" " OR k% THEN
ac%=TRUE
ELSE
PROCbu(b$=am$)
IF b$=am$ THEN PRINT TAB(2,20);"Richtig!" ELSE PRINT TAB(2,20);"Schau genau hin. Lösung ";am$
COLOUR 1
CASE bk% OF
WHEN 0
PRINT TAB(2,22);FNaj$(a%);" -> ";FNbd$(bg%)
PRINT TAB(2,23);FNbr$(a%)
PRINT TAB(2,24);FNbi$(m%)
WHEN 1
PRINT TAB(2,22);"Nach 3 geht es mit 1 weiter."
PRINT TAB(2,23);af%+1;" + ";bf%;" -> ";am$
WHEN 2
PRINT TAB(2,22);"Groß oder klein ist hier egal."
PRINT TAB(2,23);"Seite ";e%+1;" -> ";r$(e%)
ENDCASE
COLOUR 3
PRINT TAB(2,26);"Richtig ";o%(4);"/";o%(5);TAB(23,26);"Serie ";ao%
COLOUR 2:PRINT TAB(2,29);"P  Weiter   Leer  Zurück      Q Ende"
b$=FNn$("P Q")
ac%=(b$<>"P")
ENDIF
UNTIL ac%
ENDPROC
DEF PROCbu(cm%)
at%=(at%+1) MOD 60
PROCp(5)
IF cm% THEN
PROCp(4)
IF ao%<9999 ao%+=1
IF ao%>o%(6) o%(6)=ao%
ELSE
ao%=0
ENDIF
PROCah
ENDPROC
DEF FNbv(f%,a%,h%,g%)
IF t$(f%)="" =FALSE
IF z%(f%)<>4 AND z%(f%)<>a% =FALSE
IF aa%(f%)=1 AND h%<>1 =FALSE
IF aa%(f%)>1 AND h%<aa%(f%) =FALSE
=ab%(f%)=0 OR ab%(f%)=g%
DEF FNaq(a%,h%,g%)
LOCAL j%
FOR j%=1 TO 3
IF FNbv(e%*3+j%-1,a%,h%,g%) THEN =j%
NEXT
=0
DEF FNbs$(a%,h%,g%)
LOCAL m%
m%=FNaq(a%,h%,g%)
IF m%=0 =FNbe$(a%)
=t$(e%*3+m%-1)
DEF FNbc$(g%)
CASE g% OF
WHEN 1:="Herzlich"
WHEN 2:="Förmlich"
WHEN 3:="Verspielt"
ENDCASE
="Egal"
DEF FNcn$(h%)
CASE h% OF
WHEN 1:="1"
WHEN 2:="2+"
WHEN 3:="3+"
ENDCASE
="Egal"
DEF FNbi$(j%)
IF j%=0 ="L Stimmung"
="Regel "+STR$(j%)
DEF PROCbl
LOCAL a%,h%,g%,m%
FOR m%=0 TO 3:az%(m%)=0:NEXT
FOR a%=0 TO 3
FOR h%=1 TO 3
FOR g%=1 TO 3
m%=FNaq(a%,h%,g%)
az%(m%)+=1
NEXT
NEXT
NEXT
ENDPROC
DEF PROCbw(j%,a%,h%,g%,d$)
LOCAL f%
IF e%<0 OR j%<1 OR j%>3 ENDPROC
IF a%<0 OR a%>4 OR h%<0 OR h%>3 OR g%<0 OR g%>3 ENDPROC
f%=e%*3+j%-1
d$=FNau$(d$)
IF d$="" OR LEN(d$)>34 ENDPROC
IF d$="-" THEN d$="":a%=4:h%=0:g%=0
IF z%(f%)=a% AND aa%(f%)=h% AND ab%(f%)=g% AND t$(f%)=d$ ENDPROC
z%(f%)=a%:aa%(f%)=h%:ab%(f%)=g%:t$(f%)=d$
PROCp(3):PROCah
ENDPROC
DEF PROCco(j%)
LOCAL i%,l%,d$
IF e%<0 OR j%<2 OR j%>3 ENDPROC
i%=e%*3+j%-1
IF t$(i%)="" ENDPROC
l%=z%(i%):z%(i%)=z%(i%-1):z%(i%-1)=l%
l%=aa%(i%):aa%(i%)=aa%(i%-1):aa%(i%-1)=l%
l%=ab%(i%):ab%(i%)=ab%(i%-1):ab%(i%-1)=l%
d$=t$(i%):t$(i%)=t$(i%-1):t$(i%-1)=d$
PROCp(3):PROCah
ENDPROC
DEF PROCbo
LOCAL a%,h%,g%,b$,ak%,as%
a%=q%:g%=y%(e%):h%=w%(e%)
IF h%>3 h%=3
as%=(a%*3+h%-1)*3+g%-1:ak%=-1
PROCbl
REPEAT
PROCbx(a%,h%,g%,ak%,FALSE)
b$=FNn$("123UMVSP Q")
ak%=-1
CASE b$ OF
WHEN " ","Q":ENDPROC
WHEN "1","2","3"
PROCcp(VAL(b$))
PROCbl
WHEN "U"
COLOUR 3:PRINT TAB(2,30);"2 oder 3 hoch      Leer Abbruch"
b$=FNn$("23 Q")
IF b$="2" OR b$="3" THEN PROCco(VAL(b$)):PROCbl
WHEN "M":a%=(a%+1) MOD 4
WHEN "V":h%=h% MOD 3+1
WHEN "S":g%=g% MOD 3+1
WHEN "P"
as%=(as%+13) MOD 36
a%=as% DIV 9:h%=(as% DIV 3) MOD 3+1:g%=as% MOD 3+1
PROCbx(a%,h%,g%,-1,TRUE)
b$=FNn$("0123 Q")
IF INSTR("0123",b$)>0 THEN
ak%=VAL(b$)
PROCbu(ak%=FNaq(a%,h%,g%))
ENDIF
ENDCASE
IF NOT k% THEN PROCp(7):PROCah
UNTIL k%
ENDPROC
DEF PROCbx(a%,h%,g%,ak%,cq%)
LOCAL j%,i%,ax$,m%,bm%
PROCv("Regeln mit Vorrang")
COLOUR 1:PRINT TAB(2,6);"Alles muss passen. Erste Regel gilt."
COLOUR 2:PRINT TAB(5,7);"Stimmung";TAB(18,7);"Bes.";TAB(24,7);"Tonfall";TAB(34,7);"/36"
bm%=FALSE:ax$=""
FOR j%=1 TO 3
i%=e%*3+j%-1
COLOUR 2:PRINT TAB(2,6+j%*3);j%
IF t$(i%)="" THEN
PRINT TAB(5,6+j%*3);"Neue Regel schreiben"
ELSE
COLOUR 1
IF az%(j%)=0 THEN bm%=TRUE:COLOUR 3
IF z%(i%)=4 THEN PRINT TAB(5,6+j%*3);"Egal" ELSE PRINT TAB(5,6+j%*3);FNaj$(z%(i%))
PRINT TAB(18,6+j%*3);FNcn$(aa%(i%));TAB(24,6+j%*3);FNbc$(ab%(i%));TAB(34,6+j%*3);az%(j%)
PRINT TAB(3,7+j%*3);t$(i%)
IF FNbv(i%,a%,h%,g%) ax$+=STR$(j%)+" "
ENDIF
NEXT
COLOUR 2:PRINT TAB(2,18);"Test ";FNaj$(a%);TAB(20,18);h%;TAB(24,18);FNbc$(g%)
IF cq% THEN
COLOUR 1:PRINT TAB(2,21);"Welche Regel gilt jetzt?"
PRINT TAB(2,23);"1-3  Regel      0  Stimmung"
PRINT TAB(2,28);"Leer  Überspringen           Q Ende"
ENDPROC
ENDIF
m%=FNaq(a%,h%,g%)
IF ax$="" ax$="-"
COLOUR 1:PRINT TAB(2,19);"Passend ";ax$;TAB(20,19);"-> ";FNbi$(m%)
PRINT TAB(2,20);FNbs$(a%,h%,g%)
COLOUR 3
IF ak%>=0 THEN
IF ak%=m% THEN PRINT TAB(2,22);"Richtig!" ELSE PRINT TAB(2,22);"Schau genau hin. Lösung ";m%
ELSE
IF bm% THEN PRINT TAB(2,22);"0 Treffer? Schieb die Regel hoch." ELSE PRINT TAB(2,22);"/36 zeigt, wie oft die Regel gilt."
ENDIF
COLOUR 2
PRINT TAB(2,24);"1-3  Ändern, löschen     U  Hoch"
PRINT TAB(2,26);"M  Stimmung  V  Besuch  S  Tonfall"
PRINT TAB(2,28);"P  Raten    Leer  Zurück    Q Ende"
ENDPROC
DEF PROCcp(j%)
LOCAL a%,h%,g%,b$,d$
PROCv("Regel schreiben "+STR$(j%))
COLOUR 1:PRINT TAB(2,6);"Pro Zeile eine Taste drücken."
COLOUR 2:PRINT TAB(2,8);"WENN Stimmung"
COLOUR 1:PRINT TAB(2,9);"0 Ohne  1 Munter  2 Neugierig  3 Müde"
PRINT TAB(2,10);"4 Egal"
COLOUR 2:PRINT TAB(2,12);"UND Besuch"
COLOUR 1:PRINT TAB(2,13);"0 Egal  1 Erster  2 Ab 2.  3 Ab 3."
COLOUR 2:PRINT TAB(2,15);"UND Tonfall"
COLOUR 1:PRINT TAB(2,16);"0 Egal 1 Herzlich 2 Förml 3 Verspielt"
COLOUR 3:PRINT TAB(2,21);"Leer  Abbruch     D  Regel löschen"
PRINT TAB(2,29);"Q Ende"
COLOUR 2:PRINT TAB(32,8);">"
b$=FNn$("01234D Q")
IF b$="D" THEN
PRINT TAB(2,23);"Regel löschen?    Y Ja    N Nein"
IF FNn$("YN Q")="Y" PROCbw(j%,4,0,0,"-")
ENDPROC
ENDIF
IF k% OR b$=" " ENDPROC
a%=VAL(b$):PRINT TAB(34,8);b$
COLOUR 3:PRINT TAB(2,21);"Leer  Abbruch                       "
COLOUR 2:PRINT TAB(32,12);">"
b$=FNn$("0123 Q")
IF k% OR b$=" " ENDPROC
h%=VAL(b$):PRINT TAB(34,12);b$
PRINT TAB(32,15);">"
b$=FNn$("0123 Q")
IF k% OR b$=" " ENDPROC
g%=VAL(b$):PRINT TAB(34,15);b$
PRINT TAB(2,18);"DANN sage   (max. 34 Zeichen)"
COLOUR 1:PRINT TAB(2,19);t$(e%*3+j%-1)
PRINT TAB(2,21);"Neu schreiben oder leer abbrechen.  "
PRINT TAB(2,29);SPC(35)
d$=FNba$(34)
IF NOT k% AND d$<>"-" PROCbw(j%,a%,h%,g%,d$)
ENDPROC
