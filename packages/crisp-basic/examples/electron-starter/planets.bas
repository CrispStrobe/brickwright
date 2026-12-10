REM SPDX-License-Identifier: BSD-3-Clause
REM Original new work: illustrative orbit and depth activity.
PROCmain
END

DEF PROCmain
LOCAL key$,start%,tick%,elapsed
MODE 1
COLOUR 0,0
COLOUR 1,6
COLOUR 2,3
COLOUR 3,7
COLOUR 3
OFF
PROCplanetsInit
PROCplanetsHeading
start%=TIME
REPEAT
elapsed=1.0*TIME-start%
IF elapsed<0 elapsed=elapsed+4294967296
tick%=elapsed MOD 4800
PROCplanetsUpdate(tick%)
PROCplanetsDraw
key$=FNplanetsUpper$(INKEY$(5))
UNTIL key$="Q"
ON
ENDPROC

DEF PROCplanetsInit
LOCAL i%
DIM planetRadius(4),planetAngle(4),planetSpeed(4),planetX(4),planetY(4),planetDepth(4),planetSize%(4),planetOrder%(4)
planetRadius(0)=0
planetSize%(0)=44
planetX(0)=640
planetY(0)=492
planetDepth(0)=0
FOR i%=1 TO 4
planetRadius(i%)=64+i%*96
planetAngle(i%)=i%*1.55
planetSpeed(i%)=(5-i%)*2*PI/4800
planetSize%(i%)=12+i%*5
NEXT
ENDPROC

DEF PROCorbitPoint(radius,angle)
orbitX=640+radius*COS(angle)
orbitY=492+0.30*radius*SIN(angle)
orbitDepth=-radius*SIN(angle)
ENDPROC

DEF PROCplanetsUpdate(tick%)
LOCAL i%,angle
FOR i%=1 TO 4
angle=planetAngle(i%)+tick%*planetSpeed(i%)
PROCorbitPoint(planetRadius(i%),angle)
planetX(i%)=orbitX
planetY(i%)=orbitY
planetDepth(i%)=orbitDepth
NEXT
PROCplanetOrder
ENDPROC

DEF PROCplanetOrder
LOCAL i%,j%,swap%
FOR i%=0 TO 4
planetOrder%(i%)=i%
NEXT
FOR i%=1 TO 4
FOR j%=0 TO 4-i%
IF planetDepth(planetOrder%(j%))>planetDepth(planetOrder%(j%+1)) swap%=planetOrder%(j%):planetOrder%(j%)=planetOrder%(j%+1):planetOrder%(j%+1)=swap%
NEXT
NEXT
ENDPROC

DEF PROCplanetsHeading
CLS
PRINT TAB(0,0);"PLANETS - orbits and depth"
PRINT TAB(0,2);"Sizes and speeds are illustrative."
PRINT TAB(0,3);"Farther bodies are drawn first."
PRINT TAB(33,4);"Q quit"
PRINT TAB(0,28);"Bodies: Luma  Tavi  Neri  Orin"
PRINT TAB(0,29);"The star is included in depth order."
PRINT TAB(0,30);"Watch a body pass behind the star."
ENDPROC

DEF PROCplanetsDraw
LOCAL i%,j%,body%,angle,radius
GCOL 0,0
RECTANGLE FILL 80,176,1120,624
GCOL 0,1
FOR i%=1 TO 4
radius=planetRadius(i%)
PROCorbitPoint(radius,0)
MOVE orbitX,orbitY
FOR j%=1 TO 32
angle=PI*j%/32
PROCorbitPoint(radius,angle)
DRAW orbitX,orbitY
NEXT
NEXT
FOR i%=0 TO 4
body%=planetOrder%(i%)
IF body%=0 PROCplanetsFrontOrbits
PROCplanetBody(body%)
NEXT
ENDPROC

DEF PROCplanetsFrontOrbits
LOCAL i%,j%,radius
GCOL 0,1
FOR i%=1 TO 4
radius=planetRadius(i%)
PROCorbitPoint(radius,PI)
MOVE orbitX,orbitY
FOR j%=1 TO 32
PROCorbitPoint(radius,PI+PI*j%/32)
DRAW orbitX,orbitY
NEXT
NEXT
ENDPROC

DEF PROCplanetBody(body%)
LOCAL colour%,size%
colour%=3
IF body% MOD 2=1 colour%=2
IF body%=0 colour%=2
size%=planetSize%(body%)
GCOL 0,0
CIRCLE FILL planetX(body%),planetY(body%),size%+4
GCOL 0,colour%
CIRCLE FILL planetX(body%),planetY(body%),size%
IF body%=0 ENDPROC
GCOL 0,0
CIRCLE FILL planetX(body%)+size%*0.35,planetY(body%)+size%*0.15,size%*0.55
GCOL 0,3
MOVE planetX(body%)-size%/2,planetY(body%)-size%/2
DRAW planetX(body%)-size%/2+8,planetY(body%)-size%/2
ENDPROC

DEF FNplanetsUpper$(key$)
IF LEN(key$)<>1 =key$
IF ASC(key$)>=97 AND ASC(key$)<=122 =CHR$(ASC(key$)-32)
=key$
