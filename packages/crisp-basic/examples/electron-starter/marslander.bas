REM SPDX-License-Identifier: BSD-3-Clause
REM Original new work: Mars Courier, a continuous landing and takeoff game.
lang%=0
PROCmain
END

DEF PROCmain
LOCAL key$,now%,last%,debt%,steps%,paint%,before%,wasLow%
MODE 1
OFF
COLOUR 0,0,0,0
COLOUR 1,210,48,32
COLOUR 2,255,224,64
COLOUR 3,240,240,224
PROCsetup
PROCnew
PROCdraw
last%=TIME:debt%=0:paint%=TIME
REPEAT
  key$=INKEY$(1)
  IF key$="m" OR key$="M" THEN
    PROCmissionLab
    PROCdraw
    last%=TIME:paint%=last%
  ENDIF
  IF key$="l" OR key$="L" THEN
    PROCreview
    PROCdraw
    last%=TIME:paint%=last%
  ENDIF
  IF key$="q" OR key$="Q" quit%=TRUE
  IF key$="r" OR key$="R" THEN
    PROCnew
    debt%=0:last%=TIME
    PROCdraw
  ENDIF
  IF key$="e" OR key$="E" THEN
    PROCnew
    expedition%=TRUE:course%=1
    PROCterrain
    debt%=0:last%=TIME
    PROCdraw
  ENDIF
  IF key$="s" OR key$="S" THEN
    PROCsurvey
    debt%=0:last%=TIME
    PROCdraw
  ENDIF
  IF key$="t" OR key$="T" THEN
    IF tutor% THEN
      tutor%=FALSE
    ELSE
      PROCnew
      tutor%=TRUE:practice%=TRUE
    ENDIF
    debt%=0:last%=TIME
    PROCdraw
  ENDIF
  IF key$="p" OR key$="P" THEN
    IF NOT help% paused%=NOT paused%
    debt%=0:last%=TIME
    PROCdraw
  ENDIF
  IF key$="h" OR key$="H" THEN
    PROChelpToggle
    debt%=0:last%=TIME
    PROCdraw
  ENDIF
  IF NOT paused% AND NOT tutor% THEN
    IF key$="n" OR key$="N" THEN
      PROCtakeoff
      debt%=0:last%=TIME
    ENDIF
    PROCcontrol(key$)
  ENDIF
  now%=TIME
  IF NOT paused% debt%+=now%-last%
  last%=now%
  IF debt%>20 debt%=20
  steps%=0
  before%=status%:wasLow%=(fuel<20)
  WHILE debt%>=2 AND steps%<10
    PROCtick
    debt%-=2:steps%+=1
  ENDWHILE
  IF NOT wasLow% AND fuel<20 AND status%=0 SOUND 17,-8,45,4
  IF status%<>before% AND status%<>0 THEN
    IF status%=1 OR status%=3 THEN
      SOUND 17,-10,101,4
    ELSE
      SOUND 17,-10,28,6
    ENDIF
  ENDIF
  IF now%-paint%>=5 THEN
    PROCdraw
    paint%=now%
  ENDIF
UNTIL quit%
SOUND OFF
ON
CLS
PRINT FNtr$("Mars courier signed off.","Marskurier beendet.")
ENDPROC

DEF PROCsetup
historyCount%=0:historyRun%=0
DIM flightRun%(11),flightSite%(11),flightCourse%(11),flightStatus%(11)
DIM flightDown(11),flightDrift(11),flightTilt(11),flightFuel(11),flightGain(11)
DIM flightGross%(11),flightRange(11),flightMin(11)
DIM flightAward%(11),flightTotal%(11),flightReason$(11),flightPractice%(11)
DIM tx(12),ty(12),seen%(4)
quit%=FALSE
best%=0:help%=FALSE:course%=0
ENDPROC

DEF PROCnew
historyRun%+=1
expedition%=FALSE:localMap%=TRUE:tutor%=FALSE:practice%=FALSE
lessonTick%=0:restTicks%=0
waypoints%=10:sites%=2:visited%=0:course%=0
seen%()=0,0,0,0,0
tx()=0,120,220,410,535,670,805,1020,1120,1200,1280
ty()=255,305,170,170,340,285,225,225,335,290,365
mindistance=300
score%=0:landing%=1:deliveries%=0
lastlandx=-10000:targetpad%=1:landpad%=0
paused%=FALSE:award%=0:help%=FALSE
PROCdescent
ENDPROC

DEF PROCsurvey
LOCAL nextCourse%
nextCourse%=course% MOD 3+1
PROCnew
course%=nextCourse%
PROCterrain
ENDPROC

REM Expedition uses the same approach as the single-map exercises.
REM The transfer preserves fuel, points, the log and the delivery count.
DEF PROCterrain
visited%=0:seen%()=0,0,0,0,0
angle=0:thrusttime=0:driftBrake%=FALSE:continuous%=FALSE:burning%=FALSE
status%=0:landpad%=0:award%=0:lastlandx=-10000
REM Four sites around a closed planet. Both ends of the ridge meet.
localMap%=FALSE:waypoints%=12:sites%=4
tx()=0,80,225,310,390,515,610,740,860,945,1045,1195,1280
ty()=310,195,195,348,230,230,305,185,185,360,255,255,310
x=170:y=815:vx=150:vy=8
IF course%=2 THEN
  REM Western approach with a high saddle between the eastern sites.
  tx()=0,100,220,330,425,535,640,760,870,970,1080,1180,1280
  ty()=280,285,285,370,185,185,365,225,225,410,210,210,280
  x=1110:vx=-150
