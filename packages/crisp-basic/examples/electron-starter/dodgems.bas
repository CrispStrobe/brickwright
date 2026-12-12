REM SPDX-License-Identifier: BSD-3-Clause
REM Original new work: Circuit Courier, road strategy and driving school.
lang%=0
PROCmain
END

DEF PROCmain
LOCAL key$,last%,now%,oldpause%,oldspeed%
MODE 1
OFF
COLOUR 0,12,16,30
COLOUR 1,50,175,95
COLOUR 2,245,80,80
COLOUR 3,240,240,225
PROCsetup
PROCnew
paused%=TRUE
PROCdraw
last%=TIME
REPEAT
  key$=INKEY$(1)
  IF key$<>"" THEN
    oldpause%=paused%:oldspeed%=speed%
    PROCcontrol(key$)
    IF oldpause%<>paused% OR oldspeed%<>speed% OR key$="r" OR key$="R" last%=TIME
    PROCdraw
  ENDIF
  now%=TIME
  IF NOT lost% AND NOT paused% AND now%-last%>=FNperiod THEN
    PROCstep
    PROCdraw
    IF pickup% SOUND 1,-9,140,1
    IF lost% SOUND 1,-12,32,8
    last%=now%
  ENDIF
UNTIL quit%
ON
COLOUR 3
CLS
PRINT FNtr$("Courier parked. Thanks for driving.","Kurier geparkt. Danke für die Fahrt!")
ENDPROC

DEF PROCsetup
DIM trail%(16,3),impact%(3),closest%(3),redSteps%(3)
DIM pathCell%(16,3),turnHere%(16)
DIM dot%(18,12),dx%(3),dy%(3),avenue%(3),street%(3)
DIM drive%(9,10),check%(7,3),parcelX%(139),parcelY%(139)
DIM asphalt%(20,14),hops%(20,14),routeX%(246),routeY%(246)
dx%()=1,0,-1,0
dy%()=0,1,0,-1
quit%=FALSE:speed%=5:best%=0
rings%=FALSE:otherBest%=0:opponent%=0:help%=FALSE
ENDPROC

DEF PROCnew
compare%=FALSE:testing%=0:rehearse%=0
score%=0:practice%=(opponent%<>0)
level%=1
lost%=FALSE
pickup%=FALSE:paused%=FALSE
PROCdistrict
ENDPROC

DEF PROCdistrict
LOCAL x%,y%
remaining%=0
history%=0:bookmark%=0:parcels%=0:asphalt%()=0
REM Alternate the block sizes while preserving all 112 road cells.
avenue%()=0,6,12,18:street%()=0,4,8,12
IF level% MOD 3=2 avenue%()=0,4,14,18:street%()=0,5,8,12
IF level% MOD 3=0 avenue%()=0,7,11,18:street%()=0,3,9,12
FOR y%=0 TO 12
  FOR x%=0 TO 18
    dot%(x%,y%)=0
    IF FNroad(x%,y%) THEN
      dot%(x%,y%)=1:asphalt%(x%+1,y%+1)=TRUE
      remaining%+=1
    ENDIF
  NEXT
NEXT
px%=0:py%=0:pd%=0:want%=0
ex%=18:ey%=12:ed%=2
REM Start the ring pursuer one cell into its westward run. From the
REM corner a shortest-route opening can block all three second exits.
IF rings% ex%=17
lane%=0:shift%=0:crossing%=0:destination%=0:leaving%=FALSE
dot%(0,0)=0
remaining%-=1
tick%=0
ENDPROC

DEF FNroad(x%,y%)
IF x%<0 OR x%>18 OR y%<0 OR y%>12 THEN =FALSE
IF rings% THEN
  IF (x%=9 AND ABS(y%-6)>=2) OR (y%=6 AND ABS(x%-9)>=5) THEN =TRUE
  IF FNedge(x%,y%,0) OR FNedge(x%,y%,2) OR FNedge(x%,y%,4) THEN =TRUE
  =FALSE
ENDIF
=FNavenue(x%) OR FNstreet(y%)

DEF FNedge(x%,y%,inset%)
IF x%<inset% OR x%>18-inset% OR y%<inset% OR y%>12-inset% THEN =FALSE
=(x%=inset% OR x%=18-inset% OR y%=inset% OR y%=12-inset%)

DEF FNavenue(x%)
=(x%=0 OR x%=avenue%(1) OR x%=avenue%(2) OR x%=18)

DEF FNstreet(y%)
=(y%=0 OR y%=street%(1) OR y%=street%(2) OR y%=12)

DEF FNperiod
LOCAL p%
p%=30-speed%*2-level%
IF p%<7 p%=7
=p%

DEF PROCsetSpeed(value%)
speed%=value%
IF speed%<1 speed%=1
IF speed%>9 speed%=9
ENDPROC

DEF PROCcontrol(key$)
LOCAL saved%
IF LEN(key$)=0 ENDPROC
IF key$="q" OR key$="Q" THEN quit%=TRUE:ENDPROC
IF compare% THEN PROClabKey(key$):ENDPROC
IF NOT help% AND NOT lost% AND (key$="l" OR key$="L") THEN
  compare%=TRUE:paused%=TRUE:trainBoard%=0:shown%=FNstyle:frame%=16
  IF shown%=0 shown%=1
  ENDPROC
ENDIF
IF key$="h" OR key$="H" OR key$="?" THEN
  help%=NOT help%:paused%=TRUE
  ENDPROC
