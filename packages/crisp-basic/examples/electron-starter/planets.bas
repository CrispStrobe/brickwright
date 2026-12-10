REM SPDX-License-Identifier: BSD-3-Clause
REM Original new work: watch a moon transit and run a model orbit lab.
lang%=0
PROCmain
END

DEF PROCmain
LOCAL key$,last%,now%,elapsed,redraw%
MODE 9
COLOUR 0,8,14,30
COLOUR 1,82,215,246
COLOUR 2,255,196,76
COLOUR 3,229,237,255
COLOUR 4,102,127,177
COLOUR 5,180,153,250
COLOUR 6,96,242,173
COLOUR 7,255,126,133
COLOUR 8,41,52,90
COLOUR 128:COLOUR 3
OFF
PROCplanetsInit
PROCplanetsHeading
last%=TIME:redraw%=TRUE
REPEAT
  IF redraw% AND NOT planetHelp% THEN
    PROCplanetsUpdate(planetTick%)
    PROCplanetsDraw
  ENDIF
  key$=FNplanetsUpper$(INKEY$(5))
  now%=TIME
  elapsed=1.0*now%-last%:last%=now%
  IF elapsed<0 elapsed+=4294967296
  IF key$="" PROCplanetsAdvance(elapsed)
  PROCplanetsControl(key$)
  IF key$="V" OR key$="H" THEN
    IF planetHelp% THEN PROCplanetsHelp ELSE PROCplanetsHeading
  ENDIF
  redraw%=(key$<>"" OR NOT planetPaused%)
UNTIL key$="Q"
ON
ENDPROC

DEF PROCplanetsInit
LOCAL i%
DIM planetRadius(4),planetAngle(4),planetSpeed(4),planetX(4),planetY(4),planetDepth(4),planetSize%(4),planetOrder%(4)
DIM planetPeriod%(4),planetOffset%(4),planetE%(4),planetRange(4),planetVelocity(4)
planetHelp%=FALSE:planetTarget%=1:planetSlant%=3
planetView%=1:planetTick%=0:planetPaused%=FALSE:planetSpeedScale%=1
planetTilt%=15:planetGuide%=TRUE
planetRadius(0)=0
planetSize%(0)=44
planetX(0)=640
planetY(0)=492
planetDepth(0)=0
FOR i%=1 TO 4
  REM Four independent test bodies around one fixed star. T^2 scales as a^3.
  planetPeriod%(i%)=4800 DIV (5-i%)
  planetRadius(i%)=440*(planetPeriod%(i%)/4800)^(2/3)
  planetOffset%(i%)=i%*planetPeriod%(i%) DIV 4
  planetSpeed(i%)=2*PI/planetPeriod%(i%)
  planetAngle(i%)=planetOffset%(i%)*planetSpeed(i%)
  planetE%(i%)=0:planetSize%(i%)=12+i%*5
NEXT
ENDPROC

DEF PROCplanetsControl(key$)
LOCAL code%
IF LEN(key$)<>1 ENDPROC
key$=FNplanetsUpper$(key$):code%=ASC(key$)
IF key$="H" planetHelp%=NOT planetHelp%:ENDPROC
IF key$="V" planetView%=1-planetView%:ENDPROC
IF planetHelp% ENDPROC
IF code%=136 planetTick%=(planetTick%+4750) MOD 4800:planetPaused%=TRUE
IF code%=137 planetTick%=(planetTick%+50) MOD 4800:planetPaused%=TRUE
IF planetView%=1 THEN
  IF code%=138 AND planetTilt%>0 planetTilt%-=5
  IF code%=139 AND planetTilt%<40 planetTilt%+=5
  IF key$="1" planetTick%=0:planetPaused%=TRUE
  IF key$="2" planetTick%=600:planetPaused%=TRUE
  IF key$="J" PROCmoonContact