ENDIF
IF course%=3 THEN
  REM Narrow shelves and a faster approach for experienced pilots.
  tx()=0,124,196,320,446,514,605,764,836,966,1088,1152,1280
  ty()=360,230,230,440,190,190,350,270,270,380,250,250,360
  x=388:vx=170
ENDIF
mindistance=0
ENDPROC

DEF PROCtick
IF paused% ENDPROC
IF tutor% PROCteach
PROCphysics(0.02)
ENDPROC

DEF PROCteach
LOCAL span%,brake%,taps%,i%,turn$,counter$
REM Demonstration uses only normal keys, takeoff and fixed physics steps.
REM Leave each report visible before starting the next leg.
IF status%<>0 THEN
  IF status%<>1 OR deliveries%>=3 THEN tutor%=FALSE:ENDPROC
  restTicks%+=1
  IF restTicks%<120 ENDPROC
  PROCtakeoff
  restTicks%=0:lessonTick%=0
ENDIF
lessonTick%+=1
IF deliveries%=0 THEN
  IF lessonTick%=280 PROCcontrol("B")
  IF continuous% AND vy>= -5 PROCcontrol("B")
  ENDPROC
ENDIF
IF deliveries%=1 THEN
  taps%=6:span%=82:brake%=376:turn$="X":counter$="Z"
ELSE
  taps%=5:span%=80:brake%=451:turn$="Z":counter$="X"
ENDIF
IF lessonTick%=1 OR lessonTick%=brake%+1 THEN
  IF lessonTick%>1 turn$=counter$
  FOR i%=1 TO taps%:PROCcontrol(turn$):NEXT
  PROCcontrol("B")
ENDIF
IF lessonTick%=span%+1 OR lessonTick%=brake%+span%+1 THEN
  PROCcontrol("B"):PROCcontrol("0")
ENDIF
ENDPROC

DEF PROCdescent
REM Initial descent is also a convenient standalone physics fixture.
x=315:y=820:vx=0:vy=-8
IF landing% MOD 2=0 x=912
angle=0:fuel=100:thrusttime=0
status%=0:burning%=FALSE:crash$="":continuous%=FALSE:driftBrake%=FALSE
ENDPROC

DEF PROCtakeoff
IF paused% OR (status%<>1 AND status%<>3) ENDPROC
REM A new flight starts on the pad, with the fuel and position just earned.
IF fuel<=0 THEN crash$=FNtr$("Out of fuel. R or S restarts.","Tank leer. R oder S startet neu."):status%=2:ENDPROC
IF expedition% AND visited%=4 THEN
  IF course%=3 ENDPROC
  course%+=1
  PROCterrain
  ENDPROC
ENDIF
IF status%=1 landing%+=1
status%=0:angle=0:vx=0:vy=28:award%=0
thrusttime=0.55:burning%=FALSE:continuous%=FALSE
y=FNground(x)+22
ENDPROC

DEF PROCcontrol(key$)
LOCAL code%
IF LEN(key$)=0 OR status%<>0 OR paused% ENDPROC
code%=ASC(key$)
IF key$="v" OR key$="V" THEN
  IF localMap% ENDPROC
  IF driftBrake% THEN PROCcutDrift:ENDPROC
  IF fuel>0 AND ABS(vx)>1.3 THEN
    driftBrake%=TRUE:continuous%=TRUE:thrusttime=0
    IF vx>0 THEN angle=-63 ELSE angle=63
  ENDIF
  ENDPROC
ENDIF
IF driftBrake% THEN
  IF INSTR("aAyYzZdDxXbBwW 0",key$) OR code%=136 OR code%=137 OR code%=139 THEN
    PROCcutDrift
    IF key$="b" OR key$="B" ENDPROC
  ENDIF
ENDIF
IF key$="a" OR key$="A" OR key$="y" OR key$="Y" OR key$="z" OR key$="Z" OR code%=136 angle-=7
IF key$="d" OR key$="D" OR key$="x" OR key$="X" OR code%=137 angle+=7
IF angle< -65 angle=-65
IF angle>65 angle=65
IF key$="b" OR key$="B" THEN
  IF fuel>0 continuous%=NOT continuous%
  thrusttime=0
ENDIF
IF key$="w" OR key$="W" OR key$=" " OR code%=139 THEN
  continuous%=FALSE:thrusttime=0.20
ENDIF
IF key$="0" angle=0
ENDPROC

DEF PROCcutDrift
driftBrake%=FALSE:continuous%=FALSE:angle=0
ENDPROC

DEF FNstopX
REM Approximate horizontal stop under V, ignoring terrain and fuel limits.
=FNwrap(x+vx*ABS(vx)/(144*SIN(63*PI/180)))

DEF PROChelpToggle
IF help% THEN
  help%=FALSE:paused%=helpPaused%
ELSE
  helpPaused%=paused%:help%=TRUE:paused%=TRUE
ENDIF
ENDPROC

DEF FNaltitude
LOCAL height
height=y-16-FNground(x)
IF height<0 height=0
=INT(height)

DEF FNvertex(p%)
IF localMap% THEN =4*p%-2
=3*p%-2

DEF FNsite(p%)
=(tx(FNvertex(p%))+tx(FNvertex(p%)+1))/2

DEF FNwrap(gx)
=gx-1280*INT(gx/1280)

DEF FNgap(delta)
IF localMap% THEN =delta
=FNwrap(delta+640)-640