ENDIF
IF help% ENDPROC
IF key$="u" OR key$="U" THEN PROCretry:ENDPROC
IF key$="n" OR key$="N" THEN PROCdriveTo(FALSE):ENDPROC
IF key$="j" OR key$="J" THEN PROCdriveTo(TRUE):ENDPROC
IF (paused% OR lost%) AND (key$="V" OR key$="v") THEN
  opponent%=(opponent%+1) MOD 4
  PROCnew:paused%=TRUE
  ENDPROC
ENDIF
IF (paused% OR lost%) AND (key$="T" OR key$="t") THEN
  rings%=NOT rings%
  saved%=best%:best%=otherBest%:otherBest%=saved%
  PROCnew:paused%=TRUE
ENDIF
IF key$="r" OR key$="R" PROCnew
IF key$="p" OR key$="P" OR key$=" " paused%=NOT paused%
IF key$>="1" AND key$<="9" PROCsetSpeed(VAL(key$))
IF key$="+" OR key$="=" PROCsetSpeed(speed%+1)
IF key$="-" PROCsetSpeed(speed%-1)
IF key$="b" OR key$="B" PROCsetSpeed(5)
PROCturn(key$)
ENDPROC

DEF PROCturn(key$)
LOCAL code%
IF LEN(key$)=0 ENDPROC
code%=ASC(key$)
IF rings% THEN
  IF key$="i" OR key$="I" OR key$="x" OR key$="X" OR code%=137 shift%=1
  IF key$="o" OR key$="O" OR key$="z" OR key$="Z" OR code%=136 shift%=-1
  IF key$="k" OR key$="K" OR code%=138 shift%=0
  ENDPROC
ENDIF
IF key$="K" OR key$="k" want%=pd%
IF key$="d" OR key$="D" OR key$="x" OR key$="X" OR code%=137 want%=0
IF key$="w" OR key$="W" OR key$=":" OR code%=139 want%=1
IF key$="a" OR key$="A" OR key$="z" OR key$="Z" OR code%=136 want%=2
IF key$="s" OR key$="S" OR key$="/" OR code%=138 want%=3
ENDPROC

DEF FNsteer
LOCAL left%,right%
IF speed%>=7 AND tick%>0 AND FNavenue(px%) AND FNstreet(py%) THEN
  REM A fast approach requires a turn. Honour a legal queued turn first.
  left%=(pd%+1) MOD 4:right%=(pd%+3) MOD 4
  IF want%=right% AND FNroad(px%+dx%(right%),py%+dy%(right%)) THEN =right%
  IF FNroad(px%+dx%(left%),py%+dy%(left%)) THEN =left%
  =right%
ENDIF
IF FNroad(px%+dx%(want%),py%+dy%(want%)) THEN =want%
=pd%

REM The car follows each ring anticlockwise. At a bridge the speed
REM selects the number of lanes to cross. Each bridge cell is a real step.
DEF FNalong(x%,y%,lane%)
LOCAL margin%
margin%=lane%*2
IF y%=margin% AND x%<18-margin% THEN =0
IF x%=18-margin% AND y%<12-margin% THEN =1
IF y%=12-margin% AND x%>margin% THEN =2
=3

DEF FNnextLane
LOCAL target%
IF crossing%>0 THEN =destination%
target%=lane%+shift%
IF speed%<=4 target%+=shift%
IF target%<0 target%=0
IF target%>2 target%=2
=target%

DEF PROCfollowRing
IF crossing%=0 THEN
  pd%=FNalong(px%,py%,lane%)
  IF NOT leaving% AND (px%=9 OR py%=6) THEN
    destination%=FNnextLane
    crossing%=2*ABS(destination%-lane%)
    IF crossing%>0 pd%=(pd%+4+shift%) MOD 4
    shift%=0
  ENDIF
ENDIF
leaving%=FALSE
px%+=dx%(pd%):py%+=dy%(pd%)
IF crossing%>0 THEN
  crossing%-=1
  IF crossing%=0 lane%=destination%:leaving%=TRUE
ENDIF
IF crossing%=0 pd%=FNalong(px%,py%,lane%)
ENDPROC

REM Slots 8 and 9 predict the route and traffic. The other eight record
REM choices, not time, so U still helps after a long straight or a crash.
DEF PROCsaveCar(slot%)
drive%(slot%,0)=px%:drive%(slot%,1)=py%:drive%(slot%,2)=pd%
drive%(slot%,3)=want%:drive%(slot%,4)=lane%:drive%(slot%,5)=shift%
drive%(slot%,6)=crossing%:drive%(slot%,7)=destination%:drive%(slot%,8)=leaving%
drive%(slot%,9)=tick%:drive%(slot%,10)=speed%
ENDPROC

DEF PROCloadCar(slot%)
px%=drive%(slot%,0):py%=drive%(slot%,1):pd%=drive%(slot%,2)
want%=drive%(slot%,3):lane%=drive%(slot%,4):shift%=drive%(slot%,5)
crossing%=drive%(slot%,6):destination%=drive%(slot%,7):leaving%=drive%(slot%,8)
tick%=drive%(slot%,9):speed%=drive%(slot%,10)
ENDPROC

DEF FNdecision
IF rings% THEN =(crossing%=0 AND NOT leaving% AND (px%=9 OR py%=6))
=FNavenue(px%) AND FNstreet(py%)