ELSE
  IF code%>=49 AND code%<=52 planetTarget%=code%-48
  IF code%=138 AND planetSlant%>0 planetSlant%-=1
  IF code%=139 AND planetSlant%<4 planetSlant%+=1
  IF key$="E" planetE%(planetTarget%)=(planetE%(planetTarget%)+1) MOD 6
  IF key$="A" PROCorbitStop(0)
  IF key$="F" PROCorbitStop(1)
ENDIF
IF key$="G" planetGuide%=NOT planetGuide%
IF key$="P" OR key$=" " planetPaused%=NOT planetPaused%
IF key$="R" planetTick%=0
IF key$="+" OR key$="=" planetSpeedScale%+=1
IF key$="-" planetSpeedScale%-=1
IF planetSpeedScale%<1 planetSpeedScale%=1
IF planetSpeedScale%>4 planetSpeedScale%=4
ENDPROC

DEF PROCplanetsAdvance(elapsed)
IF elapsed<=0 OR planetPaused% OR planetHelp% ENDPROC
planetTick%=(planetTick%+elapsed*planetSpeedScale%) MOD 4800
ENDPROC

DEF PROCorbitPoint(radius,angle)
orbitX=640+radius*COS(angle)
orbitY=492+0.30*radius*SIN(angle)
orbitDepth=-radius*SIN(angle)
ENDPROC

DEF PROCorbitStop(far%)
LOCAL period%,stop%
period%=planetPeriod%(planetTarget%)
stop%=(period%+far%*period% DIV 2-planetOffset%(planetTarget%)) MOD period%
planetTick%=planetTick%-planetTick% MOD period%+stop%
planetPaused%=TRUE
ENDPROC

REM Project an ellipse in its orbital plane. The star is at the focus.
DEF PROCellipsePoint(body%,u)
LOCAL e,a,z
e=planetE%(body%)/10:a=planetRadius(body%)
PROCorbitPoint(a,u-PI/2)
orbitX=640+(orbitX-640)*SQR(1-e*e)
z=orbitDepth-a*e
orbitY=492-z*planetSlant%/10
orbitDepth=z*SQR(1-(planetSlant%/10)^2)
ENDPROC

REM Equal steps in time are equal steps in mean anomaly.
REM Solve Kepler's equation by Newton iteration for 0 <= e <= 0.5.
DEF PROCorbitAt(body%,tick%)
LOCAL e,u,mean,j%,factor
e=planetE%(body%)/10
mean=planetAngle(body%)+(tick% MOD planetPeriod%(body%))*planetSpeed(body%)
u=mean
IF e>0 THEN
  FOR j%=1 TO 5
    u-=(u-e*SIN(u)-mean)/(1-e*COS(u))
  NEXT
ENDIF
factor=1-e*COS(u)
orbitRange=planetRadius(body%)*factor
orbitVelocity=100*planetRadius(body%)*planetSpeed(body%)*SQR((2-factor)/factor)
PROCellipsePoint(body%,u)
ENDPROC

DEF PROCplanetsUpdate(tick%)
LOCAL i%
FOR i%=1 TO 4
  PROCorbitAt(i%,tick%)
  planetX(i%)=orbitX:planetY(i%)=orbitY:planetDepth(i%)=orbitDepth
  planetRange(i%)=orbitRange:planetVelocity(i%)=orbitVelocity
NEXT
PROCplanetOrder
PROCmoonUpdate(tick%)
ENDPROC

REM Find the next change of contact class at hundredth-second resolution.
REM The disc centres are 220 + 72 units apart at first/last overlap.
DEF FNmoonContact(tick%)
LOCAL c,d2
c=COS((tick% MOD 1200)*PI/600)*COS(planetTilt%*PI/180)
d2=344*344*(1-c*c)
IF d2>=292*292 =0
IF d2<=148*148 =2
=1

DEF PROCmoonContact
LOCAL current%
current%=FNmoonContact(planetTick%)
REPEAT
  planetTick%=(planetTick%+1) MOD 4800
UNTIL FNmoonContact(planetTick%)<>current%
planetPaused%=TRUE
ENDPROC