DEF FNeligible(p%)
IF localMap% THEN =(p%=targetpad%)
IF visited%=0 AND expedition% THEN =TRUE
IF deliveries%=0 THEN =TRUE
=ABS(FNgap(FNsite(p%)-lastlandx))>=mindistance

DEF FNnearest
LOCAL i%,distance,nearest%,smallest
IF localMap% THEN =targetpad%
smallest=1281
FOR i%=1 TO sites%
  distance=ABS(FNgap(FNsite(i%)-x))
  IF FNeligible(i%) AND distance<smallest THEN
    nearest%=i%:smallest=distance
  ENDIF
NEXT
=nearest%

DEF FNtargetX
IF NOT localMap% THEN =FNsite(FNnearest)
IF targetpad%=1 THEN =315
=912

DEF FNover(pad%)
LOCAL theta,centre,half
theta=angle*PI/180
centre=x-16*SIN(theta):half=10*COS(theta)
=(FNpad(centre-half)=pad% AND FNpad(centre+half)=pad%)

DEF FNlandingReady
=FNcontactSafe(-vy,vx,angle)

DEF FNcontactSafe(down,side,tilt)
=(ABS(tilt)<=10 AND ABS(side)<=22 AND down<50 AND down>=0)

DEF FNbrakeHeight
LOCAL net
REM Minimum clear height to brake to 40 down at constant tilt and full
REM thrust, over level ground, assuming enough fuel. Round upwards.
IF vy>= -40 THEN =0
net=72*COS(angle*PI/180)-24
=-INT(-(vy*vy-1600)/(2*net))

DEF FNground(gx)
LOCAL i%,f
IF NOT localMap% gx=FNwrap(gx)
IF gx<=0 THEN =ty(0)
IF gx>=1280 THEN =ty(waypoints%)
i%=0
WHILE gx>tx(i%+1)
  i%+=1
ENDWHILE
f=(gx-tx(i%))/(tx(i%+1)-tx(i%))
=ty(i%)+(ty(i%+1)-ty(i%))*f

DEF FNpad(gx)
LOCAL p%,a%
IF NOT localMap% gx=FNwrap(gx)
FOR p%=1 TO sites%
  a%=FNvertex(p%)
  IF gx>=tx(a%) AND gx<=tx(a%+1) THEN =p%
NEXT
=0

DEF FNreward(down,side,tilt)
LOCAL points%
REM Gentle landings earn more. These constants are our own game design.
points%=INT(5000-100*SQR(down*down+side*side)+0.5)
IF points%<0 points%=0
=points%

DEF FNnewSite(pad%)
IF localMap% THEN =FALSE
=(visited%=4 OR NOT seen%(pad%))

DEF FNfuelOffer(first%,down,side,tilt)
LOCAL units%
units%=30
IF NOT localMap% AND down<=20 AND ABS(side)<=10 AND ABS(tilt)<=5 units%+=10
IF first% AND expedition% units%+=20
=units%

DEF FNlegDistance(pad%)
IF lastlandx=-10000 OR pad%=0 THEN =-1
=ABS(FNgap(FNsite(pad%)-lastlandx))

DEF PROCtouchdown(pad%)
LOCAL reserve,first%
reserve=fuel
gross%=0:legDistance=FNlegDistance(pad%):legMinimum=mindistance
landpad%=pad%:award%=0:crash$=""
status%=3
REM Returning to the launch site is safe but cannot manufacture points/fuel.
IF FNeligible(pad%) THEN
  status%=1:deliveries%+=1
  award%=FNreward(vy,vx,angle)
  first%=FNnewSite(pad%)
  gross%=FNfuelOffer(first%,-vy,vx,angle)
  fuel+=gross%
  IF localMap% THEN
    lastlandx=x:targetpad%=3-pad%
  ELSE
    REM A first survey of each site earns extra points. After all four
    REM sites have been mapped, a new survey begins on the next stop.
    IF visited%=4 THEN visited%=0:seen%()=0,0,0,0,0
    IF first% THEN
      seen%(pad%)=TRUE:visited%+=1:award%+=500
    ENDIF
    lastlandx=FNsite(pad%)
    mindistance=230
    IF deliveries% MOD 3=2 mindistance=350
    IF deliveries% MOD 3=0 mindistance=500
  ENDIF
  IF fuel>100 fuel=100
  score%+=award%
  IF NOT practice% AND score%>best% best%=score%
ENDIF
PROCflightEntry(pad%,reserve)
angle=0:vx=0:vy=0:thrusttime=0:burning%=FALSE
y=FNground(x)+16
ENDPROC

DEF PROCphysics(dt)
LOCAL oldx,oldy,active,theta,fx1,fy1,fx2,fy2,travel,n%,i%,f,cx,cy,pad1%,pad2%,hit%
IF status%<>0 OR dt<=0 OR paused% ENDPROC
oldx=x:oldy=y
active=0
IF (continuous% OR thrusttime>0) AND fuel>0 THEN
  active=dt
  IF NOT continuous% AND active>thrusttime active=thrusttime
  IF active>fuel/10 active=fuel/10