DEF PROCremember
LOCAL last%
last%=(bookmark%+7) MOD 8
IF history%>0 AND drive%(last%,0)=px% AND drive%(last%,1)=py% ENDPROC
PROCsaveCar(bookmark%)
check%(bookmark%,0)=ex%:check%(bookmark%,1)=ey%
check%(bookmark%,2)=ed%:check%(bookmark%,3)=parcels%
bookmark%=(bookmark%+1) MOD 8
IF history%<8 history%+=1
ENDPROC

DEF PROCretry
IF history%=0 ENDPROC
history%-=1:bookmark%=(bookmark%+7) MOD 8
PROCloadCar(bookmark%)
ex%=check%(bookmark%,0):ey%=check%(bookmark%,1):ed%=check%(bookmark%,2)
WHILE parcels%>check%(bookmark%,3)
  parcels%-=1
  dot%(parcelX%(parcels%),parcelY%(parcels%))=1
  score%-=1:remaining%+=1
ENDWHILE
lost%=FALSE:paused%=TRUE:pickup%=FALSE:practice%=TRUE
ENDPROC

REM Advance the actual simulation, stopping before choosing an exit.
REM The longest segment is a double crossing then 15 outer-ring steps.
DEF PROCdriveTo(junction%)
LOCAL ox%,oy%,board%,steps%
IF lost% ENDPROC
board%=level%:steps%=0:paused%=FALSE
REPEAT
  ox%=px%:oy%=py%:PROCstep:steps%+=1
UNTIL NOT junction% OR lost% OR level%<>board% OR FNdecision OR (px%=ox% AND py%=oy%) OR steps%>=19
paused%=TRUE
ENDPROC

REM Shared by real steps, steering cues and the intercepting rival.
DEF PROCadvance
LOCAL nx%,ny%
IF rings% THEN
  PROCfollowRing
ELSE
  pd%=FNsteer
  IF speed%>=7 AND tick%>0 AND FNavenue(px%) AND FNstreet(py%) want%=pd%
  nx%=px%+dx%(pd%):ny%=py%+dy%(pd%)
  IF FNroad(nx%,ny%) THEN
    px%=nx%:py%=ny%
  ENDIF
ENDIF
tick%+=1
ENDPROC

REM One set of traffic rules for actual play and the pause forecast.
DEF PROCtraffic
LOCAL oldpx%,oldpy%,oldex%,oldey%,moveenemy%
oldpx%=px%:oldpy%=py%:oldex%=ex%:oldey%=ey%
IF (opponent%<>1 OR testing%) AND px%=ex% AND py%=ey% THEN
  lost%=TRUE
  ENDPROC
ENDIF
PROCadvance
moveenemy%=(tick% MOD 2=0)
IF level%>=4 moveenemy%=(tick% MOD 3<>1)
IF level%>=8 moveenemy%=TRUE
IF opponent%<>1 OR testing% THEN
  IF moveenemy% PROCrival
  IF px%=ex% AND py%=ey% lost%=TRUE
  IF px%=oldex% AND py%=oldey% AND ex%=oldpx% AND ey%=oldpy% lost%=TRUE
ENDIF
ENDPROC

DEF PROCforecast
LOCAL rx%,ry%,rd%
PROCsaveCar(9)
rx%=ex%:ry%=ey%:rd%=ed%
PROCtraffic
hazard%=lost%:lost%=FALSE
redX%=ex%:redY%=ey%:ex%=rx%:ey%=ry%:ed%=rd%
PROCloadCar(9)
ENDPROC

DEF PROCstep
IF lost% OR paused% ENDPROC
pickup%=FALSE
IF tick%=0 OR FNdecision PROCremember
PROCtraffic
IF lost% ENDPROC
IF dot%(px%,py%) THEN
  parcelX%(parcels%)=px%:parcelY%(parcels%)=py%:parcels%+=1
  dot%(px%,py%)=0
  remaining%-=1
  score%+=1
  pickup%=TRUE
ENDIF
IF remaining%=0 THEN
  score%+=1
  level%+=1
  PROCdistrict
ENDIF
IF NOT practice% AND score%>best% best%=score%
ENDPROC

DEF FNstyle
IF testing%>0 THEN =testing%
IF rehearse%>0 THEN =rehearse%
IF opponent%=1 THEN =0
IF opponent%>1 THEN =opponent%
IF level%>=4 THEN =3
IF level%>=2 THEN =2
=1

REM Route search on actual roads. A one-cell border makes all four
REM neighbours safe to read. Keep the rival's starting cell closed so
REM the route cannot double straight back through its own entrance.
DEF PROCdistances(tx%,ty%)
LOCAL head%,tail%,x%,y%,d%,nx%,ny%
hops%()=999
head%=0:tail%=1
routeX%(0)=tx%:routeY%(0)=ty%:hops%(tx%+1,ty%+1)=0
WHILE head%<tail%
  x%=routeX%(head%):y%=routeY%(head%):head%+=1
  FOR d%=0 TO 3
    nx%=x%+dx%(d%):ny%=y%+dy%(d%)
    IF asphalt%(nx%+1,ny%+1) AND hops%(nx%+1,ny%+1)=999 AND (nx%<>ex% OR ny%<>ey%) THEN
      hops%(nx%+1,ny%+1)=1+hops%(x%+1,y%+1)
      routeX%(tail%)=nx%:routeY%(tail%)=ny%:tail%+=1
    ENDIF
  NEXT
ENDWHILE
ENDPROC

DEF PROCtarget(style%)
LOCAL i%
aimX%=px%:aimY%=py%
IF style%=3 AND ABS(ex%-px%)+ABS(ey%-py%)>2 THEN
  REM Predict only what has already been queued. The driver can feint.
  PROCsaveCar(8)
  FOR i%=1 TO 6:PROCadvance:NEXT
  IF px%<>ex% OR py%<>ey% aimX%=px%:aimY%=py%
  PROCloadCar(8)
