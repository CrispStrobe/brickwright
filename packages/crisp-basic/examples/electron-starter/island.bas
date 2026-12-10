REM SPDX-License-Identifier: BSD-3-Clause
REM Original new work: an animated coastal scene.
PROCmain
END

DEF PROCmain
LOCAL key$,start%,tick%,elapsed
MODE 1
COLOUR 0,0
COLOUR 1,6
COLOUR 2,2
COLOUR 3,7
COLOUR 3
OFF
PROCislandScene
start%=TIME
REPEAT
elapsed=1.0*TIME-start%
IF elapsed<0 elapsed=elapsed+4294967296
tick%=elapsed MOD 9600
PROCislandSea(tick%)
key$=FNislandUpper$(INKEY$(5))
UNTIL key$="Q"
ON
ENDPROC

DEF FNcoastY(x)
=472+20*SIN(x*PI/640)+12*SIN(x*PI/160)

DEF FNwaveY(x,row%,tick%)
=144+row%*48+9*SIN(x/88+tick%*2*PI/320+row%)

DEF PROCislandBoat(tick%)
LOCAL phase
phase=2*PI*(tick% MOD 2400)/2400
boatX=640+384*SIN(phase)
boatY=260+12*SIN(phase*3)
ENDPROC

DEF PROCislandScene
LOCAL x%,y%,i%
CLS
COLOUR 3
PRINT TAB(0,0);"ISLAND - a quiet afternoon"
PRINT TAB(0,2);"Watch the boat and moving sea."
PRINT TAB(33,3);"Q quit"
GCOL 0,1
CIRCLE 1032,744,52
GCOL 0,3
MOVE 180,754:DRAW 196,764:DRAW 212,754
MOVE 226,776:DRAW 238,784:DRAW 250,776
GCOL 0,2
FOR x%=96 TO 1168 STEP 4
y%=FNhillY(x%)
MOVE x%,440
DRAW x%,y%
NEXT
GCOL 0,3
MOVE 96,FNcoastY(96)
FOR x%=104 TO 1168 STEP 8
DRAW x%,FNcoastY(x%)
NEXT
FOR i%=0 TO 4
PROCislandTree(490+i%*76,548+16*SIN(i%),42+8*(i% MOD 3))
NEXT
GCOL 0,3
MOVE 344,520:DRAW 390,542:DRAW 430,520
MOVE 352,520:DRAW 352,484:DRAW 420,484:DRAW 420,520
RECTANGLE 378,484,20,30
PRINT TAB(0,29);"Hills, trees, a sail and sea ripples."
PRINT TAB(0,30);"The motion follows elapsed time."
ENDPROC

DEF FNhillY(x)
LOCAL a,b,c
a=(x-340)/180:b=(x-640)/130:c=(x-930)/165
REM Explicitly negate the squared distance: BBC unary minus binds tightly.
=FNcoastY(x)+72+116*EXP(-(a*a))+148*EXP(-(b*b))+98*EXP(-(c*c))

DEF PROCislandTree(x,y,height%)
GCOL 0,3
MOVE x,y
DRAW x,y+height%
GCOL 0,2
CIRCLE FILL x,y+height%+12,height%/2
GCOL 0,3
CIRCLE x,y+height%+12,height%/2
MOVE x,y+height%/2
DRAW x-height%/3,y+height%
MOVE x,y+height%*2/3
DRAW x+height%/3,y+height%*1.2
ENDPROC

DEF PROCislandSea(tick%)
LOCAL row%,x%
GCOL 0,0
RECTANGLE FILL 0,112,1279,320
GCOL 0,1
FOR row%=0 TO 5
MOVE 0,FNwaveY(0,row%,tick%)
FOR x%=32 TO 1280 STEP 32
DRAW x%,FNwaveY(x%,row%,tick%)
NEXT
NEXT
PROCislandBoat(tick%)
GCOL 0,3
MOVE boatX-64,boatY
DRAW boatX-40,boatY-24
DRAW boatX+48,boatY-24
DRAW boatX+72,boatY
DRAW boatX-64,boatY
MOVE boatX,boatY
DRAW boatX,boatY+112
MOVE boatX-6,boatY+108
MOVE boatX-6,boatY+20
PLOT 85,boatX-64,boatY+20
GCOL 0,2
MOVE boatX+6,boatY+82
MOVE boatX+6,boatY+20
PLOT 85,boatX+48,boatY+20
ENDPROC

DEF FNislandUpper$(key$)
IF LEN(key$)<>1 =key$
IF ASC(key$)>=97 AND ASC(key$)<=122 =CHR$(ASC(key$)-32)
=key$