ENDIF
thrusttime-=dt
IF thrusttime<0 thrusttime=0
fuel-=active*10
IF fuel<0.000001 fuel=0:continuous%=FALSE:driftBrake%=FALSE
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
    IF (localMap% AND (cx+fx1<0 OR cx+fx2>1280)) OR cy>940 THEN
      status%=2:hit%=TRUE
      crash$=FNtr$("Flight boundary crossed.","Fluggebiet verlassen.")
      x=cx:y=cy
    ELSE
      IF cy+fy1<=FNground(cx+fx1) OR cy+fy2<=FNground(cx+fx2) THEN
        x=cx:y=cy
        pad1%=FNpad(cx+fx1):pad2%=FNpad(cx+fx2)
        status%=2
        crash$=FNtr$("Both feet must reach one pad.","Beide Füße auf einem Platz landen.")
        IF pad1%<>0 AND pad1%=pad2% THEN
          crash$=FNtr$("Reduce descent below 50.","Sinktempo unter 50 bringen.")
          IF vy>0 crash$=FNtr$("Touch down while descending.","Im Sinkflug aufsetzen.")
          IF ABS(vx)>22 crash$=FNtr$("Limit sideways speed to 22.","Seitliches Tempo auf 22 begrenzen.")
          IF ABS(angle)>10 crash$=FNtr$("Level the hull within 10 degrees.","Neigung auf höchstens 10 Grad senken.")
        ENDIF
        IF pad1%<>0 AND pad1%=pad2% AND FNlandingReady THEN
          contactX=vx:contactY=vy:contactTilt=angle
          PROCtouchdown(pad1%)
        ENDIF
        hit%=TRUE
      ENDIF
    ENDIF
  ENDIF
NEXT
IF NOT localMap% x=FNwrap(x)
IF status%=2 THEN
  contactX=vx:contactY=vy:contactTilt=angle
  IF pad1%<>pad2% pad1%=0
  PROCflightEntry(pad1%,fuel)
  burning%=FALSE
ENDIF
IF driftBrake% AND ABS(vx)<=1.3 AND status%=0 PROCcutDrift
IF status%<>0 THEN
  continuous%=FALSE:driftBrake%=FALSE
  contactSpeed=SQR(contactX*contactX+contactY*contactY)
ENDIF
ENDPROC

DEF PROCinstruments
LOCAL safe$,target$,brake%,nearest%,gap
IF status%<>0 THEN
  PRINT TAB(0,27);FNtr$("SPEED ","TEMPO ");INT(contactSpeed*10+0.5)/10;"  DRIFT ";INT(contactX);FNtr$("  DOWN ","  AB ");INT(-contactY)
  COLOUR 2
  PRINT TAB(0,28);FNtr$("TILT ","WINKEL ");INT(contactTilt);FNtr$("  SCORE +","  PUNKTE +");award%;
  IF status%<>2 THEN
    IF ABS(contactY)<=20 AND ABS(contactX)<=10 AND ABS(contactTilt)<=5 THEN
      PRINT FNtr$("  SILK","  SANFT")
    ELSE
      IF contactSpeed<=35 THEN PRINT FNtr$("  STEADY","  RUHIG") ELSE PRINT FNtr$("  ROUGH","  HART")
    ENDIF
  ENDIF
  ENDPROC
ENDIF
PRINT TAB(0,27);FNtr$("ALT ","HÖHE ");FNaltitude;"  DRIFT ";INT(vx);FNtr$("  DOWN ","  AB ");INT(-vy)
COLOUR 2
IF FNlandingReady THEN safe$=FNtr$("READY","BEREIT") ELSE safe$=FNtr$("ADJUST","REGELN"):COLOUR 1
PRINT TAB(0,28);FNtr$("TILT ","WINKEL ");INT(angle);FNtr$("  LANDING ","  LANDUNG ");safe$;
COLOUR 2
nearest%=FNnearest
gap=FNgap(FNtargetX-x)
IF gap<0 THEN target$=FNtr$(" < PAD "," < ZIEL ") ELSE target$=FNtr$(" > PAD "," > ZIEL ")
IF FNover(nearest%) target$=FNtr$(" OVER PAD "," AM ZIEL ")
PRINT target$;nearest%
COLOUR 3
IF fuel=0 THEN PRINT TAB(0,29);FNtr$("NO FUEL - coast to a pad.","TANK LEER - zum Ziel gleiten."):ENDPROC
brake%=FNbrakeHeight
IF driftBrake% THEN PRINT TAB(0,29);FNtr$("Stopping drift. V cancels.","Drift bremsen. V bricht ab."):ENDPROC
IF continuous% THEN
  COLOUR 2:PRINT TAB(0,29);FNtr$("FULL BURN! B cuts thrust.","VOLLSCHUB! B zum Abschalten.")
ELSE
  IF brake%>0 AND FNaltitude<=brake%-0.6*vy THEN
    COLOUR 2:PRINT TAB(0,29);FNtr$("BRAKE NOW! B for full thrust.","JETZT BREMSEN! B für Vollschub.")
  ELSE
    IF fuel<20 THEN
      PRINT TAB(0,29);FNtr$("LOW FUEL - land to refuel.","TANK FAST LEER - zum Tanken landen.")
    ELSE
      IF NOT localMap% AND ABS(vx)>22 THEN
        PRINT TAB(0,29);FNtr$("V brakes drift to the white arrow","V bremst Drift bis zum weißen Pfeil")
      ELSE
        PRINT TAB(0,29);FNtr$("Side <=22  Down <50  Tilt <=10","Drift <=22  Ab <50  Winkel <=10")
      ENDIF
    ENDIF
  ENDIF
ENDIF
ENDPROC

DEF PROCdraw
LOCAL i%,theta,ax,ay,bx,by,cx,cy,dx,dy,left%,width%,height%,starx%,stary%
CLS
REM Deterministic stars keep the sky alive without changing game randomness.
GCOL 0,3
FOR i%=0 TO 35
  starx%=32+(i%*211 MOD 1216):stary%=410+(i%*97 MOD 510)
  PLOT 69,starx%,stary%
