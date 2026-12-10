REM SPDX-License-Identifier: BSD-3-Clause
PROCmain
END
DEF PROCmain
LOCAL h%,m%,s%,z%,a$
MODE 1
COLOUR 0,9,18,30
COLOUR 1,233,239,246
COLOUR 2,98,226,190
COLOUR 3,252,95,95
COLOUR 1
OFF
aa%=3
PROCbj(TIME)
REPEAT
IF NOT ah% THEN
CLS
PRINT "CLOCK - Uhr stellen"
PRINT "Stunde, Minute, Sekunde. Jeweils Enter."
PRINT "Enter für 12:00:00. Q beendet."
PRINT
h%=FNai("Stunde (0-23): ",23)
IF h%=-1 ON:ENDPROC
IF h%=-2 THEN
h%=12:m%=0:s%=0
ELSE
m%=FNai("Minute (0-59): ",59)
IF m%<0 ON:ENDPROC
s%=FNai("Sekunde (0-59): ",59)
IF s%<0 ON:ENDPROC
ENDIF
PROCay(h%,m%,s%,TIME)
ENDIF
z%=-1
REPEAT
PROCaj(TIME)
IF g%<>z% PROCbk:z%=g%
a$=FNak$(INKEY$(5))
IF a$>="1" AND a$<="3" aa%=VAL(a$):z%=-1
IF a$="L" THEN
PROCbl
z%=-1
IF al% a$="Q"
ENDIF
IF a$="4" a$="R"
IF a$=" " aa%=aa% MOD 3+1:z%=-1
UNTIL a$="Q" OR a$="R"
PROCbm(TIME)
ah%=FALSE
UNTIL a$="Q"
ON
ENDPROC
DEF PROCbj(k%)
ah%=(Z%=&454C53 AND V%=&434C4B AND X%>=0 AND X%<86400)
IF NOT ah% ENDPROC
PROCay(X% DIV 3600,(X% DIV 60) MOD 60,X% MOD 60,W%)
PROCaj(k%)
ENDPROC
DEF PROCbm(k%)
IF Z%<>&454C53 ENDPROC
PROCaj(k%)
X%=g%:V%=&434C4B
W%=am%-an%
ENDPROC
DEF FNbn(h%,m%,s%)
=(h%>=0 AND h%<24 AND m%>=0 AND m%<60 AND s%>=0 AND s%<60)
DEF FNbo(c$,ag%)
LOCAL i%,j%,e%
j%=(LEN(c$)>0 AND LEN(c$)<=2)
FOR i%=1 TO LEN(c$)
e%=ASC(MID$(c$,i%,1))
IF e%<48 OR e%>57 j%=FALSE
NEXT
IF j% IF VAL(c$)>ag% j%=FALSE
=j%
DEF FNai(bp$,ag%)
LOCAL c$,j%
REPEAT
PRINT bp$;
c$=FNcontrollerLine$("")
IF FNak$(c$)="Q" =-1
IF c$="" AND ag%=23 =-2
j%=FNbo(c$,ag%)
IF NOT j% PRINT "Ganze Zahl im Bereich eingeben."
UNTIL j%
=VAL(c$)
DEF PROCay(h%,m%,s%,k%)
aa%=3
g%=h%*3600+m%*60+s%
am%=k%
an%=0
ENDPROC
DEF PROCaj(k%)
LOCAL ad,ao,ap%
ad=1.0*k%-am%
IF ad<0 ad=ad+4294967296
ao=an%+ad
ap%=INT(ao/100)
an%=ao-ap%*100.0
g%=(g%+ap%) MOD 86400
am%=k%
ENDPROC
DEF FNae$(bq%)
=RIGHT$("0"+STR$(bq%),2)
DEF FNaz$
=FNae$(g% DIV 3600)+":"+FNae$((g% DIV 60) MOD 60)+":"+FNae$(g% MOD 60)
DEF PROCbk
CLS
COLOUR 2
PRINT TAB(1,0);"CLOCK - Folge den Zeigern"
COLOUR 1
PRINT TAB(1,2);"1 Zeiger  2 Ziffern  3 beide  4 Zeit"
IF aa%=2 THEN
PROCbr
ELSE
IF aa%<>1 COLOUR 2:PRINT TAB(16,4);FNaz$
PROCba(g%,TRUE)
COLOUR 1:PRINT TAB(2,28);"Stunde"
COLOUR 2:PRINT TAB(12,28);"Minute"
COLOUR 3:PRINT TAB(25,28);"Sekunde"
ENDIF
COLOUR 1:PRINT TAB(0,30);"Leer Ansicht  L Übung  R stellen  Q aus"
ENDPROC
DEF PROCba(c%,bs%)
LOCAL i%,r%,f,bb,ab,aq,x%,y%,o$
GCOL 0,2
CIRCLE 640,480,332
FOR i%=0 TO 59
r%=308
IF i% MOD 5=0 r%=292
f=2*PI*i%/60
MOVE 640+r%*SIN(f),480+r%*COS(f)
DRAW 640+318*SIN(f),480+318*COS(f)
NEXT
GCOL 0,1
VDU 5
FOR i%=1 TO 12
f=PI*i%/6:o$=STR$(i%)
x%=640+258*SIN(f)-16*LEN(o$)
y%=496+258*COS(f)
MOVE x%,y%:PRINT o$;
NEXT
VDU 4
aq=c% MOD 60
ab=(c% DIV 60) MOD 60+aq/60
bb=(c% DIV 3600) MOD 12+ab/60
PROCar(bb*PI/6,152,1)
PROCar(ab*PI/30,224,2)
IF bs% PROCar(aq*PI/30,284,3)
GCOL 0,1:CIRCLE FILL 640,480,11
ENDPROC
DEF PROCbr
LOCAL i%,x%,bc$,af$
bc$=FNaz$:x%=96
GCOL 0,2
RECTANGLE 44,316,1192,392
FOR i%=1 TO 8
af$=MID$(bc$,i%,1)
IF af$=":" THEN
GCOL 0,1
CIRCLE FILL x%+32,558,14
CIRCLE FILL x%+32,456,14
x%+=80
ELSE
PROCbt(x%,VAL(af$)):x%+=156
ENDIF
NEXT
COLOUR 2
PRINT TAB(6,24);"STUNDEN"
PRINT TAB(16,24);"MINUTEN"
PRINT TAB(28,24);"SEKUNDEN"
ENDPROC
DEF PROCbt(x%,af%)
LOCAL l%
l%=VAL(MID$("063006091079102109125007127111",af%*3+1,3))
GCOL 0,2
IF l% AND 1 RECTANGLE FILL x%+16,624,94,16
IF l% AND 2 RECTANGLE FILL x%+110,520,16,104
IF l% AND 4 RECTANGLE FILL x%+110,400,16,104
IF l% AND 8 RECTANGLE FILL x%+16,384,94,16
IF l% AND 16 RECTANGLE FILL x%,400,16,104
IF l% AND 32 RECTANGLE FILL x%,520,16,104
IF l% AND 64 RECTANGLE FILL x%+16,504,94,16
ENDPROC
DEF PROCar(f,bd%,bu%)
GCOL 0,bu%
MOVE 640,480
DRAW 640+bd%*SIN(f),480+bd%*COS(f)
ENDPROC
DEF FNak$(a$)
IF LEN(a$)<>1 =a$
IF ASC(a$)>=97 AND ASC(a$)<=122 =CHR$(ASC(a$)-32)
=a$
DEF PROCbl
LOCAL a$
PROCd(0)
REPEAT
PROCbv
a$=FNak$(GET$)
PROCbw(a$)
UNTIL al% OR be%
ENDPROC
DEF PROCd(bx%)
as%=0:al%=FALSE:be%=FALSE
bf%=bx% MOD 12
PROCp(1)
ENDPROC
DEF PROCp(at%)
p%=at%:b$="":au%=FALSE
ac%=FALSE:q%=FALSE:bg%=0:t%=FALSE
n%=0:av%=FALSE:bh%=FALSE
CASE at% OF
WHEN 1:d%=9*60+15:av%=TRUE
WHEN 2:d%=14*60+35
WHEN 3:d%=12*60+50:n%=25
WHEN 4:d%=6*60+7:n%=-20
WHEN 5:d%=18*60+53:av%=TRUE
WHEN 6:d%=23*60+48:n%=37
OTHERWISE:ENDPROC
ENDCASE
IF at%<6 d%=(d%+bf%*60) MOD 1440
aw%=(1440+d%+n%) MOD 1440
u%=(d% DIV 60)*60
ENDPROC
DEF FNbi$(ab%)
=FNae$(ab% DIV 60)+":"+FNae$(ab% MOD 60)
DEF PROCbw(a$)
LOCAL v%,h%,m%,e%
IF a$="Q" al%=TRUE:ENDPROC
IF a$="L" be%=TRUE:ENDPROC
IF p%=7 THEN
IF a$=" " OR a$=CHR$(13) PROCd(bf%+1)
ENDPROC
ENDIF
IF a$="N" OR ((a$=" " OR a$=CHR$(13)) AND q%) PROCp(p%+1):ENDPROC
IF q% OR a$="" ENDPROC
IF a$="H" au%=NOT au%:ENDPROC
IF a$="A" THEN
bh%=TRUE:u%=aw%:b$=""
q%=TRUE:ac%=TRUE:t%=FALSE:ENDPROC
ENDIF
e%=ASC(a$):v%=0
IF e%=136 v%=-1
IF e%=137 v%=1
IF e%=138 v%=-60
IF e%=139 v%=60
IF v%<>0 THEN
u%=(u%+1440+v%) MOD 1440
b$="":t%=FALSE:ac%=FALSE:ENDPROC
ENDIF
IF e%=8 OR e%=127 THEN
IF LEN(b$)>0 b$=LEFT$(b$,LEN(b$)-1)
t%=FALSE:ac%=FALSE:ENDPROC
ENDIF
IF INSTR("0123456789",a$)>0 THEN
IF LEN(b$)=4 b$=""
b$+=a$:t%=FALSE:ac%=FALSE:ENDPROC
ENDIF
IF a$<>CHR$(13) AND a$<>" " ENDPROC
IF LEN(b$)>0 THEN
h%=VAL(LEFT$(b$,2)):m%=VAL(RIGHT$(b$,2))
t%=(LEN(b$)<>4 OR NOT FNbn(h%,m%,0))
IF t% ENDPROC
u%=60*h%+m%:b$=""
ENDIF
bg%+=1:ac%=TRUE
q%=(aw%=u%)
IF q% AND bg%=1 as%+=1
ENDPROC
DEF PROCbv
LOCAL ax%,o$,w$
CLS
COLOUR 2:PRINT TAB(1,0);"UHRÜBUNG     ";as%;" / 6"
IF p%=7 THEN
COLOUR 1:PRINT TAB(2,9);"Sechs Runden geschafft."
PRINT TAB(2,12);"Auf Anhieb";"   ";as%;" / 6"
COLOUR 2:PRINT TAB(2,17);"Leer neue Runde    L zur Uhr"
ENDPROC
ENDIF
COLOUR 1:PRINT TAB(26,0);"Runde ";p%;"/6"
o$="vorm."
IF d%>=720 o$="nachm."
w$="Lies die Uhr ab"
IF n%>0 w$=STR$(n%)+" Minuten später"
IF n%<0 w$=STR$(-n%)+" Minuten früher"
IF av% THEN
ax%=u%:w$="Stell die Zeiger auf "+FNbi$(aw%)
ELSE
ax%=d%:w$=w$+"   ("+o$+")"
ENDIF
PRINT TAB(1,2);w$
IF au% THEN
COLOUR 2:PRINT TAB(1,3);"Ein Strich = 1 Min. Eine Zahl = 5 Min."
ELSE
PRINT TAB(1,3);"SSMM oder Pfeile. Enter zum Prüfen."
ENDIF
COLOUR 2:PRINT TAB(1,4);"Tipp   ";
IF LEN(b$)>0 THEN PRINT LEFT$(b$+"____",4); ELSE PRINT FNbi$(u%);
IF t% COLOUR 3:PRINT TAB(16,4);"0000 bis 2359 eingeben"
IF ac% AND NOT q% COLOUR 3:PRINT TAB(16,4);"Versuch es erneut"
IF q% THEN
IF bh% THEN PRINT TAB(16,4);"Lösung. Enter weiter" ELSE PRINT TAB(16,4);"Richtig! Enter weiter"
ENDIF
PROCba(ax%*60,FALSE)
COLOUR 1:PRINT TAB(1,28);"Auf/ab Stunden   Links/rechts Minuten"
COLOUR 2:PRINT TAB(1,29);"H Tipp   A Lösung   N weiter"
COLOUR 1:PRINT TAB(1,30);"L zur Uhr   Q Ende"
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