ENDIF
PROCdistances(aimX%,aimY%)
ENDPROC

DEF PROCrival
LOCAL offset%,d%,nx%,ny%,value%,lowest%,chosen%,options%,style%
style%=FNstyle
IF style%=0 ENDPROC
options%=0:chosen%=-1
FOR d%=0 TO 3
  IF asphalt%(ex%+1+dx%(d%),ey%+1+dy%(d%)) AND d%<>(ed%+2) MOD 4 THEN
    options%+=1:chosen%=d%
  ENDIF
NEXT
IF options%>1 THEN
  IF style%>=2 PROCtarget(style%)
  lowest%=10000
  FOR offset%=0 TO 3
    d%=(offset%+tick%) MOD 4
    nx%=ex%+dx%(d%):ny%=ey%+dy%(d%)
    IF asphalt%(nx%+1,ny%+1) AND d%<>(ed%+2) MOD 4 THEN
      value%=ABS(px%-nx%)+ABS(py%-ny%)
      IF style%>=2 value%=hops%(nx%+1,ny%+1)
      IF value%<lowest% THEN
        lowest%=value%:chosen%=d%
      ENDIF
    ENDIF
  NEXT
ENDIF
IF chosen%<0 chosen%=(ed%+2) MOD 4
nx%=ex%+dx%(chosen%):ny%=ey%+dy%(chosen%)
IF FNroad(nx%,ny%) THEN
  ex%=nx%:ey%=ny%:ed%=chosen%
ENDIF
ENDPROC

DEF PROCstreets
LOCAL x%,y%,gx%,gy%,i%,w%,h%
FOR i%=0 TO 3
  RECTANGLE 188+avenue%(i%)*48,168,40,616
  RECTANGLE 188,168+street%(i%)*48,904,40
NEXT
FOR y%=0 TO 2
  FOR x%=0 TO 2
    gx%=248+avenue%(x%)*48:gy%=228+street%(y%)*48
    w%=(avenue%(x%+1)-avenue%(x%))*48-80
    h%=(street%(y%+1)-street%(y%))*48-80
    RECTANGLE gx%,gy%,w%,h%
    LINE gx%,gy%,gx%+w%,gy%+h%
  NEXT
NEXT
ENDPROC

DEF PROCrings
LOCAL i%,x%,y%,w%,h%,side%,d%,tx%,ty%,nx%,ny%
FOR i%=0 TO 2
  x%=208+i%*96:y%=188+i%*96:w%=864-i%*192:h%=576-i%*192
  RECTANGLE x%-19,y%-19,w%+38,h%+38
  RECTANGLE x%+19,y%+19,w%-38,h%-38
NEXT
REM Join the lanes at four bridges. Erase the dividers at each crossing.
FOR side%=0 TO 3
  tx%=640+dx%(side%)*432:ty%=476+dy%(side%)*288
  FOR i%=0 TO 1
    nx%=tx%-dx%(side%)*96:ny%=ty%-dy%(side%)*96
    GCOL 0,0
    IF side% MOD 2=0 THEN
      RECTANGLE FILL (nx%+tx%) DIV 2-40,ty%-18,80,36
    ELSE
      RECTANGLE FILL tx%-18,(ny%+ty%) DIV 2-40,36,80
    ENDIF
    GCOL 0,1
    FOR d%=-1 TO 1 STEP 2
      x%=18*dy%(side%)*d%:y%=18*dx%(side%)*d%
      LINE tx%+x%-20*dx%(side%),ty%+y%-20*dy%(side%),nx%+x%+20*dx%(side%),ny%+y%+20*dy%(side%)
    NEXT
    tx%=nx%:ty%=ny%
  NEXT
NEXT
REM A white beacon previews the arrival cell at the upcoming bridge.
tx%=px%:ty%=py%
IF crossing%=0 THEN
  IF leaving% tx%+=dx%(pd%):ty%+=dy%(pd%)
  WHILE tx%<>9 AND ty%<>6
    d%=FNalong(tx%,ty%,lane%)
    tx%+=dx%(d%):ty%+=dy%(d%)
  ENDWHILE
ENDIF
d%=FNnextLane*2
IF tx%=9 THEN
  IF ty%<6 THEN ty%=d% ELSE ty%=12-d%
ELSE
  IF tx%<9 THEN tx%=d% ELSE tx%=18-d%
ENDIF
GCOL 0,3
CIRCLE 208+tx%*48,188+ty%*48,15
ENDPROC

REM Mark available street exits and the exact turn the car will take.
REM Simulate up to the next crossing so pending U-turns also preview
REM correctly. The cues must never change timing, score or steering.
DEF PROCsigns
LOCAL x%,y%,d%,exit%,fast%,ox%,oy%
PROCsaveCar(8)
WHILE NOT FNdecision
  PROCadvance
