REM SPDX-License-Identifier: BSD-3-Clause
PROCmain
END
DEF PROCmain
LOCAL a$,z%,s%,bu%
MODE 1
OFF
PROCcn
PROCcb
IF al% THEN ON:ENDPROC
PROCaw
PROCbv
bu%=TIME
REPEAT
a$=INKEY$(1)
s%=FALSE
IF LEN(a$)>0 THEN
z%=ASC(a$)
am%=FALSE
IF a$="q" OR a$="Q" al%=TRUE
IF a$="r" OR a$="R" THEN
PROCaw
s%=TRUE
ENDIF
IF a$="f" OR a$="F" THEN
PROCcb
IF NOT al% PROCaw
s%=TRUE
ENDIF
IF d%>0 AND (a$="t" OR a$="T") THEN
d%=d% MOD 6+1:PROCaw:s%=TRUE
ENDIF
IF a$="v" OR a$="V" THEN
ax%=NOT ax%:s%=TRUE
ENDIF
IF f%<>0 AND a$=" " THEN
PROCaw:s%=TRUE:a$="":z%=0
ENDIF
IF f%=0 AND r%=1 THEN
PROCco(a$)
m$=""
IF a$="E" OR a$="e" PROCam
IF a$="h" OR a$="H" PROCcp
IF a$=" " OR z%=13 THEN
PROCcq
IF ay% THEN
SOUND 1,-9,140,2
ELSE
IF m$="" m$="That cell is occupied. Choose another."
SOUND 1,-7,44,2
ENDIF
ENDIF
s%=TRUE
ENDIF
IF a$="u" OR a$="U" THEN
PROCcr:s%=TRUE
ENDIF
IF a$="c" OR a$="C" THEN
an%=(an%+1) MOD 3:s%=TRUE
ENDIF
ENDIF
IF f%>0 AND f%<3 AND TIME-bu%>=25 THEN
bk%=1-bk%:bu%=TIME:s%=TRUE
ENDIF
IF s% PROCbv
IF f%=0 AND r%=2 AND NOT al% THEN
PROCcs
SOUND 1,-9,116,2
PROCbv
ENDIF
UNTIL al%
ON
CLS
PRINT "Fivefold board closed."
ENDPROC
DEF PROCco(a$)
LOCAL z%
IF LEN(a$)<>1 OR f%<>0 OR r%<>1 ENDPROC
z%=ASC(a$)
IF a$="a" OR a$="A" OR a$="z" OR a$="Z" OR z%=136 h%-=1
IF a$="d" OR a$="D" OR a$="x" OR a$="X" OR z%=137 h%+=1
IF a$="w" OR a$="W" OR a$=":" OR z%=139 j%-=1
IF a$="s" OR a$="S" OR a$="/" OR z%=138 j%+=1
IF h%<0 h%=0
IF h%>=e% h%=e%-1
IF j%<0 j%=0
IF j%>=e% j%=e%-1
ENDPROC
DEF PROCcc
CASE an% OF
WHEN 0
COLOUR 0,12,16,30
COLOUR 1,50,175,95
bl$="Classic"
WHEN 1
COLOUR 0,0,0,0
COLOUR 1,143,166,192
bl$="Night"
WHEN 2
COLOUR 0,255,251,228
COLOUR 1,78,91,102
bl$="Paper"
ENDCASE
PROCcd(2,bm%)
PROCcd(3,bn%)
COLOUR 128:COLOUR 3
ENDPROC
DEF PROCcd(af%,ct%)
LOCAL aa$
CASE an%*3+ct% OF
WHEN 0,5:COLOUR af%,255,105,105:aa$="red"
WHEN 1:COLOUR af%,240,240,225:aa$="white"
WHEN 2,4:COLOUR af%,98,240,255:aa$="cyan"
WHEN 3:COLOUR af%,255,200,62:aa$="gold"
WHEN 6:COLOUR af%,0,65,173:aa$="blue"
WHEN 7:COLOUR af%,30,22,16:aa$="black"
WHEN 8:COLOUR af%,158,0,48:aa$="red"
ENDCASE
IF af%=2 THEN cu$=aa$ ELSE cv$=aa$
ENDPROC
DEF FNce(ao%,o%)
ao%=(ao%+1) MOD 3
IF ao%=o% ao%=(ao%+1) MOD 3
=ao%
DEF PROCbw(x%,y%,b%)
GCOL 0,b%+1
CIRCLE FILL x%,y%,12
IF b%=2 THEN
GCOL 0,0
CIRCLE FILL x%,y%,6
ENDIF
ENDPROC
DEF PROCcf(bo%)
COLOUR 2
PRINT TAB(3,bo%);"You ";cu$;" dot"
COLOUR 3
PRINT TAB(21,bo%);"CPU ";cv$;" ring"
PROCbw(56,1008-bo%*32,1)
PROCbw(632,1008-bo%*32,2)
ENDPROC
DEF PROCaz
PROCcc
CLS
COLOUR 1
PRINT TAB(12,2);"F I V E F O L D"
COLOUR 3
PRINT TAB(2,5);"Make five in a row on a 19 x 19 grid."
PRINT TAB(2,6);"Horizontal, vertical or diagonal."
PRINT TAB(2,7);"Longer lines count too."
PROCcf(10)
PRINT TAB(2,12);"C colours   ";bl$;"   (press to cycle)"
COLOUR 1
PRINT TAB(2,13);"D dot colour   O ring colour"
PRINT TAB(2,14);"L opponent   ";FNcw$
PRINT TAB(2,15);"WHO GOES FIRST?"
COLOUR 3
PRINT TAB(2,17);"Y / 1 / Space   You"
PRINT TAB(2,18);"N / 2           Computer"
PRINT TAB(2,19);"T tactics   6 guided positions"
PRINT TAB(2,21);"Move with arrows or WASD."
PRINT TAB(2,22);"Z left   X right   : up   / down"
PRINT TAB(2,24);"Space or Return places a counter."
PRINT TAB(2,25);"U takes back your move and the reply."
PRINT TAB(2,26);"H suggests a move and explains it."
PRINT TAB(2,27);"V marks winning cells for each side."
PRINT TAB(2,29);"E tests a move without playing it."
PRINT TAB(2,28);"R rematch   F choose first   Q quit"
ENDPROC
DEF PROCcb
LOCAL a$
d%=0
PROCaz
REPEAT
a$=INKEY$(5)
IF a$="L" OR a$="l" THEN
ap%=ap% MOD 3+1
PROCaz
ENDIF
IF a$="q" OR a$="Q" THEN al%=TRUE:ENDPROC
IF a$="T" OR a$="t" THEN d%=1:ENDPROC
IF a$="D" OR a$="d" THEN bm%=FNce(bm%,bn%):PROCaz
IF a$="O" OR a$="o" THEN bn%=FNce(bn%,bm%):PROCaz
IF a$="C" OR a$="c" THEN
an%=(an%+1) MOD 3
PROCaz
ENDIF
UNTIL a$="1" OR a$="2" OR a$="y" OR a$="Y" OR a$="n" OR a$="N" OR a$=" " OR a$=CHR$(13)
bp%=1
IF a$="2" OR a$="n" OR a$="N" bp%=2
ENDPROC
DEF FNcw$
IF ap%=1 THEN ="1 Builder"
IF ap%=2 THEN ="2 Guard"
="3 Tactician"
DEF PROCcn
ap%=3
e%=19:an%=0:bm%=0:bn%=1
DIM c%(18,18),v%(3),w%(3),ba%(360),bb%(360)
DIM bc%(3),cg%(6)
d%=0:ch%=0
v%()=1,0,1,1
w%()=0,1,1,-1
al%=FALSE:bp%=1
ENDPROC
DEF PROCci
LOCAL x%,y%
FOR y%=0 TO e%-1
FOR x%=0 TO e%-1
c%(x%,y%)=0
NEXT
NEXT
h%=e% DIV 2:j%=e% DIV 2
ag%=0:p%=0:r%=bp%:f%=0:ay%=FALSE
bd%=0:bk%=1:m$=""
aq%=-1:be%=-1:ax%=FALSE:am%=FALSE
ENDPROC
DEF PROCaw
LOCAL i%,o%,q%
PROCci
IF d%=0 ENDPROC
r%=1
IF d%=3 OR d%=4 THEN
q%=1:IF d%=4 q%=2
o%=3-q%
FOR i%=1 TO 4
IF i%<>2 THEN
c%(9+i%,9)=q%:c%(9,9+i%)=q%
ENDIF
NEXT
c%(14,9)=o%:c%(9,14)=o%
c%(5,8)=o%:c%(7,5)=o%
c%(6,13)=o%:c%(13,6)=o%
ag%=12
ar$="Create two winning replies."
IF d%=4 ar$="Prevent a fork at the crossing."
h%=11:j%=11
ENDPROC
ENDIF
IF d%=6 THEN
FOR i%=0 TO 4
IF i%<>3 c%(i%,4-i%)=2
IF i%<>2 c%(12+i%,16)=1
NEXT
ag%=8:ar$="Which gap wins the race?"
h%=3:j%=1
ENDPROC
ENDIF
q%=1:IF d%=2 q%=2
o%=3-q%
FOR i%=0 TO 4
IF i%<>2 c%(8+i%,9)=q%
NEXT
c%(10,6)=o%:c%(10,7)=o%:c%(10,8)=o%
c%(13,5)=o%
ar$="Complete the broken four."
IF d%=2 ar$="Block the broken four."
IF d%=5 THEN
c%(13,5)=0:c%(10,5)=2
ar$="They have two wins. Beat them."
ENDIF
ag%=8:h%=9:j%=10
ENDPROC
DEF PROCcq
LOCAL ok%
ay%=FALSE
IF c%(h%,j%)<>0 ENDPROC
IF d%>0 AND p%=0 THEN
ok%=FNab(h%,j%,1)
CASE d% OF
WHEN 2:ok%=FNab(h%,j%,2)
WHEN 3:ok%=FNah(h%,j%,1)>=1000000
WHEN 4:ok%=FNah(h%,j%,2)>=1000000
ENDCASE
IF NOT ok% THEN
m$="Try again. Look for a gap."
IF d%=3 OR d%=4 m$="Try a cell shared by two lines."
IF d%>=5 m$="Win now instead of defending."
ENDPROC
ENDIF
IF NOT cg%(d%) ch%+=1
cg%(d%)=TRUE:ax%=TRUE
ENDIF
PROCcj(h%,j%,1)
ENDPROC
DEF FNbf(x%,y%)
=(x%>=0 AND x%<e% AND y%>=0 AND y%<e%)
DEF PROCcj(x%,y%,b%)
ay%=FALSE
IF f%<>0 OR b%<>r% ENDPROC
IF NOT FNbf(x%,y%) ENDPROC
IF c%(x%,y%)<>0 ENDPROC
c%(x%,y%)=b%
ba%(p%)=x%:bb%(p%)=y%:p%+=1
ag%+=1:ay%=TRUE
aq%=x%:be%=y%
IF FNcx(x%,y%,b%) THEN
f%=b%
PROCcy(x%,y%,b%)
ENDIF
IF f%=0 AND ag%=e%*e% f%=3
IF f%=0 r%=3-b%
IF f%<>0 AND d%=0 bc%(f%)+=1
ENDPROC
DEF PROCcr
LOCAL ac%
ay%=FALSE
ac%=p%-1
IF ac%>=0 THEN
IF c%(ba%(ac%),bb%(ac%))=2 ac%-=1
ENDIF
IF ac%<0 THEN
m$="No move of yours to take back."
ENDPROC
ENDIF
h%=ba%(ac%):j%=bb%(ac%)
IF f%<>0 AND d%=0 bc%(f%)-=1
WHILE p%>ac%
p%-=1:ag%-=1
c%(ba%(p%),bb%(p%))=0
ENDWHILE
aq%=-1:be%=-1
IF p%>0 THEN
aq%=ba%(p%-1):be%=bb%(p%-1)
ENDIF
f%=0:bd%=0:bk%=1:r%=1
m$="Move taken back. Try another cell."
ENDPROC
DEF PROCdf(b%)
IF b%<1 OR b%>2 ENDPROC
bp%=b%
PROCci
ENDPROC
DEF PROCcy(x%,y%,b%)
LOCAL g%,ad%,aj%
bd%=0
FOR g%=0 TO 3
ad%=FNae(x%,y%,-v%(g%),-w%(g%),b%)
aj%=FNae(x%,y%,v%(g%),w%(g%),b%)
IF ad%+aj%+1>=5 THEN
cz%=x%-ad%*v%(g%):da%=y%-ad%*w%(g%)
db%=v%(g%):dc%=w%(g%)
bd%=ad%+aj%+1
ENDPROC
ENDIF
NEXT
ENDPROC
DEF FNae(x%,y%,sx%,sy%,b%)
LOCAL n%,nx%,ny%
n%=0:nx%=x%+sx%:ny%=y%+sy%
WHILE FNbf(nx%,ny%)
IF c%(nx%,ny%)<>b% THEN =n%
n%+=1:nx%+=sx%:ny%+=sy%
ENDWHILE
=n%
DEF FNcx(x%,y%,b%)
LOCAL g%,n%
IF NOT FNbf(x%,y%) THEN =FALSE
IF b%<1 OR b%>2 THEN =FALSE
IF c%(x%,y%)<>b% THEN =FALSE
FOR g%=0 TO 3
n%=1+FNae(x%,y%,v%(g%),w%(g%),b%)+FNae(x%,y%,-v%(g%),-w%(g%),b%)
IF n%>=5 THEN =TRUE
NEXT
=FALSE
DEF FNab(x%,y%,b%)
LOCAL g%,n%
FOR g%=0 TO 3
n%=1+FNae(x%,y%,v%(g%),w%(g%),b%)+FNae(x%,y%,-v%(g%),-w%(g%),b%)
IF n%>=5 THEN =TRUE
NEXT
=FALSE
DEF PROCcs
IF f%<>0 OR r%<>2 ENDPROC
PROCck(2)
IF t%<0 THEN f%=3:ENDPROC
PROCcj(t%,ak%,2)
m$="CPU: "+u$
ENDPROC
DEF PROCcp
IF f%<>0 OR r%<>1 ENDPROC
PROCck(1)
IF t%<0 ENDPROC
h%=t%:j%=ak%
m$="Hint: "+u$
ENDPROC
DEF PROCam
LOCAL x%,y%
am%=FALSE
IF f%<>0 OR r%<>1 ENDPROC
IF c%(h%,j%)<>0 THEN m$="That cell is occupied. Choose another.":ENDPROC
am%=TRUE:bg%=0:bq%=0:cl$="":cm$=""
IF FNab(h%,j%,1) THEN m$="That move wins now.":ENDPROC
c%(h%,j%)=1
FOR y%=0 TO e%-1
FOR x%=0 TO e%-1
IF c%(x%,y%)=0 THEN
IF FNab(x%,y%,1) THEN
bg%+=1
IF bg%<=3 cl$+=CHR$(65+x%)+STR$(y%+1)+" "
ENDIF
IF FNab(x%,y%,2) THEN
bq%+=1
IF bq%<=3 cm$+=CHR$(65+x%)+STR$(y%+1)+" "
ENDIF
ENDIF
NEXT
NEXT
c%(h%,j%)=0
m$="Neither side can finish in one."
IF bg%=1 m$="One threat. Expect a block."
IF bg%>=2 m$="Two wins or more. One block fails."
IF bq%>0 m$="Careful! The CPU can win first."
ENDPROC
DEF PROCck(b%)
LOCAL x%,y%,bx%,ah%,bh%,as%,bi%,by%,br%
br%=3
IF b%=2 AND d%=0 br%=ap%
IF ag%=0 THEN
t%=e% DIV 2:ak%=e% DIV 2
u$="Control the centre."
ENDPROC
ENDIF
bi%=-1:by%=-1
bx%=-1:t%=-1:ak%=-1
FOR y%=0 TO e%-1
FOR x%=0 TO e%-1
IF c%(x%,y%)=0 THEN
IF FNdd(x%,y%) THEN
IF FNab(x%,y%,b%) THEN
t%=x%:ak%=y%:u$="Complete five."
ENDPROC
ENDIF
IF bi%<0 THEN
IF br%>=2 AND FNab(x%,y%,3-b%) THEN
bi%=x%:by%=y%
ELSE
bh%=FNah(x%,y%,b%):as%=0
IF br%=3 as%=FNah(x%,y%,3-b%)
ah%=bh%*6+as%*5+50-ABS(e% DIV 2-x%)-ABS(e% DIV 2-y%)
IF ah%>bx% THEN
bx%=ah%:t%=x%:ak%=y%
u$="Build an open line."
IF as%>bh% u$="Break up a line."
IF as%>=100000 u$="Prevent a threat."
IF bh%>=100000 u$="Threaten five next turn."
IF as%>=1000000 u$="Stop a double threat."
IF bh%>=1000000 u$="Make two winning threats."
ENDIF
ENDIF
ENDIF
ENDIF
ENDIF
NEXT
NEXT
IF bi%>=0 THEN
t%=bi%:ak%=by%:u$="Block an immediate win."
ENDIF
IF t%<0 THEN
FOR y%=0 TO e%-1
FOR x%=0 TO e%-1
IF c%(x%,y%)=0 AND t%<0 THEN
t%=x%:ak%=y%:u$="Start a new line."
ENDIF
NEXT
NEXT
ENDIF
ENDPROC
DEF FNdd(x%,y%)
LOCAL ox%,oy%,nx%,ny%
FOR oy%=-2 TO 2
FOR ox%=-2 TO 2
nx%=x%+ox%:ny%=y%+oy%
IF FNbf(nx%,ny%) THEN
IF c%(nx%,ny%)<>0 THEN =TRUE
ENDIF
NEXT
NEXT
=FALSE
DEF FNat(x%,y%)
IF NOT FNbf(x%,y%) THEN =0
IF c%(x%,y%)=0 THEN =1
=0
DEF FNah(x%,y%,b%)
LOCAL g%,ad%,aj%,bz%,at%,bj%,ai%,sx%,sy%,bs%,q%,k%,l%,bt%
bj%=0:bs%=0
FOR g%=0 TO 3
sx%=v%(g%):sy%=w%(g%)
ad%=FNae(x%,y%,-sx%,-sy%,b%)
aj%=FNae(x%,y%,sx%,sy%,b%)
bz%=1+ad%+aj%
at%=0
FOR q%=-1 TO 1 STEP 2
IF q%<0 THEN bt%=-ad%-1 ELSE bt%=aj%+1
k%=x%+bt%*sx%:l%=y%+bt%*sy%
IF FNat(k%,l%) THEN
at%+=1
IF bz%+FNae(k%,l%,q%*sx%,q%*sy%,b%)>=4 bs%+=1
ENDIF
NEXT
ai%=0
IF at%>0 THEN
CASE bz% OF
WHEN 1:ai%=1
WHEN 2:ai%=12
WHEN 3:ai%=95
WHEN 4:ai%=900
OTHERWISE:ai%=9000
ENDCASE
IF at%=2 ai%*=3
ENDIF
bj%+=ai%
NEXT
IF bs%>=2 THEN =bj%+1000000
IF bs%=1 THEN =bj%+100000
=bj%
DEF FNau(x%)
=298+x%*36+18
DEF FNav(y%)
=848-y%*36-18
DEF PROCde
LOCAL x%,y%,k%,l%
FOR y%=0 TO e%-1
FOR x%=0 TO e%-1
IF c%(x%,y%)=0 THEN
k%=FNau(x%):l%=FNav(y%)
IF FNab(x%,y%,1) THEN
GCOL 0,2
LINE k%-10,l%,k%+10,l%
LINE k%,l%-10,k%,l%+10
ENDIF
IF FNab(x%,y%,2) THEN
GCOL 0,3
LINE k%-10,l%-10,k%+10,l%+10
LINE k%-10,l%+10,k%+10,l%-10
ENDIF
ENDIF
NEXT
NEXT
ENDPROC
DEF PROCbv
LOCAL x%,y%,k%,l%,i%,ca$
PROCcc
CLS
GCOL 0,1
FOR x%=0 TO e%
k%=298+x%*36
LINE k%,164,k%,848
NEXT
FOR y%=0 TO e%
l%=848-y%*36
LINE 298,l%,982,l%
NEXT
FOR y%=0 TO e%-1
FOR x%=0 TO e%-1
IF c%(x%,y%)<>0 THEN
PROCbw(FNau(x%),FNav(y%),c%(x%,y%))
ENDIF
NEXT
NEXT
IF ax% AND f%=0 PROCde
ca$="--"
IF aq%>=0 THEN
ca$=CHR$(65+aq%)+STR$(be%+1)
k%=FNau(aq%):l%=FNav(be%)
GCOL 0,2
LINE k%-12,l%-16,k%+12,l%-16
LINE k%-12,l%+16,k%+12,l%+16
ENDIF
IF bd%>0 AND bk% THEN
GCOL 0,3
FOR i%=0 TO bd%-1
CIRCLE FNau(cz%+i%*db%),FNav(da%+i%*dc%),16
NEXT
ENDIF
IF f%=0 AND r%=1 THEN
GCOL 0,3
RECTANGLE FNau(h%)-16,FNav(j%)-16,32,32
ENDIF
GCOL 0,3
VDU 5
FOR x%=0 TO e%-1
MOVE FNau(x%)-14,883
PRINT CHR$(65+x%);
NEXT
FOR y%=0 TO e%-1
MOVE 222,FNav(y%)+16
PRINT RIGHT$(" "+STR$(y%+1),2);
NEXT
VDU 4
COLOUR 1
PRINT TAB(12,0);"F I V E F O L D"
IF d%=0 PRINT TAB(1,0);"CPU ";ap%
COLOUR 3
IF d%=0 THEN
PRINT TAB(4,1);"Wins: you ";bc%(1);"  CPU ";bc%(2);"  Draws ";bc%(3)
ELSE
PRINT TAB(1,1);"Tactics ";d%;"/6   Solved ";ch%;"/6"
IF p%>0 PRINT TAB(28,1);"Correct!"
ENDIF
PROCcf(2)
PRINT TAB(2,3);"Cell ";CHR$(65+h%);j%+1;TAB(15,3);"Moves ";ag%;TAB(28,3);"Last ";ca$
IF am% THEN
COLOUR 1:PRINT TAB(1,27);m$
COLOUR 3
PRINT TAB(1,28);"Your wins ";bg%;TAB(20,28);cl$
PRINT TAB(1,29);"CPU wins ";bq%;TAB(20,29);cm$
PRINT TAB(1,30);"Move, then E again. Space places."
ENDPROC
ENDIF
IF f%>0 THEN
PRINT TAB(1,28);"U takes back the last exchange."
ELSE
IF ax% THEN
PRINT TAB(1,28);"Winning cells: + you   X CPU   V hide"
ELSE
PRINT TAB(1,28);"Arrows move   Space places   V wins"
ENDIF
ENDIF
PRINT TAB(1,29);"E test  H hint  U undo  C ";bl$
IF d%=0 THEN
PRINT TAB(1,30);"R rematch   F setup/tactics   Q quit"
ELSE
PRINT TAB(1,30);"T next   R retry   F setup   Q quit"
ENDIF
IF d%>0 AND f%>0 THEN
IF f%=1 PRINT TAB(1,27);"You win! Space repeats the puzzle."
IF f%=2 PRINT TAB(1,27);"CPU wins. Space repeats the puzzle."
IF f%=3 PRINT TAB(1,27);"Draw. Space repeats the puzzle."
ENDPROC
ENDIF
CASE f% OF
WHEN 0:
IF r%=1 AND m$="" THEN
IF d%>0 AND p%=0 THEN PRINT TAB(2,27);ar$ ELSE PRINT TAB(3,27);"Your move. Find a line of five."
ENDIF
IF r%=2 PRINT TAB(5,27);"Computer is considering a move..."
IF m$<>"" PRINT TAB(1,27);m$
WHEN 1:COLOUR 2:PRINT TAB(5,27);"YOU WIN! SPACE: play again"
WHEN 2:PRINT TAB(5,27);"Computer wins. SPACE: rematch"
WHEN 3:PRINT TAB(5,27);"Full board. SPACE: rematch"
ENDCASE
ENDPROC
