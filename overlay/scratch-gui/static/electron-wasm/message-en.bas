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
COLOUR 1:PRINT TAB(2,1);"MESSAGE - turning the page"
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
COLOUR 2:PRINT TAB(17,10);"SIDE ";j$
COLOUR 3
IF f% THEN PROCt:ENDPROC
PRINT TAB(2,30);"L  Try the recorder"
IF NOT d% THEN
PRINT TAB(2,18);"Side A has reached the end."
PRINT TAB(2,20);"Stop the recorder and turn the tape"
PRINT TAB(2,21);"over without rewinding. Now play"
PRINT TAB(2,22);"the next side from the other reel."
PRINT TAB(2,25);"Here a key does the turning for you."
COLOUR 2:PRINT TAB(2,28);"Space flip   Q finish"
ELSE
PRINT TAB(2,17);"Five more demonstrations"
PRINT TAB(3,19);"PATTERNS       Find a symmetry"
PRINT TAB(3,20);"MARSLANDER     Fly a delivery"
PRINT TAB(3,21);"BUGZAP         Time a shot"
PRINT TAB(3,22);"ISLAND         Change the wind"
PRINT TAB(3,23);"PLANETS        Explore depth"
COLOUR 1
IF Z%=&454C53 AND T%=8 THEN
PRINT TAB(2,26);"Next on your tour is PATTERNS."
ELSE
PRINT TAB(2,26);"In INTRO type G, Return, then 2."
ENDIF
COLOUR 2:PRINT TAB(2,28);"Space finish   B turn back   Q quit"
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
IF a%>=40 THEN e%=FALSE:c$="End of side. The recorder stopped."
ENDPROC
ENDIF
IF ASC(b$)>=97 AND ASC(b$)<=122 b$=CHR$(ASC(b$)-32)
CASE b$ OF
WHEN "S":e%=FALSE:c$="Stopped. Now turn or cue the tape."
WHEN "N":g%=(g%+1) MOD 5:c$=""
WHEN "P"
IF e% THEN c$="Press S before moving the tape.":ENDPROC
IF a%=40 THEN c$="End. Turn over or rewind.":ENDPROC
e%=TRUE
IF NOT h% THEN
c$="Still on A. Stop and turn over."
ELSE
IF a%=g%*8 THEN
o%=o% OR (1 << g%)
c$="On cue! N sets the next task."
ELSE
IF a%<g%*8 THEN c$="Too early. Stop and wind forward." ELSE c$="Too late. Stop and wind back."
ENDIF
ENDIF
OTHERWISE
IF e% THEN c$="Press S before moving the tape.":ENDPROC
CASE b$ OF
WHEN " ",CHR$(13)
h%=NOT h%
c$="Turned. 40 - "+STR$(a%)+" = "+STR$(40-a%)
a%=40-a%
WHEN "R":a%=0:c$="Rewound to the start of this side."
WHEN "F":a%+=8:c$="Fast forward by one section."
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
COLOUR 1:PRINT TAB(2,19);"Task B  ";FNr$(g%);"   P @ ";g%*8
COLOUR 3:PRINT TAB(2,21);"Position ";a%;"/40"
IF e% THEN PRINT TAB(19,21);"PLAY" ELSE PRINT TAB(19,21);"STOP"
IF h% AND a%<40 PRINT TAB(25,21);FNr$(a% DIV 8)
COLOUR 2:PRINT TAB(2,23);c$
COLOUR 3
PRINT TAB(2,25);"P Play   S Stop   Space Turn"
PRINT TAB(2,26);"R Rewind   F +8   Left/Right -1/+1"
PRINT TAB(2,28);"N Next task   L Back   Q Quit"
COLOUR 1:PRINT TAB(2,30);"Practice scale in 40 units"
ENDPROC
