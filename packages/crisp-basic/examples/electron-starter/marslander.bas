REM SPDX-License-Identifier: BSD-3-Clause
REM Original new work: Quiet Descent, a fixed-step landing game.
PROCmain
END

DEF PROCmain
LOCAL key$,now%,last%,debt%,steps%,paint%,before%
MODE 1
OFF
COLOUR 0,10,14,30
COLOUR 1,70,230,240
COLOUR 2,245,105,145
COLOUR 3,235,240,225
PROCsetup
PROCnew
PROCdraw
last%=TIME:debt%=0:paint%=TIME
REPEAT
  key$=INKEY$(1)
  IF key$="q" OR key$="Q" quit%=TRUE
  IF key$="r" OR key$="R" THEN
    PROCnew
    debt%=0:last%=TIME
    PROCdraw
  ENDIF
  IF (key$="n" OR key$="N") AND status%=1 THEN
    landing%+=1
    PROCdescent
    debt%=0:last%=TIME
    PROCdraw
  ENDIF
  PROCcontrol(key$)
  now%=TIME
  debt%+=now%-last%:last%=now%
  IF debt%>20 debt%=20
  steps%=0
  before%=status%
  WHILE debt%>=2 AND steps%<10
    PROCphysics(0.02)
    debt%-=2:steps%+=1
  ENDWHILE
  IF status%<>before% THEN
    IF status%=1 SOUND 1,-12,168,12 ELSE SOUND 1,-12,28,12
  ENDIF
  IF now%-paint%>=5 THEN
    PROCdraw
    paint%=now%
  ENDIF
UNTIL quit%
CLS
PRINT "Descent log closed."
ENDPROC

DEF PROCsetup
DIM tx(10),ty(10)
tx()=0,120,220,410,535,670,805,1020,1120,1200,1280
ty()=255,305,170,170,340,285,225,225,335,290,365
quit%=FALSE
ENDPROC

DEF PROCnew
score%=0
landing%=1
PROCdescent
ENDPROC

DEF PROCdescent
x=315:y=820:vx=0:vy=-8
IF landing% MOD 2=0 x=912
angle=0:fuel=100:thrusttime=0
status%=0:burning%=FALSE
ENDPROC

DEF PROCcontrol(key$)
LOCAL code%
IF LEN(key$)=0 OR status%<>0 ENDPROC
code%=ASC(key$)
IF key$="a" OR key$="A" OR code%=136 angle-=7
IF key$="d" OR key$="D" OR code%=137 angle+=7
IF angle< -65 angle=-65
IF angle>65 angle=65
IF key$="w" OR key$="W" OR key$=" " OR code%=139 thrusttime=0.20
ENDPROC

DEF FNground(gx)
LOCAL i%,f
IF gx<=0 THEN =ty(0)
IF gx>=1280 THEN =ty(10)
i%=0
WHILE gx>tx(i%+1)
  i%+=1
ENDWHILE
f=(gx-tx(i%))/(tx(i%+1)-tx(i%))
=ty(i%)+(ty(i%+1)-ty(i%))*f

DEF FNpad(gx)
IF gx>=220 AND gx<=410 THEN =1
IF gx>=805 AND gx<=1020 THEN =2
=0

DEF PROCphysics(dt)
LOCAL oldx,oldy,active,theta,fx1,fy1,fx2,fy2,travel,n%,i%,f,cx,cy,pad1%,pad2%,hit%
IF status%<>0 OR dt<=0 ENDPROC
oldx=x:oldy=y
active=0
IF thrusttime>0 AND fuel>0 THEN
  active=dt
  IF active>thrusttime active=thrusttime
  IF active>fuel/10 active=fuel/10
