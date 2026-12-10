REM SPDX-License-Identifier: BSD-3-Clause
REM Original new work: radial symmetry activity.
PROCmain
END

DEF PROCmain
LOCAL key$,seed%
MODE 1
COLOUR 0,0
COLOUR 1,6
COLOUR 2,3
COLOUR 3,7
COLOUR 3
OFF
seed%=RND(-1-ABS(TIME MOD 1000000))
PROCpatternNew
REPEAT
IF patternGroups%<160 PROCpatternBatch
key$=FNpatternUpper$(INKEY$(5))
IF key$="R" seed%=RND(-1-ABS(TIME MOD 1000000))
IF key$="N" OR key$="R" PROCpatternNew
UNTIL key$="Q"
ON
ENDPROC

DEF PROCpatternInit
patternOuter=208+RND(128)
patternStep=(2+RND(11))*PI/180
patternPhase=RND(1)*2*PI
patternBend=(3+RND(9))*PI/180
patternGroups%=0
patternBatches%=0
ENDPROC

DEF PROCpatternNew
PROCpatternInit
CLS
COLOUR 3
PRINT TAB(0,0);"PATTERNS - eight ways at once"
PRINT TAB(0,2);"N new design   R reseed          Q quit"
PRINT TAB(0,3);"Each line has seven symmetric friends."
PRINT TAB(0,30);"Try spotting rotations and reflections."
ENDPROC

DEF PROCpatternPoint(radius,angle)
patternX=radius*COS(angle)
patternY=radius*SIN(angle)
ENDPROC

DEF PROCpatternMirror(x,y,turn%,reflection%)
IF reflection% x=-x
turn%=turn% MOD 4
IF turn%=0 mirrorX=x:mirrorY=y
IF turn%=1 mirrorX=-y:mirrorY=x
IF turn%=2 mirrorX=-x:mirrorY=-y
IF turn%=3 mirrorX=y:mirrorY=-x
ENDPROC

DEF PROCpatternBatch
LOCAL batch%,angle,radius,x1,y1,x2,y2,turn%,reflection%,startX,startY
FOR batch%=1 TO 16
IF patternGroups%>=160 ENDPROC
angle=patternPhase+patternGroups%*patternStep
radius=72+(patternOuter-72)*(1+SIN(patternGroups%*patternBend))/2
PROCpatternPoint(radius,angle)
x1=patternX
y1=patternY
PROCpatternPoint(patternOuter,angle+patternStep*3)
x2=patternX
y2=patternY
GCOL 0,1+(patternGroups% DIV 8) MOD 3
FOR reflection%=0 TO 1
FOR turn%=0 TO 3
PROCpatternMirror(x1,y1,turn%,reflection%)
startX=640+mirrorX
startY=496+mirrorY
PROCpatternMirror(x2,y2,turn%,reflection%)
MOVE startX,startY
DRAW 640+mirrorX,496+mirrorY
NEXT
NEXT
patternGroups%=patternGroups%+1
NEXT
patternBatches%=patternBatches%+1
COLOUR 3
PRINT TAB(0,28);"Drawing batch ";STR$(patternBatches%);" of 10 "
IF patternGroups%=160 PRINT TAB(0,29);"Complete. Press N for another design."
ENDPROC

DEF FNpatternUpper$(key$)
IF LEN(key$)<>1 =key$
IF ASC(key$)>=97 AND ASC(key$)<=122 =CHR$(ASC(key$)-32)
=key$
