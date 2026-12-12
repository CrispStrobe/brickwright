REM SPDX-License-Identifier: BSD-3-Clause
PROCmain
END
DEF PROCmain
LOCAL b$
MODE 1
OFF
COLOUR 0,17,30,47
COLOUR 1,250,240,211
COLOUR 2,93,221,197
COLOUR 3,255,176,97
COLOUR 128:COLOUR 1
PROCby
ae%=(Z%=&454C53 AND T%>0)
REPEAT
IF e%<0 PROCbz
IF NOT k% THEN
PROCca
b$=FNn$("GNSTMFALPDQ")
CASE b$ OF
WHEN "G":af%=(af%+1) MOD 3
WHEN "N":e%=-1
WHEN "A":ae%=TRUE:e%=-1
WHEN "S":PROCcb
WHEN "T":PROCbn
WHEN "M":PROCq
WHEN "F":PROCcc
WHEN "L":PROCcd
WHEN "D":PROCbo
WHEN "P":PROCce
ENDCASE
ENDIF
UNTIL k%
ON
ENDPROC
DEF PROCby
PRIVATE bp%
LOCAL i%
IF NOT bp% THEN
DIM r$(7),ad$(7),y%(7),w%(7)
DIM an%(31),ay$(31),o%(7)
DIM z%(23),aa%(23),ab%(23),t$(23),az%(3)
bp%=TRUE
ENDIF
FOR i%=0 TO 7
PROCbq(i%)
r$(i%)="":ad$(i%)="":y%(i%)=1:w%(i%)=0
NEXT
e%=-1:p%=0:af%=0
ae%=FALSE:k%=FALSE:q%=0:ao%=0
at%=o%(5) MOD 60
ENDPROC
DEF FNau$(u$)
WHILE LEN(u$)>0 AND LEFT$(u$,1)=" "
u$=MID$(u$,2)
ENDWHILE
WHILE LEN(u$)>0 AND RIGHT$(u$,1)=" "
u$=LEFT$(u$,LEN(u$)-1)
ENDWHILE
=u$
DEF FNav$(u$)
LOCAL i%,c%,bh$
bh$=""
FOR i%=1 TO LEN(u$)
c%=ASC(MID$(u$,i%,1))
IF c%>=97 AND c%<=122 c%-=32
IF c%=228 OR c%=246 OR c%=252 c%-=32
bh$+=CHR$(c%)
NEXT
=bh$
DEF FNcf(s$)
LOCAL i%,aw%,ag%
s$=FNau$(s$)
IF s$="" OR LEN(s$)>24 =FALSE
aw%=-1:ag%=-1
FOR i%=0 TO 7
IF r$(i%)="" AND aw%<0 aw%=i%
IF FNav$(r$(i%))=FNav$(s$) ag%=i%
NEXT
IF ag%<0 THEN
IF aw%<0 =FALSE
ag%=aw%:r$(ag%)=s$
p%+=1
ENDIF
e%=ag%:af%=0
w%(ag%)+=1
PROCp(0)
IF w%(ag%)>1 PROCp(1)
PROCah
=TRUE
DEF PROCcg(d$)
d$=FNau$(d$)
IF e%<0 OR d$="" OR LEN(d$)>34 ENDPROC
IF d$="-" d$=""
IF ad$(e%)<>d$ AND d$<>"" THEN PROCp(2):PROCah
ad$(e%)=d$
ENDPROC
DEF PROCch
IF e%<0 ENDPROC
PROCbq(e%)
r$(e%)="":ad$(e%)=""
y%(e%)=1:w%(e%)=0
p%-=1:e%=-1:q%=0
ENDPROC
DEF PROCbz
LOCAL s$,ai%,ap$
q%=0:ai%=FALSE:ap$=""
IF ae% PROCq
WHILE NOT ai% AND NOT k%
PROCci(ap$)
s$=FNba$(24)
IF s$="" AND NOT k% THEN
ae%=NOT ae%
q%=0:ap$=""
IF ae% PROCq
ELSE
IF NOT k% ai%=FNcf(s$)
IF NOT ai% ap$="Full. Type a listed name, then use F."
ENDIF
ENDWHILE
IF k% ENDPROC
IF ae% AND w%(e%)=1 PROCbn
ENDPROC
DEF PROCci(ap$)
LOCAL i%,bb%
PROCv("Visitor book")
COLOUR 1
PRINT TAB(2,7);"Type a name and press Return."
PRINT TAB(2,8);"Names and words stay in this book."
COLOUR 2
PRINT TAB(2,11);"THIS SESSION ONLY"
IF p%=0 THEN
COLOUR 1
PRINT TAB(2,13);"Teach me a line for each visitor."
PRINT TAB(2,15);"Come back with the same name"
PRINT TAB(2,16);"and see what I say."
ELSE
bb%=12
FOR i%=0 TO 7
IF r$(i%)<>"" THEN
COLOUR 1
PRINT TAB(2,bb%);r$(i%)
COLOUR 3
IF ad$(i%)<>"" PRINT TAB(29,bb%);"learned"
bb%+=1
ENDIF
NEXT
ENDIF
COLOUR 3
PRINT TAB(2,21);ap$
COLOUR 2
PRINT TAB(2,23);"Your name (up to 24 characters)"
IF ae% THEN
PRINT TAB(2,28);"Blank + Return for quick greetings."
ELSE
PRINT TAB(2,28);"Blank + Return for a guided chat."
ENDIF
ENDPROC
DEF PROCq
LOCAL b$
PROCv("How is today going?")
COLOUR 1
PRINT TAB(2,8);"Pick a feeling for this visit."
PRINT TAB(2,10);"1   Full of energy"
PRINT TAB(2,12);"2   Curious"
PRINT TAB(2,14);"3   A little tired"
PRINT TAB(2,16);"0   Skip this question"
COLOUR 2
PRINT TAB(2,20);"My responses are written rules."
PRINT TAB(2,21);"L lets you change what I say"
PRINT TAB(2,22);"for each feeling and visitor."
PRINT TAB(2,29);"0-3 choose                  Q quit"
b$=FNn$("0123Q")
IF NOT k% q%=VAL(b$)
ENDPROC
DEF PROCbn
LOCAL d$
PROCv("Teach me a greeting")
COLOUR 1
PRINT TAB(2,7);"When this name comes back..."
COLOUR 2
PRINT TAB(2,9);r$(e%)
COLOUR 1
PRINT TAB(2,12);"What should I say?"
PRINT TAB(2,14);"Try   Ready for another adventure?"
IF ad$(e%)<>"" THEN
COLOUR 3
PRINT TAB(2,17);"Current greeting"
PRINT TAB(2,18);ad$(e%)
ENDIF
COLOUR 2
PRINT TAB(2,23);"New greeting (up to 34 characters)"
PRINT TAB(2,28);"Blank keeps it. A single - clears it."
d$=FNba$(34)
IF NOT k% PROCcg(d$)
ENDPROC
DEF PROCcb
LOCAL b$
PROCv("Choose a voice")
COLOUR 1
PRINT TAB(2,8);"1   Warm      A cosy welcome"
PRINT TAB(2,11);"2   Formal    The royal treatment"
PRINT TAB(2,14);"3   Playful   Let the parade begin!"
COLOUR 2
PRINT TAB(2,20);"Only changes this visitor's voice."
PRINT TAB(2,29);"1-3 choose                  Q quit"
b$=FNn$("123Q")
IF NOT k% y%(e%)=VAL(b$):af%=0
ENDPROC
DEF PROCcc
LOCAL b$
PROCv("Forget a visitor?")
COLOUR 3
PRINT TAB(2,10);r$(e%)
COLOUR 1
PRINT TAB(2,13);"Remove this page, its greeting,"
PRINT TAB(2,14);"rules, voice and visit count?"
COLOUR 2
PRINT TAB(2,20);"Y forget    N keep    Q quit"
b$=FNn$("YNQ")
IF b$="Y" PROCch
ENDPROC
DEF PROCca
LOCAL i%,g$
i%=e%
g$=FNbc$(y%(i%))
IF w%(i%)=1 THEN
PROCv("A new visitor")
ELSE
PROCv("I remember you!")
ENDIF
COLOUR 2
PRINT TAB(2,7);g$;" voice   /   Visit ";w%(i%)
COLOUR 1
PROCcj(r$(i%),y%(i%),af%)
COLOUR 3
IF ad$(i%)<>"" THEN
PRINT TAB(2,13);ad$(i%)
ELSE
PRINT TAB(2,13);"T teaches me your own greeting."
ENDIF
COLOUR 1
PRINT TAB(2,16);FNbr$(q%)
COLOUR 2:PRINT TAB(2,17);"D  Design rules   ";FNbi$(FNaq(q%,w%(i%),y%(i%)))
GCOL 0,2:MOVE 64,430:DRAW 1216,430
COLOUR 2
PRINT TAB(2,20);"T  Teach or edit    N  Next visitor"
PRINT TAB(2,22);"S  Style            G  Greet again"
PRINT TAB(2,24);"M  Mood             F  Forget"
PRINT TAB(2,26);"L  Rules and trace  P  Predict"
PRINT TAB(2,28);"A  Guided chat      Q  Quit"
COLOUR 1
PRINT TAB(2,30);"Closing the book clears every page."
ENDPROC
DEF PROCcj(s$,g%,l%)
CASE g% OF
WHEN 1
PRINT TAB(2,9);"Hello, ";s$;"!"
CASE l% MOD 3 OF
WHEN 0:PRINT TAB(2,10);"I kept a window seat for you."
WHEN 1:PRINT TAB(2,10);"Shall we put the kettle on?"
WHEN 2:PRINT TAB(2,10);"The last biscuit is yours."
ENDCASE
WHEN 2
PRINT TAB(2,9);"Welcome, ";s$;"."
CASE l% MOD 3 OF
WHEN 0:PRINT TAB(2,10);"Your carriage awaits."
WHEN 1:PRINT TAB(2,10);"I have reserved the west tower."
WHEN 2:PRINT TAB(2,10);"Your name is in the royal register."
ENDCASE
WHEN 3
PRINT TAB(2,9);"Cheers for ";s$;"!"
CASE l% MOD 3 OF
WHEN 0:PRINT TAB(2,10);"Strike up the kazoo orchestra!"
WHEN 1:PRINT TAB(2,10);"Here comes a parade of tiny robots."
WHEN 2:PRINT TAB(2,10);"A shower of commas for our guest!"
ENDCASE
ENDCASE
ENDPROC
DEF PROCv(ck$)
LOCAL x%
CLS
COLOUR 2
PRINT TAB(2,1);"G R E E T E R    ";p%;"/8"
COLOUR 3
PRINT TAB(2,4);ck$
GCOL 0,1:RECTANGLE 976,850,222,142
GCOL 0,3:CIRCLE FILL 1126,946,22
GCOL 0,2
MOVE 988,868:DRAW 1050,944:DRAW 1100,886:DRAW 1138,910:DRAW 1186,868
FOR x%=988 TO 1180 STEP 24
MOVE x%,858:DRAW x%+10,858
NEXT
ENDPROC
DEF FNn$(ar$)
LOCAL b$
REPEAT
b$=FNav$(INKEY$(10))
UNTIL LEN(b$)=1 AND INSTR(ar$,b$)>0
IF b$="Q" k%=TRUE
=b$
DEF FNba$(cl%)
LOCAL d$,b$,al%,ai%
d$="":al%=0:ai%=FALSE
REPEAT
COLOUR 1
PRINT TAB(2,25);SPC(37)
PRINT TAB(2,25);">";d$;"_"
COLOUR 3
IF al%>0 THEN
PRINT TAB(2,30);SPC(36)
PRINT TAB(2,30);"Backspace to remove excess: ";al%
ELSE
PRINT TAB(2,30);"Return accepts. Q + Return quits.  "
ENDIF
REPEAT
b$=INKEY$(10)
UNTIL b$<>""
CASE ASC(b$) OF
WHEN 8,127
IF al%>0 THEN
al%-=1
ELSE
IF LEN(d$)>0 d$=LEFT$(d$,LEN(d$)-1)
ENDIF
WHEN 13:ai%=(al%=0)
OTHERWISE
IF (ASC(b$)>=32 AND ASC(b$)<=126) OR INSTR(CHR$(196)+CHR$(214)+CHR$(220)+CHR$(223)+CHR$(228)+CHR$(246)+CHR$(252),b$)>0 THEN
IF LEN(d$)<cl% THEN d$+=b$ ELSE al%+=1
ENDIF
ENDCASE
UNTIL ai%
d$=FNau$(d$)
IF FNav$(d$)="Q" k%=TRUE
=d$
DEF PROCbq(bj%)
LOCAL a%,f%
FOR a%=0 TO 3
f%=bj%*4+a%
an%(f%)=a%:ay$(f%)=""
NEXT
FOR f%=bj%*3 TO bj%*3+2
z%(f%)=4:aa%(f%)=0:ab%(f%)=0:t$(f%)=""
NEXT
ENDPROC
DEF PROCp(f%)
IF o%(f%)<9999 o%(f%)+=1
ENDPROC
DEF PROCah
ENDPROC
DEF FNaj$(a%)
CASE a% OF
WHEN 1:="Lively"
WHEN 2:="Curious"
WHEN 3:="Tired"
ENDCASE
="Skipped"
DEF FNbd$(l%)
CASE l% OF
WHEN 1:="1 Music"
WHEN 2:="2 Experiment"
WHEN 3:="3 Quiet"
WHEN 4:="T My own reply"
ENDCASE
="0 Return visit"
DEF FNbr$(a%)
=FNbs$(a%,w%(e%),y%(e%))
DEF FNbe$(a%)
LOCAL f%
f%=e%*4+a%
CASE an%(f%) OF
WHEN 1:="Let's put that energy into a tune."
WHEN 2:="What happens if you change my words?"
WHEN 3:="We can sit quietly for a while."
WHEN 4:=ay$(f%)
ENDCASE
="Try N and type this name again."
DEF PROCbt(a%,l%,d$)
LOCAL f%
IF e%<0 OR a%<0 OR a%>3 OR l%<0 OR l%>4 ENDPROC
f%=e%*4+a%
d$=FNau$(d$)
IF l%=4 THEN
IF d$="" OR LEN(d$)>34 ENDPROC
IF d$="-" THEN l%=a%:d$=""
ELSE
d$=""
ENDIF
IF an%(f%)=l% AND ay$(f%)=d$ ENDPROC
an%(f%)=l%:ay$(f%)=d$
PROCp(3):PROCah
ENDPROC
DEF PROCcd
LOCAL a%,i%,b$,d$,ac%
a%=q%:ac%=FALSE
REPEAT
PROCv("Rules for this visitor")
COLOUR 1:PRINT TAB(2,6);r$(e%)
COLOUR 2:PRINT TAB(2,8);"IF mood";TAB(19,8);"THEN reply"
FOR i%=0 TO 3
COLOUR 1
IF i%=a% THEN COLOUR 3:PRINT TAB(1,10+i%);">"
PRINT TAB(3,10+i%);i%;" ";FNaj$(i%);TAB(19,10+i%);FNbd$(an%(e%*4+i%))
NEXT
COLOUR 2:PRINT TAB(2,15);"Result for ";FNaj$(a%)
COLOUR 1:PRINT TAB(2,16);FNbe$(a%)
PRINT TAB(2,18);"Visits ";o%(0);TAB(20,18);"Returns ";o%(1)
PRINT TAB(2,19);"Phrases ";o%(2);TAB(20,19);"Rules edited ";o%(3)
PRINT TAB(2,20);"Trials ";o%(7);TAB(20,20);"Best streak ";o%(6)
PRINT TAB(2,21);"Predictions ";o%(4);"/";o%(5)
COLOUR 2
PRINT TAB(2,23);"0-3  Edit a mood     G  Try on card"
PRINT TAB(2,25);"Arrows  Test another feeling"
PRINT TAB(2,27);"Space  Back to card          Q Quit"
PRINT TAB(2,29);"D  Priority rules run before these."
b$=FNn$("0123DG Q"+CHR$(138)+CHR$(139)+CHR$(136)+CHR$(137))
CASE b$ OF
WHEN " ","Q":ac%=TRUE
WHEN "G":q%=a%:ac%=TRUE
WHEN "D":PROCbo
WHEN CHR$(138),CHR$(137):a%=(a%+1) MOD 4
WHEN CHR$(139),CHR$(136):a%=(a%+3) MOD 4
OTHERWISE
a%=VAL(b$)
PROCv("Change one rule")
COLOUR 2:PRINT TAB(2,7);"IF ";FNaj$(a%);" THEN"
COLOUR 1:PRINT TAB(2,9);FNbe$(a%)
FOR i%=0 TO 4
PRINT TAB(4,12+i%*2);FNbd$(i%)
NEXT
COLOUR 2
PRINT TAB(2,23);"0-3 or T replaces the reply."
PRINT TAB(2,26);"Space  Keep it               Q Quit"
b$=FNn$("0123T Q")
IF b$="T" THEN
PROCv("Write your own reply")
PRINT TAB(2,8);"IF ";FNaj$(a%);" THEN"
COLOUR 1:PRINT TAB(2,10);FNbe$(a%)
PRINT TAB(2,14);"Try   Shall we start a puzzle?"
PRINT TAB(2,21);"Blank keeps it. - restores default."
COLOUR 2:PRINT TAB(2,23);"Reply (up to 34 characters)"
d$=FNba$(34)
IF NOT k% PROCbt(a%,4,d$)
ELSE
IF INSTR("0123",b$)>0 PROCbt(a%,VAL(b$),"")
ENDIF
ENDCASE
IF NOT ac% AND NOT k% THEN PROCp(7):PROCah
UNTIL ac% OR k%
ENDPROC
DEF PROCce
LOCAL bk%,a%,bf%,b$,am$,ar$,ac%,i%,bg%,m%
ac%=FALSE
REPEAT
bk%=at% MOD 3
a%=(q%+at% DIV 3) MOD 4
bf%=1+(at% DIV 3) MOD 5
PROCv("What will I say?")
COLOUR 1:PRINT TAB(2,6);r$(e%)
ar$="123"
CASE bk% OF
WHEN 0
PRINT TAB(2,8);"Suppose my visitor chose"
COLOUR 3:PRINT TAB(2,10);FNaj$(a%)
COLOUR 1:PRINT TAB(2,12);"Which reply would I use?"
FOR i%=0 TO 4
PRINT TAB(4,14+i%);FNbd$(i%)
NEXT
ar$="0123T"
m%=FNaq(a%,w%(e%),y%(e%))
bg%=an%(e%*4+a%)
IF m%>0 bg%=4
am$=MID$(ar$,bg%+1,1)
PRINT TAB(2,11);FNbc$(y%(e%));" voice   /   Visit ";w%(e%)
WHEN 1
PRINT TAB(2,8);"My three greetings repeat in order."
PRINT TAB(2,10);"Current line ";af%+1
COLOUR 3:PRINT TAB(2,12);"Number of G presses ";bf%
COLOUR 1:PRINT TAB(2,14);"Which line will come up?"
PRINT TAB(2,16);"1   First    2   Second    3   Third"
am$=STR$(1+(af%+bf%) MOD 3)
WHEN 2
PRINT TAB(2,8);"Now someone types this name"
COLOUR 3:PRINT TAB(2,10);FNav$(r$(e%))
COLOUR 1:PRINT TAB(2,12);"Which voice will they hear?"
PRINT TAB(2,15);"1  Warm     2  Formal     3  Playful"
am$=STR$(y%(e%))
ENDCASE
COLOUR 2:PRINT TAB(2,29);"Choose or Space to leave     Q Quit"
b$=FNn$(ar$+" Q")
IF b$=" " OR k% THEN
ac%=TRUE
ELSE
PROCbu(b$=am$)
IF b$=am$ THEN PRINT TAB(2,20);"Correct!" ELSE PRINT TAB(2,20);"Check again. Answer ";am$
COLOUR 1
CASE bk% OF
WHEN 0
PRINT TAB(2,22);FNaj$(a%);" -> ";FNbd$(bg%)
PRINT TAB(2,23);FNbr$(a%)
PRINT TAB(2,24);FNbi$(m%)
WHEN 1
PRINT TAB(2,22);"After 3 we go back to line 1."
PRINT TAB(2,23);af%+1;" + ";bf%;" -> ";am$
WHEN 2
PRINT TAB(2,22);"Case does not matter in this book."
PRINT TAB(2,23);"Page ";e%+1;" -> ";r$(e%)
ENDCASE
COLOUR 3
PRINT TAB(2,26);"Correct ";o%(4);"/";o%(5);TAB(23,26);"Streak ";ao%
COLOUR 2:PRINT TAB(2,29);"P  Next   Space  Back        Q Quit"
b$=FNn$("P Q")
ac%=(b$<>"P")
ENDIF
UNTIL ac%
ENDPROC
DEF PROCbu(cm%)
at%=(at%+1) MOD 60
PROCp(5)
IF cm% THEN
PROCp(4)
IF ao%<9999 ao%+=1
IF ao%>o%(6) o%(6)=ao%
ELSE
ao%=0
ENDIF
PROCah
ENDPROC
DEF FNbv(f%,a%,h%,g%)
IF t$(f%)="" =FALSE
IF z%(f%)<>4 AND z%(f%)<>a% =FALSE
IF aa%(f%)=1 AND h%<>1 =FALSE
IF aa%(f%)>1 AND h%<aa%(f%) =FALSE
=ab%(f%)=0 OR ab%(f%)=g%
DEF FNaq(a%,h%,g%)
LOCAL j%
FOR j%=1 TO 3
IF FNbv(e%*3+j%-1,a%,h%,g%) THEN =j%
NEXT
=0
DEF FNbs$(a%,h%,g%)
LOCAL m%
m%=FNaq(a%,h%,g%)
IF m%=0 =FNbe$(a%)
=t$(e%*3+m%-1)
DEF FNbc$(g%)
CASE g% OF
WHEN 1:="Warm"
WHEN 2:="Formal"
WHEN 3:="Playful"
ENDCASE
="Any"
DEF FNcn$(h%)
CASE h% OF
WHEN 1:="1"
WHEN 2:="2+"
WHEN 3:="3+"
ENDCASE
="Any"
DEF FNbi$(j%)
IF j%=0 ="L Mood table"
="Rule "+STR$(j%)
DEF PROCbl
LOCAL a%,h%,g%,m%
FOR m%=0 TO 3:az%(m%)=0:NEXT
FOR a%=0 TO 3
FOR h%=1 TO 3
FOR g%=1 TO 3
m%=FNaq(a%,h%,g%)
az%(m%)+=1
NEXT
NEXT
NEXT
ENDPROC
DEF PROCbw(j%,a%,h%,g%,d$)
LOCAL f%
IF e%<0 OR j%<1 OR j%>3 ENDPROC
IF a%<0 OR a%>4 OR h%<0 OR h%>3 OR g%<0 OR g%>3 ENDPROC
f%=e%*3+j%-1
d$=FNau$(d$)
IF d$="" OR LEN(d$)>34 ENDPROC
IF d$="-" THEN d$="":a%=4:h%=0:g%=0
IF z%(f%)=a% AND aa%(f%)=h% AND ab%(f%)=g% AND t$(f%)=d$ ENDPROC
z%(f%)=a%:aa%(f%)=h%:ab%(f%)=g%:t$(f%)=d$
PROCp(3):PROCah
ENDPROC
DEF PROCco(j%)
LOCAL i%,l%,d$
IF e%<0 OR j%<2 OR j%>3 ENDPROC
i%=e%*3+j%-1
IF t$(i%)="" ENDPROC
l%=z%(i%):z%(i%)=z%(i%-1):z%(i%-1)=l%
l%=aa%(i%):aa%(i%)=aa%(i%-1):aa%(i%-1)=l%
l%=ab%(i%):ab%(i%)=ab%(i%-1):ab%(i%-1)=l%
d$=t$(i%):t$(i%)=t$(i%-1):t$(i%-1)=d$
PROCp(3):PROCah
ENDPROC
DEF PROCbo
LOCAL a%,h%,g%,b$,ak%,as%
a%=q%:g%=y%(e%):h%=w%(e%)
IF h%>3 h%=3
as%=(a%*3+h%-1)*3+g%-1:ak%=-1
PROCbl
REPEAT
PROCbx(a%,h%,g%,ak%,FALSE)
b$=FNn$("123UMVSP Q")
ak%=-1
CASE b$ OF
WHEN " ","Q":ENDPROC
WHEN "1","2","3"
PROCcp(VAL(b$))
PROCbl
WHEN "U"
COLOUR 3:PRINT TAB(2,30);"2 or 3  Move up     Space  Cancel"
b$=FNn$("23 Q")
IF b$="2" OR b$="3" THEN PROCco(VAL(b$)):PROCbl
WHEN "M":a%=(a%+1) MOD 4
WHEN "V":h%=h% MOD 3+1
WHEN "S":g%=g% MOD 3+1
WHEN "P"
as%=(as%+13) MOD 36
a%=as% DIV 9:h%=(as% DIV 3) MOD 3+1:g%=as% MOD 3+1
PROCbx(a%,h%,g%,-1,TRUE)
b$=FNn$("0123 Q")
IF INSTR("0123",b$)>0 THEN
ak%=VAL(b$)
PROCbu(ak%=FNaq(a%,h%,g%))
ENDIF
ENDCASE
IF NOT k% THEN PROCp(7):PROCah
UNTIL k%
ENDPROC
DEF PROCbx(a%,h%,g%,ak%,cq%)
LOCAL j%,i%,ax$,m%,bm%
PROCv("Priority rules")
COLOUR 1:PRINT TAB(2,6);"All columns must match. First wins."
COLOUR 2:PRINT TAB(5,7);"Mood";TAB(18,7);"Visit";TAB(24,7);"Voice";TAB(34,7);"/36"
bm%=FALSE:ax$=""
FOR j%=1 TO 3
i%=e%*3+j%-1
COLOUR 2:PRINT TAB(2,6+j%*3);j%
IF t$(i%)="" THEN
PRINT TAB(5,6+j%*3);"Write a new rule"
ELSE
COLOUR 1
IF az%(j%)=0 THEN bm%=TRUE:COLOUR 3
IF z%(i%)=4 THEN PRINT TAB(5,6+j%*3);"Any" ELSE PRINT TAB(5,6+j%*3);FNaj$(z%(i%))
PRINT TAB(18,6+j%*3);FNcn$(aa%(i%));TAB(24,6+j%*3);FNbc$(ab%(i%));TAB(34,6+j%*3);az%(j%)
PRINT TAB(3,7+j%*3);t$(i%)
IF FNbv(i%,a%,h%,g%) ax$+=STR$(j%)+" "
ENDIF
NEXT
COLOUR 2:PRINT TAB(2,18);"Test ";FNaj$(a%);TAB(20,18);h%;TAB(24,18);FNbc$(g%)
IF cq% THEN
COLOUR 1:PRINT TAB(2,21);"Which rule wins this time?"
PRINT TAB(2,23);"1-3  Rule      0  Mood table"
PRINT TAB(2,28);"Space  Skip                 Q Quit"
ENDPROC
ENDIF
m%=FNaq(a%,h%,g%)
IF ax$="" ax$="-"
COLOUR 1:PRINT TAB(2,19);"Matches ";ax$;TAB(20,19);"-> ";FNbi$(m%)
PRINT TAB(2,20);FNbs$(a%,h%,g%)
COLOUR 3
IF ak%>=0 THEN
IF ak%=m% THEN PRINT TAB(2,22);"Correct!" ELSE PRINT TAB(2,22);"Check again. Answer ";m%
ELSE
IF bm% THEN PRINT TAB(2,22);"0 wins? Move the hidden rule up." ELSE PRINT TAB(2,22);"/36 counts wins across all tests."
ENDIF
COLOUR 2
PRINT TAB(2,24);"1-3  Write or delete     U  Move up"
PRINT TAB(2,26);"M  Mood   V  Visit   S  Voice"
PRINT TAB(2,28);"P  Predict    Space  Back    Q Quit"
ENDPROC
DEF PROCcp(j%)
LOCAL a%,h%,g%,b$,d$
PROCv("Write rule "+STR$(j%))
COLOUR 1:PRINT TAB(2,6);"Pick one key on each line."
COLOUR 2:PRINT TAB(2,8);"IF mood"
COLOUR 1:PRINT TAB(2,9);"0 Skip  1 Lively  2 Curious  3 Tired"
PRINT TAB(2,10);"4 Any"
COLOUR 2:PRINT TAB(2,12);"AND visit"
COLOUR 1:PRINT TAB(2,13);"0 Any  1 First  2 Return  3 Third+"
COLOUR 2:PRINT TAB(2,15);"AND voice"
COLOUR 1:PRINT TAB(2,16);"0 Any  1 Warm  2 Formal  3 Playful"
COLOUR 3:PRINT TAB(2,21);"Space  Cancel      D  Delete rule"
PRINT TAB(2,29);"Q Quit"
COLOUR 2:PRINT TAB(32,8);">"
b$=FNn$("01234D Q")
IF b$="D" THEN
PRINT TAB(2,23);"Delete this rule?    Y Yes    N No"
IF FNn$("YN Q")="Y" PROCbw(j%,4,0,0,"-")
ENDPROC
ENDIF
IF k% OR b$=" " ENDPROC
a%=VAL(b$):PRINT TAB(34,8);b$
COLOUR 3:PRINT TAB(2,21);"Space  Cancel                     "
COLOUR 2:PRINT TAB(32,12);">"
b$=FNn$("0123 Q")
IF k% OR b$=" " ENDPROC
h%=VAL(b$):PRINT TAB(34,12);b$
PRINT TAB(32,15);">"
b$=FNn$("0123 Q")
IF k% OR b$=" " ENDPROC
g%=VAL(b$):PRINT TAB(34,15);b$
PRINT TAB(2,18);"THEN say   (up to 34 characters)"
COLOUR 1:PRINT TAB(2,19);t$(e%*3+j%-1)
PRINT TAB(2,21);"Blank cancels. Type a new reply.   "
PRINT TAB(2,29);SPC(35)
d$=FNba$(34)
IF NOT k% AND d$<>"-" PROCbw(j%,a%,h%,g%,d$)
ENDPROC