REM Area of the common lens as a fraction of the smaller disc.
DEF FNmoonOverlap(d)
LOCAL a,b,area
IF d<=148 =1
IF d>=292 =0
a=(d*d+72*72-220*220)/(2*d*72)
b=(d*d+220*220-72*72)/(2*d*220)
area=72*72*ACS(a)+220*220*ACS(b)-d*72*SQR(1-a*a)
=area/(PI*72*72)

DEF PROCmoonUpdate(tick%)
LOCAL phase,distance
phase=(tick% MOD 1200)*PI/600
planetSin=SIN(planetTilt%*PI/180):planetCos=COS(planetTilt%*PI/180)
REM Orthographic projection. A tilted circular orbit looks like an ellipse.
moonX=640+344*SIN(phase)
moonY=492-344*planetSin*COS(phase)
moonDepth=344*planetCos*COS(phase)
distance=SQR((moonX-640)^2+(moonY-492)^2)
moonGap=INT(distance*10+0.5)/10
moonOverlap%=INT(100*FNmoonOverlap(distance)+0.5)
moonPercent$=STR$(moonOverlap%)
IF moonOverlap%=100 AND distance>148 moonPercent$=">99"
IF moonOverlap%=0 AND distance<292 moonPercent$="<1"
moonHidden%=(moonDepth<0 AND distance+72<=220)
moonLabel$=FNtr$("Far side","Hinten")
IF moonDepth>=0 moonLabel$=FNtr$("Near side","Vorn")
IF distance<292 THEN
  IF moonDepth>=0 THEN moonLabel$=FNtr$("In front","Davor") ELSE moonLabel$=FNtr$("Partly hidden","Teils verdeckt")
ENDIF
IF moonHidden% moonLabel$=FNtr$("Hidden behind","Ganz verdeckt")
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
COLOUR 1
PRINT TAB(0,0);"PLANETS"
COLOUR 3
IF planetView%=0 THEN
  PRINT TAB(10,0);FNtr$("ORBIT VIEW","UMLAUFBAHNEN")
  PRINT TAB(0,2);FNtr$("1-4 select   E stretch    Up/down tilt","1-4 Wahl   E strecken   Auf/ab neigen")
  PRINT TAB(0,3);FNtr$("A closest    F farthest   G time dots","A nah    F fern    G Zeitmarken")
ELSE
  PRINT TAB(10,0);FNtr$("MOON","MOND")
  PRINT TAB(0,2);FNtr$("1 near pass    2 far pass    G path","1 vorn vorbei  2 hinten vorbei  G Bahn")
  PRINT TAB(0,3);FNtr$("Up/down tilt    J next contact","Auf/ab neigen   J nächster Kontakt")
ENDIF
PRINT TAB(0,29);FNtr$("Left/right step  P pause/run  +/- speed","Links/rechts Schritt  P Pause +/- Tempo")
PRINT TAB(0,30);FNtr$("V view   R zero time   H help   Q quit","V Sicht   R Zeit null  H Hilfe  Q Ende")
ENDPROC

DEF PROCplanetsHelp
CLS
COLOUR 1
IF planetView%=0 THEN
  PRINT TAB(0,0);FNtr$("PLANETS / ORBIT LAB","PLANETEN / BAHNLABOR")
  COLOUR 3
  PRINT TAB(0,3);FNtr$("Each dot marks an eighth of a lap.","Punkte teilen die Umlaufzeit in Achtel.")
  PRINT TAB(0,5);FNtr$("Tilt can make equal gaps look uneven.","Neigen verzerrt die Abstände.")
  PRINT TAB(0,7);FNtr$("1-4 picks a planet. E stretches its","1-4 wählt den Planeten. E streckt die")
  PRINT TAB(0,8);FNtr$("orbit from a circle to an ellipse.","Kreisbahn zu einer Ellipse.")
  PRINT TAB(0,10);FNtr$("The star stays at one focus.","Der Stern bleibt im Brennpunkt.")
  COLOUR 6
  PRINT TAB(0,13);FNtr$("Try planet 4. Set e to 0.5.","Wähle Planet 4. Stelle e auf 0.5.")
  PRINT TAB(0,15);FNtr$("A jumps to its closest approach.","A springt zum nächsten Punkt.")
  PRINT TAB(0,17);FNtr$("F jumps to its most distant point.","F springt zum fernsten Punkt.")
  PRINT TAB(0,19);FNtr$("Can you find a threefold change?","Welcher Wert verdreifacht sich?")
  COLOUR 3
  PRINT TAB(0,22);FNtr$("Tilt changes the view, not the orbit.","Neigen ändert nur den Blickwinkel.")
  PRINT TAB(0,24);FNtr$("Distances use model units. Only the","Abstände in Modellmaßen. Nur der")
  PRINT TAB(0,25);FNtr$("star attracts the planets in this lab.","Stern zieht hier die Planeten an.")