ENDWHILE
x%=208+px%*48:y%=188+py%*48
exit%=FNsteer:fast%=(speed%>=7 AND tick%>0)
blocked%=NOT FNroad(px%+dx%(exit%),py%+dy%(exit%))
FOR d%=0 TO 3
  IF FNroad(px%+dx%(d%),py%+dy%(d%)) AND (NOT fast% OR d% MOD 2<>pd% MOD 2) THEN
    GCOL 0,1
    IF d%=exit% OR blocked% GCOL 0,3
    ox%=x%+dx%(d%)*34:oy%=y%+dy%(d%)*34
    LINE ox%,oy%,ox%-dx%(d%)*10+dy%(d%)*9,oy%-dy%(d%)*10+dx%(d%)*9
    LINE ox%,oy%,ox%-dx%(d%)*10-dy%(d%)*9,oy%-dy%(d%)*10-dx%(d%)*9
    IF d%=exit% LINE ox%,oy%,ox%-dx%(d%)*14,oy%-dy%(d%)*14
  ENDIF
NEXT
IF blocked% THEN
  GCOL 0,2
  LINE x%+dx%(exit%)*25+dy%(exit%)*14,y%+dy%(exit%)*25+dx%(exit%)*14,x%+dx%(exit%)*25-dy%(exit%)*14,y%+dy%(exit%)*25-dx%(exit%)*14
ENDIF
PROCloadCar(8)
ENDPROC

REM Compare three drivers on identical roads, using the actual traffic rules.
REM No collections, points or checkpoints during a trial. Slot 9 is also
REM used by the one-step preview, which is never called inside a trial.
DEF PROCcompare
LOCAL which%,i%,rx%,ry%,rd%,wasLost%,gap%,moves%,hereX%,hereY%
rx%=ex%:ry%=ey%:rd%=ed%:wasLost%=lost%
PROCsaveCar(9)
split%=0
FOR which%=1 TO 3
  testing%=which%:closest%(which%)=99:moves%=0
  impact%(which%)=0
  FOR i%=0 TO 16
    hereX%=ex%:hereY%=ey%
    IF i%<>0 AND NOT lost% PROCtraffic
    IF hereX%<>ex% OR hereY%<>ey% moves%+=1
    IF lost% AND impact%(which%)=0 impact%(which%)=i%
    gap%=ABS(px%-ex%)+ABS(py%-ey%)
    IF lost% gap%=0
    IF gap%<closest%(which%) closest%(which%)=gap%
    pathCell%(i%,which%)=ex%+19*ey%
    IF which%=shown% THEN
      turnHere%(i%)=(NOT lost% AND FNdecision)
      IF i%>0 THEN
        IF px%=trail%(i%-1,0) AND py%=trail%(i%-1,1) turnHere%(i%)=FALSE
      ENDIF
      trail%(i%,0)=px%:trail%(i%,1)=py%
      trail%(i%,2)=ex%:trail%(i%,3)=ey%
    ENDIF
  NEXT
  redSteps%(which%)=moves%
  ex%=rx%:ey%=ry%:ed%=rd%:lost%=wasLost%
  PROCloadCar(9)
NEXT
testing%=0
REM The first distinct red position is independent of the selected driver.
FOR i%=1 TO 16
  IF pathCell%(i%,1)<>pathCell%(i%,2) OR pathCell%(i%,1)<>pathCell%(i%,3) THEN
    split%=i%
    ENDPROC
  ENDIF
NEXT
ENDPROC

DEF PROCnextTurn
LOCAL i%,candidate%
FOR i%=1 TO 17
  candidate%=(frame%+i%) MOD 17
  IF turnHere%(candidate%) THEN
    frame%=candidate%
    ENDPROC
  ENDIF
NEXT
ENDPROC

REM Practise with the displayed rival. Use live steps to preserve dots,
REM history and board transitions. A new district ends this rehearsal.
DEF PROCrehearse
LOCAL count%,board%,goal%
PROCcompare
goal%=frame%
IF impact%(shown%)>0 AND goal%>=impact%(shown%) goal%=impact%(shown%)-1
compare%=FALSE:practice%=TRUE:rehearse%=shown%
opponent%=shown%
IF opponent%=1 opponent%=0
board%=level%:count%=0:paused%=FALSE
WHILE count%<goal% AND level%=board% AND NOT lost%
  PROCstep
  count%+=1
ENDWHILE
paused%=TRUE
ENDPROC

DEF PROClabKey(key$)
IF key$="l" OR key$="L" OR key$=" " OR key$=CHR$(9) THEN
  compare%=FALSE
  ENDPROC
ENDIF
IF key$="e" OR key$="E" THEN PROCrehearse:ENDPROC
IF key$="v" OR key$="V" shown%=shown% MOD 3+1
IF key$="0" frame%=0
IF key$="r" OR key$="R" frame%=16
IF frame%>0 AND (key$="b" OR key$="B") frame%-=1
IF frame%<16 AND (key$="n" OR key$="N") frame%+=1
IF key$="j" OR key$="J" THEN PROCcompare:PROCnextTurn:ENDPROC
IF key$="f" OR key$="F" THEN
  PROCcompare
  IF split%>0 frame%=split%
  ENDPROC
ENDIF
IF key$>="1" AND key$<="9" trainBoard%=VAL(key$)
IF key$=CHR$(13) AND trainBoard%>0 THEN
  opponent%=0
  PROCnew
  level%=trainBoard%:PROCdistrict
  practice%=TRUE:paused%=TRUE
  ENDPROC
ENDIF
IF key$="+" OR key$="=" PROCsetSpeed(speed%+1)
IF key$="-" PROCsetSpeed(speed%-1)
PROCturn(key$)
ENDPROC

DEF PROClabDraw
LOCAL i%,d%,x%,y%,name$,choice$,space%,hit%,cell%
PROCcompare
CLS
COLOUR 1
PRINT TAB(1,0);FNtr$("TRAFFIC LAB    16 steps    V swap","VERKEHRSLABOR  16 Schritte  V Wechsel")
COLOUR 3
IF rings% THEN
  choice$="I / O / K"
  PRINT TAB(1,1);choice$;"    ";lane%+1;" -> ";FNnextLane+1;
