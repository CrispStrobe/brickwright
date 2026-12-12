REM SPDX-License-Identifier: BSD-3-Clause
PROCmain
END
DEF PROCmain
LOCAL a$
MODE 9
COLOUR 0,0
COLOUR 1,255,96,100
COLOUR 2,126,222,134
COLOUR 3,255,205,75
COLOUR 4,91,156,255
COLOUR 5,238,132,229
COLOUR 6,78,222,218
COLOUR 7,237,242,250
COLOUR 128:COLOUR 7
OFF
PROCbu
PROCbi
PROCbj
REPEAT
a$=FNbk$(INKEY$(5))
IF a$<>"" AND a$<>"Q" PROCbv(a$)
UNTIL a$="Q"
IF NOT aa% AND e%>0 PROCbl:PROCaz
IF NOT aa% PROCat
ON
ENDPROC
DEF PROCbu
PRIVATE bm%
ba%=512
IF NOT bm% DIM h%(511,7):bm%=TRUE
b%=640:c%=480
q%=b%:r%=c%
ak%=b%:al%=c%
ab%=TRUE:l%=1:j%=16
s%=FALSE:ai%=FALSE:f%=0:au%=0
e%=0:am%=FALSE:aa%=FALSE:ac%=0
ad%=FALSE:ae%=FALSE:af%=FALSE
o%=0:aj%=0:bn%=FALSE
d$="Enter setzt Punkte. H zeigt die Übung."
ENDPROC
DEF FNav(bb%,bo%,bp%)
IF bb%<bo% =bo%
IF bb%>bp% =bp%
=bb%
DEF PROCz(dx%,dy%)
LOCAL bc%,bd%
ak%=b%:al%=c%
bc%=FNav(b%+dx%,64,1216)
bd%=FNav(c%+dy%,160,800)
s%=ab% AND e%=0 AND (bc%<>b% OR bd%<>c%)
IF s% AND f%>=ba% THEN
s%=FALSE
d$="Bild voll. U zurück, C neu, P heben."
ENDPROC
ENDIF
b%=bc%:c%=bd%
IF s% THEN
IF ae% AND l%>0 THEN
PROCaw(ak%,al%,6)
ELSE
PROCaw(ak%,al%,0)
ENDIF
ENDIF
ENDPROC
DEF PROCaw(x%,y%,g%)
h%(f%,0)=x%:h%(f%,1)=y%
h%(f%,2)=b%:h%(f%,3)=c%
h%(f%,4)=l%:h%(f%,5)=g%
h%(f%,6)=o%:h%(f%,7)=aj%
f%+=1:au%=f%:ac%=0
s%=TRUE
ENDPROC
DEF FNbq
IF e%=5 =7
IF e%=4 =8+ABS(am%)
IF am% AND e%>1 =e%+2
=e%
DEF FNbe
IF e%=5 =l%>0
IF e%=1 =b%<>q% OR c%<>r%
=b%<>q% AND c%<>r%
DEF PROCbw(g%)
IF f%>=ba% THEN
d$="Bild voll. U zurück, C neu, P heben."
ENDPROC
ENDIF
IF e%=0 q%=b%:r%=c%
e%=g%
d$="Größe ändern. Enter malt. X Abbruch."
ENDPROC
DEF PROCbx
IF e%=5 AND l%=0 d$="Wähle zuerst eine Farbe von 1 bis 7.":ENDPROC
IF NOT FNbe THEN
d$="Für Flächen diagonal bewegen."
IF e%=1 d$="Gehe vom Startpunkt der Linie weg."
ENDPROC
ENDIF
PROCaw(q%,r%,FNbq)
e%=0
d$="Fertig. U entfernt die ganze Form."
ENDPROC
DEF PROCbl
b%=q%:c%=r%
e%=0
d$="Abbruch. Wieder am Startpunkt."
ENDPROC
DEF PROCby(a$)
LOCAL t%,g%
a$=FNbk$(a$)
s%=FALSE:ai%=(e%<>0)
IF LEN(a$)<>1 ENDPROC
IF aa% THEN
aa%=FALSE:ai%=TRUE
ENDPROC
ENDIF
IF a$="H" OR a$="?" aa%=TRUE:ENDPROC
t%=ASC(a$)
IF a$="W" OR t%=139 PROCz(0,j%)
IF a$="A" OR t%=136 PROCz(-j%,0)
IF a$="S" OR t%=138 PROCz(0,-j%)
IF (a$="D" AND NOT ad%) OR t%=137 PROCz(j%,0)
IF a$="J" PROCz(-j%,j%)
IF a$="K" PROCz(j%,j%)
IF a$="N" PROCz(-j%,-j%)
IF a$="M" PROCz(j%,-j%)
IF a$=" " AND e%=0 THEN
ad%=NOT ad%
d$="WASD oder Pfeile. F Linie/Füllung."
IF ad% d$="Pfeile bewegen. D malt. F füllt."
ENDIF
IF a$="D" AND ad% ae%=FALSE:d$="Linien zeichnen. F füllt Zeilen."
IF a$="F" THEN
ae%=NOT ae%
IF ad% ae%=TRUE
d$="Linienmodus. F füllt Zeilen."
IF ae% d$="Füllt bis zur nächsten Farbe."
ENDIF
IF a$="8" THEN
ab%=FALSE:af%=TRUE
d$="Nur bewegen. 0-7 zum Weitermalen."
ENDIF
IF a$="P" THEN
ab%=NOT ab%:af%=FALSE
d$="Stift oben. Formen bleiben möglich."
IF ab% d$="Stift unten. Jetzt frei zeichnen."
ENDIF
IF INSTR("01234567",a$)>0 THEN
IF af% ab%=TRUE:af%=FALSE
l%=VAL(a$)
d$="Farbe: "+FNbz$(l%)
IF l%=0 d$="Radierer. U holt die Farbe zurück."
ENDIF
IF a$="+" OR a$="=" OR a$="]" j%=FNav(j%*2,4,64)
IF a$="-" OR a$="[" j%=FNav(j% DIV 2,4,64)
IF a$="R" o%=(o%+1) MOD 4:d$="R wählt die Achse. U geht zurück."
IF a$="E" aj%=(aj%+1) MOD 3:d$="E ändert die Linien- und Punktdicke."
g%=INSTR("LBOTG",a$)
IF g%>0 PROCbw(g%)
IF e%<>0 THEN
IF a$=" " AND e%>1 AND e%<5 am%=NOT am%
IF t%=13 PROCbx
IF a$="X" OR t%=8 OR t%=127 PROCbl
IF a$="U" OR a$="Y" OR a$="C" d$="Erst Enter zum Zeichnen oder X zurück."
ENDPROC
ENDIF
IF t%=13 THEN
IF f%>=ba% d$="Bild voll. U zurück, C neu, P heben.":ENDPROC
PROCaw(b%,c%,0)
d$="Punkt gesetzt. E ändert seine Größe."
ENDIF
IF a$="U" PROCca
IF a$="Y" PROCcb
IF a$="C" PROCbr
ENDPROC
DEF PROCca
s%=FALSE
IF ac%>0 THEN
au%=ac%:f%=ac%:ac%=0
ai%=TRUE:d$="Bild wieder da. C löscht es erneut."
ENDPROC
ENDIF
IF f%=0 THEN
d$="Noch kein Strich. Male eine Linie."
ENDPROC
ENDIF
f%-=1
b%=h%(f%,0)
c%=h%(f%,1)
ak%=b%:al%=c%
ai%=TRUE
d$="Letzte Form entfernt. Y holt sie."
ENDPROC
DEF PROCcb
s%=FALSE
IF f%>=au% THEN
d$="Nichts zu wiederholen. U geht zurück."
ENDPROC
ENDIF
b%=h%(f%,2)
c%=h%(f%,3)
ak%=b%:al%=c%
f%+=1:ai%=TRUE
d$="In der alten Farbe wiederhergestellt."
ENDPROC
DEF PROCbr
IF f%>0 ac%=f%
f%=0:au%=0:s%=FALSE:ai%=TRUE
d$="Bild gelöscht. Stift wie vorher."
IF ac%>0 d$="U holt das Bild bis zum ersten Strich."
ENDPROC
DEF PROCbv(a$)
LOCAL bs%
bs%=aa%
PROCby(a$)
IF aa% PROCcc:ENDPROC
IF bs% THEN
PROCbi
ELSE
PROCat
PROCaz
ENDIF
PROCbj
ENDPROC
DEF PROCbi
CLS
COLOUR 6
PRINT TAB(0,0);"SKETCH - Zeichne dein Bild"
COLOUR 3
PRINT TAB(32,0);"H Hilfe"
GCOL 0,6
RECTANGLE 48,144,1184,672
PROCat
PROCaz
ENDPROC
DEF PROCch
PROCbr
PROCat
ENDPROC
DEF PROCat
LOCAL i%
GCOL 0,0
RECTANGLE FILL 50,146,1180,668
FOR i%=0 TO f%-1
PROCcd(i%)
NEXT
IF e%>0 AND FNbe THEN
GCOL 0,l%
PROCbt(q%,r%,b%,c%,FNbq,o%,aj%)
ENDIF
ENDPROC
DEF PROCcd(p%)
IF p%<0 OR p%>=f% ENDPROC
GCOL 0,h%(p%,4)
PROCbt(h%(p%,0),h%(p%,1),h%(p%,2),h%(p%,3),h%(p%,5),h%(p%,6),h%(p%,7))
ENDPROC
DEF PROCbt(x%,y%,m%,n%,g%,u%,k%)
PROCax(x%,y%,m%,n%,g%,k%)
IF (u% AND 1)<>0 PROCax(1280-x%,y%,1280-m%,n%,g%,k%)
IF (u% AND 2)<>0 PROCax(x%,960-y%,m%,960-n%,g%,k%)
IF u%=3 PROCax(1280-x%,960-y%,1280-m%,960-n%,g%,k%)
ENDPROC
DEF FNce(x%,y%)
IF bn% =TRUE
ON ERROR LOCAL IF ERR=255 THEN bn%=TRUE:=TRUE ELSE RESTORE ERROR:ERROR ERR,REPORT$
=POINT(x%,y%)=0
DEF PROCax(x%,y%,v%,w%,g%,k%)
LOCAL ag%,ah%
IF g%=6 PLOT 77,v%,w%:ENDPROC
IF g%=7 THEN
IF FNce(v%,w%) PLOT 133,v%,w%
ENDPROC
ENDIF
IF g%>=8 THEN
MOVE x%,y%
IF g%=9 THEN
MOVE v%,y%:PLOT 85,x%,w%
ELSE
DRAW v%,y%:DRAW x%,w%:DRAW x%,y%
ENDIF
ENDPROC
ENDIF
IF g%<2 THEN
PROCcf(x%,y%,v%,w%,k%)
ENDPROC
ENDIF
ag%=ABS(v%-x%):ah%=ABS(w%-y%)
IF v%<x% x%=v%
IF w%<y% y%=w%
IF g%=2 RECTANGLE x%,y%,ag%,ah%
IF g%=4 RECTANGLE FILL x%,y%,ag%,ah%
IF g%=3 ELLIPSE x%+ag%/2,y%+ah%/2,ag%/2,ah%/2
IF g%=5 ELLIPSE FILL x%+ag%/2,y%+ah%/2,ag%/2,ah%/2
ENDPROC
DEF PROCcf(x%,y%,m%,n%,k%)
LOCAL an%,bf,ao%,ap%
IF k%=0 THEN
IF x%=m% AND y%=n% PLOT 69,x%,y%:ENDPROC
MOVE x%,y%:DRAW m%,n%
ENDPROC
ENDIF
an%=k%*6
CIRCLE FILL x%,y%,an%
IF x%=m% AND y%=n% ENDPROC
bf=SQR((m%-x%)^2+(n%-y%)^2)
ao%=INT((n%-y%)*an%/bf+0.5)
ap%=INT((x%-m%)*an%/bf+0.5)
MOVE x%+ao%,y%+ap%:MOVE x%-ao%,y%-ap%
PLOT 85,m%+ao%,n%+ap%:PLOT 85,m%-ao%,n%-ap%
CIRCLE FILL m%,n%,an%
ENDPROC
DEF FNbz$(cg%)
=MID$("RADIER ROT    GRÜN   GELB   BLAU   MAGENTACYAN   WEISS  ",cg%*7+1,7)
DEF PROCaz
LOCAL aq$,i%,bg$,ay%,ar$,as$,u$,k$
COLOUR 6
PRINT TAB(0,1);SPC(39)
IF e%=0 THEN
PRINT TAB(0,1);"G Eimer   T Dreieck   Enter Punkt"
ELSE
PRINT TAB(0,1);"Vorschau    Enter malt    X Abbruch"
ENDIF
u$="aus"
IF o%=1 u$="links-rechts"
IF o%=2 u$="oben-unten"
IF o%=3 u$="beide"
k$="fein"
IF aj%=1 k$="mittel"
IF aj%=2 k$="dick"
PRINT TAB(0,5);SPC(39)
PRINT TAB(0,5);"R Achse ";u$;TAB(21,5);"E Linie ";k$
COLOUR 7
PRINT TAB(0,2);SPC(39)
PRINT TAB(0,2);"X ";b%;"  Y ";c%;"  WEITE ";j%;"  ZÜGE ";f%;"/512"
PRINT TAB(0,3);SPC(39)
PRINT TAB(0,4);SPC(39)
COLOUR 3
as$=d$
IF e%=0 THEN
aq$="LINIE"
IF ae% aq$="FÜLLEN"
IF l%=0 aq$="RADIEREN"
IF NOT ab% aq$="BEWEGEN"
PRINT TAB(0,3);aq$;
IF ad% THEN
PRINT TAB(9,3);"Pfeile D malt F füllt Leer PC"
ELSE
PRINT TAB(9,3);"WASD/Pfeile F füllt Leer Band"
ENDIF
ELSE
IF e%=5 THEN
PRINT TAB(0,3);"EIMER   Auf Schwarz gehen. 1-7 Farbe."
as$="Prüfe die Fläche vor dem Bestätigen."
IF l%=0 as$="Wähle zuerst eine Farbe von 1 bis 7."
ELSE
ar$="LINIE"
IF e%=2 ar$="RECHTECK"
IF e%=3 ar$="OVAL"
IF e%=4 ar$="DREIECK"
PRINT TAB(0,3);ar$;" ";ABS(b%-q%);" x ";ABS(c%-r%)
IF e%>1 THEN
bg$="Leer füllen"
IF am% bg$="Leer für Umriss"
PRINT TAB(20,3);bg$
ENDIF
IF FNbe as$="0-7 Farbe. Pfeile ändern die Vorschau."
ENDIF
ENDIF
COLOUR 7
PRINT TAB(0,4);as$
PRINT TAB(0,28);SPC(39)
PRINT TAB(0,28);" 0 Rad"
IF l%=0 AND NOT af% PRINT TAB(0,28);">"
FOR i%=1 TO 7
ay%=6+(i%-1)*4
COLOUR i%
PRINT TAB(ay%,28);" ";i%
IF l%=i% AND NOT af% PRINT TAB(ay%,28);">"
GCOL 0,i%
RECTANGLE FILL ay%*32+68,104,20,16
NEXT
COLOUR 7
PRINT TAB(33,28);" 8 Geh"
IF af% PRINT TAB(33,28);">"
PRINT TAB(0,29);"P Stift  +/- Schritt  U zurück  Y vor"
PRINT TAB(0,30);"L Linie B Rechteck O Oval C neu Q Ende"
ENDPROC
DEF PROCbj
IF (o% AND 1)<>0 AND b%<>640 PROCbh(1280-b%,c%)
IF (o% AND 2)<>0 AND c%<>480 PROCbh(b%,960-c%)
IF o%=3 AND b%<>640 AND c%<>480 PROCbh(1280-b%,960-c%)
GCOL 0,0
IF e%>0 RECTANGLE q%-8,r%-8,16,16
RECTANGLE FILL b%-12,c%-2,8,4
RECTANGLE FILL b%+4,c%-2,8,4
RECTANGLE FILL b%-2,c%-12,4,8
RECTANGLE FILL b%-2,c%+4,4,8
GCOL 0,7
IF e%>0 RECTANGLE q%-10,r%-10,20,20
LINE b%-12,c%,b%-4,c%
LINE b%+4,c%,b%+12,c%
LINE b%,c%-12,b%,c%-4
LINE b%,c%+4,b%,c%+12
GCOL 0,l%
ENDPROC
DEF PROCbh(x%,y%)
GCOL 0,0:CIRCLE x%,y%,12
GCOL 0,3:CIRCLE x%,y%,8
ENDPROC
DEF PROCcc
CLS
COLOUR 6
PRINT TAB(1,1);"SKETCH    /    Zeichnen mit Tasten"
COLOUR 7
PRINT TAB(1,3);"Pfeile bewegen. +/- ändert die Weite."
PRINT TAB(1,4);"J K schräg nach oben, N M nach unten"
PRINT TAB(1,5);"0 radiert. 1-7 malen in Farbe."
PRINT TAB(1,6);"8 bewegt ohne Strich bis zur Farbwahl."
PRINT TAB(1,7);"P hebt oder senkt den Stift."
PRINT TAB(1,8);"E für die Dicke. Enter setzt Punkte."
PRINT TAB(1,9);"R spiegelt an den goldenen Kreisen."
PRINT TAB(1,10);"F füllt Zeilen, nochmal F für Linien."
PRINT TAB(1,11);"Leertaste wechselt zum Kassettenmodus."
PRINT TAB(1,12);"D malt dort Linien. F füllt Zeilen."
COLOUR 3
PRINT TAB(1,14);"Ein buntes Glasfenster"
COLOUR 7
PRINT TAB(1,15);"1. Drücke in der Mitte dreimal R."
PRINT TAB(1,16);"2. Drücke + + 6 T K K K und Enter."
PRINT TAB(1,17);"3. Gehe mit 8 N N ins Innere."
PRINT TAB(1,18);"4. Mit 5 G siehst du die Füllung."
PRINT TAB(1,19);"5. Enter färbt alle vier Scheiben."
PRINT TAB(1,21);"G füllt nur schwarze Flächen."
PRINT TAB(1,22);"X bricht ab und geht zum Start zurück."
PRINT TAB(1,23);"B Rechteck, O Oval, T Dreieck, L Linie"
PRINT TAB(1,24);"Leer wechselt Füllung und Umriss."
PRINT TAB(1,26);"U geht zurück. Y wiederholt."
PRINT TAB(1,27);"C löscht. U holt dein Bild zurück."
COLOUR 6
PRINT TAB(1,29);"Q Ende    Andere Taste zurück"
ENDPROC
DEF FNbk$(a$)
IF LEN(a$)<>1 =a$
IF ASC(a$)>=97 AND ASC(a$)<=122 =CHR$(ASC(a$)-32)
=a$
