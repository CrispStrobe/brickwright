REM SPDX-License-Identifier: BSD-3-Clause
PROCmain
END
DEF PROCmain
LOCAL f$
MODE 1
PROCfl
PROCeo
br%=0
REPEAT
PROCfm(aa%,ab%)
IF ch% THEN
IF ba% THEN
f$=INKEY$(8)
IF f$="Q" OR f$="q" br%=TRUE
IF f$<>"" THEN
ba%=FALSE:h$="Pause. GO weiter, STEP ein Schritt."
ELSE
PROCep
ENDIF
ELSE
PROCfn(FNfo$)
IF ci% PROCci
IF cj% PROCcj
ENDIF
ELSE
REPEAT
f$=INKEY$(3)
UNTIL f$<>"" OR (t%=0 AND NOT ca%)
PROCeq(f$)
ENDIF
IF NOT br% PROCfp
UNTIL br%
ON
ENDPROC
DEF PROCfl
OFF
COLOUR 0,13,20,34
COLOUR 1,59,160,157
COLOUR 2,248,194,88
COLOUR 3,231,236,230
COLOUR 3
ENDPROC
DEF PROCeq(f$)
LOCAL j%
IF f$="" ENDPROC
PROCer
j%=ASC(f$)
IF j%>=97 AND j%<=122 f$=CHR$(j%-32)
IF f$="Q" THEN br%=-1:ENDPROC
IF j%=13 OR j%=10 THEN
aj%=TRUE:ch%=TRUE:PROCbb
IF NOT bn% PROCbs
ENDPROC
ENDIF
IF f$="T" THEN
aj%=NOT aj%
PROCbb
IF aj% AND NOT bn% PROCbs
ENDPROC
ENDIF
IF aj% THEN
IF f$="P" OR f$="N" THEN
aj%=FALSE
ELSE
PROCfq(f$)
ENDPROC
ENDIF
ENDIF
IF f$="P" THEN
IF t%<>0 THEN PROCes ELSE ca%=NOT ca%
ENDPROC
ENDIF
IF f$="N" THEN
IF t%<>0 PROCes
ca%=-1:PROCdr
ENDPROC
ENDIF
IF f$="X" THEN PROCbb:ENDPROC
IF f$="R" OR f$="1" THEN PROCeo:ENDPROC
IF f$="C" AND ds% THEN PROCck(0):ENDPROC
IF f$="C" OR f$="2" THEN PROCdb:ENDPROC
IF f$="8" PROCck(1):ENDPROC
IF f$="9" PROCck(2):ENDPROC
IF f$="0" PROCck(3):ENDPROC
IF f$="3" THEN PROCfr:ENDPROC
IF j%>=52 AND j%<=55 PROCfs(j%-48):ENDPROC
IF f$="W" OR j%=139 THEN IF ab%<al% ab%+=1
IF f$="S" OR j%=138 THEN IF ab%>1 ab%-=1
IF f$="A" OR j%=136 THEN IF aa%>1 aa%-=1
IF f$="D" OR j%=137 THEN IF aa%<am% aa%+=1
IF f$=" " THEN
IF NOT FNdt(aa%,ab%) THEN
PROCg(aa%,ab%,1-FNg(aa%,ab%))
bn%=FALSE:PROCbb
ENDIF
ENDIF
IF f$="B" THEN
IF aa%<>af% OR ab%<>u% THEN
at%=aa%:an%=ab%
PROCg(aa%,ab%,0):bn%=FALSE:PROCbb
ENDIF
ENDIF
IF f$="E" THEN
IF aa%<>at% OR ab%<>an% THEN
af%=aa%:u%=ab%
PROCg(aa%,ab%,0):bn%=FALSE:PROCbb
ENDIF
ENDIF
ENDPROC
DEF PROCfp
IF t%=0 AND NOT ca% PROCdr
ENDPROC
DEF PROCer
PRIVATE et%
IF NOT et% THEN
DIM cl%(31),p%(31,21),du%(234),dc%(31,21),dv%(511)
DIM dw%(287),dd%(90),cb%(90),eu$(23),de%(23)
cc$="BEST":ba%=FALSE:cj%=FALSE
aj%=FALSE:bn%=FALSE
ci%=FALSE:ch%=FALSE:ev$=""
et%=TRUE
ENDIF
ENDPROC
DEF PROCdb
PROCew(FALSE)
ENDPROC
DEF PROCew(ex%)
LOCAL x%,y%
PROCer
ds%=ex%
IF ex% THEN
am%=30:al%=20:v%=32:cm%=128
ELSE
am%=15:al%=9:v%=64:cm%=96
ENDIF
ac%=am%+2:ey%=ac%*(al%+2)
ad%=v% DIV 2:au%=v% DIV 32
FOR y%=0 TO al%+1
FOR x%=0 TO am%+1
PROCg(x%,y%,0)
IF x%=0 OR x%=am%+1 OR y%=0 OR y%=al%+1 THEN PROCg(x%,y%,1)
NEXT
NEXT
at%=1:an%=1:af%=am%:u%=al%
aa%=1:ab%=1:ag%=2
aj%=FALSE:bn%=FALSE
PROCbb
ENDPROC
DEF PROCck(cn%)
LOCAL x%,y%,av%,dz%,bt%,co%,cd%,cp%
PROCew(TRUE):ag%=10+cn%
CASE cn% OF
WHEN 1
at%=4:an%=2:af%=6:u%=14
FOR y%=4 TO 16 STEP 3
av%=25
IF y% MOD 2=1 av%=3
FOR x%=1 TO 30
IF x%<>av% PROCg(x%,y%,1)
IF x% MOD 5=0 AND x%<>av% PROCg(x%,y%+1,1)
NEXT
NEXT
PROCg(29,7,0)
FOR x%=26 TO 30:PROCg(x%,9,1):NEXT
PROCg(30,9,0):PROCg(26,9,0)
WHEN 2
PROCft
WHEN 3
af%=16:u%=10
FOR dz%=0 TO 3
bt%=2+dz%*2:co%=31-bt%
cd%=bt%:cp%=21-cd%
FOR x%=bt% TO co%
PROCg(x%,cd%,1):PROCg(x%,cp%,1)
NEXT
FOR y%=cd% TO cp%
PROCg(bt%,y%,1):PROCg(co%,y%,1)
NEXT
IF dz% MOD 2=0 THEN
PROCg(bt%,cp%-1,0):PROCg(co%-2,cd%,0)
ELSE
PROCg(bt%+1,cd%,0):PROCg(co%,cp%-2,0)
ENDIF
NEXT
ENDCASE
aa%=at%:ab%=an%
ENDPROC
DEF PROCft
LOCAL x%,y%,bu%,df%,dir%,n%,w%,z%,dg%
FOR y%=1 TO 20
FOR x%=1 TO 30:PROCg(x%,y%,1):NEXT
NEXT
bu%=0:df%=73:PROCdh(0,1,1):PROCg(1,1,0)
WHILE bu%>=0
x%=FNae(bu%) MOD 32:y%=FNae(bu%) DIV 32
df%=(df%*251+17) MOD 65521
dir%=df% DIV 16381:n%=0:dg%=FALSE
WHILE n%<4 AND NOT dg%
w%=0:z%=0
CASE (dir%+n%) MOD 4 OF
WHEN 0:w%=1
WHEN 1:z%=1
WHEN 2:w%=-1
WHEN 3:z%=-1
ENDCASE
IF x%+w%*2>=1 AND x%+w%*2<=29 AND y%+z%*2>=1 AND y%+z%*2<=19 THEN
IF FNg(x%+w%*2,y%+z%*2) THEN
PROCg(x%+w%,y%+z%,0)
x%+=2*w%:y%+=2*z%:PROCg(x%,y%,0)
bu%+=1:PROCdh(bu%,x%,y%):dg%=TRUE
ENDIF
ENDIF
n%+=1
ENDWHILE
IF NOT dg% bu%-=1
ENDWHILE
PROCg(30,19,0):PROCg(30,20,0)
ENDPROC
DEF PROCeo
LOCAL x%,y%,av%
PROCdb
ag%=1
FOR y%=2 TO 8 STEP 2
av%=1
IF y% MOD 4=2 THEN av%=15
FOR x%=1 TO 15
IF x%<>av% THEN PROCg(x%,y%,1)
NEXT
NEXT
ENDPROC
DEF PROCfr
LOCAL x%,y%
PROCdb
ag%=3
FOR x%=4 TO 12 STEP 4
FOR y%=1 TO 9
PROCg(x%,y%,1)
NEXT
PROCg(x%,2,0):PROCg(x%,8,0)
NEXT
ENDPROC
DEF PROCfs(cn%)
LOCAL x%,y%,av%
PROCdb:ag%=cn%
CASE cn% OF
WHEN 4
FOR x%=1 TO 12:PROCg(x%,5,1):NEXT
at%=4:an%=2:af%=6:u%=8
WHEN 5
FOR x%=3 TO 13 STEP 2
av%=2+((3*x%) MOD 7)
FOR y%=1 TO 9
IF y%<>av% PROCg(x%,y%,1)
NEXT
NEXT
WHEN 6
FOR y%=2 TO 8 STEP 2
FOR x%=2 TO 14 STEP 2
PROCg(x%,y%,1)
NEXT
NEXT
an%=5:u%=5
WHEN 7
FOR x%=3 TO 13 STEP 2
FOR y%=1 TO 9
IF y%<>1 AND y%<>9 PROCg(x%,y%,1)
NEXT
NEXT
an%=5:u%=5
ENDCASE
aa%=at%:ab%=an%
ENDPROC
DEF PROCbb
LOCAL x%,y%
FOR y%=0 TO al%+1
FOR x%=0 TO am%+1
p%(x%,y%)=p%(x%,y%) AND -8192
NEXT
NEXT
ce%=0:bv%=0:ez%=0:t%=-1:cq%=0
ca%=0:ea%=-1:fa%=-1
ENDPROC
DEF FNdt(x%,y%)
=((x%=at% AND y%=an%) OR (x%=af% AND y%=u%))
DEF PROCes
PROCfb(at%,an%)
ENDPROC
DEF PROCfb(cr%,cs%)
PROCbb
t%=2
IF cr%<0 OR cr%>am%+1 OR cs%<0 OR cs%>al%+1 THEN ENDPROC
IF af%<0 OR af%>am%+1 OR u%<0 OR u%>al%+1 THEN ENDPROC
IF FNg(cr%,cs%) OR FNg(af%,u%) THEN ENDPROC
PROCdh(0,cr%,cs%)
p%(cr%,cs%)+=1:bv%=1:t%=0
ENDPROC
DEF PROCdr
LOCAL x%,y%,bc%,bd%,aw%
IF t%<>0 THEN ENDPROC
IF ce%>=bv% THEN t%=2:ENDPROC
x%=FNae(ce%) MOD 32:y%=FNae(ce%) DIV 32
ce%+=1:ez%+=1
p%(x%,y%)+=1:ea%=x%:fa%=y%
IF x%=af% AND y%=u% THEN
t%=1
PROCfu
ENDPROC
ENDIF
FOR aw%=0 TO 3
bc%=x%:bd%=y%
IF aw%=0 THEN bc%+=1
IF aw%=1 THEN bd%+=1
IF aw%=2 THEN bc%-=1
IF aw%=3 THEN bd%-=1
IF bc%>=0 AND bc%<=am%+1 AND bd%>=0 AND bd%<=al%+1 THEN
IF FNg(bc%,bd%)=0 AND (p%(bc%,bd%) AND 3)=0 THEN
IF bv%<ey% THEN
p%(bc%,bd%)+=1+8*(y%*ac%+x%+1)
PROCdh(bv%,bc%,bd%)
bv%+=1
ENDIF
ENDIF
ENDIF
NEXT
IF ce%>=bv% THEN t%=2
ENDPROC
DEF PROCfu
LOCAL x%,y%,be%
x%=af%:y%=u%:cq%=0
REPEAT
p%(x%,y%)=p%(x%,y%) OR 4:cq%+=1
be%=(p%(x%,y%) MOD 8192 DIV 8-1)
IF be%>=0 THEN x%=be% MOD ac%:y%=be% DIV ac%
UNTIL be%<0 OR cq%>=ey%
ENDPROC
DEF PROCbs
LOCAL x%,y%
PROCbw
FOR y%=0 TO al%+1
FOR x%=0 TO am%+1
dc%(x%,y%)=0:p%(x%,y%)=p%(x%,y%) MOD 8192+8192
NEXT
NEXT
m%=at%:o%=an%:ak%=0
ax%=FALSE:bf%=TRUE:bx%=0
ct%=0:di%=0:by%=0:bn%=TRUE:ar$="START"
dc%(m%,o%)=1
PROCeb
bz%=ec%
h$="Geh zu E. Drehungen kosten nichts."
IF bz%<0 h$="Kein Weg. Mit T zum Editor."
ENDPROC
DEF FNbg
=(m%=af% AND o%=u%)
DEF FNdj$(bh%)
IF bh%=0 THEN ="Nord"
IF bh%=1 THEN ="Ost"
IF bh%=2 THEN ="Süd"
IF bh%=3 THEN ="West"
IF bh%=4 THEN ="NO"
IF bh%=5 THEN ="SO"
IF bh%=6 THEN ="SW"
="NW"
DEF PROCeb
LOCAL ae%,ed%,x%,y%
PROCfb(m%,o%)
WHILE t%=0
PROCdr
ENDWHILE
ec%=-1:ay%=-1
IF t%=1 THEN
ec%=cq%-1
IF ec%>0 THEN
ae%=u%*ac%+af%
REPEAT
ed%=ae%
ae%=(p%(ae% MOD ac%,ae% DIV ac%) MOD 8192 DIV 8-1)
UNTIL ae%=o%*ac%+m%
x%=ed% MOD ac%:y%=ed% DIV ac%
IF y%>o% ay%=0
IF x%>m% ay%=1
IF y%<o% ay%=2
IF x%<m% ay%=3
ENDIF
ENDIF
PROCbb
ENDPROC
DEF PROCay
LOCAL bi$
IF ax% h$="Freies Gehen. SAFE Neustart mit Tipps.":ENDPROC
PROCeb
IF ay%<0 THEN h$="Kein Weg. Mit T zum Editor.":ENDPROC
CASE (ay%-ak%+4) MOD 4 OF
WHEN 0:bi$="Geradeaus nach"
WHEN 1:bi$="Rechts, dann nach"
WHEN 2:bi$="Umkehren, dann nach"
WHEN 3:bi$="Links, dann nach"
ENDCASE
h$="Tipp  "+bi$+" "+FNdj$(ay%)
ENDPROC
DEF PROCdk
LOCAL az%
az%=bx%*2+ABS(bf%)
az%=az%*257+(p%(m%,o%) DIV 8192-1)+1
dv%(by%)=az%*8192+(o%*ac%+m%)*8+ak%
by%=(by%+1) MOD 512
IF di%<512 di%+=1
ENDPROC
DEF PROCfc
LOCAL be%,ae%
IF di%=0 THEN h$="Nichts mehr zum Zurücknehmen.":ENDPROC
by%=(by%+511) MOD 512:di%-=1
LOCAL az%,fd%
be%=dv%(by%) MOD 8192:ae%=be% DIV 8
az%=dv%(by%) DIV 8192
fd%=az% MOD 257-1:az%=az% DIV 257
bf%=-(az% MOD 2):bx%=az% DIV 2
IF ae%<>o%*ac%+m% THEN
IF bf% dc%(m%,o%)-=1
ct%-=1
ENDIF
m%=ae% MOD ac%:o%=ae% DIV ac%:ak%=be% MOD 8
p%(m%,o%)=p%(m%,o%) MOD 8192+(fd%+1)*8192
ar$="UNDO":h$="Letzte Aktion zurückgenommen."
ENDPROC
DEF PROCbo
bj%=m%:bk%=o%
CASE ak% OF
WHEN 0,4,7:bk%+=1
WHEN 2,5,6:bk%-=1
ENDCASE
CASE ak% OF
WHEN 1,4,5:bj%+=1
WHEN 3,6,7:bj%-=1
ENDCASE
bo$="frei"
IF FNg(bj%,bk%) bo$="Wand"
IF bj%=af% AND bk%=u% bo$="Ausgang"
ENDPROC
DEF PROCfe(fv%)
IF fv% THEN
ax%=TRUE:h$="Du kannst jetzt durch Wände gehen."
ELSE
IF ax% PROCbs
ENDIF
ENDPROC
DEF PROCfq(f$)
LOCAL j%
PROCbw
IF f$="R" THEN PROCbs:ENDPROC
IF f$="U" THEN PROCfc:ENDPROC
IF f$="G" THEN PROCfe(NOT ax%):ENDPROC
IF FNbg ENDPROC
IF f$="H" THEN PROCay:ENDPROC
j%=ASC(f$)
IF f$="A" OR j%=136 PROCcf(-90)
IF f$="D" OR j%=137 PROCcf(90)
IF f$="S" OR j%=138 PROCcf(180)
IF f$="W" OR f$=" " OR j%=139 PROCee
ENDPROC
DEF PROCcf(dl%)
LOCAL ef%
PROCdk
ef%=(2*(ak% MOD 4)+ak% DIV 4+8+dl% DIV 45) MOD 8
ak%=ef% DIV 2+4*(ef% MOD 2)
IF dl%<0 THEN ar$="L "+STR$(-dl%) ELSE ar$="R "+STR$(dl%)
h$="Blick nach "+FNdj$(ak%)+"."
ENDPROC
DEF PROCee
PROCbo
dm%=TRUE
IF ax% THEN
IF bj%<1 OR bj%>am% OR bk%<1 OR bk%>al% THEN
h$="Kartenrand. Drehen oder zurück.":ENDPROC
ENDIF
ELSE
IF FNg(bj%,bk%) THEN h$="Wand voraus. Drehe dich oder hol Tipps.":ENDPROC
ENDIF
dm%=FALSE
PROCdk
ar$="F 1"
IF bf% THEN
p%(m%,o%)=p%(m%,o%) MOD 8192
IF bx%>0 p%(m%,o%)+=(bx%+1)*8192
ENDIF
m%=bj%:o%=bk%:ct%+=1
IF bf% dc%(m%,o%)+=1
h$="Folge der Spur ab S."
IF NOT bf% h$="Stift oben. PD senkt ihn."
IF FNbg THEN
h$="Am Ziel! Zusätzliche Schritte "+STR$(ct%-bz%)
IF ct%=bz% h$="Am Ziel! Kürzester Weg gefunden."
IF ax% h$="Frei gegangen. Am Ziel ohne Wertung."
ENDIF
ENDPROC
DEF FNbp$(e$)
WHILE LEFT$(e$,1)=" ":e$=MID$(e$,2):ENDWHILE
WHILE RIGHT$(e$,1)=" ":e$=LEFT$(e$,LEN(e$)-1):ENDWHILE
=e$
DEF FNfo$
LOCAL e$,j%,eg%,dn$
REPEAT
dn$=">"
IF LEN(e$)>37 dn$="<"
IF LEN(e$)>120 dn$="!"
PRINT TAB(0,30);SPC(39);TAB(0,30);dn$;RIGHT$(e$,37);
j%=GET
IF j%=139 AND LEN(e$)=0 e$=ev$
IF j%=8 OR j%=127 THEN
IF eg%>0 THEN
eg%-=1
ELSE
IF LEN(e$)>0 e$=LEFT$(e$,LEN(e$)-1)
ENDIF
ENDIF
IF j%>=32 AND j%<=126 THEN
IF j%>=97 AND j%<=122 j%-=32
IF LEN(e$)<121 THEN e$+=CHR$(j%) ELSE eg%+=1
ENDIF
UNTIL j%=13 OR j%=10
=e$
DEF FNcu(e$)
LOCAL i%,j%
IF LEN(e$)=0 OR LEN(e$)>3 THEN =-1
FOR i%=1 TO LEN(e$)
j%=ASC(MID$(e$,i%,1))
IF j%<48 OR j%>57 THEN =-1
NEXT
=VAL(e$)
DEF FNfw(e$,fx%)
LOCAL do%,l%,q$,c$,eh$,bq%,cv%,bl%
cv%=0:bl%=0:do%=1:q$="+"
FOR l%=1 TO LEN(e$)+1
c$=MID$(e$+"+",l%,1)
IF INSTR("+-*",c$)>0 THEN
eh$=FNbp$(MID$(e$,do%,l%-do%))
IF eh$="I" THEN bq%=fx% ELSE bq%=FNcu(eh$)
IF bq%<0 THEN =-1
IF q$="*" THEN
bl%*=bq%
ELSE
cv%+=bl%:bl%=bq%
IF q$="-" bl%=-bl%
ENDIF
IF ABS(bl%)>999 OR ABS(cv%)>999 THEN =-1
q$=c$:do%=l%+1
ENDIF
NEXT
IF cv%+bl%>999 THEN =-1
=cv%+bl%
DEF PROCfy(s$)
LOCAL l%,ah$,r$,n%,q%,cw%
s$=FNbp$(s$)
q%=0:n%=0:r$="":ah$=s$
IF LEFT$(s$,4)="PROC" THEN
l%=INSTR(s$,"(")
IF l%>=6 AND RIGHT$(s$,1)=")" AND LEN(s$)>l%+1 THEN
ah$=MID$(s$,5,l%-5)
r$=FNbp$(MID$(s$,l%+1,LEN(s$)-l%-1))
IF ah$<>"RIGHT" AND ah$<>"LEFT" AND ah$<>"FORWARD" AND ah$<>"GETMAZE" AND ah$<>"CHANGEPAINT" ah$=""
ENDIF
IF ah$="PROCPENUP" ah$="PU"
IF ah$="PROCPENDOWN" ah$="PD"
ELSE
l%=INSTR(s$," ")
IF l%>0 ah$=LEFT$(s$,l%-1):r$=FNbp$(MID$(s$,l%+1))
ENDIF
CASE ah$ OF
WHEN "F","FORWARD":q%=1
WHEN "R","RIGHT":q%=2
WHEN "L","LEFT":q%=3
WHEN "PU","PENUP":q%=4
WHEN "PD","PENDOWN":q%=5
WHEN "PAINT","CHANGEPAINT":q%=6
WHEN "MAZE","GETMAZE":q%=7
ENDCASE
IF q%=0 ai%=FALSE:h$="Unbekannter Befehl. H für Hilfe.":ENDPROC
IF q%=6 THEN
IF ah$="CHANGEPAINT" AND LEN(r$)<>3 r$=""
IF LEN(r$)=3 AND LEFT$(r$,1)=CHR$(34) AND RIGHT$(r$,1)=CHR$(34) r$=MID$(r$,2,1)
IF LEN(r$)<>1 OR r$=CHR$(34) ai%=FALSE:h$="Nur ein Zeichen. Probiere PAINT X.":ENDPROC
n%=ASC(r$)
ELSE
IF q%=4 OR q%=5 THEN
IF r$<>"" ai%=FALSE:h$="PU und PD brauchen keine Zahl.":ENDPROC
ELSE
IF q%=1 AND LEFT$(s$,4)="PROC" THEN
cw%=INSTR(r$,".")
IF cw%>1 AND FNcu(LEFT$(r$,cw%-1))>=0 AND FNcu(MID$(r$,cw%+1))>=0 r$=LEFT$(r$,cw%-1)
ENDIF
n%=FNfw(r$,cx%)
IF n%<1 ai%=FALSE:h$="Nur ganze Zahlen. Probiere F 3.":ENDPROC
IF q%=7 AND (n%>7 OR cg%>0 OR ei%) ai%=FALSE:h$="MAZE 1 bis MAZE 7 in eigener Zeile.":ENDPROC
IF q%=2 OR q%=3 THEN
IF n% MOD 45<>0 OR n%>360 ai%=FALSE:h$="Um 45, 90 ... bis 360 Grad drehen.":ENDPROC
IF n% MOD 90<>0 AND NOT ax% ai%=FALSE:h$="45 Grad sind in FREE erlaubt.":ENDPROC
ENDIF
ENDIF
ENDIF
IF cg% MOD 2=0 THEN
dw%(cg% DIV 2)=q%*1024+n%
ELSE
dw%(cg% DIV 2)+=(q%*1024+n%)*8192
ENDIF
cg%+=1
ENDPROC
DEF PROCfn(e$)
LOCAL l%,dp%,s$,i%,n%,cy%,ff$,ej%,bm%
ai%=TRUE
IF LEN(e$)>120 ai%=FALSE:h$="Zu lang. Maximal 120 Zeichen.":ENDPROC
e$=FNbp$(e$)
IF LEFT$(e$,4)="BIG " THEN
n%=FNcu(FNbp$(MID$(e$,5)))
IF n%<0 OR n%>3 ai%=FALSE:h$="BIG 1-3 oder BIG 0 für leere Karte.":ENDPROC
PROCck(n%):aj%=TRUE:PROCbs
ENDPROC
ENDIF
IF e$="STEP" OR e$="GO" THEN
IF ax% h$="Erst SAFE eingeben, dann starten.":ENDPROC
IF FNbg h$="Probiere RESET, Z oder MAZE 1 bis 7.":ENDPROC
ba%=(e$="GO")
PROCep
ENDPROC
ENDIF
IF e$="LAB" PROCfz:cj%=TRUE:ENDPROC
IF e$="H" ci%=TRUE:ENDPROC
IF LEFT$(e$,5)="RULE " PROCga(FNbp$(MID$(e$,6))):ENDPROC
IF e$="" PROCbw:ch%=FALSE:ENDPROC
IF e$="Q" br%=TRUE:ENDPROC
IF e$="FREE" OR e$="SAFE" PROCbw:PROCfe(e$="FREE"):ENDPROC
IF e$="UNDO" OR e$="Z" PROCbw:PROCfc:ENDPROC
IF e$="RESET" PROCbs:ENDPROC
IF e$="?" THEN
IF NOT FNbg PROCay
ENDPROC
ENDIF
ev$=e$:cg%=0:cx%=-1:cy%=1
IF LEFT$(e$,11)="FOR I=1 TO " AND RIGHT$(e$,5)=":NEXT" THEN
l%=INSTR(e$,":")
IF l%<13 OR l%>=LEN(e$)-5 ai%=FALSE:h$="Teste FOR I=1 TO 3:F I:NEXT":ENDPROC
cy%=FNcu(FNbp$(MID$(e$,12,l%-12)))
IF cy%<1 OR cy%>36 ai%=FALSE:h$="Wiederhole 1- bis 36-mal.":ENDPROC
e$=MID$(e$,l%+1,LEN(e$)-l%-5):cx%=1
ENDIF
ff$=e$
FOR i%=1 TO cy%
e$=ff$:ej%=0
REPEAT
l%=INSTR(e$,";"):dp%=INSTR(e$,":")
IF dp%>0 AND (l%=0 OR dp%<l%) l%=dp%
ei%=(l%>0)
s$=e$
IF ei% s$=LEFT$(e$,l%-1):e$=MID$(e$,l%+1)
ej%+=1
IF ej%>16 ai%=FALSE:h$="Maximal 16 Befehle pro Zeile.":ENDPROC
IF cx%>0 ei%=TRUE
PROCfy(s$)
IF NOT ai% ENDPROC
UNTIL l%=0
IF cx%>0 cx%+=1
NEXT
PROCbw
dm%=FALSE:i%=0
WHILE i%<cg% AND NOT dm%
bm%=dw%(i% DIV 2)
IF i% MOD 2=0 THEN bm%=bm% MOD 8192 ELSE bm%=bm% DIV 8192
n%=bm% MOD 1024
IF FNbg AND (bm% DIV 1024)<>7 THEN
IF i%=0 h$="Probiere RESET, Z oder MAZE 1 bis 7."
ENDPROC
ENDIF
CASE (bm% DIV 1024) OF
WHEN 1
WHILE n%>0 AND NOT dm% AND NOT FNbg
PROCee:n%-=1
ENDWHILE
WHEN 2:PROCcf(n%)
WHEN 3:PROCcf(-n%)
WHEN 4,5
PROCdk:bf%=((bm% DIV 1024)=5)
IF bf% THEN ar$="PD":h$="Stift unten." ELSE ar$="PU":h$="Stift oben."
WHEN 6
PROCdk:bx%=n%
ar$="PAINT "+CHR$(n%):h$="Zeichen gesetzt. PD senkt den Stift."
WHEN 7
aj%=FALSE:PROCeq(STR$(n%)):aj%=TRUE:PROCbs
ENDCASE
i%+=1
ENDWHILE
ENDPROC
DEF PROCci
LOCAL f$
CLS
COLOUR 2
PRINT "SOLVER    Zeile tippen, Enter drücken"
COLOUR 3
PRINT
PRINT "Karte mit MAZE 1-7 oder PROCGETMAZE(4)"
PRINT "BIG 1-3 groß, BIG 0 leer mit 30x20."
PRINT "R 90 dreht nach rechts. L 90 links."
PRINT "Verbinde Befehle mit : oder ;"
PRINT "  R 90:F 9:L 90:F 4:L 90:F 7"
PRINT
PRINT "? Tipp   Z zurück   RESET Neustart"
PRINT "PU hebt den Stift. PD senkt ihn."
PRINT "Mit PAINT X stempelst du beim Gehen."
PRINT
COLOUR 2
PRINT "FREE geht diagonal und durch Wände."
COLOUR 3
PRINT "Tippe RESET, dann FREE. Probiere nun"
PRINT "  PROCCHANGEPAINT(";CHR$(34);"X";CHR$(34);")"
PRINT "  PROCRIGHT(45):PROCFORWARD(3)"
PRINT "  PROCPENUP:PROCLEFT(45)"
PRINT "  PROCPENDOWN:PROCFORWARD(1)"
PRINT "SAFE startet mit Wänden und Wertung."
PRINT "Das Labyrinth bleibt dabei erhalten."
PRINT
PRINT "16 Befehle, 120 Zeichen pro Zeile."
PRINT "Rücktaste löscht. Hoch letzte Zeile."
PRINT "Leere Zeile und Enter zur Steuerung."
PRINT "Teste FOR I=1 TO 3:F I:NEXT"
PRINT "LAB prüft hier 24 Regeln."
PRINT "RULE RFLB   STEP Schritt   GO Start"
PRINT "RULE BEST nimmt einen kürzesten Weg."
COLOUR 2
PRINT "Q Ende. Andere Taste zurück."
f$=GET$
IF f$="q" OR f$="Q" br%=TRUE
ci%=FALSE
ENDPROC
DEF PROCgb
LOCAL x%,y%,w%,z%
x%=cm%+ad%+m%*v%:y%=192+ad%+o%*v%
PROCbo
w%=bj%-m%:z%=bk%-o%
GCOL 0,2
IF ds% THEN
CIRCLE FILL x%,y%,12
GCOL 0,3:CIRCLE FILL x%+w%*11,y%+z%*11,4
GCOL 0,0:CIRCLE x%,y%,5
ELSE
CIRCLE FILL x%,y%,18
CIRCLE FILL x%-16,y%-16,5:CIRCLE FILL x%-16,y%+16,5
CIRCLE FILL x%+16,y%-16,5:CIRCLE FILL x%+16,y%+16,5
GCOL 0,3
CIRCLE FILL x%+w%*23,y%+z%*23,7
GCOL 0,0
IF FNdt(m%,o%) THEN
MOVE x%-16,y%+16:VDU 5
IF FNbg THEN PRINT "E"; ELSE PRINT "S";
VDU 4
ELSE
CIRCLE x%,y%,11
ENDIF
ENDIF
COLOUR 2
PRINT TAB(0,27);h$
COLOUR 3
IF ch% THEN
IF ba% THEN
PRINT TAB(0,28);"Roboter ";cc$;"   ";ar$
PRINT TAB(0,29);"Q Ende. Jede andere Taste pausiert."
ENDPROC
ENDIF
PRINT TAB(0,28);"H Hilfe  Z zurück  Hoch holen  Q Ende"
PRINT TAB(0,29);"LAB  RULE ";cc$;"  STEP GO  Enter Tasten"
ENDPROC
ENDIF
PRINT TAB(0,28);"H Tipp U zurück R neu Enter Befehle"
PRINT TAB(0,29);"T Editor P Suche N Schritt G frei Q aus"
COLOUR 1
PRINT TAB(0,30);"Voraus ";bo$;TAB(17,30);"Zuletzt ";ar$
ENDPROC
DEF PROCfm(fg%,fh%)
LOCAL x%,y%,ao%,ap%
CLS
IF aj% THEN
COLOUR 2
PRINT TAB(0,0);"TURTLE   X ";m%;"  Y ";o%;"   Blick ";FNdj$(ak%)
COLOUR 3
PRINT TAB(0,1);"Schritte ";ct%;
IF ax% THEN
PRINT TAB(17,1);"FREE   Wände offen"
ELSE
PRINT TAB(17,1);"Kürzester Weg ";
IF bz%>=0 THEN PRINT STR$(bz%) ELSE PRINT "keiner"
ENDIF
IF ch% THEN
PROCbo
PRINT TAB(0,2);"Voraus ";bo$;"  ";
IF bf% THEN PRINT "Stift unten "; ELSE PRINT "Stift oben ";
IF bx%>0 PRINT "[";CHR$(bx%);"]";
PRINT TAB(0,3);"MAZE 1-7   BIG 0-3   FREE/SAFE   ? Tipp"
ELSE
PRINT TAB(0,2);"Links/rechts drehen   Hoch/Leer gehen"
IF ax% THEN
PRINT TAB(0,3);"G Neustart mit Wänden und Wertung"
ELSE
PRINT TAB(0,3);"WASD bewegen   G durch Wände gehen"
ENDIF
ENDIF
ELSE
COLOUR 2
IF ds% THEN
PRINT TAB(0,0);"SOLVER  X ";fg%;TAB(15,0);"Y ";fh%;TAB(21,0);"C leeren  1 klein"
ELSE
PRINT TAB(0,0);"S O L V E R      So findet man den Weg"
ENDIF
COLOUR 3
IF ag%=1 PRINT TAB(0,1);"1 Langer Gang mit vielen Kurven"
IF ag%=2 PRINT TAB(0,1);"2 Freies Feld - verfolge die Welle"
IF ag%=3 PRINT TAB(0,1);"3 Tore - vergleiche die Wege"
IF ag%=4 PRINT TAB(0,1);"4 Zum Ausgang hinter der Wand"
IF ag%=5 PRINT TAB(0,1);"5 Slalom - finde alle Lücken"
IF ag%=6 PRINT TAB(0,1);"6 Säulen - hindurch oder außen herum?"
IF ag%=7 PRINT TAB(0,1);"7 Zwei Wege - oben oder unten?"
IF ag%=10 PRINT TAB(0,1);"30x20   Leer - bau dein Labyrinth"
IF ag%=11 PRINT TAB(0,1);"8  30x20   Wehre - finde die Abkürzung"
IF ag%=12 PRINT TAB(0,1);"9  30x20   Tunnel mit Sackgassen"
IF ag%=13 PRINT TAB(0,1);"0  30x20   Höfe - finde die Mitte"
PRINT TAB(0,2);"WASD/Pfeile  Leer Wand  B/E Start/Ziel"
PRINT TAB(0,3);"P an/aus N Schritt X Halt 1-7 Groß 890"
ENDIF
FOR y%=0 TO al%+1
FOR x%=0 TO am%+1
ao%=cm%+x%*v%:ap%=192+y%*v%
IF FNg(x%,y%) THEN
GCOL 0,3:RECTANGLE FILL ao%+2,ap%+2,v%-4,v%-4
ELSE
GCOL 0,1:RECTANGLE ao%+2,ap%+2,v%-4,v%-4
IF (p%(x%,y%) AND 3)=2 THEN
GCOL 0,1:RECTANGLE FILL ao%+9*au%,ap%+9*au%,14*au%,14*au%
ENDIF
IF (p%(x%,y%) AND 3)=1 THEN
GCOL 0,2:CIRCLE FILL ao%+ad%,ap%+ad%,4*au%
ENDIF
IF (p%(x%,y%) AND 4) THEN
GCOL 0,2:RECTANGLE FILL ao%+5*au%,ap%+5*au%,22*au%,22*au%
ENDIF
ENDIF
IF aj% AND (p%(x%,y%) DIV 8192-1)=-1 THEN
GCOL 0,1:CIRCLE FILL ao%+ad%,ap%+ad%,6*au%
ENDIF
IF aj% AND (p%(x%,y%) DIV 8192-1)>32 THEN
GCOL 0,0:RECTANGLE FILL ao%+ad%-16,ap%+ad%-16,32,32
GCOL 0,2:MOVE ao%+ad%-16,ap%+ad%+16:VDU 5
PRINT CHR$((p%(x%,y%) DIV 8192-1));
VDU 4
ENDIF
IF FNdt(x%,y%) THEN
GCOL 0,0:RECTANGLE FILL ao%+ad%-16,ap%+ad%-16,32,32
GCOL 0,3:MOVE ao%+ad%-16,ap%+ad%+16:VDU 5
IF x%=at% AND y%=an% THEN PRINT "S"; ELSE PRINT "E";
VDU 4
ENDIF
NEXT
NEXT
IF aj% THEN PROCgb:ENDPROC
IF t%=0 AND ea%>=0 THEN
GCOL 0,3
CIRCLE cm%+ad%+ea%*v%,192+ad%+fa%*v%,11*au%
ENDIF
GCOL 0,2
ao%=cm%+fg%*v%:ap%=192+fh%*v%
RECTANGLE ao%+4,ap%+4,v%-8,v%-8
COLOUR 3
IF t%=-1 PRINT TAB(0,27);"BEREIT. P starten oder N feldweise."
IF t%=0 THEN
IF ca% THEN PRINT TAB(0,27);"PAUSE. N nächstes Feld. P weiter." ELSE PRINT TAB(0,27);"SUCHE. Schichtweise zum Ziel."
ENDIF
IF t%=1 PRINT TAB(0,27);"ZIEL. Kürzester Weg = ";cq%-1;" Schritte."
IF t%=2 PRINT TAB(0,27);"KEIN WEG. Ändere eine Wand."
PRINT TAB(0,28);"Besucht ";ez%;"   Offen ";bv%-ce%
COLOUR 2:PRINT TAB(0,29);". Offen   ";
COLOUR 1:PRINT "[] Besucht   ";
COLOUR 2:PRINT "Weg"
COLOUR 3:IF bn% THEN
PRINT TAB(0,30);"T weiter Enter Befehle C leeren Q Ende"
ELSE
PRINT TAB(0,30);"T gehen  Enter Befehle C leeren Q Ende"
ENDIF
ENDPROC
DEF PROCbw
ba%=FALSE:dd%()=0
ENDPROC
DEF PROCga(as$)
LOCAL i%
ai%=FALSE:h$="Nimm BEST oder R F L B je einmal."
IF as$<>"BEST" THEN
IF LEN(as$)<>4 ENDPROC
FOR i%=1 TO 4
IF INSTR(as$,MID$("RFLB",i%,1))=0 ENDPROC
NEXT
ENDIF
PROCbw
cc$=as$:ai%=TRUE:h$="STEP einzeln oder GO bis zum Ziel."
ENDPROC
DEF FNfi(x%,y%,bh%,as$)
LOCAL i%,dir%,w%,z%
FOR i%=1 TO 4
dir%=(bh%+INSTR("FRBL",MID$(as$,i%,1))-1) MOD 4
w%=0:z%=0
CASE dir% OF
WHEN 0:z%=1
WHEN 1:w%=1
WHEN 2:z%=-1
WHEN 3:w%=-1
ENDCASE
IF FNg(x%+w%,y%+z%)=0 THEN =dir%
NEXT
=-1
DEF PROCep
LOCAL aq%,dq%,cz%,bi$
IF ax% OR FNbg ba%=FALSE:ENDPROC
aq%=(o%*ac%+m%)*4+ak%
IF (dd%(aq% DIV 31) AND (1 << (aq% MOD 31)))<>0 THEN
ba%=FALSE:h$="Schleife! RESET und neue RULE testen."
ENDPROC
ENDIF
dd%(aq% DIV 31)=dd%(aq% DIV 31) OR (1 << (aq% MOD 31))
IF cc$="BEST" THEN
PROCeb:dq%=ay%
ELSE
dq%=FNfi(m%,o%,ak%,cc$)
ENDIF
IF dq%<0 ba%=FALSE:h$="Kein Weg. Mit T zum Editor.":ENDPROC
cz%=(dq%-ak%+4) MOD 4
IF cz%=3 cz%=-1
bi$=""
IF cz%<>0 PROCcf(cz%*90):bi$=ar$+":"
PROCee
ar$=bi$+"F 1"
IF FNbg THEN
ba%=FALSE
ELSE
h$=cc$+"  "+ar$+"  "+FNdj$(ak%)
ENDIF
ENDPROC
DEF FNcb(as$)
LOCAL x%,y%,aw%,aq%,ek%
x%=at%:y%=an%:aw%=0:ek%=0
cb%()=0
REPEAT
aq%=(y%*ac%+x%)*4+aw%
IF (cb%(aq% DIV 31) AND (1 << (aq% MOD 31)))<>0 THEN =-1
cb%(aq% DIV 31)=cb%(aq% DIV 31) OR (1 << (aq% MOD 31))
aw%=FNfi(x%,y%,aw%,as$)
CASE aw% OF
WHEN 0:y%+=1
WHEN 1:x%+=1
WHEN 2:y%-=1
WHEN 3:x%-=1
OTHERWISE:=-2
ENDCASE
ek%+=1
UNTIL x%=af% AND y%=u%
=ek%
DEF PROCfz
LOCAL a%,b%,c%,d%,n%,as$
fj%=0:fk%=0:n%=0
FOR a%=1 TO 4
FOR b%=1 TO 4
FOR c%=1 TO 4
IF a%<>b% AND a%<>c% AND b%<>c% THEN
d%=10-a%-b%-c%
as$=MID$("RFLB",a%,1)+MID$("RFLB",b%,1)+MID$("RFLB",c%,1)+MID$("RFLB",d%,1)
eu$(n%)=as$:de%(n%)=FNcb(as$)
IF de%(n%)>0 THEN
fj%+=1
IF de%(n%)=bz% fk%+=1
ENDIF
n%+=1
ENDIF
NEXT
NEXT
NEXT
ENDPROC
DEF PROCcj
LOCAL n%,x%,y%,f$,da%
CLS:COLOUR 2
PRINT "SOLVER   24 Roboter ab S nach Norden"
COLOUR 3
PRINT "Jeder prüft vier Richtungen der Reihe"
PRINT "nach. F vor R rechts L links B zurück"
PRINT "RFLB geht rechts, sonst vor, sonst"
PRINT "links. In der Sackgasse kehrt er um."
PRINT "Schritte bis E. * kürzester Weg"
FOR n%=0 TO 23
x%=(n% DIV 12)*20:y%=7+n% MOD 12
da%=de%(n%)
COLOUR 3:PRINT TAB(x%,y%);eu$(n%);"  ";
IF da%<0 THEN
COLOUR 1
IF da%=-1 THEN PRINT "Schleife" ELSE PRINT "blockiert"
ELSE
COLOUR 2:PRINT STR$(da%);
IF da%=bz% PRINT "*";
ENDIF
NEXT
COLOUR 2
PRINT TAB(0,20);"Am Ziel ";fj%;"/24   Optimal ";fk%
COLOUR 3
PRINT "Wohin geht es in Karte 7 zuerst?"
PRINT "Teste RULE RFLB, dann STEP und GO."
PRINT "RESET. Vergleiche mit RULE LFRB."
PRINT "Schaffst du bei beiden eine Schleife?"
PRINT "RULE BEST kennt die ganze Karte."
PRINT
PRINT "Q Ende. Andere Taste zurück."
f$=GET$:cj%=FALSE
IF f$="q" OR f$="Q" br%=TRUE
ENDPROC
DEF PROCdh(k%,x%,y%)
LOCAL el%,em%,bq%
el%=1 << ((k% MOD 3)*10)
em%=k% DIV 3:bq%=du%(em%) MOD el%
du%(em%)=bq%+(x%+32*y%)*el%
ENDPROC
DEF FNae(k%)
=du%(k% DIV 3) DIV (1 << ((k% MOD 3)*10)) MOD 1024
DEF PROCg(x%,y%,gc%)
LOCAL en%
en%=1 << y%
IF gc% THEN cl%(x%)=cl%(x%) OR en% ELSE cl%(x%)=cl%(x%) AND NOT en%
ENDPROC
DEF FNg(x%,y%)
=ABS((cl%(x%) AND (1 << y%))<>0)
