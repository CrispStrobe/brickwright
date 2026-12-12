REM SPDX-License-Identifier: BSD-3-Clause
PROCmain
END
DEF PROCmain
LOCAL b$,bk%,bl%,r,bm%
MODE 9
OFF
PROCcx
bk%=TIME:bm%=TRUE
REPEAT
IF bm% PROCcy(ai%)
b$=FNcg$(INKEY$(5))
bl%=TIME:r=1.0*bl%-bk%:bk%=bl%
IF r<0 r+=4294967296
PROCch(r)
PROCcz(b$)
bm%=(b$<>"" OR (NOT aa% AND NOT ae%))
UNTIL b$="Q"
ON
ENDPROC
DEF PROCda
PRIVATE ci%
LOCAL i%
IF NOT ci% THEN
DIM as%(199),at%(199),cj%(199),af%(3)
DIM bn%(64),u%(64),au%(64)
ci%=TRUE
ENDIF
FOR i%=1 TO 3:af%(i%)=0:NEXT
l%=0:ae%=FALSE
PROCck
PROCbo(1)
av%=FALSE:aw%=FALSE:aa%=FALSE
ai%=0:ax%=0
PROCay(0)
ENDPROC
DEF PROCay(c%)
aj%=ax%
IF aj%=0 aj%=1+(c% DIV 1200) MOD 3
az%=aw% OR (c% MOD 3600>=2400)
cl=4*SIN(c%*PI/200)
IF az% cl=19*SIN(c%*PI/100)
ENDPROC
DEF PROCcz(b$)
IF LEN(b$)<>1 ENDPROC
b$=FNcg$(b$)
IF ae% ae%=FALSE:ENDPROC
IF b$="H" ae%=TRUE:ENDPROC
IF b$="W" OR b$="S" THEN
IF b$="W" THEN
IF l%=1 THEN l%=0 ELSE l%=1
ELSE
IF l%=2 THEN l%=0 ELSE l%=2
ENDIF
ENDPROC
ENDIF
IF l%=1 PROCdb(b$)
IF l%=2 PROCdc(b$)
IF b$="P" OR b$=" " aa%=NOT aa%
IF b$="T" aw%=NOT aw%
IF b$="B" AND l%=0 av%=NOT av%
IF INSTR("123",b$)>0 ax%=VAL(b$)
IF b$="A" ax%=0
PROCay(ai%)
ENDPROC
DEF PROCch(r)
IF r<=0 OR aa% OR ae% ENDPROC
ak+=r/s%
ak-=INT(ak)
al+=r/320
al-=INT(al)
ai%=(ai%+r) MOD 28800
PROCay(ai%)
ENDPROC
DEF FNcm(x)
=472+20*SIN(x*PI/640)+12*SIN(x*PI/160)
DEF FNdd(x,f%,c%)
=144+f%*48+9*SIN(x/88+c%*2*PI/320+f%)
DEF PROCde(c%)
LOCAL bp
bp=2*PI*(c% MOD 2400)/2400
d=640+384*SIN(bp)
e=260+12*SIN(bp*3)
ENDPROC
DEF PROCcx
PROCda
COLOUR 0,10,20,40
COLOUR 7,235,243,248
COLOUR 8,80,220,202
COLOUR 9,255,201,85
COLOUR 128:COLOUR 7
CLS
COLOUR 8
PRINT TAB(1,0);"ISLAND"
COLOUR 7
ENDPROC
DEF PROCdf
CASE aj% OF
WHEN 1
bq$="Tag"
COLOUR 1,22,67,128:COLOUR 2,32,111,68:COLOUR 3,255,231,161
COLOUR 4,72,185,223:COLOUR 5,127,212,225:COLOUR 6,166,230,231
COLOUR 10,85,178,217:COLOUR 11,248,250,214:COLOUR 12,109,71,42
COLOUR 13,77,174,98:COLOUR 14,235,90,53
WHEN 2
bq$="Abend"
COLOUR 1,58,49,104:COLOUR 2,24,47,58:COLOUR 3,255,182,113
COLOUR 4,119,84,161:COLOUR 5,224,110,150:COLOUR 6,255,156,112
COLOUR 10,149,99,164:COLOUR 11,255,234,155:COLOUR 12,57,38,60
COLOUR 13,42,78,83:COLOUR 14,235,91,96
WHEN 3
bq$="Nacht"
COLOUR 1,12,31,64:COLOUR 2,7,21,43:COLOUR 3,143,176,196
COLOUR 4,23,36,78:COLOUR 5,37,57,104:COLOUR 6,55,83,136
COLOUR 10,47,85,137:COLOUR 11,221,249,252:COLOUR 12,8,20,43
COLOUR 13,14,43,63:COLOUR 14,74,130,172
ENDCASE
ENDPROC
DEF PROCdg(c%)
LOCAL i%,x%,y%,cn%,br%
GCOL 0,4:RECTANGLE FILL 0,512,1279,382
GCOL 0,5:RECTANGLE FILL 0,512,1279,156
GCOL 0,6:RECTANGLE FILL 0,512,1279,74
IF aj%=3 THEN
FOR i%=1 TO 90
x%=16+(i%*557+i%*i%*19) MOD 1248
y%=550+(i%*277+i%*i%*31) MOD 326
GCOL 0,3
IF (i%+c% DIV 25) MOD 7=0 GCOL 0,11
PLOT 69,x%,y%
IF i% MOD 11=0 LINE x%-5,y%,x%+5,y%:LINE x%,y%-5,x%,y%+5
NEXT
GCOL 0,11:CIRCLE FILL 1072,766,56
GCOL 0,4:CIRCLE FILL 1051,780,49
ELSE
GCOL 0,2
FOR i%=0 TO 2
x%=1350-((c% DIV 2+i%*64) MOD 1440)
y%=658+24*SIN(c%*PI/400+i%)+i%*12
br%=9+8*SIN(c%*PI/36+i%)
LINE x%-24,y%+br%,x%,y%:LINE x%,y%,x%+24,y%+br%
NEXT
cn%=168+64*SIN(c%*PI/1200)
GCOL 0,11
FOR i%=0 TO 3
CIRCLE FILL cn%+i%*42,766+(i% MOD 2)*12,33
NEXT
IF aj%=1 THEN
CIRCLE FILL 1072,740,52
ELSE
CIRCLE FILL 1072,564,72
GCOL 0,6
FOR i%=0 TO 3
RECTANGLE FILL 986,520+i%*10,170,4
NEXT
ENDIF
ENDIF
ENDPROC
DEF PROCdh
LOCAL bs$,ba$,bt$
bs$="Wechsel"
IF ax%<>0 bs$="Fest"
bt$="Läuft"
IF aa% bt$="Pause"
ba$="Ruhig"
IF az% ba$="Böen"
IF aw% ba$="Wind an"
COLOUR 9
PRINT TAB(10,0);SPC(29)
PRINT TAB(10,0);bq$;TAB(19,0);bs$;TAB(29,0);bt$
PROCa(3,"")
IF l%=1 PROCdi:ENDPROC
IF l%=2 PROCdj:ENDPROC
COLOUR 7
PROCa(1,"1 Tag   2 Abend   3 Nacht   A Wechsel")
COLOUR 8
PROCa(2,"W Wellenlabor   S Segeln   H Hilfe")
PROCa(28,"")
PROCa(29,"")
PRINT TAB(1,28);"Meer: ";ba$;TAB(17,28);"Boot: ";
IF av% THEN PRINT "an"; ELSE PRINT "aus";
COLOUR 7
PROCa(30,"P Pause   T Wind   B Boot   Q Ende")
ENDPROC
DEF PROCdk
LOCAL x%,ag,ab,co
GCOL 0,3
FOR x%=300 TO 980 STEP 4
ag=(x%-640)/340
ab=56*SQR(1-ag*ag)
co=FNcm(x%)-16
RECTANGLE FILL x%,co-ab/2,4,1.5*ab
NEXT
GCOL 0,13
FOR x%=340 TO 940 STEP 4
ag=(x%-640)/300
ab=44*SQR(1-ag*ag)
RECTANGLE FILL x%,FNcm(x%)+8,4,ab
NEXT
PROCbu(484,492,226,-40)
PROCbu(650,504,286,40)
PROCbu(802,480,206,25)
ENDPROC
DEF PROCbu(x,y,ab,cp)
LOCAL cq%,bb,px,py,n,o,cr%,am,an,bv
GCOL 0,12
px=x:py=y
cp+=cl
FOR cq%=1 TO 12
bb=cq%/12
n=x+cp*bb*bb
o=y+ab*bb
MOVE px-6,py:MOVE px+6,py
PLOT 85,n-6,o:PLOT 85,n+6,o
px=n:py=o
NEXT
GCOL 0,2
FOR cr%=0 TO 6
am=PI*(0.1+cr%*0.145)
an=n+136*COS(am)
bv=o+38*SIN(am)-36
MOVE n,o
MOVE (n+an)/2,o+46*SIN(am)+7
PLOT 85,an,bv
MOVE n,o
MOVE (n+an)/2,o+46*SIN(am)-11
PLOT 85,an,bv
NEXT
GCOL 0,3
CIRCLE FILL n-9,o-10,7
CIRCLE FILL n+8,o-7,7
ENDPROC
DEF PROCcy(c%)
LOCAL f%,x%,y,ao%,bw%
PROCay(c%)
PROCdf
IF ae% PROCdl:ENDPROC
PROCdg(c%)
GCOL 0,1
RECTANGLE FILL 0,128,1279,384
GCOL 0,10
FOR f%=0 TO 7
ao%=(c% DIV (4+f%)+f%*53) MOD 128
FOR x%=-128 TO 1280 STEP 128
y=12+FNdd(x%,f%,c%)
IF az% y+=8*SIN(x%/44-c%/19)
LINE x%+ao%,y,x%+ao%+56,y+3*SIN(c%/43+f%)
IF az% LINE x%+ao%+16,y-8,x%+ao%+64,y-4
NEXT
NEXT
FOR f%=0 TO 38
y=500-f%*9
x%=1072+18*SIN(f%*17+c%*PI/160)
bw%=18+f%+15*SIN(f%*11-c%*PI/80)
GCOL 0,3
IF f% MOD 3=0 GCOL 0,11
LINE x%-bw%,y,x%+bw%,y
NEXT
GCOL 0,3
LINE 0,512,1279,512
PROCdk
CASE l% OF
WHEN 1:PROCdm
WHEN 2:PROCdn
OTHERWISE
IF av% PROCdo(c%)
ENDCASE
PROCdh
ENDPROC
DEF PROCdo(c%)
PROCde(c%)
PROCdp
ENDPROC
DEF PROCdp
GCOL 0,11
MOVE d-64,e
DRAW d-40,e-24
DRAW d+48,e-24
DRAW d+72,e
DRAW d-64,e
LINE d,e,d,e+112
MOVE d-6,e+108
MOVE d-6,e+20
PLOT 85,d-64,e+20
GCOL 0,14
MOVE d+6,e+82
MOVE d+6,e+20
PLOT 85,d+48,e+20
ENDPROC
DEF FNcg$(b$)
IF LEN(b$)<>1 =b$
IF ASC(b$)>=97 AND ASC(b$)<=122 =CHR$(ASC(b$)-32)
=b$
DEF PROCa(f%,dq$)
PRINT TAB(1,f%);LEFT$(dq$+STRING$(38," "),38);
ENDPROC
DEF PROCck
ac%=48:q%=480:s%=320
ak=0:al=0:ap%=FALSE
bx%=0:bc%=FALSE
ENDPROC
DEF PROCdb(b$)
CASE b$ OF
WHEN CHR$(139):IF ac%<96 ac%+=12
WHEN CHR$(138):IF ac%>0 ac%-=12
WHEN CHR$(136):IF s%>80 s%-=40
WHEN CHR$(137):IF s%<640 s%+=40
WHEN "+","=":IF q%<960 q%+=80
WHEN "-":IF q%>160 q%-=80
WHEN "C"
ap%=NOT ap%
IF ap% al=ak
WHEN CHR$(13):PROCdr
WHEN "R":PROCck
WHEN "N"
aa%=FALSE
PROCch(s% DIV 4)
aa%=TRUE
ENDCASE
ENDPROC
DEF FNby(x)
=ac%*SIN(2*PI*((x-160)/q%-ak))
DEF FNbz
=100*q%/s%
DEF PROCdm
LOCAL x%,y%,bd%,v%
GCOL 0,0:RECTANGLE FILL 32,144,1216,272
GCOL 0,1
FOR x%=80 TO 1200 STEP 80
LINE x%,164,x%,396
NEXT
LINE 48,232,1232,232:LINE 48,328,1232,328
GCOL 0,7:LINE 48,280,1232,280
GCOL 0,8
MOVE 48,280+FNby(48)
FOR x%=56 TO 1232 STEP 8
DRAW x%,280+FNby(x%)
NEXT
IF ap% THEN
GCOL 0,9
FOR x%=48 TO 1224 STEP 16
y%=280+48*SIN(2*PI*((x%-160)/480-al))
LINE x%,y%,x%+6,y%
NEXT
ENDIF
v%=280+FNby(160)
GCOL 0,7
LINE 160,280,160,v%
CIRCLE FILL 160,v%,10
GCOL 0,9
LINE 160,v%+6,160,v%+31
MOVE 160,v%+18:MOVE 160,v%+31:PLOT 85,182,v%+26
bd%=160+q%
GCOL 0,8
LINE 160,160,bd%,160
LINE 160,154,160,166
LINE bd%,154,bd%,166
ENDPROC
DEF PROCdi
LOCAL cs$,ca$,w$
cs$=STR$(s% DIV 100)+"."+RIGHT$("0"+STR$(s% MOD 100),2)+"s"
ca$=""
IF ap% ca$=" + Gold"
COLOUR 7
PROCa(1,"Amplitude "+STR$(ac%)+"   Periode "+cs$+ca$)
COLOUR 8
PROCa(2,"Länge "+STR$(q%)+"   Tempo "+STR$(INT(FNbz+0.5))+"/s")
COLOUR 9
CASE bx% OF
WHEN 0
w$="1 Amplitude 24. Enter prüft."
IF bc% w$="Auf/Ab ändert die Amplitude. Ziel 24."
WHEN 1
w$="2 Länge 480 halten, Tempo 75."
IF bc% w$="Länge 480 und Periode 6.40s testen."
WHEN 2
w$="3 Länge >480, Tempo 150. Enter."
IF bc% w$="Versuche 720 mit 4.80s. Dann Enter."
OTHERWISE:w$="Alle 3 gelöst! R für Neustart."
ENDCASE
PROCa(3,w$)
COLOUR 8
PROCa(28,"Auf/Ab Amplitude  Links/Rechts Periode")
COLOUR 7
PROCa(29,"+/- Länge   N Schritt   C Vergleich")
PROCa(30,"W Meer   P Pause   R Neu   H Hilfe")
ENDPROC
DEF PROCdr
LOCAL ok%
ok%=FALSE
CASE bx% OF
WHEN 0:ok%=(ac%=24)
WHEN 1:ok%=(q%=480 AND FNbz=75)
WHEN 2:ok%=(q%>480 AND FNbz=150)
ENDCASE
IF ok% bx%+=1
bc%=NOT ok%
ENDPROC
DEF PROCbo(ds%)
p%=ds%:t%=0:ad%=2:h%=0:g%=0
m$="Fahre zu den goldenen Ringen."
ENDPROC
DEF FNcb(dt%)
IF p%=1 THEN =0
=VAL(MID$("1210121012101",dt%+1,1))-1
DEF FNct(aq%,f%)
IF p%<>3 THEN =FALSE
IF aq%=2 AND f%=3 THEN =TRUE
IF aq%=5 AND f%<=1 THEN =TRUE
IF aq%=6 AND f%=3 THEN =TRUE
IF aq%=9 AND f%>=3 THEN =TRUE
IF aq%=10 AND f%=1 THEN =TRUE
=FALSE
DEF FNcc(be%)
IF be%=3 THEN =12
=3+4*be%
DEF FNcd(be%)
=VAL(MID$("4132",be%+1,1))
DEF FNcu(cv%,dir%)
LOCAL x%,y%
x%=cv% MOD 13:y%=cv% DIV 13
IF dir%<2 THEN
y%+=FNcb(x%)
x%+=2*dir%-1
ELSE
y%+=2*dir%-5
ENDIF
IF x%<0 OR x%>12 OR y%<0 OR y%>4 THEN =-1
IF FNct(x%,y%) THEN =-2
=13*y%+x%
DEF PROCce
LOCAL bf%,bg%,z%,bh%,k%,dir%,i%,ar$
IF h%=4 OR g%=200 ENDPROC
FOR i%=0 TO 64:u%(i%)=-1:NEXT
z%=13*ad%+t%
bh%=13*FNcd(h%)+FNcc(h%)
bn%(0)=z%:u%(z%)=0:bf%=0:bg%=1
WHILE bf%<bg% AND u%(bh%)<0
z%=bn%(bf%):bf%+=1
FOR dir%=0 TO 3
k%=FNcu(z%,dir%)
IF k%>=0 THEN
IF u%(k%)<0 THEN
u%(k%)=1+u%(z%)
au%(k%)=dir%
IF u%(z%)>0 au%(k%)=au%(z%)
bn%(bg%)=k%:bg%+=1
ENDIF
ENDIF
NEXT
ENDWHILE
cw%=u%(bh%)
IF cw%<=0 m$="Kein Weg. U zurück oder R neu.":ENDPROC
ce%=au%(bh%)
CASE ce% OF
WHEN 0:ar$="links"
WHEN 1:ar$="rechts"
WHEN 2:ar$="runter"
WHEN 3:ar$="hoch"
ENDCASE
m$="Versuche "+ar$+". Züge zum Ziel "+STR$(cw%)
ENDPROC
DEF PROCbi(dir%)
LOCAL x%,y%,k%
IF h%=4 OR g%=200 ENDPROC
k%=FNcu(13*ad%+t%,dir%)
IF k%=-1 m$="Rand! Wechsle zuerst die Reihe.":ENDPROC
IF k%=-2 m$="Riff! Wähle eine andere Route.":ENDPROC
x%=k% MOD 13:y%=k% DIV 13
as%(g%)=t%:at%(g%)=ad%
cj%(g%)=h%
g%+=1:t%=x%:ad%=y%
m$="Steuere zum goldenen Ring."
IF x%=FNcc(h%) AND y%=FNcd(h%) THEN
h%+=1
m$="Boje erreicht! Zum nächsten Ring."
IF h%=3 m$="Jetzt noch zum Steg."
ENDIF
IF g%=200 m$="Log voll. U zurück oder R Neustart."
IF h%=4 THEN
IF af%(p%)=0 OR g%<af%(p%) af%(p%)=g%
m$="Am Steg! Enter für den nächsten Kurs."
IF p%=3 m$="Drei Kurse geschafft! Enter für neu."
ENDIF
ENDPROC
DEF PROCdc(b$)
CASE b$ OF
WHEN CHR$(136):PROCbi(0)
WHEN CHR$(137):PROCbi(1)
WHEN CHR$(138):PROCbi(2)
WHEN CHR$(139):PROCbi(3)
WHEN "G":PROCce
WHEN "R":PROCbo(p%)
WHEN CHR$(13)
IF h%=4 PROCbo(1+p% MOD 3)
WHEN "U"
IF g%>0 THEN
g%-=1
t%=as%(g%):ad%=at%(g%)
h%=cj%(g%)
m$="Ein Zug zurück."
ENDIF
ENDCASE
ENDPROC
DEF PROCdn
LOCAL i%,j%,x%,y%,ah%
GCOL 0,7
FOR i%=0 TO 12
FOR j%=0 TO 4
x%=100+90*i%:y%=184+48*j%
IF FNct(i%,j%) THEN
GCOL 0,0
MOVE x%-30,y%-12:MOVE x%+32,y%-12:PLOT 85,x%+6,y%+18
GCOL 0,7
LINE x%-30,y%-12,x%+6,y%+18:LINE x%+6,y%+18,x%+32,y%-12
ELSE
CIRCLE FILL x%,y%,3
ENDIF
NEXT
NEXT
ah%=g%-12
IF ah%<0 ah%=0
GCOL 0,8
IF g%>0 THEN
MOVE 100+90*as%(ah%),184+48*at%(ah%)
FOR i%=ah% TO g%-1
DRAW 100+90*as%(i%),184+48*at%(i%)
NEXT
DRAW 100+90*t%,184+48*ad%
ENDIF
FOR i%=0 TO 3
x%=100+90*FNcc(i%):y%=184+48*FNcd(i%)
GCOL 0,7
IF i%<h% GCOL 0,8
IF i%=h% GCOL 0,9
IF i%=3 THEN
RECTANGLE x%-18,y%-18,36,36
ELSE
CIRCLE FILL x%,y%,11
ENDIF
IF i%=h% CIRCLE x%,y%,21:CIRCLE x%,y%,25
NEXT
d=100+90*t%:e=184+48*ad%
GCOL 0,11
MOVE d-36,e:MOVE d+36,e:PLOT 85,d+8,e-16
LINE d,e,d,e+36
MOVE d-3,e+35:MOVE d-3,e+6:PLOT 85,d-25,e+6
GCOL 0,14
MOVE d+4,e+28:MOVE d+4,e+6:PLOT 85,d+24,e+6
GCOL 0,9:CIRCLE FILL d,e,7
ENDPROC
DEF PROCdj
LOCAL bj$,cf$
bj$="gerade"
IF FNcb(t%)>0 bj$="1 hoch"
IF FNcb(t%)<0 bj$="1 runter"
cf$="--"
IF af%(p%)>0 cf$=STR$(af%(p%))
COLOUR 7
PROCa(1,"Kurs "+STR$(p%)+"/3  Züge "+STR$(g%)+"  Rekord "+cf$)
COLOUR 9
PROCa(2,m$)
COLOUR 8
PROCa(28,"Links/Rechts "+bj$+"    "+STR$(h%)+"/4")
COLOUR 7
PROCa(29,"Pfeile  G Tipp  U zurück  R neu")
PROCa(30,"S Meer   P Pause   H Hilfe   Q Ende")
ENDPROC
DEF PROCdl
GCOL 0,0:RECTANGLE FILL 0,128,1279,766
COLOUR 9
PROCa(0,"ISLAND")
PROCa(1,"Experimentiere auf See")
PROCa(3,"")
PROCa(2,"")
COLOUR 8
PROCa(5,"W   WELLENLABOR")
COLOUR 7
PROCa(7,"Die Boje bewegt sich auf und ab.")
PROCa(8,"Die Welle wandert nach rechts.")
PROCa(10,"Drücke viermal N. Jeder Schritt")
PROCa(11,"verschiebt sie um 1/4 Wellenlänge.")
PROCa(13,"Tempo = Wellenlänge / Periode.")
PROCa(14,"C zeigt die goldene Vergleichswelle.")
PROCa(15,"Gold hat Länge 480, Periode 3.20s.")
PROCa(16,"Doppelte Periode. Welche ist flotter?")
COLOUR 8
PROCa(18,"S   SEGELSCHULE")
COLOUR 7
PROCa(20,"Lenke den Goldpunkt mit den Pfeilen")
PROCa(21,"zu drei Bojen, dann zum Steg (Quadrat)")
PROCa(23,"Kurs 2 bringt Strömung bei seitlichen")
PROCa(24,"Zügen. Schau auf die Angabe unten.")
PROCa(25,"Kurs 3 bringt Riffe. Umsegle sie.")
PROCa(28,"P stoppt den Himmel, du segelst noch.")
PROCa(29,"")
COLOUR 8
PROCa(30,"Taste für zurück. Q beendet.")
ENDPROC