NEXT
REM Filled red land, black sky and a small yellow craft match observed motifs.
REM The terrain vertices, hull, physics and all screen text are newly authored.
GCOL 0,1
FOR i%=0 TO waypoints%-1
  MOVE tx(i%),0
  MOVE tx(i%),ty(i%)
  PLOT 85,tx(i%+1),0
  MOVE tx(i%),ty(i%)
  MOVE tx(i%+1),ty(i%+1)
  PLOT 85,tx(i%+1),0
NEXT
FOR i%=1 TO sites%
  left%=tx(FNvertex(i%)):height%=ty(FNvertex(i%))
  width%=tx(FNvertex(i%)+1)-left%
  GCOL 0,3
  IF FNeligible(i%) GCOL 0,2
  RECTANGLE FILL left%,height%-6,width%,6
  LINE left%,height%,left%,height%+30
  LINE left%+width%,height%,left%+width%,height%+30
  COLOUR 3
  IF FNeligible(i%) COLOUR 2
  REM Leave the approach clear once the pilot is over the pad.
  IF ABS(x-left%-width%/2)>70 OR y>height%+125 THEN
    PRINT TAB((left%+width%/2) DIV 32-1,(1024-height%) DIV 32-2);"0";i%;
    IF seen%(i%) PRINT "*"
  ENDIF
NEXT
IF NOT localMap% AND ABS(vx)>22 AND status%=0 AND fuel>0 THEN
  GCOL 0,3
  ax=FNstopX:ay=FNground(ax)+74
  MOVE ax-16,ay+18:DRAW ax,ay:DRAW ax+16,ay+18
  LINE ax,ay,ax,ay+46
ENDIF
theta=angle*PI/180
ax=x+18*SIN(theta):ay=y+18*COS(theta)
bx=x-12*COS(theta)-8*SIN(theta):by=y+12*SIN(theta)-8*COS(theta)
cx=x+12*COS(theta)-8*SIN(theta):cy=y-12*SIN(theta)-8*COS(theta)
GCOL 0,2
MOVE ax,ay:MOVE bx,by:PLOT 85,cx,cy
dx=x-10*COS(theta)-16*SIN(theta):dy=y+10*SIN(theta)-16*COS(theta)
LINE bx,by,dx,dy
LINE dx-5,dy,dx+5,dy
dx=x+10*COS(theta)-16*SIN(theta):dy=y-10*SIN(theta)-16*COS(theta)
LINE cx,cy,dx,dy
LINE dx-5,dy,dx+5,dy
IF burning% AND status%=0 AND NOT paused% THEN
  GCOL 0,3
  MOVE bx,by:DRAW x-33*SIN(theta),y-33*COS(theta):DRAW cx,cy
ENDIF
IF status%=2 THEN
  GCOL 0,2
  CIRCLE x,y,29
  LINE x-38,y-24,x+38,y+24
  LINE x-38,y+24,x+38,y-24
ENDIF
REM Telemetry is fixed-width; the flight remains visible above the footer.
GCOL 0,0
RECTANGLE FILL 0,0,1280,160
RECTANGLE FILL 0,944,1280,80
COLOUR 2
PRINT TAB(0,0);FNtr$("MARSLANDER  SCORE ","MARSLANDER  PUNKTE ");score%;FNtr$("  BEST ","  REKORD ");best%
COLOUR 3
PRINT TAB(0,1);FNtr$("DELIVERY ","AUFTRAG ");deliveries%+1;FNtr$("   FUEL ","   TANK ");INT(fuel);"%";TAB(24,1);FNtr$("L Log","L Log")
GCOL 0,3
RECTANGLE 928,966,320,18
GCOL 0,2
IF fuel<20 GCOL 0,1
IF fuel>0 RECTANGLE FILL 932,970,3.12*fuel,10
COLOUR 3
IF NOT localMap% THEN
  IF expedition% THEN PRINT TAB(0,2);FNtr$("TREK ","TOUR "); ELSE PRINT TAB(0,2);FNtr$("SURVEY ","KARTE ");
  PRINT STR$(course%);"  ";visited%;FNtr$("/4  MIN ","/4  MIN ");mindistance;FNtr$("  * MAPPED","  * ERFASST")
ELSE
  IF practice% THEN
    IF tutor% AND status%=0 THEN
      IF NOT continuous% THEN
        PRINT TAB(0,2);FNtr$("Coast. T: take control","Gleitflug. T: selbst fliegen")
      ELSE
        IF angle=0 THEN
          PRINT TAB(0,2);FNtr$("B: slow descent. T: take control","B: bremsen. T: selbst fliegen")
        ELSE
          IF angle*vx>0 THEN
            PRINT TAB(0,2);FNtr$("Tilt + B: gain speed. T: take over","Neigung + B: Tempo. T: selbst fliegen")
          ELSE
            PRINT TAB(0,2);FNtr$("Reverse + B: brake. T: take over","Gegenlenken + B. T: selbst fliegen")
          ENDIF
        ENDIF
      ENDIF
    ELSE
      IF tutor% AND deliveries%<3 THEN
        PRINT TAB(0,2);FNtr$("N: launch. T: take control","N: Start. T: selbst fliegen")
      ELSE
        PRINT TAB(0,2);FNtr$("Practice flight. R: scored run","Training. R: mit Wertung")
      ENDIF
    ENDIF
  ELSE
    PRINT TAB(0,2);FNtr$("T: watch a flight  S: map  E: trek","T: Flug ansehen  S: Karte  E: Tour")
  ENDIF
