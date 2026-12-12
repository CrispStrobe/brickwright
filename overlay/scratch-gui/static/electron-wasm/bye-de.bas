REM SPDX-License-Identifier: BSD-3-Clause
PROCmain
END
DEF PROCmain
LOCAL a$,o%,j%
MODE 1
OFF
COLOUR 0,9,18,30
COLOUR 1,99,230,162
COLOUR 2,255,204,102
COLOUR 3,235,240,250
j%=0
IF Z%=&454C53 j%=FNs(S%)
o%=j% MOD 4
PROCt
REPEAT
PROCu(j%,o%)
a$=GET$
IF a$="L" OR a$="l" THEN
PROCv
IF p% a$="Q"
ENDIF
IF a$="n" OR a$="N" o%=(o%+1) MOD 4
UNTIL a$=" " OR a$=CHR$(13) OR a$="q" OR a$="Q"
IF a$=" " OR a$=CHR$(13) THEN
PROCw
a$=GET$
ENDIF
ON
ENDPROC
DEF FNs(z%)
LOCAL i%,d%
d%=0
FOR i%=0 TO 16
IF (z% AND (1 << i%))<>0 d%+=1
NEXT
=d%
DEF PROCu(j%,o%)
LOCAL i%,x%
CLS
COLOUR 1:PRINT TAB(2,2);"BANDENDE"
COLOUR 3:PRINT TAB(2,5);"Vom Tastendruck zum Programm"
IF j%>0 THEN
PRINT TAB(2,8);"Programme besucht   ";j%;" / 17"
FOR i%=0 TO 16
x%=72+i%*66
GCOL 0,1
RECTANGLE x%,670,48,32
IF i%<j% RECTANGLE FILL x%,670,48,32
NEXT
ELSE
PRINT TAB(2,8);"Ein Bild, ein Lied, ein Rätsel..."
PRINT TAB(2,10);"Was würdest du ändern?"
ENDIF
COLOUR 2:PRINT TAB(2,14);"PROBIER ES AUS    ";o%+1;" / 4"
COLOUR 3
CASE o% OF
WHEN 0
PRINT TAB(2,17);"Setze in de-piano.bas pianoTempo%=90."
PRINT TAB(2,19);"Wie klingt die Melodie jetzt?"
WHEN 1
PRINT TAB(2,17);"In de-clock.bas roten Zeiger kürzen."
PRINT TAB(2,19);"Welcher Zeiger ist nun am längsten?"
WHEN 2
PRINT TAB(2,17);"Halbiere sketchStep% in de-sketch.bas"
PRINT TAB(2,19);"Gelingt dir eine kleinere Treppe?"
OTHERWISE
PRINT TAB(2,17);"Schreib in de-keyboard.bas einen Satz"
PRINT TAB(2,19);"zum Üben für jemand anderen."
ENDCASE
COLOUR 1:PRINT TAB(2,24);"N andere Idee    Leertaste Abschied"
COLOUR 3:PRINT TAB(2,27);"Q Ende"
COLOUR 2:PRINT TAB(2,29);"L  Gestalte deinen Abschied"
ENDPROC
DEF PROCw
CLS
COLOUR 1
PRINT TAB(9,15);"Bis zum nächsten Mal!"
SOUND 17,-7,81,3
SOUND 1,-7,69,3
SOUND 1,-7,53,6
COLOUR 3
PRINT TAB(8,28);"Eine Taste zum Beenden"
ENDPROC
DEF PROCt
p%=FALSE:r%=FALSE
PROCaa
ENDPROC
DEF PROCaa
k$="Bis zum nächsten Mal!"
e%=3:f%=81:g%=1:l%=0
ENDPROC
DEF PROCq(b$,d%,h%,m%)
IF LEN(b$)>22 OR b$="" OR INSTR(b$,CHR$(34))>0 ENDPROC
IF d%<1 OR d%>6 OR h%<53 OR h%>129 OR m%<1 OR m%>3 ENDPROC
IF b$=k$ AND d%=e% AND h%=f% AND m%=g% ENDPROC
ab$=k$:ac%=e%:ad%=f%:ae%=g%
r%=TRUE
k$=b$:e%=d%:f%=h%:g%=m%:l%=0
ENDPROC
DEF PROCaf(a$)
LOCAL d%,h%,m%,n%
d%=e%:h%=f%:m%=g%
CASE a$ OF
WHEN "Q":p%=TRUE
WHEN "D":PROCq("Bis zum nächsten Mal!",3,81,1)
WHEN "U"
IF r% PROCq(ab$,ac%,ad%,ae%)
WHEN "R","S"
n%=l%+1
IF a$="R" OR n%>e% n%=1
REPEAT
IF n%=1 THEN SOUND 17,-7,f%,3 ELSE SOUND 1,-7,f%,3
l%=n%:n%+=1
UNTIL a$="S" OR n%>e%
OTHERWISE
CASE a$ OF
WHEN CHR$(136):d%-=1
WHEN CHR$(137):d%+=1
WHEN CHR$(139):h%+=4
WHEN CHR$(138):h%-=4
WHEN "1","2","3":m%=VAL(a$)
ENDCASE
PROCq(k$,d%,h%,m%)
ENDCASE
ENDPROC
DEF PROCv
LOCAL a$
REPEAT
PROCag
a$=GET$
IF ASC(a$)>=97 AND ASC(a$)<=122 a$=CHR$(ASC(a$)-32)
IF a$=CHR$(13) THEN
PROCah
p%=TRUE
ELSE
IF a$="E" THEN PROCai ELSE PROCaf(a$)
ENDIF
UNTIL a$=" " OR p%
ENDPROC
DEF PROCai
LOCAL a$,b$,c%
b$=""
REPEAT
COLOUR 3:PRINT TAB(1,24);"22 Zeichen ohne Anführungszeichen. "
PRINT TAB(1,25);SPC(37)
PRINT TAB(1,25);">";b$;"_"
PRINT TAB(1,26);"Enter übernimmt. Leer behält Text."
a$=GET$:c%=ASC(a$)
IF c%=8 OR c%=127 THEN
IF LEN(b$)>0 b$=LEFT$(b$,LEN(b$)-1)
ELSE
IF ((c%>=32 AND c%<=126 AND c%<>34) OR c%>=192) AND LEN(b$)<22 b$+=a$
ENDIF
UNTIL c%=13
PROCq(b$,e%,f%,g%)
ENDPROC
DEF PROCag
LOCAL i%,x%,y%
CLS
COLOUR 1:PRINT TAB(1,1);"BYE   /   BASIC-Werkstatt"
COLOUR 3
PRINT TAB(2,4);"10 COLOUR ";g%
PRINT TAB(2,5);"20 FOR I%=1 TO ";e%
PRINT TAB(2,6);"30 PRINT ";CHR$(34);k$;CHR$(34)
PRINT TAB(2,7);"40 SOUND 1,-7,";f%;",3"
PRINT TAB(2,8);"50 NEXT"
COLOUR 2
PRINT TAB(1,11);"AUSGABE";TAB(22,11);"I% = ";l%;" / ";e%
IF l%=0 THEN
COLOUR 3:PRINT TAB(2,15);"Drücke S. Was wird R tun?"
ELSE
COLOUR g%
FOR i%=1 TO l%
PRINT TAB(2,12+i%);k$
x%=844+(f%-53)*4:y%=1024-(13+i%)*32+12
GCOL 0,g%:CIRCLE FILL x%,y%,11
MOVE x%+11,y%:DRAW x%+11,y%+21
NEXT
ENDIF
COLOUR 2
IF l%=e% THEN
PRINT TAB(1,21);"Schleife beendet. S startet neu."
ELSE
PRINT TAB(1,21);"Nächster Durchlauf ";l%+1
ENDIF
COLOUR 3
PRINT TAB(1,24);"E Text    1-3 Farbe    D Standard"
PRINT TAB(1,25);"Links/Rechts Anzahl  Auf/Ab Tonhöhe"
PRINT TAB(1,26);"S Schritt  R Start  U Vor/Zurück"
COLOUR 1:PRINT TAB(1,29);"Enter Finale   Leer Zurück   Q Ende"
ENDPROC
DEF PROCah
LOCAL i%,x%,y%,a$
CLS
COLOUR g%
x%=(40-LEN(k$)) DIV 2
FOR i%=1 TO e%
y%=14-e%+2*i%
PRINT TAB(x%,y%);k$
SOUND 1,-7,f%,3
NEXT
COLOUR 3:PRINT TAB(8,28);"Eine Taste zum Beenden"
a$=GET$
ENDPROC