ELSE
  PRINT TAB(0,0);FNtr$("PLANETS / HIDE THE MOON","PLANETEN / VERSTECK DEN MOND")
  COLOUR 3
  PRINT TAB(0,3);FNtr$("The planet has radius 220. The moon","Der Planet hat Radius 220, der Mond")
  PRINT TAB(0,4);FNtr$("has radius 72. Gap measures how far","72. Der Abstand bezieht sich auf die")
  PRINT TAB(0,5);FNtr$("apart their centres look on screen.","Mittelpunkte im Bild.")
  PRINT TAB(0,8);FNtr$("Below 292 the two discs overlap.","Unter 292 überlappen sich die Kreise.")
  PRINT TAB(0,10);FNtr$("At 148 or less one fits in the other.","Bis 148 liegt einer ganz im anderen.")
  PRINT TAB(0,12);FNtr$("Only the rear moon can disappear.","Nur hinten kann der Mond verschwinden.")
  COLOUR 6
  PRINT TAB(0,15);FNtr$("Try 2. Tilt up until a sliver shows.","Drücke 2. Neige bis zur ersten Sichel.")
  PRINT TAB(0,17);FNtr$("What is the smallest tilt that works?","Welcher Winkel reicht dafür aus?")
  PRINT TAB(0,19);FNtr$("Now try 1 at the same tilt.","Probiere nun 1 beim selben Winkel.")
  COLOUR 3
  PRINT TAB(0,22);FNtr$("J stops at the next change in overlap.","J hält beim nächsten Kontakt an.")
  PRINT TAB(0,24);FNtr$("Use left or right for half a second.","Links oder rechts für 0.5 Sekunden.")
  PRINT TAB(0,25);FNtr$("Overlap is the share of the moon's","Deckung zeigt den Anteil des Mondes")
  PRINT TAB(0,26);FNtr$("disc inside the larger disc, rounded.","im größeren Kreis, gerundet.")
ENDIF
COLOUR 1
PRINT TAB(0,29);FNtr$("H resume    V other lesson    Q quit","H weiter    V andere Übung    Q Ende")
ENDPROC

DEF PROCplanetStars
LOCAL i%,x%,y%
FOR i%=1 TO 124
  x%=24+(i%*557+i%*i%*19) MOD 1232
  y%=196+(i%*277+i%*i%*31) MOD 624
  GCOL 0,4
  IF i% MOD 7=0 GCOL 0,3
  PLOT 69,x%,y%
  IF i% MOD 17=0 THEN
    LINE x%-5,y%,x%+5,y%
    LINE x%,y%-5,x%,y%+5
  ENDIF
NEXT
ENDPROC

DEF PROCmoonPath(near%)
LOCAL i%,phase,x%,y%
GCOL 0,4
FOR i%=-24 TO 24 STEP 2
  phase=i%*PI/48
  IF NOT near% phase+=PI
  x%=640+344*SIN(phase)
  y%=492-344*planetSin*COS(phase)
  CIRCLE FILL x%,y%,2
NEXT
ENDPROC