ENDIF
PROCinstruments
COLOUR 3
IF status%=1 THEN
  IF expedition% AND visited%=4 THEN
    IF course%=3 THEN
      PRINT TAB(0,29);FNtr$("All 12 mapped! L log  E new trek","Alle 12 erfasst! L Log  E neue Tour")
    ELSE
      PRINT TAB(0,29);FNtr$("N to map ","N zur Karte ");course%+1;FNtr$(". Keep fuel and score!",". Tank und Punkte bleiben!")
    ENDIF
  ELSE
    IF tutor% AND deliveries%<3 THEN
      PRINT TAB(0,29);FNtr$("Delivery +","Lieferung +");award%;FNtr$(". Next leg soon",". Gleich geht es weiter")
    ELSE
      PRINT TAB(0,29);FNtr$("Delivery +","Lieferung +");award%;FNtr$(". N: take off",". N zum Abheben")
    ENDIF
  ENDIF
ENDIF
IF status%=2 PRINT TAB(0,29);crash$
IF status%=3 PRINT TAB(0,29);FNtr$("Too close. No award. N: take off","Zu nah. Keine Punkte. N zum Abheben")
PRINT TAB(0,30);FNtr$("Z or Y/X tilt SPACE burn 0 level H help","Z/Y links X rechts Leer Schub 0 gerade")
PRINT TAB(0,31);FNtr$("B full on/off P pause R restart Q quit","B Vollschub P Pause H Hilfe R neu Q aus");
IF paused% AND NOT help% THEN
  GCOL 0,0:RECTANGLE FILL 256,520,768,96
  COLOUR 2:PRINT TAB(9,13);FNtr$("PAUSED - P resumes","PAUSE - P weiter")
ENDIF
IF help% PROChelpDraw
ENDPROC

DEF PROChelpDraw
GCOL 0,0:RECTANGLE FILL 64,220,1152,660
GCOL 0,2:RECTANGLE 64,220,1152,660
COLOUR 2
PRINT TAB(4,5);FNtr$("MARS COURIER / FLIGHT GUIDE","MARSKURIER / FLUGHILFE")
COLOUR 3
PRINT TAB(4,7);FNtr$("T flies 3 legs. T again to pilot.","T zeigt 3 Flüge. T: selber fliegen")
PRINT TAB(4,8);FNtr$("Z or Y left. X right. 0 levels.","Z/Y links. X rechts. 0 aufrecht.")
PRINT TAB(4,9);FNtr$("SPACE or W gives a short burn.","Leer oder W für kurzen Schub.")
PRINT TAB(4,10);FNtr$("B full thrust. B again cuts it.","B Vollschub an und aus.")
PRINT TAB(4,11);FNtr$("V brakes drift in survey mode.","V bremst Drift im Kartenmodus.")
PRINT TAB(4,12);FNtr$("Brake cue assumes level terrain.","Bremswarnung für ebenen Boden.")
PRINT TAB(4,13);FNtr$("Watch DOWN. Stop burning near 0.","Bei AB nahe 0 Schub beenden.")
PRINT TAB(4,14);FNtr$("Two feet on the yellow pad:","Beide Füße aufs gelbe Ziel.")
PRINT TAB(4,16);FNtr$("drift <=22, down <50, tilt <=10.","Drift <=22, ab <50, Winkel <=10.")
PRINT TAB(4,17);FNtr$("N launches. Earn 30 fuel per stop.","N startet. Je Ziel 30 Treibstoff.")
PRINT TAB(4,18);FNtr$("S maps. E trek. Edges wrap.","S Karten. E Tour. Rand umlaufend.")
PRINT TAB(4,19);FNtr$("Yellow sites meet the MIN range.","Gelb: Abstand reicht aus (MIN).")
PRINT TAB(4,20);FNtr$("New site +500. Soft stop +10 fuel","Neu +500. Sanft +10 Treibstoff")
PRINT TAB(4,21);FNtr$("at 20 down, 10 drift, 5 tilt max.","bis 20 ab, 10 Drift, 5 Neigung.")
PRINT TAB(4,22);FNtr$("E: 12 sites. +20 fuel per new site","E: 12 Ziele. Je neuem Ziel +20.")
PRINT TAB(4,23);FNtr$("M landing lab. L flight log.","M Landelabor. L Flugbuch.")
PRINT TAB(4,24);FNtr$("H returns. P pauses. Q quits.","H zurück. P Pause. Q Ende.")
ENDPROC

REM A what-if planner uses the current route and fuel but never changes
REM a flight. It assumes both feet reach the middle of the selected pad.
DEF PROCmissionLab
LOCAL key$,pad%,down%,side%,tilt%,tank%
pad%=FNnearest:down%=20:side%=0:tilt%=0:tank%=INT(fuel)
REPEAT
  PROCmissionPage(pad%,down%,side%,tilt%,tank%)
  key$=GET$
  IF key$>="a" AND key$<="z" key$=CHR$(ASC(key$)-32)
  IF INSTR("1234",key$)>0 AND VAL(key$)<=sites% pad%=VAL(key$)
  CASE key$ OF
    WHEN CHR$(138):IF down%<60 down%+=5
    WHEN CHR$(139):IF down%>0 down%-=5
    WHEN CHR$(136):IF side%> -24 side%-=2
    WHEN CHR$(137):IF side%<24 side%+=2
    WHEN "Z":IF tilt%> -15 tilt%-=5
    WHEN "X":IF tilt%<15 tilt%+=5
    WHEN "F":tank%-=10:IF tank%<0 tank%=100
    WHEN "G":tank%+=10:IF tank%>100 tank%=0
    WHEN "R":pad%=FNnearest:down%=20:side%=0:tilt%=0:tank%=INT(fuel)
    WHEN "Q":quit%=TRUE
  ENDCASE