ELSE
  choice$=MID$(FNtr$("RIGHT UP    LEFT  DOWN  ","RECHTSOBEN  LINKS UNTEN "),want%*6+1,6)
  PRINT TAB(1,1);"WASD / K    ";choice$;
ENDIF
PRINT TAB(23,1);FNtr$("+/- speed ","+/- Tempo ");speed%
space%=ABS(trail%(frame%,0)-trail%(frame%,2))+ABS(trail%(frame%,1)-trail%(frame%,3))
hit%=(impact%(shown%)>0 AND frame%>=impact%(shown%))
IF hit% space%=0
PRINT TAB(1,2);FNtr$("Step ","Zug ");STR$(frame%);"/16";TAB(13,2);FNtr$("Gap ","Abst. ");STR$(space%);
IF hit% THEN
  COLOUR 2
  PRINT TAB(23,2);FNtr$("Crash at ","Unfall bei ");STR$(impact%(shown%))
ELSE
  IF turnHere%(frame%) THEN PRINT TAB(23,2);FNtr$("Turn here","Wahlpunkt")
ENDIF
REM The solid cars show the selected instant. Hollow boxes mark
REM alternative rivals where they have taken a different route.
GCOL 0,1
FOR y%=0 TO 12
  FOR x%=0 TO 18
    IF asphalt%(x%+1,y%+1) THEN
      IF asphalt%(x%+2,y%+1) LINE 235+45*x%,418+40*y%,280+45*x%,418+40*y%
      IF asphalt%(x%+1,y%+2) LINE 235+45*x%,418+40*y%,235+45*x%,458+40*y%
    ENDIF
  NEXT
NEXT
GCOL 0,2
FOR i%=1 TO 3
  cell%=pathCell%(frame%,i%)
  IF cell%<>pathCell%(frame%,shown%) THEN
    RECTANGLE 223+(cell% MOD 19)*45,406+(cell% DIV 19)*40,24,24
  ENDIF
NEXT
FOR d%=0 TO 2 STEP 2
  GCOL 0,3-d% DIV 2
  FOR i%=0 TO frame%
    x%=235+trail%(i%,d%)*45:y%=418+trail%(i%,d%+1)*40
    IF i%=0 THEN
      CIRCLE x%,y%,14
    ELSE
      DRAW x%,y%
      CIRCLE FILL x%,y%,5
    ENDIF
    MOVE x%,y%
  NEXT
  RECTANGLE FILL x%-9,y%-9,18,18
NEXT
COLOUR 1
PRINT TAB(1,20);FNtr$("RIVAL       MOVES    GAP    CRASH","GEGNER      ZÜGE     ABST.  UNFALL")
FOR i%=1 TO 3
  COLOUR 3
  IF i%=shown% THEN COLOUR 2:PRINT TAB(0,20+i%);">";
  CASE i% OF
    WHEN 1:name$=FNtr$("TAIL","FOLGEN")
    WHEN 2:name$=FNtr$("CHASE","JAGD")
    WHEN 3:name$=FNtr$("INTERCEPT","ABFANGEN")
  ENDCASE
  PRINT TAB(1,20+i%);name$;TAB(13,20+i%);redSteps%(i%);TAB(22,20+i%);closest%(i%);TAB(29,20+i%);
  IF impact%(i%) THEN PRINT STR$(impact%(i%)) ELSE PRINT "-"
NEXT
COLOUR 3
PRINT TAB(1,24);FNtr$("16 steps with minimum gap","16 Züge mit kleinstem Abstand")
PRINT TAB(1,25);FNtr$("B/N back/next     0 start    R end","B/N zurück/vor    0 Start    R Ende")
PRINT TAB(1,26);FNtr$("J next turn","J nächste Wahl");
IF split%>0 THEN
  PRINT TAB(17,26);FNtr$("F first split ","F Trennung bei ");STR$(split%)
ELSE
  PRINT TAB(17,26);FNtr$("No split","Keine Trennung")
ENDIF
PRINT TAB(1,27);FNtr$("Boxes mark other rivals","Kästchen zeigen andere Gegner")
COLOUR 1
IF trainBoard%=0 THEN
  PRINT TAB(1,28);FNtr$("1-9 pick a fresh practice board","1-9 neue Trainingsrunde wählen")
ELSE
  PRINT TAB(1,28);FNtr$("Enter starts practice on board ","Enter startet Training in Runde ");trainBoard%
ENDIF
COLOUR 3
PRINT TAB(1,29);FNtr$("E practise to here, stop before crash","E üben bis hier, vor Unfall stoppen")
PRINT TAB(1,30);FNtr$("L back to pause             Q quit","L zurück zur Pause          Q Ende")
ENDPROC

