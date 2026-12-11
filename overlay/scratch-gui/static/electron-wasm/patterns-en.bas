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
bp%=TRUE:p%=TRUE:ai$="Saved. B to compare"
ENDPROC
DEF PROCcn
IF NOT bp% ai$="Save first with S":ENDPROC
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
aj$="Reef"
COLOUR 1,61,123,237:COLOUR 2,26,218,223:COLOUR 3,70,231,167
COLOUR 4,255,218,83:COLOUR 5,255,125,91:COLOUR 6,238,84,129
WHEN 2
aj$="Frost"
COLOUR 1,81,86,211:COLOUR 2,74,135,246:COLOUR 3,90,198,251
COLOUR 4,160,249,241:COLOUR 5,83,219,183:COLOUR 6,21,171,183
WHEN 3
aj$="Bloom"
COLOUR 1,163,98,235:COLOUR 2,251,141,220:COLOUR 3,253,103,165
COLOUR 4,255,173,119:COLOUR 5,254,229,105:COLOUR 6,146,213,136
WHEN 4
aj$="Ember"
COLOUR 1,208,54,110:COLOUR 2,246,76,78:COLOUR 3,255,135,48
COLOUR 4,255,187,73:COLOUR 5,253,239,131:COLOUR 6,249,156,156
ENDCASE
ENDPROC
DEF FNb$
CASE b% OF
WHEN 1:="Pinwheel"
WHEN 2:="Braids"
WHEN 3:="Petals"
WHEN 4:="Fans"
WHEN 5:="Lissajous"
WHEN 6:="Rose"
WHEN 7:="Twin wheels"
ENDCASE
="Chord wheel"
DEF PROCq
CLS
COLOUR 8
PRINT TAB(0,0);"PATTERNS / LAB"
PRINT TAB(0,2);b%;"/8 ";FNb$
COLOUR 7
CASE b% OF
WHEN 1,2,3
PRINT TAB(0,5);"One line turns through four corners."
PRINT TAB(0,7);"M adds a reflection at each turn."
PRINT TAB(0,9);"Try a turn of 10, then 9 degrees."
PRINT TAB(0,11);"How often does each angle repeat?"
WHEN 4
PRINT TAB(0,5);"Four fans sweep across the page."
PRINT TAB(0,7);"Spread moves two of their origins."
PRINT TAB(0,9);"Look for the waves in the other ends."
PRINT TAB(0,11);"Type two digits for a fresh design."
WHEN 5
PRINT TAB(0,5);"A dot swings across and up and down."
PRINT TAB(0,7);"Turn counts horizontal swings."
PRINT TAB(0,9);"Ripple counts vertical swings."
PRINT TAB(0,11);"Compare 3 and 2 with 6 and 4."
WHEN 6
PRINT TAB(0,5);"Turn counts laps around the centre."
PRINT TAB(0,7);"Ripple counts the changes in radius."
PRINT TAB(0,9);"Set turn to 1. Try ripple 5 then 6."
PRINT TAB(0,11);"How many petals can you count?"
WHEN 7
PRINT TAB(0,5);"Two arms rotate in opposite ways."
PRINT TAB(0,7);"Turn drives the longer arm."
PRINT TAB(0,9);"Ripple drives the shorter arm."
PRINT TAB(0,11);"Try 2 and 7. Then 3 and 6."
WHEN 8
PRINT TAB(0,5);"Number 160 points around a circle."
PRINT TAB(0,7);"Join each to its number times turn,"
PRINT TAB(0,9);"plus ripple, wrapping around at 160."
PRINT TAB(0,11);"Compare turn 2, 3 and 4."
ENDCASE
COLOUR 9
PRINT TAB(0,14);"D preset    F next family"
PRINT TAB(0,16);"Return redraw    U back one group"
COLOUR 7
PRINT TAB(0,18);"J varies this design at random."
PRINT TAB(0,20);"S keeps a drawing at this step."
PRINT TAB(0,21);"Change it. B swaps the two versions."
PRINT TAB(0,23);"S replaces your bookmark."
PRINT TAB(0,25);"N random radial   R new random seed"
PRINT TAB(0,27);"G shows how each step is built."
COLOUR 8
PRINT TAB(0,29);"H back    F change family    Q quit"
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
PRINT TAB(33,0);"Q quit"
aq$="turn"
IF b%=4 aq$="spread"
PRINT TAB(0,2);FNbd$(LEFT$(aq$,1));MID$(aq$,2);" ";f%;"   Ripple ";h%;
IF b%<5 THEN
IF m% THEN PRINT TAB(23,2);"8 lines / group" ELSE PRINT TAB(23,2);"4 lines / group"
ELSE
IF m% THEN PRINT TAB(23,2);"2 lines / group" ELSE PRINT TAB(23,2);"1 line / group"
ENDIF
PRINT TAB(0,4);aj$
FOR i%=1 TO 6
GCOL 0,i%:RECTANGLE FILL 192+(i%-1)*52,874,44,14
NEXT
PRINT TAB(0,1);"F family  D preset  J vary  U back  H ?"
PRINT TAB(0,27);"Left/right ";aq$;TAB(21,27);"Up/down ripple"
PRINT TAB(0,28);"M mirror   C colours   Return replay"
PRINT TAB(0,29);"P pause   Space step   V full screen"
PRINT TAB(0,30);"S save   B swap   N radial   X cancel"
COLOUR 8
IF q% THEN
PRINT TAB(0,31);"G hide guide   Space next   U back";
ELSE
PRINT TAB(0,31);"Type two digits for fans   G guide";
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
IF v$<>"" ak$="Fans "+v$+"   Next: __"
IF ai$<>"" ak$=ai$
IF s$<>"" ak$="Second digit: "+s$+"_"
COLOUR 9
PRINT TAB(11,0);ak$;SPC(21-LEN(ak$))
av$="Drawing"
IF p% av$="Paused"
IF c%=160 av$="Complete"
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
