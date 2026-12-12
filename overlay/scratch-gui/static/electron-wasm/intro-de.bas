REM SPDX-License-Identifier: BSD-3-Clause
PROCmain
END
DEF PROCmain
LOCAL a$,d$,d%,ad%,v%,ae%,w%
PROCbd
v%=(Z%=&454C53)
ae%=(Z%=&454C54)
IF v% OR ae% THEN
IF U%>=0 AND U%<19 THEN
h%=U%:o%=FNo(U%)
IF v% S%=S% OR (1 << U%)
ENDIF
ENDIF
IF NOT (v% OR ae%) V%=0:T%=0:S%=0
Z%=0
PROCau
IF ae% AND Y%<>-1 THEN
IF Y%=-2 PROCt(1)
IF Y%=-3 PROCt(15)
IF Y%>=1 AND Y%<=18 PROCaf(Y%)
ELSE
IF NOT v% THEN
a$=FNav$
IF a$="q" OR a$="Q" THEN Z%=0:ON:ENDPROC
IF FNl$(a$)="G" PROCt(1)
ELSE
IF T%>0 AND T%<=18 THEN
IF T%=14 OR T%=18 THEN
T%=0:z$="Tour beendet. Was nun?"
ELSE
PROCaf(T%+1)
ENDIF
ENDIF
ENDIF
ENDIF
ad%=FALSE
REPEAT
PROCau
PROCaw
d$=FNbe$
IF d$="Q" ad%=TRUE
IF d$="N" OR d$="P" PROCag(9)
IF d$="T" PROCak
IF d$="L" OR d$="EN" OR d$="DE" THEN
IF d$<>al$ PROCaa(0)
d$=""
ENDIF
IF d$="H" PROCbf
IF d$="G" PROCt(1)
IF d$="B" PROCt(15)
IF LEFT$(d$,1)="?" THEN
w%=FNax(MID$(d$,2))
IF LEN(d$)=1 w%=h%+1
IF w%>0 THEN
a$=FNbg$(w%-1)
d$=""
IF a$=CHR$(13) OR a$=" " d$=STR$(w%)
ELSE
z$="Hilfe mit ?3 oder ?piano."
ENDIF
ENDIF
d%=FNax(d$)
IF d$="D" d%=18
IF d%>0 THEN
h%=d%-1:o%=FNo(h%)
IF d%=18 THEN
a$=FNav$
IF a$="q" OR a$="Q" ad%=TRUE
IF FNl$(a$)="G" PROCt(1)
ELSE
T%=0:Y%=o%:U%=h%
PROCam(e$(h%))
ENDIF
ENDIF
IF d%=0 AND d$<>"" AND INSTR("|N|P|T|H|Q|G|B|","|"+d$+"|")=0 AND LEFT$(d$,1)<>"?" z$="Unbekannt. Name, 1-19 oder H eingeben."
UNTIL ad%
Z%=0:V%=0:U%=0:Y%=0:T%=0:S%=0
CLS
COLOUR 3
PRINT "Danke und bis zum nächsten Mal!"
PRINT "Probier eigene Änderungen am Code."
ON
ENDPROC
DEF PROCbd
al$="DE"
ah$="English"
DIM e$(18),j$(18),k$(18),m$(18),s%(18)
e$(0)="clock":j$(0)="Eine Uhr mit Zeigern und Ziffern"
k$(0)="1 Zeiger. 2 Ziffern. 3 beide. L Übung."
m$(0)="Starte um 23:59:55 und warte ab."
e$(1)="sketch":j$(1)="In Farbe zeichnen und korrigieren"
k$(1)="1-7 Farbe. 8 bewegen. R Achse. G füllt"
m$(1)="Zeichne ein Haus. Teste U und Y."
e$(2)="piano":j$(2)="Eine Melodie spielen und aufnehmen"
k$(2)="Tab Layout. 1 ändern. 3 Hörtest. ?"
m$(2)="Spiele A S D F G. Mit Enter abspielen."
e$(3)="marslander":j$(3)="Instrumente lesen und sicher landen"
k$(3)="Z/X drehen. Leer kurz. B Schub. L Log."
m$(3)="T Demo. E Tour. M Landelabor."
e$(4)="keyboard":j$(4)="Schwierige Tasten gezielt üben"
k$(4)="7 Coach. 8 Kurs. 9 Bilanz. 0 Text."
m$(4)="9 dann S Plan, F Finger, H Verlauf."
e$(5)="dodgems":j$(5)="Zwei Kurse und ein cleverer Gegner"
k$(5)="P Pause. J Kreuzung. U zurück. H Hilfe"
m$(5)="T J I L F zeigt den Abzweig. V tauscht"
e$(6)="biorhythms":j$(6)="Daten und Sinuskurven erkunden"
k$(6)="Enter Demo. Pfeile Datum. 1-3 Kurve."
m$(6)="Teste 28/02/2000 und 01/03/2000."
e$(7)="gomoku":j$(7)="Züge prüfen und fünf bilden"
k$(7)="L Stufe. E Test. Leer setzt. V Siege."
m$(7)="Dreimal T, dann H und E drücken."
e$(8)="message":j$(8)="Den Kassettenrekorder bedienen"
k$(8)="Leer wenden. L üben. Q Ende."
m$(8)="Im Labor vor dem Wenden anhalten."
e$(9)="patterns":j$(9)="Ein eigenes Kaleidoskop gestalten"
k$(9)="F Form. G Linien. S merken. B Tausch."
m$(9)="34, zweimal F, D. Zähle die Blätter."
e$(10)="bugzap":j$(10)="Zielen und Treffer in Serie landen"
k$(10)="Z/X zielen. Leer feuern. C Test. L Log"
m$(10)="T M Staffel. J Schritte. Enter weiter."
e$(11)="island":j$(11)="Wellen erkunden und segeln"
k$(11)="W Wellen. S segeln. T Wind. H Hilfe."
m$(11)="Pausiere und ändere die Wellen."
e$(12)="planets":j$(12)="Umlaufbahnen und Tiefe erkunden"
k$(12)="J Kontakt. V Bahn. E Ellipse. H Hilfe"
m$(12)="V, 4, fünfmal E. Vergleiche A und F."
e$(13)="greeter":j$(13)="Begrüßungen erfinden und testen"
k$(13)="T lehren. L Laune. D Regeln. P raten."
m$(13)="Nach dem Namen D für eigene Regeln."
e$(14)="rivergame":j$(14)="Rätsel bauen oder fünf lösen"
k$(14)="L Labor. B Hilfe. H Tipp. U zurück."
m$(14)="D zum Bauen. K für einen Code."
e$(15)="turtle":j$(15)="Mit Befehlen und Schleifen zeichnen"
k$(15)="F/B Schritte. GRID/FREE. LIST Figuren."
m$(15)="Quadrat mit REPEAT 4 [F 140; L 90]"
e$(16)="solver":j$(16)="Ein Labyrinth bauen und lösen"
k$(16)="T gehen. G frei. Enter Befehle. P Weg."
m$(16)="Enter, dann MAZE 7, dann LAB."
e$(17)="intro":j$(17)="Die Sammlung kennenlernen"
k$(17)="G Tour. Leer Auswahl. L EN/DE. Q Ende."
m$(17)="Drücke G und H für den Einstieg."
e$(18)="bye":j$(18)="Den Abschied selbst programmieren"
k$(18)="L Labor. N Ideen. Leer Abschied."
m$(18)="Im Labor ändern, testen und starten."
s%()=17,4,1,2,5,6,0,7,8,9,3,10,11,12,18,13,14,15,16
o%=0:h%=0:z$=""
ENDPROC
DEF PROCaw
LOCAL c%,r%,ab$
CLS
COLOUR 2:PRINT TAB(1,0);"ELECTRON STARTER"
COLOUR 2:PRINT TAB(20,0);al$;"   L ";ah$
COLOUR 3:PRINT TAB(1,1);"19 Programme zum Spielen und Lernen"
COLOUR 1:PRINT TAB(1,3);"PROGRAMM WÄHLEN                ";o%+1;"/2"
FOR c%=o%*9 TO o%*9+8+o%
r%=5+c%-o%*9
ab$="Seite A"
IF c%=3 OR (c%>=9 AND c%<=12) OR c%=18 ab$="Seite B"
IF c%>=13 AND c%<=16 ab$="Buch"
IF c%=17 ab$="Start"
COLOUR 3
IF c%=h% THEN
COLOUR 130:COLOUR 0
PRINT TAB(0,r%);">";SPC(38)
ENDIF
PRINT TAB(1,r%);RIGHT$(" "+STR$(c%+1),2);"  ";FNl$(e$(c%))
PRINT TAB(19,r%);ab$
IF (S% AND (1 << c%))<>0 PRINT TAB(30,r%);"besucht"
COLOUR 128
NEXT
GCOL 0,1:LINE 32,506,1240,506
COLOUR 2:PRINT TAB(1,17);FNl$(e$(h%));"     Tab zur Aufgabe"
COLOUR 3:PRINT TAB(1,19);j$(h%)
COLOUR 1:PRINT TAB(1,21);k$(h%)
GCOL 0,1:LINE 32,284,1240,284
COLOUR 3:PRINT TAB(1,24);"Pfeile Auswahl  Enter Start  Tab Info"
PRINT TAB(1,25);"G Tour   B Buch   H Hilfe   T Uhr"
PRINT TAB(1,26);"L Sprache / language   DE / EN"
COLOUR 1:PRINT TAB(1,27);"Name, Nummer oder Q und dann Enter"
COLOUR 2:PRINT TAB(1,30);z$
z$=""
COLOUR 3
ENDPROC
DEF FNo(c%)
IF c%<9 =0
=1
DEF PROCag(ay%)
IF ABS(ay%)=9 THEN
IF h%<9 THEN
h%+=9
ELSE
h%-=9
IF h%>8 h%=8
ENDIF
ELSE
h%=(h%+ay%+38) MOD 19
ENDIF
o%=FNo(h%)
ENDPROC
DEF FNbe$
LOCAL a$,b$,g%
b$=""
REPEAT
PRINT TAB(1,29);LEFT$(b$+"_"+STRING$(37," "),38)
a$=GET$:g%=ASC(a$)
IF g%=136 OR g%=137 OR g%=138 OR g%=139 THEN
IF g%=136 OR g%=137 PROCag(9)
IF g%=138 PROCag(1)
IF g%=139 PROCag(-1)
b$="":PROCaw
ENDIF
IF g%=9 THEN ="?"+STR$(h%+1)
IF g%=8 OR g%=127 THEN
IF LEN(b$)>0 b$=LEFT$(b$,LEN(b$)-1)
ENDIF
IF g%>=32 AND g%<=126 AND LEN(b$)<36 b$+=a$
UNTIL g%=13 OR g%=10
b$=FNaz$(FNl$(b$))
IF b$="" b$=STR$(h%+1)
=b$
DEF FNax(b$)
LOCAL c%,d%
b$=FNaz$(FNl$(b$))
d%=FNbh(b$)
IF d%>0 THEN =d%
FOR c%=0 TO 18
IF b$=FNl$(e$(c%)) d%=c%+1
NEXT
=d%
DEF FNaz$(b$)
WHILE LEN(b$)>0 AND LEFT$(b$,1)=" "
b$=MID$(b$,2)
ENDWHILE
WHILE LEN(b$)>0 AND RIGHT$(b$,1)=" "
b$=LEFT$(b$,LEN(b$)-1)
ENDWHILE
=b$
DEF FNbg$(c%)
LOCAL a$
CLS
COLOUR 2:PRINT TAB(1,2);FNl$(e$(c%))
COLOUR 3:PRINT TAB(1,4);j$(c%)
COLOUR 1:PRINT TAB(1,7);"TASTEN"
COLOUR 3:PRINT TAB(1,9);k$(c%)
IF c%=17 THEN
PRINT TAB(1,11);"Q beendet das Programm am Start."
ELSE
PRINT TAB(1,11);"Q bringt dich zurück ins Menü."
ENDIF
COLOUR 1:PRINT TAB(1,14);"PROBIER MAL"
COLOUR 3:PRINT TAB(1,16);m$(c%)
COLOUR 1:PRINT TAB(1,19);"SCHAU IN DEN CODE"
COLOUR 3:PRINT TAB(1,21);e$(c%);"-de.bas"
PRINT TAB(1,23);"Ändere eine Zahl und starte erneut."
COLOUR 2:PRINT TAB(1,27);"Enter/Leer Start. Sonst zurück."
a$=GET$
=a$
DEF PROCbf
LOCAL a$
CLS
COLOUR 2:PRINT TAB(1,2);"DEINE ERSTEN FÜNF MINUTEN"
COLOUR 3
PRINT TAB(1,5);"1  KEYBOARD zum Tippenlernen"
PRINT TAB(1,8);"2  Malen mit SKETCH, Musik mit PIANO"
PRINT TAB(1,11);"3  RIVERGAME zum Knobeln"
PRINT TAB(1,14);"4  TURTLE folgt deinen Befehlen"
COLOUR 1:PRINT TAB(1,18);"SO FINDEST DU DICH ZURECHT"
COLOUR 3
PRINT TAB(1,20);"Pfeile zur Auswahl, Enter zum Start."
PRINT TAB(1,22);"Tab oder ?piano zeigt die Infokarte."
PRINT TAB(1,24);"Name oder Zahl geht auf jeder Seite."
PRINT TAB(1,25);"G Kassetten-Tour. B Buch. T Uhr."
PRINT TAB(1,26);"N/P umblättern. D zum Startbild."
PRINT TAB(1,27);"Q bringt dich zurück zu INTRO."
COLOUR 2:PRINT TAB(1,29);"Beliebige Taste zum Menü."
a$=GET$
ENDPROC
DEF PROCau
MODE 1
OFF
COLOUR 0,10,16,24
COLOUR 1,94,196,151
COLOUR 2,255,204,102
COLOUR 3,237,241,234
COLOUR 3
ENDPROC
DEF FNbh(b$)
LOCAL i%,u%
IF LEN(b$)<1 OR LEN(b$)>2 THEN =0
FOR i%=1 TO LEN(b$)
u%=ASC(MID$(b$,i%,1))
IF u%<48 OR u%>57 THEN =0
NEXT
u%=VAL(b$)
IF u%<1 OR u%>19 THEN =0
=u%
DEF FNl$(b$)
LOCAL i%,g%,an$
IF LEN(b$)=0 THEN =""
an$=""
FOR i%=1 TO LEN(b$)
g%=ASC(MID$(b$,i%,1))
IF g%>=97 AND g%<=122 g%-=32
an$+=CHR$(g%)
NEXT
=an$
DEF PROCam(bo$)
LOCAL a$
Z%=&454C53
PROCcontrollerSwitch
ENDPROC
DEF FNba(b$)
LOCAL i%,g%,ao%
IF LEN(b$)<>8 THEN =FALSE
IF MID$(b$,3,1)<>":" OR MID$(b$,6,1)<>":" THEN =FALSE
ao%=TRUE
FOR i%=1 TO 8
IF i%<>3 AND i%<>6 THEN
g%=ASC(MID$(b$,i%,1))
IF g%<48 OR g%>57 ao%=FALSE
ENDIF
NEXT
IF NOT ao% THEN =FALSE
=(VAL(LEFT$(b$,2))<24 AND VAL(MID$(b$,4,2))<60 AND VAL(RIGHT$(b$,2))<60)
DEF PROCak
LOCAL p$,ap$,aq$
CLS
PRINT TAB(1,2);"UHR DER SAMMLUNG STELLEN"
PRINT TAB(1,5);"Uhrzeit als HH:MM:SS, z.B. 14:30:00."
PRINT TAB(1,7);"CLOCK läuft beim Spielen weiter."
PRINT TAB(1,9);"Q bricht ab. Du kannst auch erst"
PRINT TAB(1,10);"die Stunde eingeben, dann Min. / Sek."
REPEAT
PRINT TAB(1,12);SPC(38)
PRINT TAB(1,12);
p$=FNcontrollerLine$("")
IF FNl$(p$)="Q" ENDPROC
IF FNbb(p$,23) THEN
ap$=FNbc$("Minuten",16)
IF ap$="" ENDPROC
aq$=FNbc$("Sekunden",19)
IF aq$="" ENDPROC
p$=RIGHT$("0"+p$,2)+":"+ap$+":"+aq$
ENDIF
IF NOT FNba(p$) PRINT TAB(1,15);"Stunden 00-23 und Min. / Sek. 00-59."
UNTIL FNba(p$)
X%=VAL(LEFT$(p$,2))*3600+VAL(MID$(p$,4,2))*60+VAL(RIGHT$(p$,2))
W%=TIME:V%=&434C4B
ENDPROC
DEF FNbb(b$,bi%)
LOCAL i%
IF LEN(b$)<1 OR LEN(b$)>2 THEN =FALSE
FOR i%=1 TO LEN(b$)
IF INSTR("0123456789",MID$(b$,i%,1))=0 THEN =FALSE
NEXT
=VAL(b$)<=bi%
DEF FNbc$(bj$,r%)
LOCAL p$
REPEAT
PRINT TAB(1,r%);SPC(38)
PRINT TAB(1,r%);bj$;" (0-59) ";
p$=FNcontrollerLine$("")
IF FNl$(p$)="Q" THEN =""
UNTIL FNbb(p$,59)
=RIGHT$("0"+p$,2)
DEF PROCaa(bk%)
LOCAL a$
U%=h%:Y%=bk%:Z%=&454C54
PROCcontrollerSwitch
ENDPROC
DEF FNav$
LOCAL a$
REPEAT
PROCbl
a$=FNl$(GET$)
IF a$="L" PROCaa(-1)
IF a$="B" PROCt(15)
UNTIL a$<>"L"
=a$
DEF PROCbl
LOCAL ai%,ar%,as,at,x%,y%
CLS
GCOL 0,1
RECTANGLE 32,96,1216,896
RECTANGLE 44,108,1192,872
COLOUR 2
PRINT TAB(4,3);"WILLKOMMEN BEI ELECTRON STARTER"
COLOUR 3
PRINT TAB(4,6);"Tastatur. Bildschirm. Eine Idee."
FOR ai%=1 TO 9
GCOL 0,1+(ai% MOD 3)
at=24+ai%*24
FOR ar%=0 TO 12
as=ar%*PI/6+ai%*PI/36
x%=640+at*COS(as)
y%=520+at*SIN(as)
IF ar%=0 THEN MOVE x%,y% ELSE DRAW x%,y%
NEXT
NEXT
SOUND 17,-8,53,2
SOUND 1,-8,69,2
SOUND 1,-8,81,3
COLOUR 2:PRINT TAB(4,23);al$;"    L  ";ah$
COLOUR 3:PRINT TAB(4,25);"19 Programme     Q Ende"
PRINT TAB(4,27);"G Tour   B Buch   Leer Auswahl"
ENDPROC
DEF PROCt(f%)
LOCAL i%,a$,q%,r%
q%=14
IF f%=15 q%=18
REPEAT
CLS
COLOUR 2
IF f%=1 THEN
PRINT TAB(1,1);"KASSETTEN-TOUR    INTRO"
COLOUR 1:PRINT TAB(1,3);"SEITE A"
PRINT TAB(1,13);"SEITE B"
ELSE
PRINT TAB(1,1);"BUCH-TOUR    Vier Experimente"
ENDIF
FOR i%=f% TO q%
r%=4+i%-f%
IF f%=1 AND i%>=9 r%+=2
COLOUR 3
PRINT TAB(2,r%);RIGHT$("0"+STR$(i%-f%+1),2);"  ";FNl$(e$(s%(i%)))
IF (S% AND (1 << s%(i%)))<>0 COLOUR 1:PRINT TAB(23,r%);"besucht"
NEXT
COLOUR 1:PRINT TAB(1,21);"Nimm dir Zeit zum Ausprobieren."
COLOUR 3:PRINT TAB(1,22);"Q führt zur nächsten Station."
PRINT TAB(1,23);"Bei Texteingabe danach Enter."
IF f%=1 THEN
IF V%=&434C4B THEN
PRINT TAB(1,25);"Die Uhr läuft. T zum Stellen."
ELSE
PRINT TAB(1,25);"T stellt die Uhr für CLOCK."
ENDIF
ENDIF
COLOUR 2:PRINT TAB(1,27);"Leer Start   Q Menü"
IF f%=1 PRINT TAB(1,29);"2 direkt zu Seite B";TAB(21,29);"H Einstieg"
PRINT TAB(23,27);"L ";ah$
a$=FNl$(GET$)
IF a$="Q" ENDPROC
IF a$="L" AND f%=1 PROCaa(-2)
IF a$="L" AND f%=15 PROCaa(-3)
IF a$="T" AND f%=1 PROCak
IF a$="2" AND f%=1 PROCaf(9):ENDPROC
IF a$="H" AND f%=1 PROCbm
UNTIL a$=" " OR a$=CHR$(13)
PROCaf(f%)
ENDPROC
DEF PROCaf(n%)
LOCAL f%,q%,a$,c%
f%=1:q%=14
IF n%>=15 f%=15:q%=18
REPEAT
c%=s%(n%)
PROCbn(n%,f%,q%,c%)
a$=FNl$(GET$)
IF a$="Q" OR a$="M" T%=0:ENDPROC
IF a$="L" PROCaa(n%)
IF a$="R" AND T%>=f% AND T%<=q% THEN
n%=T%:c%=s%(n%):a$=CHR$(13)
ENDIF
IF a$=CHR$(13) OR a$=" " THEN
U%=c%:Y%=FNo(c%):T%=n%
h%=U%:o%=Y%
PROCam(e$(c%))
ENDPROC
ENDIF
IF a$=CHR$(137) OR a$="N" n%+=1
IF a$=CHR$(136) OR a$="P" n%-=1
IF n%>q% n%=f%
IF n%<f% n%=q%
UNTIL FALSE
ENDPROC
DEF PROCbn(n%,f%,q%,c%)
LOCAL i%,aj$,x%
CLS
aj$="SEITE A"
IF n%>=9 aj$="SEITE B"
IF n%>=15 aj$="BUCH"
COLOUR 1
PRINT TAB(1,1);aj$;"    ";n%-f%+1;" von ";q%-f%+1
FOR i%=f% TO q%
x%=44+(i%-f%)*84
GCOL 0,1
RECTANGLE x%,898,64,18
IF (S% AND (1 << s%(i%)))<>0 RECTANGLE FILL x%,898,64,18
IF i%=n% GCOL 0,2:RECTANGLE FILL x%,890,64,34
NEXT
COLOUR 2:PRINT TAB(1,6);FNl$(e$(c%))
COLOUR 3:PRINT TAB(1,8);j$(c%)
COLOUR 1:PRINT TAB(1,11);"TASTEN"
COLOUR 3:PRINT TAB(1,12);k$(c%)
COLOUR 1:PRINT TAB(1,15);"PROBIER MAL"
COLOUR 3
CASE c% OF
WHEN 2:PRINT TAB(1,16);"Spiel C V B N M. Enter spielt es ab."
WHEN 15:PRINT TAB(1,16);"GRID mit F 3; R 90; F 5 bis (6,4)."
OTHERWISE:PRINT TAB(1,16);m$(c%)
ENDCASE
PRINT TAB(1,20);"Q beendet die Station."
IF T%>=f% AND T%<=q% PRINT TAB(1,22);"R wiederholt ";FNl$(e$(s%(T%)))
COLOUR 2:PRINT TAB(1,25);"Enter/Leer zum Start"
COLOUR 3:PRINT TAB(1,27);"Links/Rechts blättern   Q Menü"
PRINT TAB(28,25);"L ";ah$
PRINT TAB(1,29);"Quelle  ";e$(c%);"-de.bas"
ENDPROC
DEF PROCbm
LOCAL a$,ac%,i%,x%
CLS
COLOUR 2:PRINT TAB(1,1);"EINSTIEG    Wer hält das Band an?"
GCOL 0,1:RECTANGLE 124,510,1032,360
FOR i%=0 TO 1
x%=388+i%*504
GCOL 0,1:CIRCLE x%,690,122
GCOL 0,3:CIRCLE x%,690,96-i%*34
GCOL 0,2:CIRCLE FILL x%,690,20
NEXT
GCOL 0,3:LINE 388,594,892,628
COLOUR 3:PRINT TAB(1,18);"Bei manchen Rekordern konnte der"
PRINT TAB(1,19);"Computer den Motor steuern. Andere"
PRINT TAB(1,20);"musste man von Hand bedienen."
COLOUR 1:PRINT TAB(1,23);"1  Ich bediene den Rekorder"
PRINT TAB(1,25);"2  Der Computer steuert ihn"
COLOUR 2:PRINT TAB(1,29);"M Übersicht"
REPEAT
a$=FNl$(GET$)
IF a$="M" OR a$="Q" ENDPROC
UNTIL a$="1" OR a$="2"
ac%=(a$="1")
CLS
COLOUR 2:PRINT TAB(1,2);"EINSTIEG    Laden üben"
COLOUR 3:PRINT TAB(1,6);"INTRO ist da. Läuft das Band weiter,"
PRINT TAB(1,7);"verpassen wir die nächste Datei."
IF ac% THEN
COLOUR 1:PRINT TAB(1,10);"S hält das Band an."
REPEAT
a$=FNl$(GET$)
IF a$="M" OR a$="Q" ENDPROC
UNTIL a$="S"
ELSE
COLOUR 1:PRINT TAB(1,10);"Der Computer hält den Motor an."
ENDIF
COLOUR 3:PRINT TAB(1,13);"Das Band steht. Zeit zum Spielen!"
PRINT TAB(1,16);"Q beendet meist das Programm. Bei"
PRINT TAB(1,17);"Texteingaben folgt nach Q noch Enter."
COLOUR 1:PRINT TAB(1,20);"Probier es aus. Drücke Q."
COLOUR 2:PRINT TAB(1,29);"M Übersicht"
REPEAT
a$=FNl$(GET$)
IF a$="M" ENDPROC
UNTIL a$="Q"
CLS
COLOUR 2:PRINT TAB(1,2);"EINSTIEG    Die Uhr"
COLOUR 3:PRINT TAB(1,7);"Stell die Uhr auf halb neun abends."
PRINT TAB(1,10);"8 + 12 ergibt 20 auf der 24-h-Uhr."
PRINT TAB(1,12);"Tippe 20:30:00 oder 20, dann 30 und 0."
PRINT TAB(1,15);"Schau bei Halt sechs nach, wie viel"
PRINT TAB(1,16);"Zeit seit dem Start vergangen ist."
COLOUR 1:PRINT TAB(1,21);"T Uhr    Leer weiter    M Übersicht"
REPEAT
a$=FNl$(GET$)
IF a$="M" OR a$="Q" ENDPROC
UNTIL a$="T" OR a$=" "
IF a$="T" PROCak
CLS
COLOUR 2:PRINT TAB(1,2);"EINSTIEG    Nächste Datei"
COLOUR 3:PRINT TAB(1,8);"Bereit für KEYBOARD?"
IF ac% THEN
COLOUR 1:PRINT TAB(1,12);"P Band starten    M Übersicht"
ELSE
COLOUR 1:PRINT TAB(1,12);"Leer Motor starten    M Übersicht"
ENDIF
REPEAT
a$=FNl$(GET$)
IF a$="M" OR a$="Q" ENDPROC
UNTIL (ac% AND a$="P") OR (NOT ac% AND a$=" ")
U%=s%(1):T%=1:Y%=FNo(U%)
h%=U%:o%=Y%
PROCam(e$(U%))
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

DEF PROCcontrollerSwitch
LOCAL key$
Z%=0:T%=0
CLS
PRINT "Vorschau. Starte INTRO mit Run Wasm,"
PRINT "um Programme und Sprache zu wechseln."
PRINT "Eine Taste zum Fortfahren."
key$=GET$
ENDPROC