DEF PROCschool
CLS
COLOUR 1
PRINT TAB(2,1);FNtr$("CIRCUIT COURIER    /    DRIVE SCHOOL","KURIER AUF TOUR    /    FAHRSCHULE")
COLOUR 3
PRINT TAB(2,3);FNtr$("White car = you. Avoid the red car.","Du fährst in Weiß. Meide Rot.")
PRINT TAB(2,4);FNtr$("Collect each dot once. Clear all","Sammle alle Punkte, dann gibt es")
PRINT TAB(2,5);FNtr$("for +1 and a faster board.","+1 und die nächste, schnellere Runde.")
COLOUR 1
PRINT TAB(2,7);FNtr$("TRY IT     N step   J next junction","TEST    N Schritt   J bis zur Wahl")
COLOUR 3
IF rings% THEN
  PRINT TAB(2,9);FNtr$("At a bridge, I goes in and O goes","An der Brücke geht es mit I rein")
  PRINT TAB(2,10);FNtr$("out. K cancels before you cross.","und mit O raus. K hebt den Plan auf.")
  PRINT TAB(2,11);FNtr$("At the first bridge, try I then 4.","Erste Brücke: Drücke I, dann 4.")
  PRINT TAB(2,12);FNtr$("Watch the white circle. Now try 5.","Wo ist der weiße Kreis? Und bei 5?")
  PRINT TAB(2,13);FNtr$("N locks the crossing. You can plan","N legt die Spur fest. Plane auf")
  PRINT TAB(2,14);FNtr$("another shift while on the bridge.","der Brücke den nächsten Wechsel.")
ELSE
  PRINT TAB(2,9);FNtr$("Queue WASD or arrows. K goes back","WASD oder Pfeile zum Lenken.")
  PRINT TAB(2,10);FNtr$("to straight. White shows your exit.","K geradeaus. Weiß zeigt dein Ziel.")
  PRINT TAB(2,11);FNtr$("A red bar means choose a turn.","Roter Strich? Wähle eine Richtung.")
  PRINT TAB(2,12);FNtr$("Try J then 7 at the first crossing.","Drücke J und dann 7 am ersten Halt.")
  PRINT TAB(2,13);FNtr$("Which way will you turn? Now brake","Wohin geht es? Bremse mit B und")
  PRINT TAB(2,14);FNtr$("with B and watch the arrow change.","achte auf den weißen Pfeil.")
ENDIF
COLOUR 1
PRINT TAB(2,16);FNtr$("CAMPAIGN   Watch the red car","TURNIER   Achte auf Rot")
COLOUR 3
PRINT TAB(2,18);FNtr$("1 closes the gap. 2 finds a route.","1 folgt dir. 2 sucht kurze Wege.")
PRINT TAB(2,19);FNtr$("4 predicts six steps. Try a feint!","4 denkt 6 Züge voraus. Täusche an!")
PRINT TAB(2,20);FNtr$("8 moves every step you take.","8 zieht bei jedem Schritt mit.")
COLOUR 1
PRINT TAB(2,22);FNtr$("PRACTICE   No new records","TRAINING   Keine neuen Rekorde")
COLOUR 3
PRINT TAB(2,24);FNtr$("U rewinds up to eight junctions,","U bis zu acht Kreuzungen zurück,")
PRINT TAB(2,25);FNtr$("even after a crash. V starts fresh:","auch nach dem Unfall. V wechselt:")
PRINT TAB(2,26);FNtr$("solo, chase, intercept, campaign.","Solo, Jagd, Abfangen, Turnier.")
PRINT TAB(2,27);FNtr$("T other course. L compare rivals.","T Strecke. L Gegner vergleichen.")
COLOUR 1
PRINT TAB(2,29);FNtr$("H back to pause     Q quit","H zurück zur Pause     Q Ende")
ENDPROC

DEF PROCdraw
LOCAL x%,y%,i%,dir$,rival$
IF compare% THEN PROClabDraw:ENDPROC
IF help% THEN PROCschool:ENDPROC
CLS
GCOL 0,1
IF rings% THEN PROCrings ELSE PROCstreets
GCOL 0,3
FOR y%=0 TO 12
  FOR x%=0 TO 18
    IF dot%(x%,y%) CIRCLE FILL 208+x%*48,188+y%*48,4
  NEXT
NEXT
IF NOT rings% AND NOT lost% PROCsigns
IF paused% AND NOT lost% AND opponent%<>1 THEN
  PROCforecast
  GCOL 0,2
  IF ex%<>redX% OR ey%<>redY% RECTANGLE 194+redX%*48,174+redY%*48,28,28
ENDIF
PROCcar(px%,py%,pd%,3)
IF opponent%<>1 PROCcar(ex%,ey%,ed%,2)
REM A small gauge makes speed changes visible without obscuring the road.
FOR i%=1 TO 9
  GCOL 0,1
  IF i%>speed% THEN
    RECTANGLE 1144,228+i%*40,48,20
  ELSE
    RECTANGLE FILL 1144,228+i%*40,48,20
  ENDIF
NEXT
COLOUR 1
PRINT TAB(1,0);FNtr$("CIRCUIT COURIER  L lab  H help  Q quit","KURIER AUF TOUR  L Labor H Hilfe Q aus")
COLOUR 3
PRINT TAB(1,1);FNtr$("SCORE ","PUNKTE ");score%;FNtr$("  BEST ","  REKORD ");best%;FNtr$("  BOARD ","  RUNDE ");level%
CASE FNstyle OF
  WHEN 0:rival$="SOLO"
  WHEN 1:rival$=FNtr$("TAIL","FOLGEN")
  WHEN 2:rival$=FNtr$("CHASE","JAGD")
  WHEN 3:rival$=FNtr$("INTERCEPT","ABFANGEN")