ENDIF
thrusttime-=dt
IF thrusttime<0 thrusttime=0
fuel-=active*10
IF fuel<0.000001 fuel=0
burning%=(active>0)
theta=angle*PI/180
vx+=72*SIN(theta)*active
vy+=72*COS(theta)*active-24*dt
x+=vx*dt:y+=vy*dt
REM Feet rotate with the hull; samples follow the complete swept segment.
fx1=-10*COS(theta)-16*SIN(theta)
fy1=10*SIN(theta)-16*COS(theta)
fx2=10*COS(theta)-16*SIN(theta)
fy2=-10*SIN(theta)-16*COS(theta)
travel=ABS(x-oldx)+ABS(y-oldy)
n%=INT(travel)+1
hit%=FALSE
FOR i%=0 TO n%
  IF NOT hit% THEN
    f=i%/n%
    cx=oldx+(x-oldx)*f:cy=oldy+(y-oldy)*f
    IF cx+fx1<0 OR cx+fx2>1280 OR cy>1010 THEN
      status%=2:hit%=TRUE
      x=cx:y=cy
    ELSE
      IF cy+fy1<=FNground(cx+fx1) OR cy+fy2<=FNground(cx+fx2) THEN
        x=cx:y=cy
        pad1%=FNpad(cx+fx1):pad2%=FNpad(cx+fx2)
        status%=2
        IF pad1%<>0 AND pad1%=pad2% AND ABS(angle)<=10 AND ABS(vx)<=22 AND vy>=-32 AND vy<=0 THEN
          status%=1
          score%+=100+INT(fuel)*2+landing%*25
        ENDIF
        hit%=TRUE
      ENDIF
    ENDIF
  ENDIF
NEXT
ENDPROC

DEF PROCdraw
LOCAL i%,gx%,gy%,theta,ax,ay,bx,by,cx,cy,dx,dy
CLS
REM The deterministic star pattern is part of this new scene.
GCOL 0,3
FOR i%=0 TO 24
  gx%=(i%*173+59) MOD 1240+20
  gy%=(i%*83+21) MOD 450+430
  PLOT 69,gx%,gy%
NEXT
GCOL 0,2
MOVE tx(0),ty(0)
FOR i%=1 TO 10
  DRAW tx(i%),ty(i%)
NEXT
GCOL 0,1
RECTANGLE FILL 220,164,190,6
RECTANGLE FILL 805,219,215,6
LINE 220,170,220,207
LINE 410,170,410,207
LINE 805,225,805,262
LINE 1020,225,1020,262
theta=angle*PI/180
ax=x+18*SIN(theta):ay=y+18*COS(theta)
bx=x-12*COS(theta)-8*SIN(theta):by=y+12*SIN(theta)-8*COS(theta)
cx=x+12*COS(theta)-8*SIN(theta):cy=y-12*SIN(theta)-8*COS(theta)
GCOL 0,3
MOVE ax,ay:DRAW bx,by:DRAW cx,cy:DRAW ax,ay
dx=x-10*COS(theta)-16*SIN(theta):dy=y+10*SIN(theta)-16*COS(theta)
LINE bx,by,dx,dy
LINE dx-5,dy,dx+5,dy
dx=x+10*COS(theta)-16*SIN(theta):dy=y-10*SIN(theta)-16*COS(theta)
LINE cx,cy,dx,dy
LINE dx-5,dy,dx+5,dy
IF burning% AND status%=0 THEN
  GCOL 0,1
  MOVE bx,by:DRAW x-33*SIN(theta),y-33*COS(theta):DRAW cx,cy
ENDIF
IF status%=2 THEN
  GCOL 0,2
  CIRCLE x,y,29
  LINE x-38,y-24,x+38,y+24
  LINE x-38,y+24,x+38,y-24
ENDIF
COLOUR 1
PRINT TAB(12,0);"QUIET DESCENT"
COLOUR 3
PRINT TAB(1,2);"SCORE ";score%;"  LANDING ";landing%;"  FUEL ";INT(fuel)
PRINT TAB(1,3);"SIDE ";INT(ABS(vx));"/22  DOWN ";INT(-vy);"/32  TILT ";INT(angle)
PRINT TAB(1,29);"A/D tilt W/SPACE thrust R reset Q quit"
IF status%=0 THEN
  PRINT TAB(1,30);"Cyan pads: slow, tilt within 10 deg."
ENDIF
IF status%=1 THEN
  COLOUR 1
  PRINT TAB(4,27);"SOFT LANDING!  N: next descent"
ENDIF
IF status%=2 THEN
  COLOUR 2
  PRINT TAB(5,27);"HARD IMPACT.  R: try again"
ENDIF
ENDPROC