UNTIL key$="M" OR key$=" " OR quit%
ENDPROC

DEF PROCmissionPage(pad%,down%,side%,tilt%,tank%)
LOCAL p%,d,first%,offer%,gain%,points%,extra%,row%
CLS:COLOUR 2
PRINT TAB(1,0);FNtr$("LANDING LAB     Flight suspended","LANDELABOR     Flug angehalten")
COLOUR 3
PRINT TAB(1,2);FNtr$("Assume both feet on the chosen pad.","Beide Füße auf dem gewählten Ziel.")
IF localMap% THEN
  PRINT TAB(1,4);FNtr$("Deliver to the marked pad.","Liefere am markierten Ziel.")
ELSE
  PRINT TAB(1,4);FNtr$("Minimum distance ","Mindestabstand ");STR$(mindistance)
ENDIF
COLOUR 2
PRINT TAB(1,5);FNtr$("Pad  Range    Credit    Map bonus","Ziel Abstand  Punkte    Kartenbonus")
FOR p%=1 TO sites%
  row%=5+p%:COLOUR 3
  IF p%=pad% THEN COLOUR 2:PRINT TAB(0,row%);">"
  PRINT TAB(2,row%);STR$(p%)
  d=FNlegDistance(p%)
  IF d>=0 AND NOT localMap% THEN PRINT TAB(6,row%);STR$(d) ELSE PRINT TAB(6,row%);"-"
  IF FNeligible(p%) THEN
    PRINT TAB(15,row%);FNtr$("Yes","Ja")
    IF FNnewSite(p%) PRINT TAB(25,row%);"+500"
  ELSE
    PRINT TAB(15,row%);FNtr$("No","Nein")
  ENDIF
NEXT
COLOUR 3
PRINT TAB(1,11);FNtr$("Down ","Ab ");STR$(down%);"  Drift ";STR$(side%);FNtr$("  Tilt ","  Neigung ");STR$(tilt%)
PRINT TAB(1,13);FNtr$("Fuel at contact ","Tank bei Kontakt ");STR$(tank%)
COLOUR 2
IF NOT FNcontactSafe(down%,side%,tilt%) THEN
  COLOUR 1:PRINT TAB(1,15);FNtr$("Crash! Check all three limits.","Absturz! Prüfe alle drei Grenzen.")
  PRINT TAB(1,17);FNtr$("Down <50  Drift +/-22  Tilt +/-10","Ab <50  Drift +/-22  Neigung +/-10")
ELSE
  IF NOT FNeligible(pad%) THEN
    PRINT TAB(1,15);FNtr$("Safe. No delivery or fuel here.","Sicher. Kein Auftrag, kein Tanken.")
  ELSE
    first%=FNnewSite(pad%)
    offer%=FNfuelOffer(first%,down%,side%,tilt%)
    gain%=offer%:IF tank%+gain%>100 gain%=100-tank%
    points%=FNreward(down%,side%,tilt%):extra%=0
    IF first% extra%=500
    PRINT TAB(1,15);FNtr$("Points ","Punkte ");STR$(points%);" + ";STR$(extra%);" = ";STR$(points%+extra%)
    PRINT TAB(1,17);FNtr$("Fuel offered ","Angebot ");STR$(offer%);FNtr$("   Kept ","   Getankt ");STR$(gain%)
    PRINT TAB(1,18);FNtr$("Overflow ","Verfallen ");STR$(offer%-gain%);FNtr$("   Tank ","   Tank ");STR$(tank%+gain%);"/100"
    IF NOT localMap% PRINT TAB(1,20);FNtr$("Soft +10 at 20 / 10 / 5 or below.","Sanft +10 bis 20 / 10 / 5.")
    IF expedition% PRINT TAB(1,21);FNtr$("New sites add 20 fuel on this trek.","Neue Ziele bringen 20 extra.")
  ENDIF
ENDIF
COLOUR 3
PRINT TAB(1,23);"1-";STR$(sites%);FNtr$(" pad    Up/Down change descent"," Ziel    Auf/Ab für Sinktempo")
PRINT TAB(1,24);FNtr$("Left/Right drift    Z/X tilt","Links/Rechts Drift    Z/X Neigung")
PRINT TAB(1,25);FNtr$("F/G fuel   R reset   No score change","F/G Tank   R neu   Punkte unverändert")
COLOUR 2
PRINT TAB(1,28);FNtr$("M or Space back              Q quit","M oder Leer zurück           Q Ende")
ENDPROC

REM A modal reader suspends the simulation. Returning restores the exact
REM prior pause/help state and excludes reading time from the accumulator.
DEF PROCreview
LOCAL key$,at%,oldest%
at%=historyCount%:oldest%=historyCount%-12+1
IF oldest%<1 oldest%=1
REPEAT
  PROCreviewDraw(at%)
  key$=GET$
  IF key$=CHR$(136) AND at%>oldest% at%-=1
  IF key$=CHR$(137) AND at%<historyCount% at%+=1
  IF key$="q" OR key$="Q" quit%=TRUE
UNTIL key$="l" OR key$="L" OR key$=" " OR quit%
ENDPROC

