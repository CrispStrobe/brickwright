REM SPDX-License-Identifier: BSD-3-Clause
PROCmain
END
DEF PROCmain
LOCAL a$,bc%
MODE 9
OFF
COLOUR 0,10,15,27
COLOUR 7,233,239,245
COLOUR 8,87,220,204
COLOUR 9,255,201,85
COLOUR 128:COLOUR 7
bc%=RND(-1-ABS(TIME MOD 1000000))
PROCca
REPEAT
a$=FNbd$(INKEY$(3))
IF a$<>"" AND a$<>"Q" PROCcb(a$)
IF a$<>"Q" AND NOT ah% AND NOT p% AND c%<160 PROCbe(4)
UNTIL a$="Q"
ON
ENDPROC
DEF PROCcc
bp%=FALSE:ah%=FALSE:ai$=""
PROCbf
ENDPROC
DEF PROCbf
q%=FALSE
r%=RND(4)
b%=RND(3)
k=280+RND(56)
f%=2+RND(11)
z=RND(1)*2*PI
h%=3+RND(9)
m%=TRUE:p%=FALSE:ab%=FALSE
s$="":v$=""
c%=0:ac%=0
ENDPROC
DEF PROCca
PROCcc
PROCbq
ENDPROC
DEF PROCv(bg$)
LOCAL bh%,br%
bh%=r%:br%=ab%
PROCbf
v$=bg$:b%=4:ab%=br%
f%+=VAL(LEFT$(bg$,1))
h%+=VAL(RIGHT$(bg$,1))
IF r%=bh% r%=1+bh% MOD 4
ENDPROC
DEF PROCcd
ce%=b%:cf%=f%:cg%=h%
ch%=r%:ci%=m%
cj$=v$:ck%=c%
cl=z:cm=k
bp%=TRUE:p%=TRUE:ai$="Gespeichert. B Tausch"
ENDPROC
DEF PROCcn
IF NOT bp% ai$="Erst S zum Speichern":ENDPROC
SWAP ce%,b%:SWAP cf%,f%
SWAP cg%,h%:SWAP ch%,r%
SWAP ci%,m%:SWAP cj$,v$
SWAP ck%,c%:SWAP cl,z:SWAP cm,k
ac%=(c%+15) DIV 16
p%=TRUE:j%=TRUE
ENDPROC
DEF PROCco
LOCAL bs%,bt%
q%=FALSE
IF v$<>"" PROCv(v$):ENDPROC
bs%=f%:bt%=h%
REPEAT
f%=RND(11):h%=RND(13)
UNTIL (f%<>bs% OR h%<>bt%) AND f%<>h%
z=RND(1)*2*PI:r%=1+(r%+RND(3)-1) MOD 4
s$="":c%=0:ac%=0:p%=FALSE
ENDPROC
DEF PROCbu
z=PI/6:k=318:r%=1
m%=b%<5
f%=7:h%=9
IF b%=5 f%=3:h%=2
IF b%=6 f%=1:h%=5
IF b%=7 f%=2:h%=7
IF b%=8 f%=2:h%=1
v$="":j%=TRUE
ENDPROC
DEF PROCcp(a$)
LOCAL n%,bc%
j%=FALSE:au%=FALSE
IF LEN(a$)<>1 ENDPROC
a$=FNbd$(a$):n%=ASC(a$)
IF a$="H" ah%=NOT ah%:j%=TRUE:ENDPROC
IF ah% THEN
IF a$="F" THEN
b%=1+b% MOD 8
s$="":ai$="":PROCbu
ELSE
ah%=FALSE:j%=TRUE
ENDIF
ENDPROC
ENDIF
ai$=""
IF a$="G" THEN
q%=NOT q%:j%=TRUE:p%=TRUE
IF q% AND c%=0 c%=1:ac%=1
ENDPROC
ENDIF
IF a$="J" PROCco:j%=TRUE:ENDPROC
IF a$="S" s$="":PROCcd:ENDPROC
IF a$="B" s$="":PROCcn:ENDPROC
IF a$="F" OR a$="D" THEN
IF a$="F" b%=1+b% MOD 8
s$="":PROCbu
IF c%=0 OR a$="D" c%=160:ac%=10
ENDPROC
ENDIF
IF a$="U" THEN
IF c%>0 c%-=1
ac%=(c%+15) DIV 16
j%=TRUE:p%=TRUE:ENDPROC
ENDIF
IF n%>=48 AND n%<=57 THEN
IF s$="" THEN
s$=a$
ELSE
PROCv(s$+a$)
j%=TRUE
ENDIF
ENDPROC
ENDIF
IF n%=8 OR n%=127 OR a$="X" s$="":ENDPROC
IF a$="N" OR a$="R" THEN
IF a$="R" bc%=RND(-1-ABS(TIME MOD 1000000))
PROCbf
j%=TRUE
ENDPROC
ENDIF
IF (a$="P" OR n%=13) AND q% q%=FALSE:j%=TRUE
IF a$="P" AND c%<160 p%=NOT p%
IF n%=13 OR (a$=" " AND c%=160) OR (a$="P" AND c%=160) THEN
c%=0:ac%=0:p%=FALSE:j%=TRUE
ENDIF
IF a$=" " p%=TRUE:au%=TRUE
IF a$="V" ab%=NOT ab%:j%=TRUE
IF a$="M" m%=NOT m%:j%=TRUE
IF a$="C" r%=1+r% MOD 4:j%=TRUE
IF n%>=136 AND n%<=139 THEN
IF n%=136 AND f%>1 f%-=1
IF n%=137 AND f%<30 f%+=1
IF n%=138 AND h%>1 h%-=1
IF n%=139 AND h%<30 h%+=1
j%=TRUE
ENDIF
ENDPROC
DEF PROCcb(a$)
PROCcp(a$)
IF ah% PROCq:ENDPROC
IF q% AND au% THEN
c%+=1:ac%=(c%+15) DIV 16
j%=TRUE:au%=FALSE
ENDIF
IF j% THEN
PROCbq
ELSE
PROCbi
ENDIF
IF au% PROCbe(1)
ENDPROC
DEF PROCaj
CASE r% OF
WHEN 1
aj$="Riff"
COLOUR 1,61,123,237:COLOUR 2,26,218,223:COLOUR 3,70,231,167
COLOUR 4,255,218,83:COLOUR 5,255,125,91:COLOUR 6,238,84,129
WHEN 2
aj$="Frost"
COLOUR 1,81,86,211:COLOUR 2,74,135,246:COLOUR 3,90,198,251
COLOUR 4,160,249,241:COLOUR 5,83,219,183:COLOUR 6,21,171,183
WHEN 3
aj$="Blüte"
COLOUR 1,163,98,235:COLOUR 2,251,141,220:COLOUR 3,253,103,165
COLOUR 4,255,173,119:COLOUR 5,254,229,105:COLOUR 6,146,213,136
WHEN 4
aj$="Glut"
COLOUR 1,208,54,110:COLOUR 2,246,76,78:COLOUR 3,255,135,48
COLOUR 4,255,187,73:COLOUR 5,253,239,131:COLOUR 6,249,156,156
ENDCASE
ENDPROC
DEF FNb$
CASE b% OF
WHEN 1:="Windrad"
WHEN 2:="Zöpfe"
WHEN 3:="Blätter"
WHEN 4:="Fächer"
WHEN 5:="Lissajous"
WHEN 6:="Rose"
WHEN 7:="Doppelrad"
ENDCASE
="Sehnenrad"
DEF PROCq
CLS
COLOUR 8
PRINT TAB(0,0);"MUSTER / LABOR"
PRINT TAB(0,2);b%;"/8 ";FNb$
COLOUR 7
CASE b% OF
WHEN 1,2,3
PRINT TAB(0,5);"Eine Linie dreht sich in vier Ecken."
PRINT TAB(0,7);"M spiegelt jede dieser Linien."
PRINT TAB(0,9);"Versuche erst 10, dann 9 Grad."
PRINT TAB(0,11);"Wie oft kommt jeder Winkel vor?"
WHEN 4
PRINT TAB(0,5);"Vier Fächer füllen das Blatt."
PRINT TAB(0,7);"Weite verschiebt zwei Startpunkte."
PRINT TAB(0,9);"Wo siehst du Wellen an den Enden?"
PRINT TAB(0,11);"Zwei Ziffern für einen neuen Entwurf."
WHEN 5
PRINT TAB(0,5);"Ein Punkt schwingt quer und aufwärts."
PRINT TAB(0,7);"Winkel zählt waagrechte Schwingungen."
PRINT TAB(0,9);"Welle zählt senkrechte Schwingungen."
PRINT TAB(0,11);"Vergleiche 3 und 2 mit 6 und 4."
WHEN 6
PRINT TAB(0,5);"Winkel zählt Runden um die Mitte."
PRINT TAB(0,7);"Welle zählt den Wechsel des Radius."
PRINT TAB(0,9);"Winkel auf 1. Welle auf 5, dann 6."
PRINT TAB(0,11);"Wie viele Blätter zählst du?"
WHEN 7
PRINT TAB(0,5);"Zwei Arme drehen sich gegenläufig."
PRINT TAB(0,7);"Winkel bewegt den längeren Arm."
PRINT TAB(0,9);"Welle bewegt den kürzeren Arm."
PRINT TAB(0,11);"Versuche 2 und 7. Dann 3 und 6."
WHEN 8
PRINT TAB(0,5);"Nummeriere 160 Punkte am Kreis."
PRINT TAB(0,7);"Verbinde jeden mit Nummer mal Winkel"
PRINT TAB(0,9);"plus Welle. Ab 160 von vorn."
PRINT TAB(0,11);"Vergleiche Winkel 2, 3 und 4."
ENDCASE
COLOUR 9
PRINT TAB(0,14);"D Vorlage   F nächste Form"
PRINT TAB(0,16);"Enter neu zeichnen    U zurück"
COLOUR 7
PRINT TAB(0,18);"J würfelt eine neue Variante aus."
PRINT TAB(0,20);"S merkt sich den aktuellen Stand."
PRINT TAB(0,21);"Ändere ihn. B tauscht beide Bilder."
PRINT TAB(0,23);"S ersetzt das gemerkte Bild."
PRINT TAB(0,25);"N Zufallsbild   R neuer Zufallsstart"
PRINT TAB(0,27);"G zeigt, wie jeder Schritt entsteht."
COLOUR 8
PRINT TAB(0,29);"H zurück   F nächste Form   Q Ende"
ENDPROC
DEF PROCbq
LOCAL i%,aq$
PROCaj
CLS
bj%=24:bk%=176:bl%=1230:bm%=662
IF ab% THEN
bj%=0:bk%=0:bl%=1278:bm%=1022
ELSE
COLOUR 8
PRINT TAB(0,0);"PATTERNS"
COLOUR 7
PRINT TAB(33,0);"Q Ende"
aq$="Winkel"
IF b%=4 aq$="Weite"
PRINT TAB(0,2);FNbd$(LEFT$(aq$,1));MID$(aq$,2);" ";f%;"   Welle ";h%;
IF b%<5 THEN
IF m% THEN PRINT TAB(23,2);"8 Linien/Gruppe" ELSE PRINT TAB(23,2);"4 Linien/Gruppe"
ELSE
IF m% THEN PRINT TAB(23,2);"2 Linien/Gruppe" ELSE PRINT TAB(23,2);"1 Linie/Gruppe"
ENDIF
PRINT TAB(0,4);aj$
FOR i%=1 TO 6
GCOL 0,i%:RECTANGLE FILL 192+(i%-1)*52,874,44,14
NEXT
PRINT TAB(0,1);"F Form  D Vorlage J neu  U zurück  H ?"
PRINT TAB(0,27);"Links/rechts ";aq$;TAB(21,27);"Auf/ab Welle"
PRINT TAB(0,28);"M spiegeln  C Farben  Enter wiederholen"
PRINT TAB(0,29);"P Pause   Leer Schritt   V Vollbild"
PRINT TAB(0,30);"S merken   B Tausch   N neu   X Abbruch"
COLOUR 8
IF q% THEN
PRINT TAB(0,31);"G aus   Leer weiter   U zurück";
ELSE
PRINT TAB(0,31);"Zwei Ziffern für Fächer   G Aufbau";
ENDIF
ENDIF
IF c%>0 THEN
FOR i%=0 TO c%-1
PROCbv(i%)
NEXT
IF q% PROCcq(c%-1)
ENDIF
PROCbi
ENDPROC
DEF PROCbi
LOCAL ak$,av$
IF ab% ENDPROC
ak$=FNb$+"  00-99"
IF v$<>"" ak$="Fächer "+v$+"   Neu: __"
IF ai$<>"" ak$=ai$
IF s$<>"" ak$="Zweite Ziffer: "+s$+"_"
COLOUR 9
PRINT TAB(11,0);ak$;SPC(21-LEN(ak$))
av$="Zeichne"
IF p% av$="Pause"
IF c%=160 av$="Fertig"
COLOUR 8
PRINT TAB(18,4);SPC(21)
PRINT TAB(18,4);av$;"  ";c%;"/160"
COLOUR 7
ENDPROC
DEF PROCaw(aa,w)
al=aa*COS(w)
am=aa*SIN(w)
ENDPROC
DEF PROCm(x,y,l%,o%)
IF o% x=-x
l%=l% MOD 4
IF l%=0 ar=x:as=y
IF l%=1 ar=-y:as=x
IF l%=2 ar=-x:as=-y
IF l%=3 ar=y:as=-x
ENDPROC
DEF PROCbw(g%)
LOCAL w,ae,aa,ax,ay
w=z+g%*f%*PI/180
ae=g%*h%*PI/180
aa=72+(k-72)*(1+SIN(ae))/2
ax=k:ay=f%*PI/60
IF b%=2 THEN
ax=k*(0.8+0.2*COS(ae))
ay=PI/3+SIN(ae)/2
ENDIF
IF b%=3 THEN
aa=k*(0.65+0.32*COS(ae))
ax=k*(0.65-0.32*COS(ae))
ay=0.7*SIN(ae)
ENDIF
PROCaw(aa,w)
af=al:ag=am
PROCaw(ax,w+ay)
an=al:ao=am
ENDPROC
DEF PROCad(x1,y1,x2,y2,o%)
IF o% x1=1-x1:x2=1-x2
MOVE bj%+bl%*x1,bk%+bm%*y1
DRAW bj%+bl%*x2,bk%+bm%*y2
ENDPROC
DEF PROCcr(g%)
LOCAL t,u,bn,o%
t=g%/159
u=t+0.3*t*(1-t)*SIN(z+t*PI*h%/2)
bn=f%/130
FOR o%=0 TO -m%
GCOL 0,1+(g% DIV 12) MOD 6
PROCad(0,0,0.15+0.85*t,1,o%)
PROCad(0,0,1,0.18+0.82*t,o%)
GCOL 0,1+(2+g% DIV 4) MOD 6
PROCad(bn,0,0.25+0.75*u,1,o%)
PROCad(0,bn,1,0.25+0.75*u,o%)
NEXT
ENDPROC
DEF PROCbo(cs%)
LOCAL w,l,at,aa
w=2*PI*cs%/160
l=f%*w:at=h%*w
CASE b% OF
WHEN 5
al=k*SIN(l+z)
am=k*SIN(at)
WHEN 6
aa=k*COS(at)
PROCaw(aa,l)
WHEN 7
al=k*(0.65*COS(l)+0.35*COS(at+z))
am=k*(0.65*SIN(l)-0.35*SIN(at+z))
WHEN 8
PROCaw(k,w)
ENDCASE
ENDPROC
DEF PROCbx(g%,e)
LOCAL az,x,y
az=e
IF b%=5 az=e*1.25
PROCbo(g%)
x=az*al:y=e*am
IF b%=8 THEN
PROCbo((g%*f%+h%) MOD 160)
ELSE
PROCbo(g%+1)
ENDIF
af=x:ag=y
an=az*al:ao=e*am
ENDPROC
DEF PROCct(g%,e,d)
PROCbx(g%,e)
GCOL 0,1+(g% DIV 8) MOD 6
LINE 640+af,d+ag,640+an,d+ao
IF m% LINE 640-af,d+ag,640-an,d+ao
ENDPROC
DEF PROCcq(g%)
LOCAL e,d,x,y,t,ba,bb
e=1:d=496
IF ab% e=1.5:d=512
GCOL 0,8
IF b%=4 THEN
t=g%/159
PROCad(0,0,0.15+0.85*t,1,FALSE)
PROCad(0,0,1,0.18+0.82*t,FALSE)
GCOL 0,9
IF m% PROCad(0,0,0.15+0.85*t,1,TRUE)
IF m% PROCad(0,0,1,0.18+0.82*t,TRUE)
ENDPROC
ENDIF
IF b%<4 THEN
PROCbw(g%)
af*=e:ag*=e
an*=e:ao*=e
ELSE
PROCbx(g%,e)
ENDIF
x=640+an:y=d+ao
CASE b% OF
WHEN 5
LINE 640,d,x,d:LINE x,d,x,y
LINE 640,d,640,y:LINE 640,y,x,y
WHEN 6
LINE 640,d,x,y
WHEN 7
t=2*PI*f%*(g%+1)/160
ba=640+0.65*k*e*COS(t)
bb=d+0.65*k*e*SIN(t)
LINE 640,d,ba,bb
CIRCLE ba,bb,8
LINE ba,bb,x,y
OTHERWISE
LINE 640,d,640+af,d+ag
LINE 640,d,x,y
ENDCASE
GCOL 0,9
LINE 640+af,d+ag,x,y
CIRCLE FILL x,y,7
ENDPROC
DEF PROCbv(g%)
LOCAL l%,o%,by,bz,e,d
IF b%=4 PROCcr(g%):ENDPROC
e=1:d=496
IF ab% e=1.5:d=512
IF b%>=5 PROCct(g%,e,d):ENDPROC
PROCbw(g%)
GCOL 0,1+(g% DIV 8) MOD 6
FOR o%=0 TO -m%
FOR l%=0 TO 3
PROCm(af,ag,l%,o%)
by=640+e*ar:bz=d+e*as
PROCm(an,ao,l%,o%)
MOVE by,bz
DRAW 640+e*ar,d+e*as
NEXT
NEXT
ENDPROC
DEF PROCbe(ap%)
LOCAL i%
IF ap%<1 OR c%>=160 ENDPROC
IF ap%>16 ap%=16
IF ap%>160-c% ap%=160-c%
FOR i%=1 TO ap%
PROCbv(c%)
c%+=1
NEXT
ac%=(c%+15) DIV 16
PROCbi
ENDPROC
DEF PROCcu
PROCbe(16)
ENDPROC
DEF FNbd$(a$)
IF LEN(a$)<>1 =a$
IF ASC(a$)>=97 AND ASC(a$)<=122 =CHR$(ASC(a$)-32)
=a$
