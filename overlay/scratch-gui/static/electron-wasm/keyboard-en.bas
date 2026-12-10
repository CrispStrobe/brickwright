REM SPDX-License-Identifier: BSD-3-Clause
PROCmain
END
DEF PROCmain
LOCAL a$,s%,ao%,ah%,ct%,k%,ca%,ai%,cb%,cu%
MODE 1
OFF
COLOUR 0,14,18,31
COLOUR 1,235,239,244
COLOUR 2,80,215,180
COLOUR 3,255,184,76
COLOUR 128:COLOUR 1
PROCcc
s%=1:ao%=0:ah%=FALSE:ai%=TRUE:cb%=FALSE
REPEAT
IF ai% THEN
PROCcd
REPEAT
a$=INKEY$(10)
IF a$="q" OR a$="Q" ah%=TRUE
IF a$="l" OR a$="L" THEN
PROCem
PROCce
PROCcd
ENDIF
IF a$="9" THEN
PROCen
a$=bh$
IF a$="" PROCcd
IF a$="Q" ah%=TRUE
ENDIF
IF a$="0" THEN
PROCaa
IF aa$="" a$="":PROCcd
ENDIF
UNTIL ah% OR a$=" " OR INSTR("123456780",a$)>0 AND LEN(a$)=1
IF a$<>" " AND NOT ah% s%=VAL(a$)
IF a$=" " s%=1
IF a$="0" s%=10
ao%=0:ai%=FALSE
ENDIF
IF NOT ah% THEN
IF cb% THEN
PROCdu(aj$)
ELSE
PROCeo(s%,ao%)
ENDIF
cb%=FALSE
PROCbp(0,FALSE)
cu%=0:ct%=TIME:ca%=TIME
REPEAT
a$=INKEY$(1)
k%=cu%+FNdv(TIME,ct%)
IF a$=CHR$(9) ai%=TRUE
IF a$<>"" AND NOT ai% THEN
IF s%=5 THEN
PROCep(a$,k%)
IF as% THEN
PROCbp(k%,FALSE)
REPEAT
a$=INKEY$(10)
UNTIL a$=" " OR a$=CHR$(9) OR a$="q" OR a$="Q"
IF a$=CHR$(9) ai%=TRUE
IF a$="q" OR a$="Q" ap%=TRUE
PROCeq
IF NOT ai% AND NOT ap% PROCbp(k%,FALSE)
cu%=k%:ct%=TIME
ENDIF
ELSE
PROCdw(a$,k%)
IF NOT ap% AND NOT aq% PROCbp(k%,FALSE)
ENDIF
ca%=TIME
ELSE
IF FNdv(TIME,ca%)>=100 THEN
PROCdx(k%):ca%=TIME
ENDIF
ENDIF
UNTIL aq% OR ap% OR ai%
PROCce
IF ap% ah%=TRUE
IF aq% AND NOT ah% THEN
PROCbp(k%,TRUE)
REPEAT
a$=INKEY$(10)
UNTIL a$=" " OR a$="r" OR a$="R" OR a$="q" OR a$="Q" OR a$=CHR$(9)
IF a$="q" OR a$="Q" ah%=TRUE
IF a$=CHR$(9) ai%=TRUE
IF a$="r" OR a$="R" cb%=TRUE
IF a$=" " THEN
CASE s% OF
WHEN 3:ao%=(ao%+1) MOD 4
WHEN 5:ao%+=1
WHEN 6:s%=4
WHEN 7,8:ao%+=1
WHEN 10:ai%=TRUE
OTHERWISE:s%+=1
ENDCASE
ENDIF
ENDIF
ENDIF
UNTIL ah%
ON
ENDPROC
DEF PROCeo(s%,ao%)
LOCAL p$,bi$,i%,t%
PROCcc
IF s%<1 OR s%>10 OR s%=9 s%=1
f%=s%
CASE s% OF
WHEN 1:p$="asdfjkl;1234567890"
WHEN 2:p$="aA sS dD fF zZ"
WHEN 3
CASE ao% MOD 4 OF
WHEN 0:p$="a small step starts a long journey"
WHEN 1:p$="bright stars shine over calm water"
WHEN 2:p$="slow and steady fingers find a rhythm"
OTHERWISE:p$="write a line and watch it come alive"
ENDCASE
WHEN 4
p$="1! 4$ 5% 7& 9( 0)"
IF FNad(0)=2 p$="1! 4$ 5% 6& 8( 9)"
WHEN 5
bi$="ABCDEFGHIJKLMNOPRSTUVWXYZ0123456789":p$=""
FOR i%=1 TO 12
t%=RND(LEN(bi$))
p$+=MID$(bi$,t%,1)
bi$=LEFT$(bi$,t%-1)+MID$(bi$,t%+1)
NEXT
WHEN 6:p$="aAAAa"
WHEN 7:p$=FNer$
WHEN 8
ba%=b%(6):bq%=FALSE
p$=FNes$(ba%)
WHEN 10:p$=aa$
ENDCASE
PROCdu(p$)
ENDPROC
DEF PROCdu(p$)
PROCcc
aj$=p$
cv%=FALSE:br%=0:cw%=0
l%=0:au%=0
aq%=(LEN(p$)=0):ap%=FALSE
bs%=0:bt%=0
w$="":ak%=FALSE:as%=FALSE
ENDPROC
DEF PROCep(a$,k%)
IF LEN(a$)<>1 OR as% OR aq% OR ap% ENDPROC
IF ASC(a$)<32 OR ASC(a$)>126 ENDPROC
IF ASC(a$)>=97 AND ASC(a$)<=122 a$=FNal$(a$)
PROCdw(a$,k%)
as%=(NOT aq% AND NOT ap%)
ENDPROC
DEF PROCeq
as%=FALSE:ak%=FALSE:w$=""
ENDPROC
DEF PROCdw(a$,k%)
LOCAL cf%,cx%,ar$
cf%=l%:cx%=au%
ar$=MID$(aj$,cf%+1,1)
PROCet(a$)
IF l%>cf% THEN
bt%=k%-bs%
bs%=k%
ENDIF
IF l%<>cf% OR au%<>cx% PROCeu(ar$,au%<>cx%)
ENDPROC
DEF PROCet(a$)
IF LEN(a$)<>1 OR aq% OR ap% THEN ENDPROC
IF f%<7 AND (a$="q" OR a$="Q") THEN ap%=TRUE:ENDPROC
IF ASC(a$)<32 OR ASC(a$)>126 THEN ENDPROC
w$=a$
ak%=(a$<>MID$(aj$,l%+1,1))
IF NOT ak% THEN
l%+=1
ELSE
au%+=1
ENDIF
aq%=(l%=LEN(aj$))
ENDPROC
DEF FNdy
IF l%+au%=0 THEN =1
=l%/(l%+au%)
DEF FNdz(cy%)
IF cy%<1 THEN cy%=1
=l%*6000/cy%
DEF FNdv(ev%,ew%)
LOCAL k
k=ev%-ew%
IF k<0 k+=4294967296
=k
DEF FNcg$(h%)
=STR$(h% DIV 100)+"."+RIGHT$("0"+STR$(h% MOD 100),2)+"s"
DEF FNex
IF l%=0 THEN =0
=INT(bs%/l%+0.5)
DEF FNad(ey%)
PROCcc
b%(7)=(b%(7)+ey%) MOD 3
=b%(7)
DEF PROCem
LOCAL ch%
ch%=FNad(1)
ENDPROC
DEF FNcz$
IF FNad(0)=1 THEN ="US QWERTY"
IF FNad(0)=2 THEN ="DE QWERTZ"
="UK QWERTY"
DEF FNal$(a$)
LOCAL da%,ci$
IF LEN(a$)<>1 THEN =""
IF ASC(a$)>=97 AND ASC(a$)<=122 THEN =CHR$(ASC(a$)-32)
ci$="!"+CHR$(34)+" $%^&*()"
IF FNad(0)=1 ci$="!@#$%^&*()"
IF FNad(0)=2 THEN
ci$="!"+CHR$(34)+" $%&/()="
IF a$=";" THEN =","
ENDIF
IF a$=" " THEN =" "
da%=INSTR(ci$,a$)
IF da%>0 THEN =MID$("1234567890",da%,1)
=a$
DEF FNdb(a$)
IF LEN(a$)<>1 THEN =FALSE
IF ASC(a$)>=65 AND ASC(a$)<=90 THEN =TRUE
IF ASC(a$)>=97 AND ASC(a$)<=122 THEN =FALSE
=(FNal$(a$)<>a$)
DEF FNez$(e$)
IF f%=6 THEN
CASE l% OF
WHEN 0:="With Caps Lock off, type a small a."
WHEN 1:="Turn Caps Lock on. Type three As."
WHEN 4:="Turn Caps Lock off. Type a small a."
OTHERWISE:="Keep typing A without holding Shift."
ENDCASE
ENDIF
IF e$=" " THEN ="Press the space bar between groups."
IF f%=5 THEN
IF as% THEN ="Read your result. Press Space."
="Find the key. Either case is fine."
ENDIF
IF FNdb(e$) THEN ="Hold Shift and press "+FNal$(e$)+" together."
IF f%>=7 THEN =FNae$(e$)
IF f%=2 THEN ="Release Shift for the small letter."
IF f%=4 THEN ="Type the digit without Shift."
IF f%=3 THEN ="Follow the line. Spaces count too."
="Caps Lock off. Type the teal key."
DEF FNfa$(e$)
LOCAL dc$
IF f%=5 THEN
IF NOT as% THEN ="The key lights after your answer."
IF NOT ak% THEN ="Found "+w$+" in "+FNcg$(bt%)+"."
IF w$=" " THEN ="Expected "+e$+". You pressed SPACE."
="Expected "+e$+". You pressed "+w$+"."
ENDIF
IF w$="" THEN ="Teal shows the key to press next."
IF ak% THEN
IF ASC(e$)>=97 AND ASC(e$)<=122 AND FNal$(e$)=w$ THEN ="Try lower case. Check Caps Lock."
IF e$=" " THEN ="A space is needed here."
IF w$=" " THEN ="You typed a space. Try "+e$+"."
="You typed "+w$+". Try "+e$+"."
ENDIF
IF f%=6 THEN
IF FNdb(w$) THEN ="Received an upper-case letter."
="Received a lower-case letter."
ENDIF
IF w$=" " THEN ="Space received. Keep going!"
dc$="Matched "+w$+"."
IF e$=" " THEN =dc$+" Next is a space."
=dc$+" Next is "+e$+"."
DEF PROCcd
LOCAL dd%,cj%
CLS
COLOUR 2
PRINT TAB(1,0);"KEYBOARD         L layout   ";FNcz$
COLOUR 1
PRINT TAB(1,2);"1  Find the keys     4  Symbols"
PRINT TAB(1,4);"2  Hold Shift        5  Timed hunt"
PRINT TAB(1,6);"3  Type a line       6  Caps Lock"
COLOUR 2
PRINT TAB(1,8);"7  My coach          8  Finger course"
PRINT TAB(1,10);"9  My progress       0  My own line"
COLOUR 1
PRINT TAB(1,11);"Space starts at 1      Q quits"
w$="":ak%=FALSE
f%=0:l%=0
PROCea("a")
dd%=FNfb
COLOUR 2
PRINT TAB(1,27);"9 then H history, F fingers, S plan"
COLOUR 1
IF dd%>0 THEN
COLOUR 3
PRINT TAB(1,28);"Due now ";STR$(dd%);"    7 starts review"
COLOUR 1
ELSE
IF b%(0)=0 THEN
PRINT TAB(1,28);"L cycles UK, US and German guides."
ELSE
PRINT TAB(1,28);"Lessons ";STR$(b%(0));"   Clean ";STR$(b%(5))
ENDIF
ENDIF
cj%=0
IF b%(435)=o% cj%=b%(439)
IF cj%>=b%(581) COLOUR 2
PRINT TAB(1,30);"Goal ";FNaf$(cj%);"/";STR$(b%(581));TAB(19,30);"Tab back to menu"
ENDPROC
DEF PROCbp(k%,ck%)
LOCAL am$,e$,eb$,av$
CLS
COLOUR 2
PRINT TAB(1,0);"KEYBOARD                    ";FNcz$
COLOUR 1
CASE f% OF
WHEN 1:am$="1 / FIND     Home row and digits"
WHEN 2:am$="2 / CASE     Shift for one letter"
WHEN 3:am$="3 / TYPE     Try a sentence"
WHEN 4:am$="4 / SYMBOLS  Two signs on one key"
WHEN 5:am$="5 / HUNT     Find twelve keys"
WHEN 6:am$="6 / LOCK     Capitals in a row"
WHEN 7:am$="7 / COACH    "+bb$
WHEN 8:am$="8 / FINGERS  "+STR$(ba%+1)+"/10  "+FNfc$(ba%)
WHEN 10:am$="0 / COPY     Your own text"
ENDCASE
PRINT TAB(1,2);am$
e$=MID$(aj$,l%+1,1)
IF as% AND NOT ak% e$=w$
IF ck% THEN
IF f%=8 THEN
IF bq% THEN
IF ba%=9 THEN
PRINT TAB(1,4);"Course complete! Space restarts."
ELSE
PRINT TAB(1,4);"Passed! Next drill unlocked."
ENDIF
ELSE
PRINT TAB(1,4);"Try again. Aim for 95% accuracy."
ENDIF
ELSE
PRINT TAB(1,4);"Lesson complete. Check your results."
ENDIF
ELSE
PRINT TAB(1,4);FNez$(e$)
ENDIF
IF f%=5 AND NOT ck% THEN
PRINT TAB(1,6);"Find    ";e$
COLOUR 2
PRINT TAB(1,7);"So far  ";LEFT$(aj$,l%)
ELSE
PRINT TAB(1,6);aj$
COLOUR 2
PRINT TAB(1,6);LEFT$(aj$,l%)
IF NOT ck% PRINT TAB(1+l%,7);"^"
ENDIF
PROCdx(k%)
IF f%=5 AND NOT as% e$=""
IF f%>=7 THEN
COLOUR 2
PRINT TAB(1,11);"Streak ";STR$(br%);"   Best run ";STR$(cw%)
ENDIF
PROCea(e$)
COLOUR 1
IF ck% THEN
av$="next lesson"
IF f%=3 av$="next sentence"
IF f%=5 av$="new keys"
IF f%=7 av$="new drill"
IF f%=8 AND NOT bq% av$="retry"
IF f%=8 AND ba%=9 AND bq% av$="restart"
IF f%=10 av$="menu"
COLOUR 2
PRINT TAB(1,28);"Space ";av$;"     R repeat"
COLOUR 1
PRINT TAB(1,30);"Tab lessons    Q quit"
ELSE
eb$=FNfa$(e$)
IF ak% COLOUR 3
PRINT TAB(1,28);LEFT$(eb$,38)
COLOUR 1
IF f%>=7 THEN
PRINT TAB(1,30);"Tab lessons    You can type Q here"
ELSE
PRINT TAB(1,30);"Tab lessons    Q quit"
ENDIF
ENDIF
ENDPROC
DEF PROCdx(k%)
LOCAL bc$,de$,d$
COLOUR 1
d$="Correct "+STR$(l%)+"/"+STR$(LEN(aj$))+"   Errors "+STR$(au%)+"   "+STR$(k% DIV 100)+"s"
PRINT TAB(1,9);LEFT$(d$+STRING$(38," "),38)
IF f%=5 THEN
bc$="--":de$="--"
IF l%>0 bc$=FNcg$(bt%):de$=FNcg$(FNex)
d$="Last "+bc$+"     Average "+de$
ELSE
d$="Accuracy "+STR$(INT(FNdy*100+0.5))+"%     "+STR$(INT(FNdz(k%)))+" chars/min"
ENDIF
PRINT TAB(1,10);LEFT$(d$+STRING$(38," "),38)
ENDPROC
DEF PROCea(e$)
LOCAL d%,i%,x%,y%,z$,a$,ec$,m%,bc$,ch%
ec$=FNal$(e$):bc$=FNal$(w$)
ch%=FNad(0)
FOR d%=0 TO 3
CASE d% OF
WHEN 0:z$="1234567890-=":x%=64
WHEN 1:z$="QWERTYUIOP[]":x%=64
WHEN 2:z$="ASDFGHJKL;'":x%=112
WHEN 3:z$="ZXCVBNM,./":x%=208
ENDCASE
IF ch%=2 THEN
CASE d% OF
WHEN 0:z$="1234567890"
WHEN 1:z$="QWERTZUIOP"
WHEN 2:z$="ASDFGHJKL"
WHEN 3:z$="YXCVBNM,.-"
ENDCASE
ENDIF
y%=552-d%*92
FOR i%=1 TO LEN(z$)
a$=MID$(z$,i%,1):m%=0
IF ak% AND a$=bc$ m%=3
IF a$=ec$ m%=2
PROCbu(x%+(i%-1)*96,y%,88,a$,m%)
NEXT
NEXT
m%=0
IF FNdb(e$) AND f%<>6 AND f%<>5 m%=2
PROCbu(64,184,224,"SHIFT",m%)
m%=0
IF f%=6 AND (l%=1 OR l%=4) m%=2
PROCbu(296,184,224,"CAPS",m%)
m%=0
IF ak% AND bc$=" " m%=3
IF e$=" " m%=2
PROCbu(528,184,456,"SPACE",m%)
PROCbu(992,184,224,"TAB",0)
ENDPROC
DEF PROCbu(x%,y%,df%,ed$,m%)
LOCAL dg%
GCOL 0,m%
RECTANGLE FILL x%,y%,df%,76
GCOL 0,1
RECTANGLE x%,y%,df%,76
dg%=1
IF m%>0 dg%=0
GCOL 0,dg%
VDU 5
MOVE x%+(df%-LEN(ed$)*32)/2,y%+56
PRINT ed$;
VDU 4
ENDPROC
DEF PROCcc
PRIVATE ee%
LOCAL i%,j%
IF ee% ENDPROC
DIM b%(581),bd%(80),q%(6)
PROCfd
o%=1
FOR i%=0 TO 574
IF b%(i%)<0 OR b%(i%)>99999999 b%(i%)=0
NEXT
IF o%<b%(435) o%=b%(435)
IF b%(6)>9 b%(6)=0
IF b%(7)>2 b%(7)=0
FOR j%=8 TO 324 STEP 4
IF b%(j%+2)>6000 b%(j%+2)=0
IF b%(j%+3)>12 b%(j%+3)=0
NEXT
aw$="fjdk slaghwertyuiopzxcvbnmq1234567890;,.!$%&()-ABCDEFGHIJKLMNOPQRSTUVWXYZ"
f%=0:ba%=0:bq%=FALSE:aa$="":cl$="":ee%=TRUE
bj%=-1
ENDPROC
DEF PROCce
ENDPROC
DEF PROCab(i%,dh%)
IF dh%>0 AND dh%<=99999999-b%(i%) b%(i%)+=dh%
ENDPROC
DEF PROCeu(ar$,ax%)
LOCAL c%,h%,r%
IF f%=5 AND ASC(ar$)>=65 AND ASC(ar$)<=90 ar$=CHR$(ASC(ar$)+32)
c%=FNfe(ar$)
IF c%>0 THEN
PROCff(c%,ax%)
PROCfg(FNdi(ar$),ax%,bt%)
ENDIF
IF ax% THEN
PROCab(2,1)
IF c%>0 THEN
PROCab(c%+1,1)
b%(c%+3)+=3
IF b%(c%+3)>12 b%(c%+3)=12
ENDIF
cv%=TRUE:br%=0
ENDPROC
ENDIF
br%+=1
IF br%>cw% cw%=br%
PROCab(1,1)
h%=bt%
IF h%<0 h%=0
IF h%>6000 h%=6000
PROCab(3,h%)
IF c%>0 THEN
PROCab(c%,1)
IF b%(c%)=1 THEN
b%(c%+2)=h%
ELSE
b%(c%+2)=(3*b%(c%+2)+h%+2) DIV 4
ENDIF
IF NOT cv% AND b%(c%+3)>0 b%(c%+3)-=1
ENDIF
cv%=FALSE
IF NOT aq% ENDPROC
PROCab(0,1)
IF au%=0 THEN
PROCab(5,1)
IF bs%>0 AND LEN(aj$)>=10 THEN
r%=INT(FNdz(bs%))
IF r%>b%(4) b%(4)=r%
ENDIF
ENDIF
IF f%=8 AND FNdy>=0.95 THEN
b%(6)=(ba%+1) MOD 10
bq%=TRUE
ENDIF
ENDPROC
DEF FNfe(a$)
IF LEN(a$)<>1 OR INSTR(aw$,a$)=0 THEN =0
=8+4*(INSTR(aw$,a$)-1)
DEF FNbk$(a$)
IF a$=" " THEN ="SPACE"
=a$
DEF FNcm(c%)
LOCAL dj%,h%,dk%,an%
an%=FNcn(c%)
IF an%>0 AND an%<=o% THEN =1200000-an%
dj%=b%(c%):h%=b%(c%+2):dk%=b%(c%+3)
IF dk%>0 THEN =10000+dk%*10000+h%
IF dj%=0 THEN =1500
IF h%>=175 THEN =2000+h%
IF dj%<3 THEN =500+h%
=h%
DEF PROCef
LOCAL i%,c%,ay%,at%,dl%
ag%=0
FOR i%=1 TO LEN(aw$)
c%=8+(i%-1)*4
IF b%(c%)+b%(c%+1)>0 THEN
ay%=FNcm(c%)
at%=ag%
REPEAT
dl%=FALSE
IF at%>0 THEN
IF ay%>FNcm(bd%(at%-1)) THEN
bd%(at%)=bd%(at%-1)
at%-=1:dl%=TRUE
ENDIF
ENDIF
UNTIL NOT dl%
bd%(at%)=c%:ag%+=1
ENDIF
NEXT
ENDPROC
DEF FNeg$(c%)
=MID$(aw$,1+(c%-8) DIV 4,1)
DEF FNer$
LOCAL i%,j%,c%,az%,ay%,t$,z$,a$,dm$
z$=""
FOR j%=1 TO 4
az%=-1
FOR i%=1 TO LEN(aw$)
a$=MID$(aw$,i%,1)
c%=8+(i%-1)*4
ay%=FNcm(c%)
IF bj%>=0 AND FNdi(a$)=bj% ay%+=1500000
IF a$=cl$ ay%=3000000
IF INSTR(z$,a$)=0 AND ay%>az% THEN
az%=ay%:t$=a$
ENDIF
NEXT
IF j%=1 THEN
bb$="Explore new keys"
IF az%>10000 bb$="Retry "+FNbk$(t$)
IF az%>200000 bb$="Review "+FNbk$(t$)
IF az%>=2000 AND az%<10000 bb$="Build speed on "+FNbk$(t$)
IF az%<1500 bb$="Polish "+FNbk$(t$)
IF bj%>=0 bb$=FNeh$(bj%)
IF cl$<>"" bb$="Focus on "+FNbk$(t$):cl$=""
ENDIF
z$+=t$
NEXT
bj%=-1
dm$=""
FOR i%=1 TO 16
dm$+=MID$(z$,VAL(MID$("1213141231423412",i%,1)),1)
NEXT
=dm$
DEF FNfc$(bv%)
CASE bv% OF
WHEN 0:="Index fingers"
WHEN 1:="Home row"
WHEN 2:="Middle reaches"
WHEN 3:="Upper row"
WHEN 4:="Lower row"
WHEN 5:="Alternating hands"
WHEN 6:="Numbers"
WHEN 7:="Shift"
WHEN 8:="Punctuation"
OTHERWISE:="Final challenge"
ENDCASE
DEF FNes$(bv%)
CASE bv% OF
WHEN 0:="fj jf ff jj fjfj jfjf"
WHEN 1:="asdf jkl fdsa lkj fall flask"
WHEN 2
IF FNad(0)=2 THEN ="fg jh rt zu vb nm hug grunt"
="fg jh rt yu vb nm hug grunt"
WHEN 3
IF FNad(0)=2 THEN ="qwer tzui op quiet tower"
="qwer tyui op quiet tower"
WHEN 4
IF FNad(0)=2 THEN ="yxcv bnm zoom mix van box"
="zxcv bnm zoom mix van box"
WHEN 5:="ask him to jump over the gate"
WHEN 6:="f4 j7 15 60 28 39 0123456789"
WHEN 7:="aA fF kK zZ Quiz Jazz Walk"
WHEN 8:="Wait, stop. Go! 50% (1-2)"
OTHERWISE:="Quick, 7 birds fly 42 miles!"
ENDCASE
DEF FNdi(e$)
LOCAL a$
a$=FNal$(e$)
IF a$=" " THEN =8
IF FNad(0)=2 THEN
IF a$="Y" THEN =0
IF a$="Z" THEN =4
ENDIF
IF INSTR("1QAZ",a$)>0 THEN =0
IF INSTR("2WSX",a$)>0 THEN =1
IF INSTR("3EDC",a$)>0 THEN =2
IF INSTR("45RTFGVB",a$)>0 THEN =3
IF INSTR("67YUHJNM",a$)>0 THEN =4
IF INSTR("8IK,",a$)>0 THEN =5
IF INSTR("9OL.",a$)>0 THEN =6
=7
DEF FNae$(e$)
CASE FNdi(e$) OF
WHEN 0:="Left little finger. Return to A."
WHEN 1:="Left ring finger. Return to S."
WHEN 2:="Left middle finger. Return to D."
WHEN 3:="Left index finger. Return to F."
WHEN 4:="Right index finger. Return to J."
WHEN 5:="Right middle finger. Return to K."
WHEN 6:="Right ring finger. Return to L."
WHEN 7:="Right little finger. Reach past L."
OTHERWISE:="Press the space bar between groups."
ENDCASE
DEF FNeh$(fh%)
CASE fh% OF
WHEN 0:="Left little"
WHEN 1:="Left ring"
WHEN 2:="Left middle"
WHEN 3:="Left index"
WHEN 4:="Right index"
WHEN 5:="Right middle"
WHEN 6:="Right ring"
WHEN 7:="Right little"
OTHERWISE:="Thumb"
ENDCASE
DEF FNcn(c%)
=b%(328+(c%-8) DIV 4) DIV 10
DEF FNfb
LOCAL be%,c%,dn%
be%=0
FOR c%=8 TO 4*LEN(aw$)+4 STEP 4
dn%=FNcn(c%)
IF dn%>0 AND dn%<=o% be%+=1
NEXT
=be%
DEF PROCff(c%,ax%)
LOCAL do%,bl%,ei%
IF o%=1 ENDPROC
do%=328+(c%-8) DIV 4
IF NOT ax% AND FNcn(c%)>o% ENDPROC
bl%=b%(do%) MOD 10+1
IF ax% bl%=1
IF bl%>6 bl%=6
ei%=b%(574+bl%)
b%(do%)=(o%+ei%)*10+bl%
ENDPROC
DEF PROCfd
b%(575)=1:b%(576)=3:b%(577)=7
b%(578)=14:b%(579)=30:b%(580)=60
b%(581)=2
ENDPROC
DEF PROCej(d%,bv%)
LOCAL lo%,hi%,e%
lo%=1:hi%=60
IF d%>0 AND d%<6 lo%=q%(d%-1)
IF d%<5 hi%=q%(d%+1)
IF d%=6 hi%=20
e%=q%(d%)+bv%
IF e%>=lo% AND e%<=hi% q%(d%)=e%
ENDPROC
DEF PROCfi
LOCAL d%,a$,i%,bm$
FOR i%=0 TO 6:q%(i%)=b%(575+i%):NEXT
d%=0
REPEAT
CLS:COLOUR 2
PRINT TAB(1,0);"MY PRACTICE PLAN"
COLOUR 1
PRINT TAB(1,2);"Each clean review moves down one row."
PRINT TAB(1,3);"A miss goes back to the first row."
FOR i%=0 TO 6
COLOUR 1
IF i%=d% THEN COLOUR 3:PRINT TAB(1,6+i%*2);">"
IF i%<6 THEN
bm$=" days"
IF q%(i%)=1 bm$=" day"
PRINT TAB(3,6+i%*2);"Review ";STR$(i%+1);TAB(17,6+i%*2);STR$(q%(i%));bm$
ELSE
bm$=" lessons"
IF q%(6)=1 bm$=" lesson"
PRINT TAB(3,18);"Daily goal";TAB(17,18);STR$(q%(6));bm$
ENDIF
NEXT
COLOUR 2
PRINT TAB(1,21);"1 to 60 days in ascending order."
PRINT TAB(1,22);"Existing due dates stay the same."
IF o%=1 PRINT TAB(1,24);"Dated reviews need the browser."
COLOUR 1
PRINT TAB(1,26);"Up/Down select. Left/Right change."
PRINT TAB(1,27);"R Defaults    Tab Cancel    Enter Save"
REPEAT
a$=FNal$(INKEY$(10))
UNTIL a$<>""
CASE a$ OF
WHEN CHR$(138):d%=(d%+1) MOD 7
WHEN CHR$(139):d%=(d%+6) MOD 7
WHEN CHR$(136):PROCej(d%,-1)
WHEN CHR$(137):PROCej(d%,1)
WHEN "R"
q%(0)=1:q%(1)=3:q%(2)=7
q%(3)=14:q%(4)=30:q%(5)=60:q%(6)=2
WHEN CHR$(13)
FOR i%=0 TO 6:b%(575+i%)=q%(i%):NEXT
PROCce
ENDPROC
WHEN "Q":bh$="Q":ENDPROC
ENDCASE
UNTIL a$=CHR$(9)
ENDPROC
DEF PROCfg(ae%,ax%,h%)
LOCAL i%,g%
IF b%(435)<>o% THEN
FOR i%=574 TO 440 STEP -1
b%(i%)=b%(i%-5)
NEXT
b%(435)=o%
FOR i%=436 TO 439
b%(i%)=0
NEXT
ENDIF
g%=408+3*ae%
IF ax% THEN
PROCab(g%+1,1):PROCab(437,1)
ELSE
IF h%<0 h%=0
IF h%>6000 h%=6000
PROCab(g%,1):PROCab(g%+2,h%)
PROCab(436,1):PROCab(438,h%)
IF aq% PROCab(439,1)
ENDIF
ENDPROC
DEF FNco(g%)
LOCAL be%
be%=b%(g%)+b%(g%+1)
IF be%=0 THEN =-1
=INT(100*(b%(g%)/be%)+0.5)
DEF FNcp(g%)
LOCAL r
IF b%(g%+2)=0 THEN =-1
r=6000*(b%(g%)/b%(g%+2))
IF r>99999 THEN =99999
=INT(r)
DEF FNfj
LOCAL i%,g%,bw%,cq%,dp%,r%,t%
cq%=101:dp%=100000:t%=0
FOR i%=0 TO 8
g%=408+i%*3
bw%=FNco(g%):r%=FNcp(g%)
IF r%<0 r%=100000
IF bw%>=0 AND (bw%<cq% OR (bw%=cq% AND r%<dp%)) THEN
t%=i%:cq%=bw%:dp%=r%
ENDIF
NEXT
=t%
DEF PROCaa
LOCAL a$,cr%
aa$="":cr%=FALSE
CLS
COLOUR 2
PRINT TAB(1,1);"MY OWN LINE     Up to 36 characters"
COLOUR 1
PRINT TAB(1,4);"Write a phrase you want to practise."
PRINT TAB(1,6);"Letters A-Z, digits and spaces"
PRINT TAB(1,7);"Punctuation    ;,.!$%&()-"
PRINT TAB(1,17);"Backspace erases one character."
PRINT TAB(1,19);"Enter starts practice. Tab cancels."
PRINT TAB(1,22);"Your line stays in this session."
REPEAT
COLOUR 2
PRINT TAB(1,11);LEFT$(aa$+"_"+STRING$(36," "),37)
COLOUR 3
PRINT TAB(1,14);STRING$(37," ")
IF cr% PRINT TAB(1,14);"Use the keys above. Limit 36."
COLOUR 1
REPEAT
a$=INKEY$(10)
UNTIL a$<>""
cr%=FALSE
IF a$=CHR$(9) aa$="":ENDPROC
IF a$=CHR$(13) AND aa$<>"" ENDPROC
IF a$=CHR$(8) OR a$=CHR$(127) THEN
IF aa$<>"" aa$=LEFT$(aa$,LEN(aa$)-1)
ELSE
IF LEN(aa$)<36 AND INSTR(aw$,a$)>0 THEN
aa$+=a$
ELSE
cr%=TRUE
ENDIF
ENDIF
UNTIL FALSE
ENDPROC
DEF PROCen
LOCAL a$,u%,i%,bf%,ae%,bn%,v%,cs%
bh$="":u%=0:bf%=0
PROCef
REPEAT
CASE bf% OF
WHEN 0:PROCfk(u%)
WHEN 1:PROCfl(bn%,v%)
WHEN 2:PROCfm(ae%)
ENDCASE
REPEAT
a$=FNal$(INKEY$(10))
UNTIL a$<>""
cs%=(a$=CHR$(9))
IF bf%>0 AND (cs% OR a$="9") THEN
bf%=0:cs%=FALSE
ELSE
CASE a$ OF
WHEN "Q","7":bh$=a$
WHEN "S":PROCfi
WHEN "H":bf%=1:v%=FNfn:bn%=0
WHEN "F":bf%=2:ae%=FNfj
OTHERWISE
CASE bf% OF
WHEN 0
IF a$="X" THEN
PROCfo
PROCef:u%=0
ENDIF
IF ag%>0 THEN
IF a$="P" OR a$=" " u%=9*(u% DIV 9+1)
IF a$=CHR$(138) u%+=1
IF a$=CHR$(139) u%-=1
IF u%>=ag% u%=0
IF u%<0 u%=ag%-1
IF a$=CHR$(13) THEN
cl$=FNeg$(bd%(u%))
bh$="7"
ENDIF
ENDIF
WHEN 1
IF a$=CHR$(136) AND bn%+1<v% bn%+=1
IF a$=CHR$(137) AND bn%>0 bn%-=1
WHEN 2
IF a$=CHR$(138) ae%=(ae%+1) MOD 9
IF a$=CHR$(139) ae%=(ae%+8) MOD 9
IF a$=CHR$(13) bj%=ae%:bh$="7"
ENDCASE
ENDCASE
ENDIF
UNTIL cs% OR bh$<>""
ENDPROC
DEF PROCfo
LOCAL a$,i%
COLOUR 3
PRINT TAB(1,30);"Erase all practice data? Y yes / N no"
REPEAT
a$=FNal$(INKEY$(10))
UNTIL a$="Y" OR a$="N" OR a$=CHR$(9)
IF a$<>"Y" ENDPROC
FOR i%=0 TO 574
IF i%<>7 b%(i%)=0
NEXT
PROCce
ENDPROC
DEF FNfn
LOCAL v%
v%=0
WHILE v%<28
IF b%(435+5*v%)=0 THEN =v%
v%+=1
ENDWHILE
=v%
DEF FNfp$(dq%)
IF o%=1 THEN ="This run"
IF o%=dq% THEN ="Today"
IF o%=dq%+1 THEN ="Yesterday"
=STR$(o%-dq%)+" days ago"
DEF FNek$(g%)
LOCAL r%
r%=FNcp(g%)
IF r%<0 THEN ="--"
=STR$(r%)
DEF PROCfl(bx%,v%)
LOCAL i%,g%,by%,x%,ac%,bo%,bg%,el$
CLS
COLOUR 2
PRINT TAB(1,0);"HISTORY    Practice days ";STR$(v%);"/28"
COLOUR 1
IF v%=0 THEN
PRINT TAB(1,9);"Try a lesson to start your chart."
ELSE
bg%=435+5*bx%
el$=FNfp$(b%(bg%))
PRINT TAB(1,2);el$;TAB(19,2);"Lessons ";FNaf$(b%(bg%+4))
PRINT TAB(1,3);"Hits ";FNaf$(b%(bg%+1));"   Misses ";FNaf$(b%(bg%+2))
by%=0
FOR i%=0 TO v%-1
bo%=FNcp(436+i%*5)
IF bo%>by% by%=bo%
NEXT
COLOUR 2
PRINT TAB(1,5);"Accuracy ";STR$(FNco(bg%+1));"%";TAB(24,5);"Max 100%"
COLOUR 3
PRINT TAB(1,14);FNek$(bg%+1);" chars/min";TAB(24,14);"Max ";STR$(by%)
GCOL 0,1
MOVE 80,612:DRAW 1200,612
MOVE 80,324:DRAW 1200,324
FOR i%=0 TO v%-1
g%=436+i%*5:x%=1164-40*i%
ac%=FNco(g%):bo%=FNcp(g%)
GCOL 0,2
IF ac%>0 RECTANGLE FILL x%,620,24,ac%*2
GCOL 0,3
IF bo%>0 RECTANGLE FILL x%,332,24,INT(200*bo%/by%)
IF i%=bx% THEN
GCOL 0,1
RECTANGLE x%-8,612,36,212
RECTANGLE x%-8,324,36,212
ENDIF
NEXT
COLOUR 1
PRINT TAB(1,23);"Older";TAB(31,23);"Latest"
IF v%>1 PRINT TAB(1,25);"Left / Right   Inspect a day"
IF o%=1 PRINT TAB(1,25);"Browser keeps charts across days."
ENDIF
COLOUR 2
PRINT TAB(1,28);"F Fingers    7 Coach    Tab Back"
ENDPROC
DEF PROCfm(bx%)
LOCAL i%,g%,ac%,d%,m%
CLS
COLOUR 2
PRINT TAB(1,0);"FINGERS        ";FNcz$
COLOUR 1
PRINT TAB(1,2);"Target        Accuracy       chars/min"
FOR i%=0 TO 8
d%=4+2*i%:g%=408+i%*3
ac%=FNco(g%)
COLOUR 2
IF bx%=i% PRINT TAB(0,d%);">"
COLOUR 1
PRINT TAB(1,d%);FNeh$(i%)
IF ac%<0 THEN
PRINT TAB(23,d%);"--"
ELSE
m%=2
IF ac%<95 m%=3
GCOL 0,m%
IF ac%>0 RECTANGLE FILL 480,1000-d%*32,2*ac%,16
COLOUR m%
PRINT TAB(23,d%);STR$(ac%);"%"
ENDIF
COLOUR 1
PRINT TAB(32,d%);FNek$(g%)
NEXT
g%=408+3*bx%
PRINT TAB(1,22);"Hits ";FNaf$(b%(g%));"   Misses ";FNaf$(b%(g%+1))
PRINT TAB(1,24);"Up/Down choose. Enter trains finger."
PRINT TAB(1,26);"Amber marks accuracy below 95%."
COLOUR 2
PRINT TAB(1,28);"H History    7 Coach    Tab Back"
ENDPROC
DEF FNfq$(c%)
LOCAL an%
an%=FNcn(c%)
IF an%=0 THEN =""
IF an%<=o% THEN ="Due now"
IF an%=o%+1 THEN ="Due tomorrow"
="In "+STR$(an%-o%)+" days"
DEF PROCfk(u%)
LOCAL dr%,ac%,i%,d%,c%,a$,ds$,dt%,bz%
bz%=u% DIV 9
dr%=b%(1)+b%(2)
ac%=0
IF dr%>0 ac%=INT(100*(b%(1)/dr%)+0.5)
dt%=1
IF ag%>0 dt%=(ag%+8) DIV 9
CLS
COLOUR 2
PRINT TAB(1,0);"MY PROGRESS   ";STR$(bz%+1);"/";STR$(dt%)
IF ag%>0 PRINT TAB(22,0);FNfq$(bd%(u%))
COLOUR 1
PRINT TAB(1,2);"Lessons ";STR$(b%(0));"   Clean ";STR$(b%(5))
PRINT TAB(1,3);"Hits ";FNaf$(b%(1));"   Misses ";FNaf$(b%(2))
PRINT TAB(1,4);"Accuracy ";STR$(ac%);"%   ";STR$(b%(3) DIV 100);"s"
PRINT TAB(1,5);"Best clean rate ";FNaf$(b%(4));" chars/min"
COLOUR 2
PRINT TAB(1,7);"Key     Hits   Misses   Time    Review"
COLOUR 1
IF ag%=0 PRINT TAB(1,11);"Start with 1 or try the coach."
FOR i%=0 TO 8
IF bz%*9+i%<ag% THEN
d%=9+i%*2:c%=bd%(bz%*9+i%)
a$=FNbk$(FNeg$(c%))
ds$="--"
IF b%(c%)>0 ds$=FNcg$(b%(c%+2))
COLOUR 2
IF bz%*9+i%=u% PRINT TAB(0,d%);">"
COLOUR 1
IF FNcm(c%)>=2000 COLOUR 3
PRINT TAB(1,d%);a$;TAB(8,d%);FNaf$(b%(c%));TAB(16,d%);FNaf$(b%(c%+1))
PRINT TAB(24,d%);ds$;TAB(34,d%);STR$(b%(c%+3))
ENDIF
NEXT
COLOUR 1
PRINT TAB(1,27);"Review falls with each clean hit."
COLOUR 2
PRINT TAB(1,26);"H History    F Fingers    S Schedule"
COLOUR 1
IF ag%>0 PRINT TAB(1,28);"Up/Down select. Enter drills that key."
COLOUR 2
PRINT TAB(1,29);"7 Coach   P Page   X Reset   Tab Back"
ENDPROC
DEF FNaf$(n%)
IF n%>999999 THEN =STR$(n% DIV 1000)+"k"
=STR$(n%)