REM Capture contact before the landing code zeroes velocity and tilt.
DEF PROCflightEntry(site%,reserve)
LOCAL k%
k%=historyCount% MOD 12:historyCount%+=1
flightRun%(k%)=historyRun%:flightSite%(k%)=site%:flightCourse%(k%)=course%
flightStatus%(k%)=status%:flightPractice%(k%)=practice%
flightDown(k%)=-vy:flightDrift(k%)=vx:flightTilt(k%)=angle
flightFuel(k%)=reserve:flightGain(k%)=fuel-reserve
IF status%=2 THEN gross%=0:legDistance=-1:legMinimum=0
flightGross%(k%)=gross%:flightRange(k%)=legDistance:flightMin(k%)=legMinimum
flightAward%(k%)=award%:flightTotal%(k%)=score%:flightReason$(k%)=crash$
ENDPROC

DEF PROCflightCheck(row%,label$,value,limit$,good%)
COLOUR 3
PRINT TAB(1,row%);label$;TAB(10,row%);INT(value*100+0.5)/100;TAB(21,row%);limit$
IF good% THEN COLOUR 2:PRINT TAB(34,row%);"OK" ELSE COLOUR 1:PRINT TAB(34,row%);"!"
ENDPROC

DEF PROCreviewDraw(at%)
LOCAL k%,base%,down,drift,tilt
CLS
COLOUR 2:PRINT TAB(1,1);FNtr$("MARS / FLIGHT LOG","MARS / FLUGBUCH");TAB(24,1);at%;"/";historyCount%
COLOUR 3
IF at%=0 THEN
  PRINT TAB(1,7);FNtr$("No flights recorded yet.","Noch keine Einträge.")
  PRINT TAB(1,10);FNtr$("Try T to watch three landings.","T zeigt dir drei Landungen.")
  PRINT TAB(1,12);FNtr$("Then compare their speed and reward.","Vergleiche dann Tempo und Punkte.")
ELSE
  k%=(at%-1) MOD 12
  down=flightDown(k%):drift=flightDrift(k%):tilt=flightTilt(k%)
  PRINT TAB(1,3);FNtr$("Run ","Flug ");flightRun%(k%);TAB(13,3);
  IF flightPractice%(k%) THEN
    PRINT FNtr$("Practice","Übung")
  ELSE
    IF flightCourse%(k%)=0 THEN PRINT FNtr$("Courier","Kurier") ELSE PRINT FNtr$("Survey ","Karte ");flightCourse%(k%)
  ENDIF
  COLOUR 2
  IF flightSite%(k%)>0 PRINT TAB(28,3);FNtr$("Pad ","Platz ");flightSite%(k%)
  CASE flightStatus%(k%) OF
    WHEN 1:PRINT TAB(1,5);FNtr$("Delivered","Geliefert")
    WHEN 2:PRINT TAB(1,5);flightReason$(k%)
    WHEN 3:PRINT TAB(1,5);FNtr$("Safe, but outside the delivery goal.","Sicher, aber nicht am Lieferziel.")
  ENDCASE
  COLOUR 3:PRINT TAB(1,8);FNtr$("Contact","Kontakt");TAB(10,8);FNtr$("Reading","Messwert");TAB(21,8);FNtr$("Limits","Grenzen")
  PROCflightCheck(10,FNtr$("Down","Sinken"),down,FNtr$("0 to <50","0 bis <50"),down>=0 AND down<50)
  PROCflightCheck(12,FNtr$("Drift","Drift"),drift,"-22 .. 22",ABS(drift)<=22)
  PROCflightCheck(14,FNtr$("Tilt","Neigung"),tilt,"-10 .. 10",ABS(tilt)<=10)
  COLOUR 3
  PRINT TAB(1,17);FNtr$("Fuel ","Tank ");INT(flightFuel(k%)*10+0.5)/10;" + ";INT(flightGain(k%)*10+0.5)/10
  PRINT TAB(1,18);FNtr$("Offered ","Angebot ");STR$(flightGross%(k%));FNtr$("   Overflow ","   Verfallen ");STR$(INT((flightGross%(k%)-flightGain(k%))*10+0.5)/10)
  IF flightCourse%(k%)>0 AND flightRange(k%)>=0 PRINT TAB(1,23);FNtr$("Distance ","Abstand ");STR$(flightRange(k%));"   Min ";STR$(flightMin(k%))
  PRINT TAB(1,19);FNtr$("Points +","Punkte +");flightAward%(k%);TAB(21,19);FNtr$("Total ","Gesamt ");flightTotal%(k%)
  COLOUR 2
  IF flightStatus%(k%)=1 THEN
    base%=FNreward(down,drift,tilt)
    PRINT TAB(1,21);FNtr$("Speed points ","Tempowert ");base%;FNtr$("   Map +","   Karte +");flightAward%(k%)-base%
    PRINT TAB(1,24);FNtr$("Less speed earns more points.","Weniger Tempo bringt mehr Punkte.")
  ELSE
    IF flightStatus%(k%)=3 THEN
      PRINT TAB(1,24);FNtr$("Aim for a yellow pad next time.","Versuche es mit einem gelben Ziel.")
    ELSE
      PRINT TAB(1,24);FNtr$("Check every ! and both feet.","Prüfe jedes ! und beide Füße.")
    ENDIF
  ENDIF
ENDIF
COLOUR 3:PRINT TAB(1,27);FNtr$("Left older   Right newer   Last 12","Links älter  Rechts neuer   Letzte 12")
COLOUR 2:PRINT TAB(1,29);FNtr$("L or Space back             Q quit","L oder Leer zurück          Q Ende")
ENDPROC

REM Set lang% at the top to 0 for English or 1 for Deutsch.
DEF FNtr$(en$,de$)
IF lang%=1 THEN =de$
=en$
