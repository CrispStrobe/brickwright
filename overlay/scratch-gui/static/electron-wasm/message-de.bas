REM SPDX-License-Identifier: BSD-3-Clause
PROCmain
END
DEF PROCmain
LOCAL b$,d%
MODE 1
OFF
COLOUR 0,9,18,30
COLOUR 1,103,216,172
COLOUR 2,255,204,102
COLOUR 3,234,240,249
d%=FALSE
PROCp
REPEAT
PROCq(d%)
IF f% AND e% THEN b$=INKEY$(40) ELSE b$=GET$
IF b$="q" OR b$="Q" ON:ENDPROC
IF b$="l" OR b$="L" THEN
IF NOT f% THEN
h%=d%:a%=40
IF d% a%=0
c$=""
ENDIF
f%=NOT f%:e%=FALSE
ELSE
IF f% THEN
PROCs(b$)
ELSE
IF b$=CHR$(136) OR b$="b" OR b$="B" THEN
d%=FALSE
ELSE
IF d% ON:ENDPROC
d%=TRUE
ENDIF
ENDIF
ENDIF
UNTIL FALSE
ENDPROC
DEF PROCj(d%)
PROCp
PROCq(d%)
ENDPROC
DEF PROCq(d%)
LOCAL i%,x%,m,k%,j$,l%,n
CLS
IF f% d%=h%
j$="A"
IF d% j$="B"
COLOUR 1:PRINT TAB(2,1);"MESSAGE - Seitenwechsel"
GCOL 0,1
RECTANGLE 204,510,872,384
RECTANGLE 216,522,848,360
GCOL 0,3
RECTANGLE FILL 260,578,760,244
GCOL 0,2:RECTANGLE FILL 260,786,760,36
FOR i%=0 TO 1
x%=438+404*i%
k%=100
IF (i%=0)<>d% k%=70
IF f% THEN
l%=a%
IF i%=0 l%=40-l%
k%=INT(SQR(3600+160*l%))
n=a%*PI/9
ENDIF
GCOL 0,0:CIRCLE FILL x%,686,k%
GCOL 0,3:CIRCLE FILL x%,686,42
GCOL 0,0
FOR m=0 TO 5
CIRCLE FILL x%+26*COS(m*PI/3+n),686+26*SIN(m*PI/3+n),8
NEXT
NEXT
GCOL 0,0
RECTANGLE FILL 550,646,180,80
COLOUR 2:PRINT TAB(17,10);" S. ";j$
COLOUR 3
IF f% THEN PROCt:ENDPROC
PRINT TAB(2,30);"L  Rekorder ausprobieren"
IF NOT d% THEN
PRINT TAB(2,18);"Seite A ist zu Ende."
PRINT TAB(2,20);"Stoppe den Rekorder und drehe die"
PRINT TAB(2,21);"Kassette um, ohne zu spulen. Jetzt"
PRINT TAB(2,22);"kannst du Seite B abspielen."
PRINT TAB(2,25);"Hier reicht dazu ein Tastendruck."
COLOUR 2:PRINT TAB(2,28);"Leertaste wenden   Q Ende"
ELSE
PRINT TAB(2,17);"Fünf Programme auf Seite B"
PRINT TAB(3,19);"PATTERNS       Symmetrie entdecken"
PRINT TAB(3,20);"MARSLANDER     Fracht ausliefern"
PRINT TAB(3,21);"BUGZAP         Im richtigen Moment"
PRINT TAB(3,22);"ISLAND         Den Wind ändern"
PRINT TAB(3,23);"PLANETS        Tiefe erkunden"
COLOUR 1
IF Z%=&454C53 AND T%=8 THEN
PRINT TAB(2,26);"Weiter geht es mit PATTERNS."
ELSE
PRINT TAB(2,26);"In INTRO G, Enter, dann 2 drücken."
ENDIF
COLOUR 2:PRINT TAB(2,28);"Leer weiter   B umdrehen   Q Ende"
ENDIF
ENDPROC
DEF PROCp
f%=FALSE:e%=FALSE:h%=FALSE:a%=40
g%=0:o%=0:c$=""
ENDPROC
DEF FNr$(u%)
CASE u% OF
WHEN 0:="PATTERNS"
WHEN 1:="MARSLANDER"
WHEN 2:="BUGZAP"
WHEN 3:="ISLAND"
WHEN 4:="PLANETS"
ENDCASE
=""
DEF PROCs(b$)
IF b$="" AND e% THEN
a%+=1
IF a%>=40 THEN e%=FALSE:c$="Bandende. Der Rekorder hält an."
ENDPROC
ENDIF
IF ASC(b$)>=97 AND ASC(b$)<=122 b$=CHR$(ASC(b$)-32)
CASE b$ OF
WHEN "S":e%=FALSE:c$="Stopp. Jetzt wenden oder spulen."
WHEN "N":g%=(g%+1) MOD 5:c$=""
WHEN "P"
IF e% THEN c$="Vorher mit S das Band anhalten.":ENDPROC
IF a%=40 THEN c$="Bandende. Wenden oder zurückspulen.":ENDPROC
e%=TRUE
IF NOT h% THEN
c$="Noch auf A. Anhalten und wenden."
ELSE
IF a%=g%*8 THEN
o%=o% OR (1 << g%)
c$="Genau richtig! N für nächste Aufgabe."
ELSE
IF a%<g%*8 THEN c$="Zu früh. Anhalten und vorspulen." ELSE c$="Zu spät. Stopp und zurückspulen."
ENDIF
ENDIF
OTHERWISE
IF e% THEN c$="Vorher mit S das Band anhalten.":ENDPROC
CASE b$ OF
WHEN " ",CHR$(13)
h%=NOT h%
c$="Gewendet. 40 - "+STR$(a%)+" = "+STR$(40-a%)
a%=40-a%
WHEN "R":a%=0:c$="Zum Seitenanfang zurückgespult."
WHEN "F":a%+=8:c$="Ein Abschnitt vorgespult."
WHEN CHR$(136):a%-=1:c$=""
WHEN CHR$(137):a%+=1:c$=""
ENDCASE
IF a%>40 a%=40
IF a%<0 a%=0
ENDCASE
ENDPROC
DEF PROCt
LOCAL i%,x%
GCOL 0,3:MOVE 96,490:DRAW 1120,490
FOR i%=0 TO 5
x%=96+i%*1024 DIV 5
MOVE x%,478:DRAW x%,502
COLOUR 3:PRINT TAB(x% DIV 32,17);i%*8;
IF i%<5 AND (o% AND (1 << i%))<>0 THEN COLOUR 1:PRINT TAB(x% DIV 32+2,17);"OK";
NEXT
GCOL 0,2:CIRCLE FILL 96+a%*1024 DIV 40,490,12
COLOUR 1:PRINT TAB(2,19);"Ziel B  ";FNr$(g%);"   P @ ";g%*8
COLOUR 3:PRINT TAB(2,21);"Stelle ";a%;"/40"
IF e% THEN PRINT TAB(19,21);"LÄUFT" ELSE PRINT TAB(19,21);"STOPP"
IF h% AND a%<40 PRINT TAB(25,21);FNr$(a% DIV 8)
COLOUR 2:PRINT TAB(2,23);c$
COLOUR 3
PRINT TAB(2,25);"P Start   S Stopp   Leer Wenden"
PRINT TAB(2,26);"R Zurück   F +8   Links/Rechts -1/+1"
PRINT TAB(2,28);"N Nächstes Ziel  L Zurück  Q Ende"
COLOUR 1:PRINT TAB(2,30);"Übungsskala mit 40 Einheiten"
ENDPROC
