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
ba%=FALSE:h$="Paused. GO resumes or STEP once."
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
h$="Reach E. Turns cost no steps."
IF bz%<0 h$="No route. T returns to the editor."
ENDPROC
DEF FNbg
=(m%=af% AND o%=u%)
DEF FNdj$(bh%)
IF bh%=0 THEN ="North"
IF bh%=1 THEN ="East"
IF bh%=2 THEN ="South"
IF bh%=3 THEN ="West"
IF bh%=4 THEN ="NE"
IF bh%=5 THEN ="SE"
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
IF ax% h$="Free walk. SAFE resets for hints.":ENDPROC
PROCeb
IF ay%<0 THEN h$="No route. T returns to the editor.":ENDPROC
CASE (ay%-ak%+4) MOD 4 OF
WHEN 0:bi$="Move ahead"
WHEN 1:bi$="Turn right, then move"
WHEN 2:bi$="Turn around, then move"
WHEN 3:bi$="Turn left, then move"
ENDCASE
h$="Hint  "+bi$+" "+FNdj$(ay%)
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
IF di%=0 THEN h$="No earlier action to undo.":ENDPROC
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
ar$="UNDO":h$="One action undone."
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
bo$="open"
IF FNg(bj%,bk%) bo$="wall"
IF bj%=af% AND bk%=u% bo$="exit"
ENDPROC
DEF PROCfe(fv%)
IF fv% THEN
ax%=TRUE:h$="Free walk. Walls can be crossed."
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
h$="Facing "+FNdj$(ak%)+"."
ENDPROC
DEF PROCee
PROCbo
dm%=TRUE
IF ax% THEN
IF bj%<1 OR bj%>am% OR bk%<1 OR bk%>al% THEN
h$="Edge of the map. Turn or undo.":ENDPROC
ENDIF
ELSE
IF FNg(bj%,bk%) THEN h$="Wall ahead. Turn or ask for a hint.":ENDPROC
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
h$="Follow the trail from S."
IF NOT bf% h$="Pen up. PD puts it down."
IF FNbg THEN
h$="Finished! Extra steps "+STR$(ct%-bz%)
IF ct%=bz% h$="Finished! A shortest route."
IF ax% h$="Exit reached in free walk. No score."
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
IF q%=0 ai%=FALSE:h$="Unknown command. Type H for help.":ENDPROC
IF q%=6 THEN
IF ah$="CHANGEPAINT" AND LEN(r$)<>3 r$=""
IF LEN(r$)=3 AND LEFT$(r$,1)=CHR$(34) AND RIGHT$(r$,1)=CHR$(34) r$=MID$(r$,2,1)
IF LEN(r$)<>1 OR r$=CHR$(34) ai%=FALSE:h$="One symbol only. Try PAINT X.":ENDPROC
n%=ASC(r$)
ELSE
IF q%=4 OR q%=5 THEN
IF r$<>"" ai%=FALSE:h$="PU and PD take no number.":ENDPROC
ELSE
IF q%=1 AND LEFT$(s$,4)="PROC" THEN
cw%=INSTR(r$,".")
IF cw%>1 AND FNcu(LEFT$(r$,cw%-1))>=0 AND FNcu(MID$(r$,cw%+1))>=0 r$=LEFT$(r$,cw%-1)
ENDIF
n%=FNfw(r$,cx%)
IF n%<1 ai%=FALSE:h$="Use a whole number. Try F 3.":ENDPROC
IF q%=7 AND (n%>7 OR cg%>0 OR ei%) ai%=FALSE:h$="Use MAZE 1 to MAZE 7 on its own.":ENDPROC
IF q%=2 OR q%=3 THEN
IF n% MOD 45<>0 OR n%>360 ai%=FALSE:h$="Turn by 45, 90 ... up to 360.":ENDPROC
IF n% MOD 90<>0 AND NOT ax% ai%=FALSE:h$="Use FREE for 45 degree turns.":ENDPROC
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
IF LEN(e$)>120 ai%=FALSE:h$="Too long. Limit 120 characters.":ENDPROC
e$=FNbp$(e$)
IF LEFT$(e$,4)="BIG " THEN
n%=FNcu(FNbp$(MID$(e$,5)))
IF n%<0 OR n%>3 ai%=FALSE:h$="Try BIG 1-3 or BIG 0 to edit.":ENDPROC
PROCck(n%):aj%=TRUE:PROCbs
ENDPROC
ENDIF
IF e$="STEP" OR e$="GO" THEN
IF ax% h$="Type SAFE before using the robot.":ENDPROC
IF FNbg h$="Try RESET, Z or another MAZE.":ENDPROC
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
IF l%<13 OR l%>=LEN(e$)-5 ai%=FALSE:h$="Try FOR I=1 TO 3:F I:NEXT":ENDPROC
cy%=FNcu(FNbp$(MID$(e$,12,l%-12)))
IF cy%<1 OR cy%>36 ai%=FALSE:h$="Use 1 to 36 repeats.":ENDPROC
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
IF ej%>16 ai%=FALSE:h$="Limit 16 commands per line.":ENDPROC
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
IF i%=0 h$="Try RESET, Z or another MAZE."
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
IF bf% THEN ar$="PD":h$="Pen down." ELSE ar$="PU":h$="Pen up."
WHEN 6
PROCdk:bx%=n%
ar$="PAINT "+CHR$(n%):h$="Mark set. PD lowers the pen."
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
PRINT "SOLVER    Type a line and press Return"
COLOUR 3
PRINT
PRINT "MAZE 1-7 or PROCGETMAZE(4) loads a map."
PRINT "BIG 1-3 large maps. BIG 0 blank 30x20."
PRINT "R 90 turns right. L 90 turns left."
PRINT "Join actions with : or ; like this"
PRINT "  R 90:F 9:L 90:F 4:L 90:F 7"
PRINT
PRINT "? hint    Z undo step    RESET restart"
PRINT "PU lifts the pen. PD lowers it."
PRINT "PAINT X stamps a symbol as you move."
PRINT
COLOUR 2
PRINT "FREE allows walls and diagonals."
COLOUR 3
PRINT "Type RESET, then FREE. Now try"
PRINT "  PROCCHANGEPAINT(";CHR$(34);"X";CHR$(34);")"
PRINT "  PROCRIGHT(45):PROCFORWARD(3)"
PRINT "  PROCPENUP:PROCLEFT(45)"
PRINT "  PROCPENDOWN:PROCFORWARD(1)"
PRINT "SAFE restarts with walls and scoring."
PRINT "Free walks leave the maze intact."
PRINT
PRINT "16 actions, 120 characters per line."
PRINT "Backspace edits. Up recalls a line."
PRINT "Empty Return switches to key controls."
PRINT "Try FOR I=1 TO 3:F I:NEXT"
PRINT "LAB tests 24 rules on this maze."
PRINT "RULE RFLB   STEP once   GO run"
PRINT "RULE BEST uses a shortest path."
COLOUR 2
PRINT "Q quits. Any other key goes back."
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
PRINT TAB(0,28);"Robot ";cc$;"   ";ar$
PRINT TAB(0,29);"Q quits. Any other key pauses."
ENDPROC
ENDIF
PRINT TAB(0,28);"H help   Z undo   Up recall   Q quit"
PRINT TAB(0,29);"LAB  RULE ";cc$;"  STEP GO  Enter keys"
ENDPROC
ENDIF
PRINT TAB(0,28);"H hint  U undo  R reset  Return type"
PRINT TAB(0,29);"T edit  P search  N step  G mode Q quit"
COLOUR 1
PRINT TAB(0,30);"Ahead ";bo$;TAB(17,30);"Last action ";ar$
ENDPROC
DEF PROCfm(fg%,fh%)
LOCAL x%,y%,ao%,ap%
CLS
IF aj% THEN
COLOUR 2
PRINT TAB(0,0);"TURTLE   X ";m%;"  Y ";o%;"   Facing ";FNdj$(ak%)
COLOUR 3
PRINT TAB(0,1);"Steps ";ct%;
IF ax% THEN
PRINT TAB(17,1);"FREE   walls open"
ELSE
PRINT TAB(17,1);"Shortest ";
IF bz%>=0 THEN PRINT STR$(bz%) ELSE PRINT "no route"
ENDIF
IF ch% THEN
PROCbo
PRINT TAB(0,2);"Ahead ";bo$;"  ";
IF bf% THEN PRINT "Pen down "; ELSE PRINT "Pen up ";
IF bx%>0 PRINT "[";CHR$(bx%);"]";
PRINT TAB(0,3);"MAZE 1-7   BIG 0-3   FREE/SAFE   ? hint"
ELSE
PRINT TAB(0,2);"Left/Right turn   Up or Space advance"
IF ax% THEN
PRINT TAB(0,3);"G restarts with walls and scoring"
ELSE
PRINT TAB(0,3);"WASD moves    G crosses walls freely"
ENDIF
ENDIF
ELSE
COLOUR 2
IF ds% THEN
PRINT TAB(0,0);"SOLVER  X ";fg%;TAB(15,0);"Y ";fh%;TAB(21,0);"C clear   1 small"
ELSE
PRINT TAB(0,0);"S O L V E R      see how a search works"
ENDIF
COLOUR 3
IF ag%=1 PRINT TAB(0,1);"1 Long corridor - follow every turn"
IF ag%=2 PRINT TAB(0,1);"2 Open field - watch the wave spread"
IF ag%=3 PRINT TAB(0,1);"3 Gates - compare competing routes"
IF ag%=4 PRINT TAB(0,1);"4 Reach the exit beyond the wall"
IF ag%=5 PRINT TAB(0,1);"5 Slalom - find each narrow gap"
IF ag%=6 PRINT TAB(0,1);"6 Pillars - weave or go around?"
IF ag%=7 PRINT TAB(0,1);"7 Two routes - above or below?"
IF ag%=10 PRINT TAB(0,1);"30x20   Blank - build your own puzzle"
IF ag%=11 PRINT TAB(0,1);"8  30x20   Weirs - find the shortcut"
IF ag%=12 PRINT TAB(0,1);"9  30x20   Tunnels - avoid dead ends"
IF ag%=13 PRINT TAB(0,1);"0  30x20   Courtyards - reach the core"
PRINT TAB(0,2);"WASD/arrows move  SPACE wall  B/E ends"
PRINT TAB(0,3);"P run/pause N step X stop 1-7 Big 8 9 0"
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
IF t%=-1 PRINT TAB(0,27);"READY: P run, or N one cell at a time."
IF t%=0 THEN
IF ca% THEN PRINT TAB(0,27);"PAUSED: N next cell. P resumes." ELSE PRINT TAB(0,27);"SEARCHING: shortest route in layers"
ENDIF
IF t%=1 PRINT TAB(0,27);"FOUND: shortest route = ";cq%-1;" steps."
IF t%=2 PRINT TAB(0,27);"NO ROUTE: edit a wall and try again."
PRINT TAB(0,28);"Explored ";ez%;"   Frontier ";bv%-ce%
COLOUR 2:PRINT TAB(0,29);". Frontier   ";
COLOUR 1:PRINT "[] Explored   ";
COLOUR 2:PRINT "Route"
COLOUR 3:IF bn% THEN
PRINT TAB(0,30);"T resume  Return type  C clear  Q quit"
ELSE
PRINT TAB(0,30);"T turtle  Return type  C clear  Q quit"
ENDIF
ENDPROC
DEF PROCbw
ba%=FALSE:dd%()=0
ENDPROC
DEF PROCga(as$)
LOCAL i%
ai%=FALSE:h$="Use BEST or each of R F L B once."
IF as$<>"BEST" THEN
IF LEN(as$)<>4 ENDPROC
FOR i%=1 TO 4
IF INSTR(as$,MID$("RFLB",i%,1))=0 ENDPROC
NEXT
ENDIF
PROCbw
cc$=as$:ai%=TRUE:h$="STEP once or GO until the exit."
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
ba%=FALSE:h$="Loop! RESET and try a new RULE."
ENDPROC
ENDIF
dd%(aq% DIV 31)=dd%(aq% DIV 31) OR (1 << (aq% MOD 31))
IF cc$="BEST" THEN
PROCeb:dq%=ay%
ELSE
dq%=FNfi(m%,o%,ak%,cc$)
ENDIF
IF dq%<0 ba%=FALSE:h$="No route. T returns to the editor.":ENDPROC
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
PRINT "SOLVER    24 robots from S facing north"
COLOUR 3
PRINT "Each checks four directions in order."
PRINT "F forward  R right  L left  B back"
PRINT "RFLB tries right, then forward, then"
PRINT "left. It turns back at a dead end."
PRINT "Numbers count moves to E. * shortest"
FOR n%=0 TO 23
x%=(n% DIV 12)*20:y%=7+n% MOD 12
da%=de%(n%)
COLOUR 3:PRINT TAB(x%,y%);eu$(n%);"  ";
IF da%<0 THEN
COLOUR 1
IF da%=-1 THEN PRINT "loop" ELSE PRINT "trapped"
ELSE
COLOUR 2:PRINT STR$(da%);
IF da%=bz% PRINT "*";
ENDIF
NEXT
COLOUR 2
PRINT TAB(0,20);"Solved ";fj%;"/24   Optimal ";fk%
COLOUR 3
PRINT "Predict your first move in maze 7."
PRINT "Try RULE RFLB then STEP then GO."
PRINT "RESET. Compare with RULE LFRB."
PRINT "Can you make both rules loop?"
PRINT "RULE BEST can use the entire map."
PRINT
PRINT "Q quits. Any other key goes back."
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