DEF PROCmoonScene
LOCAL path$
path$=FNtr$("off","aus")
IF planetGuide% path$=FNtr$("on","an")
COLOUR 3
PRINT TAB(0,27);SPC(39)
PRINT TAB(0,27);FNtr$("Tilt ","Winkel ");planetTilt%;FNtr$(" deg"," Grad");TAB(15,27);FNtr$("Path ","Bahn ");path$;TAB(26,27);FNtr$("Gap ","Abstand ");moonGap
PRINT TAB(0,28);FNtr$("Overlap ","Deckung ");moonPercent$;"%  "
GCOL 0,4
RECTANGLE FILL 512,108,704,10
GCOL 0,6
IF moonOverlap%>0 RECTANGLE FILL 512,108,INT(7.04*moonOverlap%),10
COLOUR 2
PRINT TAB(25,0);SPC(14)
PRINT TAB(25,0);moonLabel$
REM Paint the distant sphere, rear path and any far moon before the planet.
PROCwireSphere(898,594,148,-planetTick%*PI/800,5)
IF planetGuide% PROCmoonPath(FALSE)
IF moonDepth<0 AND NOT moonHidden% PROCwireSphere(moonX,moonY,72,planetTick%*PI/300,2)
PROCwireSphere(640,492,220,planetTick%*PI/1200,1)
IF planetGuide% PROCmoonPath(TRUE)
IF moonDepth>=0 PROCwireSphere(moonX,moonY,72,planetTick%*PI/300,2)
ENDPROC

DEF PROCplanetsDraw
LOCAL i%,j%,body%
GCOL 0,0
RECTANGLE FILL 0,172,1279,660
PROCplanetStars
COLOUR 3
PRINT TAB(0,5);FNtr$("Speed ","Tempo ");planetSpeedScale%;"x   ";
IF planetPaused% THEN PRINT FNtr$("PAUSED   ","PAUSE    "); ELSE PRINT FNtr$("RUNNING  ","LÄUFT    ");
PRINT TAB(22,5);FNtr$("Time ","Zeit ");planetTick%/100;" s    "
IF planetView%=1 PROCmoonScene:ENDPROC
PROCorbitPanel
PROCorbitPaths(FALSE)
FOR i%=0 TO 4
  body%=planetOrder%(i%)
  PROCplanetBody(body%)
  IF body%=0 PROCorbitPaths(TRUE)
NEXT
REM The locator stays visible when the star hides the selected planet.
body%=planetTarget%
GCOL 0,6
FOR i%=-1 TO 1 STEP 2
  j%=planetX(body%)+i%*(planetSize%(body%)+12)
  LINE j%,planetY(body%)-10,j%,planetY(body%)+10
  LINE j%,planetY(body%),j%+i%*10,planetY(body%)
NEXT
ENDPROC

DEF PROCorbitPanel
LOCAL body%
body%=planetTarget%
COLOUR 6
PRINT TAB(25,0);"Planet ";body%
PRINT TAB(0,6);SPC(39)
PRINT TAB(0,6);"e = ";planetE%(body%)/10;TAB(11,6);FNtr$("Lap ","Umlauf ");planetPeriod%(body%)/100;" s";TAB(23,6);FNtr$("Tilt ","Winkel ");planetSlant%*10;"%"
COLOUR 3
PRINT TAB(0,25);SPC(39)
PRINT TAB(0,25);FNtr$("Distance ","Abstand ");INT(planetRange(body%)+0.5);TAB(18,25);FNtr$("Speed ","Tempo ");INT(planetVelocity(body%)+0.5);" /s"
GCOL 0,4
RECTANGLE FILL 0,244,512,8
RECTANGLE FILL 576,244,512,8
GCOL 0,6
RECTANGLE FILL 0,244,INT(planetRange(body%)*512/660),8
RECTANGLE FILL 576,244,INT(planetVelocity(body%)*512/160),8
PRINT TAB(0,27);FNtr$("Model units. Sizes vary freely.","Modellmaße. Größen frei gewählt.")
ENDPROC

DEF PROCwirePoint(radius,latitude,longitude)
PROCwireProject(radius,latitude,longitude,COS(0.32),SIN(0.32))
ENDPROC