ENDCASE
IF practice% THEN PRINT TAB(1,2);FNtr$("Practice ","Training ") ELSE PRINT TAB(1,2);FNtr$("Campaign ","Turnier  ")
IF opponent%<>1 COLOUR 2
PRINT TAB(10,2);rival$;
COLOUR 3
PRINT TAB(21,2);FNtr$("Steps ","Schritte ");tick%
IF rings% THEN
  PRINT TAB(2,4);FNtr$("DOTS ","REST ");remaining%;FNtr$("  SPEED ","  TEMPO ");speed%;"  RING ";lane%+1;" -> ";FNnextLane+1
  COLOUR 1
  IF crossing%>0 THEN
    PRINT TAB(2,5);FNtr$("Locked ","Fest ");crossing%;FNtr$("  Next ","  Dann ");
    IF shift%=0 PRINT FNtr$("KEEP","BLEIBEN")
    IF shift%=1 PRINT FNtr$("IN","REIN")
    IF shift%=-1 PRINT FNtr$("OUT","RAUS")
  ELSE
    IF speed%<=4 THEN PRINT TAB(2,5);FNtr$("Cross 2 lanes if possible. 5 for 1.","Bis zu 2 Spuren. Mit 5 nur eine.") ELSE PRINT TAB(2,5);FNtr$("Auto turns. Speed 1-4 spans 2 lanes.","Lenkt selbst. Tempo 1-4 bis 2 Spuren.")
  ENDIF
ELSE
  dir$=MID$(FNtr$("RIGHT UP    LEFT  DOWN  ","RECHTSOBEN  LINKS UNTEN "),want%*6+1,6)
  PRINT TAB(2,4);FNtr$("DOTS ","REST ");remaining%;FNtr$("  SPEED ","  TEMPO ");speed%;FNtr$("/9  QUEUE ","/9  ZIEL ");dir$
  IF blocked% AND NOT lost% THEN
    COLOUR 2:PRINT TAB(2,5);FNtr$("Road ends! Pick a white arrow.","Stopp! Wähle einen weißen Pfeil.")
  ELSE
    IF speed%>=7 THEN
      COLOUR 2:PRINT TAB(2,5);FNtr$("FAST! Must turn. B brake to 5.","ACHTUNG! Abbiegen! B bremst auf 5.")
    ELSE
      COLOUR 1:PRINT TAB(2,5);FNtr$("At 7-9 you must turn. B brakes.","Bei 7-9 immer abbiegen. B bremst.")
    ENDIF
  ENDIF
ENDIF
COLOUR 3
IF rings% THEN
  PRINT TAB(1,27);FNtr$("Next bridge: I in  O out  K keep","Brücke: I rein  O raus  K bleiben")
ELSE
  PRINT TAB(1,27);FNtr$("WASD/arrows or ZX:/ queue a turn","WASD/Pfeile oder ZX:/ zum Abbiegen")
ENDIF
PRINT TAB(1,28);FNtr$("1-9 / +/- speed  N step  J junction","1-9 / +/- Tempo  N Schritt  J weiter")
IF paused% OR lost% THEN
  IF rings% THEN PRINT TAB(1,29);FNtr$("T new game on streets","T neu auf der Straße") ELSE PRINT TAB(1,29);FNtr$("T new game on three rings","T neu auf drei Ringen")
  PRINT TAB(30,29);FNtr$("V rival","V Gegner")
ELSE
  IF rings% THEN PRINT TAB(1,29);FNtr$("White circle marks your destination","Der weiße Kreis zeigt dein Ziel.") ELSE PRINT TAB(1,29);FNtr$("White arrow = exit  K cancel turn","Weißer Pfeil = Ziel  K geradeaus")
ENDIF
PRINT TAB(1,30);FNtr$("U rewind (","U zurück (");history%;FNtr$(")  R restart  H help",")  R neu  H Hilfe")
IF paused% AND NOT lost% AND opponent%<>1 THEN
  COLOUR 2
  IF hazard% THEN
    PRINT TAB(1,3);FNtr$("Crash next step! Turn or rewind.","Gleich kracht es! Lenke oder U.")
  ELSE
    IF ex%=redX% AND ey%=redY% THEN PRINT TAB(1,3);FNtr$("Next step: red waits","Nächster Zug: Rot wartet") ELSE PRINT TAB(1,3);FNtr$("Next step: red moves to square","Nächster Zug: Rot zum Quadrat")
  ENDIF
  COLOUR 3
ENDIF
IF lost% THEN
  COLOUR 2
  PRINT TAB(1,6);FNtr$("BUMP! U retry junction or R restart","KRACH! U zurück zur Wahl oder R neu")
ELSE
  IF paused% THEN
    PRINT TAB(1,6);FNtr$("PAUSED    P or SPACE to drive","PAUSE    P oder Leer zum Fahren")
  ELSE
    PRINT TAB(1,6);FNtr$("P/SPACE pause   1 per dot + 1/board","P/Leer Pause   1 je Punkt + 1/Runde")
  ENDIF
ENDIF
ENDPROC

DEF PROCcar(x%,y%,direction%,ink%)
LOCAL gx%,gy%
gx%=208+x%*48:gy%=188+y%*48
GCOL 0,ink%
IF direction% MOD 2=0 THEN
  RECTANGLE FILL gx%-21,gy%-13,42,26
  GCOL 0,0
  RECTANGLE FILL gx%+dx%(direction%)*8-3,gy%-10,6,20
ELSE
  RECTANGLE FILL gx%-13,gy%-21,26,42
  GCOL 0,0
  RECTANGLE FILL gx%-10,gy%+dy%(direction%)*8-3,20,6
ENDIF
ENDPROC

REM Set lang% at the top to 0 for English or 1 for Deutsch.
DEF FNtr$(en$,de$)
IF lang%=1 THEN =de$
=en$