DEF PROCwireProject(radius,latitude,longitude,ct,st)
LOCAL x,y,z
x=radius*COS(latitude)*SIN(longitude)
y=radius*SIN(latitude)
z=radius*COS(latitude)*COS(longitude)
REM Rotate about the horizontal axis and retain depth for clipping.
wireX=x
wireY=y*ct+z*st
wireDepth=z*ct-y*st
ENDPROC

DEF PROCwireSphere(cx,cy,radius,phase,colour%)
LOCAL band%,point%,visible%,latitude,longitude
GCOL 0,0
CIRCLE FILL cx,cy,radius+4
GCOL 0,colour%
CIRCLE cx,cy,radius
FOR band%=-2 TO 2
  latitude=band%*PI/6:visible%=FALSE
  FOR point%=0 TO 32
    longitude=point%*PI/16+phase
    PROCwireProject(radius,latitude,longitude,planetCos,-planetSin)
    IF wireDepth>=0 THEN
      IF visible% THEN DRAW cx+wireX,cy+wireY ELSE MOVE cx+wireX,cy+wireY
      visible%=TRUE
    ELSE
      visible%=FALSE
    ENDIF
  NEXT
NEXT
FOR band%=0 TO 7
  longitude=band%*PI/4+phase:visible%=FALSE
  FOR point%=0 TO 24
    latitude=-PI/2+point%*PI/24
    PROCwireProject(radius,latitude,longitude,planetCos,-planetSin)
    IF wireDepth>=0 THEN
      IF visible% THEN DRAW cx+wireX,cy+wireY ELSE MOVE cx+wireX,cy+wireY
      visible%=TRUE
    ELSE
      visible%=FALSE
    ENDIF
  NEXT
NEXT
ENDPROC

DEF PROCorbitPaths(front%)
LOCAL i%,j%,join,begin,span
FOR i%=1 TO 4
  join=ACS(planetE%(i%)/10)
  begin=join:span=2*PI-2*join
  IF front% begin=-join:span=2*join
  GCOL 0,4
  IF i%=planetTarget% GCOL 0,6
  FOR j%=0 TO 32
    PROCellipsePoint(i%,begin+span*j%/32)
    IF j%=0 THEN MOVE orbitX,orbitY ELSE DRAW orbitX,orbitY
  NEXT
NEXT
IF NOT planetGuide% ENDPROC
GCOL 0,3
FOR j%=0 TO 7
  PROCorbitAt(planetTarget%,j%*planetPeriod%(planetTarget%) DIV 8)
  IF (orbitDepth>=0)=front% CIRCLE FILL orbitX,orbitY,6
NEXT
ENDPROC

DEF PROCplanetBody(body%)
LOCAL colour%,size%,shadowX,shadowY
colour%=1
IF body%=2 colour%=5
IF body%=3 colour%=7
IF body%=4 colour%=3
IF body%=planetTarget% colour%=6
IF body%=0 colour%=2
size%=planetSize%(body%)
GCOL 0,0
CIRCLE FILL planetX(body%),planetY(body%),size%+4
GCOL 0,colour%
CIRCLE FILL planetX(body%),planetY(body%),size%
IF body%=0 THEN
  GCOL 0,3
  CIRCLE FILL 640,492,31
  ENDPROC
ENDIF
REM Shift the dark hemisphere away from the light source.
shadowX=(planetX(body%)-640)/planetRange(body%)
shadowY=(planetY(body%)-492)/planetRange(body%)
GCOL 0,8
CIRCLE FILL planetX(body%)+shadowX*size%*0.24,planetY(body%)+shadowY*size%*0.24,size%*0.7
ENDPROC

DEF FNplanetsUpper$(key$)
IF LEN(key$)<>1 =key$
IF ASC(key$)>=97 AND ASC(key$)<=122 =CHR$(ASC(key$)-32)
=key$

REM Set lang% at the top to 0 for English or 1 for Deutsch.
DEF FNtr$(en$,de$)
IF lang%=1 THEN =de$
=en$
