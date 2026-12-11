REM SPDX-License-Identifier: BSD-3-Clause
REM Original new work: palm island, wave experiments and sailing courses.
lang%=0
PROCmain
END

DEF PROCmain
LOCAL key$,last%,now%,elapsed,redraw%
MODE 9
OFF
PROCislandScene
last%=TIME:redraw%=TRUE
REPEAT
  IF redraw% PROCislandSea(islandTick%)
  key$=FNislandUpper$(INKEY$(5))
  now%=TIME:elapsed=1.0*now%-last%:last%=now%
  IF elapsed<0 elapsed+=4294967296
  PROCislandAdvance(elapsed)
  PROCislandControl(key$)
  redraw%=(key$<>"" OR (NOT islandPaused% AND NOT islandHelp%))
UNTIL key$="Q"
ON
ENDPROC

DEF PROCislandInit
PRIVATE allocated%
LOCAL i%
IF NOT allocated% THEN
  DIM logX%(199),logY%(199),logFlag%(199),sailBest%(3)
  DIM sailQueue%(64),sailDist%(64),sailFirst%(64)
  allocated%=TRUE
ENDIF
FOR i%=1 TO 3:sailBest%(i%)=0:NEXT
islandView%=0:islandHelp%=FALSE
PROCwaveReset
PROCsailReset(1)
islandBoatVisible%=FALSE:islandWind%=FALSE:islandPaused%=FALSE
islandTick%=0:islandHold%=0
PROCislandWeather(0)
ENDPROC

DEF PROCislandWeather(tick%)
islandLight%=islandHold%
IF islandLight%=0 islandLight%=1+(tick% DIV 1200) MOD 3
islandRough%=islandWind% OR (tick% MOD 3600>=2400)
islandLean=4*SIN(tick%*PI/200)
IF islandRough% islandLean=19*SIN(tick%*PI/100)
ENDPROC

DEF PROCislandControl(key$)
IF LEN(key$)<>1 ENDPROC
key$=FNislandUpper$(key$)
IF islandHelp% islandHelp%=FALSE:ENDPROC
IF key$="H" islandHelp%=TRUE:ENDPROC
IF key$="W" OR key$="S" THEN
  IF key$="W" THEN
    IF islandView%=1 THEN islandView%=0 ELSE islandView%=1
  ELSE
    IF islandView%=2 THEN islandView%=0 ELSE islandView%=2
  ENDIF
  ENDPROC
ENDIF
IF islandView%=1 PROCwaveKey(key$)
IF islandView%=2 PROCsailKey(key$)
IF key$="P" OR key$=" " islandPaused%=NOT islandPaused%
IF key$="T" islandWind%=NOT islandWind%
IF key$="B" AND islandView%=0 islandBoatVisible%=NOT islandBoatVisible%
IF INSTR("123",key$)>0 islandHold%=VAL(key$)
IF key$="A" islandHold%=0
PROCislandWeather(islandTick%)
ENDPROC

DEF PROCislandAdvance(elapsed)
IF elapsed<=0 OR islandPaused% OR islandHelp% ENDPROC
wavePhase+=elapsed/wavePeriod%
wavePhase-=INT(wavePhase)
goldPhase+=elapsed/320
goldPhase-=INT(goldPhase)
islandTick%=(islandTick%+elapsed) MOD 28800
PROCislandWeather(islandTick%)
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
PROCislandInit
COLOUR 0,10,20,40
COLOUR 7,235,243,248
COLOUR 8,80,220,202
COLOUR 9,255,201,85
COLOUR 128:COLOUR 7
CLS
COLOUR 8
PRINT TAB(1,0);"ISLAND"
COLOUR 7
ENDPROC

DEF PROCislandPalette
CASE islandLight% OF
  WHEN 1
    islandTime$=FNtr$("Day","Tag")
    COLOUR 1,22,67,128:COLOUR 2,32,111,68:COLOUR 3,255,231,161
    COLOUR 4,72,185,223:COLOUR 5,127,212,225:COLOUR 6,166,230,231
    COLOUR 10,85,178,217:COLOUR 11,248,250,214:COLOUR 12,109,71,42
    COLOUR 13,77,174,98:COLOUR 14,235,90,53
  WHEN 2
    islandTime$=FNtr$("Dusk","Abend")
    COLOUR 1,58,49,104:COLOUR 2,24,47,58:COLOUR 3,255,182,113
    COLOUR 4,119,84,161:COLOUR 5,224,110,150:COLOUR 6,255,156,112
    COLOUR 10,149,99,164:COLOUR 11,255,234,155:COLOUR 12,57,38,60
    COLOUR 13,42,78,83:COLOUR 14,235,91,96
  WHEN 3
    islandTime$=FNtr$("Night","Nacht")
    COLOUR 1,12,31,64:COLOUR 2,7,21,43:COLOUR 3,143,176,196
    COLOUR 4,23,36,78:COLOUR 5,37,57,104:COLOUR 6,55,83,136
    COLOUR 10,47,85,137:COLOUR 11,221,249,252:COLOUR 12,8,20,43
    COLOUR 13,14,43,63:COLOUR 14,74,130,172
ENDCASE
ENDPROC

DEF PROCislandSky(tick%)
LOCAL i%,x%,y%,cloud%,wing%
GCOL 0,4:RECTANGLE FILL 0,512,1279,382
GCOL 0,5:RECTANGLE FILL 0,512,1279,156
GCOL 0,6:RECTANGLE FILL 0,512,1279,74
IF islandLight%=3 THEN
  FOR i%=1 TO 90
    x%=16+(i%*557+i%*i%*19) MOD 1248
    y%=550+(i%*277+i%*i%*31) MOD 326
    GCOL 0,3
    IF (i%+tick% DIV 25) MOD 7=0 GCOL 0,11
    PLOT 69,x%,y%
    IF i% MOD 11=0 LINE x%-5,y%,x%+5,y%:LINE x%,y%-5,x%,y%+5
  NEXT
  GCOL 0,11:CIRCLE FILL 1072,766,56
  GCOL 0,4:CIRCLE FILL 1051,780,49
ELSE
  REM A small flock crosses the cove in the breeze.
  GCOL 0,2
  FOR i%=0 TO 2
    x%=1350-((tick% DIV 2+i%*64) MOD 1440)
    y%=658+24*SIN(tick%*PI/400+i%)+i%*12
    wing%=9+8*SIN(tick%*PI/36+i%)
    LINE x%-24,y%+wing%,x%,y%:LINE x%,y%,x%+24,y%+wing%
  NEXT
  cloud%=168+64*SIN(tick%*PI/1200)
  GCOL 0,11
  FOR i%=0 TO 3
    CIRCLE FILL cloud%+i%*42,766+(i% MOD 2)*12,33
  NEXT
  IF islandLight%=1 THEN
    CIRCLE FILL 1072,740,52
  ELSE
    CIRCLE FILL 1072,564,72
    GCOL 0,6
    FOR i%=0 TO 3
      RECTANGLE FILL 986,520+i%*10,170,4
    NEXT
  ENDIF
ENDIF
ENDPROC

DEF PROCislandStatus
LOCAL mode$,wind$,motion$
mode$=FNtr$("Cycle","Wechsel")
IF islandHold%<>0 mode$=FNtr$("Fixed","Fest")
motion$=FNtr$("Running","Läuft")
IF islandPaused% motion$=FNtr$("Paused","Pause")
wind$=FNtr$("Calm","Ruhig")
IF islandRough% wind$=FNtr$("Gusts","Böen")
IF islandWind% wind$=FNtr$("Wind on","Wind an")
COLOUR 9
PRINT TAB(10,0);SPC(29)
PRINT TAB(10,0);islandTime$;TAB(19,0);mode$;TAB(29,0);motion$
PROCislandLine(3,"")
IF islandView%=1 PROCwaveStatus:ENDPROC
IF islandView%=2 PROCsailStatus:ENDPROC
COLOUR 7
PROCislandLine(1,FNtr$("1 day   2 dusk   3 night   A cycle","1 Tag   2 Abend   3 Nacht   A Wechsel"))
COLOUR 8
PROCislandLine(2,FNtr$("W wave lab   S sailing   H help","W Wellenlabor   S Segeln   H Hilfe"))
PROCislandLine(28,"")
PROCislandLine(29,"")
PRINT TAB(1,28);FNtr$("Sea: ","Meer: ");wind$;TAB(17,28);FNtr$("Boat: ","Boot: ");
IF islandBoatVisible% THEN PRINT FNtr$("on","an"); ELSE PRINT FNtr$("off","aus");
COLOUR 7
PROCislandLine(30,FNtr$("P pause   T add wind   B boat   Q quit","P Pause   T Wind   B Boot   Q Ende"))
ENDPROC

DEF PROCislandLand
LOCAL x%,offset,height,coast
GCOL 0,3
FOR x%=300 TO 980 STEP 4
  offset=(x%-640)/340
  height=56*SQR(1-offset*offset)
  coast=FNcoastY(x%)-16
  RECTANGLE FILL x%,coast-height/2,4,1.5*height
NEXT
GCOL 0,13
FOR x%=340 TO 940 STEP 4
  offset=(x%-640)/300
  height=44*SQR(1-offset*offset)
  RECTANGLE FILL x%,FNcoastY(x%)+8,4,height
NEXT
PROCislandPalm(484,492,226,-40)
PROCislandPalm(650,504,286,40)
PROCislandPalm(802,480,206,25)
ENDPROC

DEF PROCislandPalm(x,y,height,lean)
LOCAL step%,part,px,py,tx,ty,leaf%,angle,tipx,tipy
GCOL 0,12
px=x:py=y
lean+=islandLean
FOR step%=1 TO 12
  part=step%/12
  tx=x+lean*part*part
  ty=y+height*part
  MOVE px-6,py:MOVE px+6,py
  PLOT 85,tx-6,ty:PLOT 85,tx+6,ty
  px=tx:py=ty
NEXT
GCOL 0,2
FOR leaf%=0 TO 6
  angle=PI*(0.1+leaf%*0.145)
  tipx=tx+136*COS(angle)
  tipy=ty+38*SIN(angle)-36
  MOVE tx,ty
  MOVE (tx+tipx)/2,ty+46*SIN(angle)+7
  PLOT 85,tipx,tipy
  MOVE tx,ty
  MOVE (tx+tipx)/2,ty+46*SIN(angle)-11
  PLOT 85,tipx,tipy
NEXT
GCOL 0,3
CIRCLE FILL tx-9,ty-10,7
CIRCLE FILL tx+8,ty-7,7
ENDPROC

DEF PROCislandSea(tick%)
LOCAL row%,x%,y,shift%,length%
PROCislandWeather(tick%)
PROCislandPalette
IF islandHelp% PROCislandGuide:ENDPROC
PROCislandSky(tick%)
GCOL 0,1
RECTANGLE FILL 0,128,1279,384
GCOL 0,10
FOR row%=0 TO 7
  shift%=(tick% DIV (4+row%)+row%*53) MOD 128
  FOR x%=-128 TO 1280 STEP 128
    y=12+FNwaveY(x%,row%,tick%)
    IF islandRough% y+=8*SIN(x%/44-tick%/19)
    LINE x%+shift%,y,x%+shift%+56,y+3*SIN(tick%/43+row%)
    IF islandRough% LINE x%+shift%+16,y-8,x%+shift%+64,y-4
  NEXT
NEXT
REM Broken streaks broaden beneath the sun or moon toward the viewer.
FOR row%=0 TO 38
  y=500-row%*9
  x%=1072+18*SIN(row%*17+tick%*PI/160)
  length%=18+row%+15*SIN(row%*11-tick%*PI/80)
  GCOL 0,3
  IF row% MOD 3=0 GCOL 0,11
  LINE x%-length%,y,x%+length%,y
NEXT
GCOL 0,3
LINE 0,512,1279,512
PROCislandLand
CASE islandView% OF
  WHEN 1:PROCwaveDraw
  WHEN 2:PROCsailDraw
  OTHERWISE
    IF islandBoatVisible% PROCislandSail(tick%)
ENDCASE
PROCislandStatus
ENDPROC

DEF PROCislandSail(tick%)
PROCislandBoat(tick%)
PROCdrawBoat
ENDPROC

DEF PROCdrawBoat
GCOL 0,11
MOVE boatX-64,boatY
DRAW boatX-40,boatY-24
DRAW boatX+48,boatY-24
DRAW boatX+72,boatY
DRAW boatX-64,boatY
LINE boatX,boatY,boatX,boatY+112
MOVE boatX-6,boatY+108
MOVE boatX-6,boatY+20
PLOT 85,boatX-64,boatY+20
GCOL 0,14
MOVE boatX+6,boatY+82
MOVE boatX+6,boatY+20
PLOT 85,boatX+48,boatY+20
ENDPROC

DEF FNislandUpper$(key$)
IF LEN(key$)<>1 =key$
IF ASC(key$)>=97 AND ASC(key$)<=122 =CHR$(ASC(key$)-32)
=key$

DEF PROCislandLine(row%,line$)
PRINT TAB(1,row%);LEFT$(line$+STRING$(38," "),38);
ENDPROC

DEF PROCwaveReset
waveHeight%=48:waveLength%=480:wavePeriod%=320
wavePhase=0:goldPhase=0:waveCompare%=FALSE
waveTask%=0:waveHint%=FALSE
ENDPROC

DEF PROCwaveKey(key$)
CASE key$ OF
  WHEN CHR$(139):IF waveHeight%<96 waveHeight%+=12
  WHEN CHR$(138):IF waveHeight%>0 waveHeight%-=12
  WHEN CHR$(136):IF wavePeriod%>80 wavePeriod%-=40
  WHEN CHR$(137):IF wavePeriod%<640 wavePeriod%+=40
  WHEN "+","=":IF waveLength%<960 waveLength%+=80
  WHEN "-":IF waveLength%>160 waveLength%-=80
  WHEN "C"
    waveCompare%=NOT waveCompare%
    IF waveCompare% goldPhase=wavePhase
  WHEN CHR$(13):PROCwaveCheck
  WHEN "R":PROCwaveReset
  WHEN "N"
    islandPaused%=FALSE
    PROCislandAdvance(wavePeriod% DIV 4)
    islandPaused%=TRUE
ENDCASE
ENDPROC

REM One wave travels one wavelength per period. A buoy at x=160
REM rises and falls with the wave while remaining at the same x.
DEF FNwaveOffset(x)
=waveHeight%*SIN(2*PI*((x-160)/waveLength%-wavePhase))

DEF FNwaveSpeed
=100*waveLength%/wavePeriod%

DEF PROCwaveDraw
LOCAL x%,y%,crest%,float%
GCOL 0,0:RECTANGLE FILL 32,144,1216,272
GCOL 0,1
FOR x%=80 TO 1200 STEP 80
  LINE x%,164,x%,396
NEXT
LINE 48,232,1232,232:LINE 48,328,1232,328
GCOL 0,7:LINE 48,280,1232,280
GCOL 0,8
MOVE 48,280+FNwaveOffset(48)
FOR x%=56 TO 1232 STEP 8
  DRAW x%,280+FNwaveOffset(x%)
NEXT
REM Paint the reference last so its dashes stay visible at matching settings.
IF waveCompare% THEN
  GCOL 0,9
  FOR x%=48 TO 1224 STEP 16
    y%=280+48*SIN(2*PI*((x%-160)/480-goldPhase))
    LINE x%,y%,x%+6,y%
  NEXT
ENDIF
float%=280+FNwaveOffset(160)
GCOL 0,7
LINE 160,280,160,float%
CIRCLE FILL 160,float%,10
GCOL 0,9
LINE 160,float%+6,160,float%+31
MOVE 160,float%+18:MOVE 160,float%+31:PLOT 85,182,float%+26
REM Measure one complete spatial cycle across the tank.
crest%=160+waveLength%
GCOL 0,8
LINE 160,160,crest%,160
LINE 160,154,160,166
LINE crest%,154,crest%,166
ENDPROC

DEF PROCwaveStatus
LOCAL period$,compare$,mission$
period$=STR$(wavePeriod% DIV 100)+"."+RIGHT$("0"+STR$(wavePeriod% MOD 100),2)+"s"
compare$=""
IF waveCompare% compare$=FNtr$(" + gold"," + Gold")
COLOUR 7
PROCislandLine(1,FNtr$("Amplitude ","Amplitude ")+STR$(waveHeight%)+FNtr$("   Period ","   Periode ")+period$+compare$)
COLOUR 8
PROCislandLine(2,FNtr$("Length ","Länge ")+STR$(waveLength%)+FNtr$("   Speed ","   Tempo ")+STR$(INT(FNwaveSpeed+0.5))+"/s")
COLOUR 9
CASE waveTask% OF
  WHEN 0
    mission$=FNtr$("1 Amplitude 24. Enter checks.","1 Amplitude 24. Enter prüft.")
    IF waveHint% mission$=FNtr$("Up/Down sets amplitude. Aim for 24.","Auf/Ab ändert die Amplitude. Ziel 24.")
  WHEN 1
    mission$=FNtr$("2 Keep length 480. Reach speed 75.","2 Länge 480 halten, Tempo 75.")
    IF waveHint% mission$=FNtr$("Try length 480 and period 6.40s.","Länge 480 und Periode 6.40s testen.")
  WHEN 2
    mission$=FNtr$("3 Length >480, speed 150. Enter.","3 Länge >480, Tempo 150. Enter.")
    IF waveHint% mission$=FNtr$("Try 720 over 4.80s. Then Enter.","Versuche 720 mit 4.80s. Dann Enter.")
  OTHERWISE:mission$=FNtr$("All 3 solved! R restarts.","Alle 3 gelöst! R für Neustart.")
ENDCASE
PROCislandLine(3,mission$)
COLOUR 8
PROCislandLine(28,FNtr$("Up/Down amplitude   Left/Right period","Auf/Ab Amplitude  Links/Rechts Periode"))
COLOUR 7
PROCislandLine(29,FNtr$("+/- length   N step   C compare","+/- Länge   N Schritt   C Vergleich"))
PROCislandLine(30,FNtr$("W sea   P pause   R reset   H help","W Meer   P Pause   R Neu   H Hilfe"))
ENDPROC

DEF PROCwaveCheck
LOCAL ok%
ok%=FALSE
CASE waveTask% OF
  WHEN 0:ok%=(waveHeight%=24)
  WHEN 1:ok%=(waveLength%=480 AND FNwaveSpeed=75)
  WHEN 2:ok%=(waveLength%>480 AND FNwaveSpeed=150)
ENDCASE
IF ok% waveTask%+=1
waveHint%=NOT ok%
ENDPROC

DEF PROCsailReset(level%)
sailLevel%=level%:sailX%=0:sailY%=2:sailFlag%=0:sailMoves%=0
sailNote$=FNtr$("Visit the gold rings in order.","Fahre zu den goldenen Ringen.")
ENDPROC

DEF FNsailFlow(column%)
IF sailLevel%=1 THEN =0
=VAL(MID$("1210121012101",column%+1,1))-1

DEF FNsailRock(col%,row%)
IF sailLevel%<>3 THEN =FALSE
IF col%=2 AND row%=3 THEN =TRUE
IF col%=5 AND row%<=1 THEN =TRUE
IF col%=6 AND row%=3 THEN =TRUE
IF col%=9 AND row%>=3 THEN =TRUE
IF col%=10 AND row%=1 THEN =TRUE
=FALSE

DEF FNsailGoalX(flag%)
IF flag%=3 THEN =12
=3+4*flag%

DEF FNsailGoalY(flag%)
=VAL(MID$("4132",flag%+1,1))

REM One shared transition for actual moves and shortest-route hints.
REM Directions 0..3 correspond to left, right, down and up.
DEF FNsailNext(cell%,dir%)
LOCAL x%,y%
x%=cell% MOD 13:y%=cell% DIV 13
IF dir%<2 THEN
  y%+=FNsailFlow(x%)
  x%+=2*dir%-1
ELSE
  y%+=2*dir%-5
ENDIF
IF x%<0 OR x%>12 OR y%<0 OR y%>4 THEN =-1
IF FNsailRock(x%,y%) THEN =-2
=13*y%+x%

DEF PROCsailHint
LOCAL head%,tail%,id%,dest%,link%,dir%,i%,word$
IF sailFlag%=4 OR sailMoves%=200 ENDPROC
FOR i%=0 TO 64:sailDist%(i%)=-1:NEXT
id%=13*sailY%+sailX%
dest%=13*FNsailGoalY(sailFlag%)+FNsailGoalX(sailFlag%)
sailQueue%(0)=id%:sailDist%(id%)=0:head%=0:tail%=1
WHILE head%<tail% AND sailDist%(dest%)<0
  id%=sailQueue%(head%):head%+=1
  FOR dir%=0 TO 3
    link%=FNsailNext(id%,dir%)
    IF link%>=0 THEN
      IF sailDist%(link%)<0 THEN
        sailDist%(link%)=1+sailDist%(id%)
        sailFirst%(link%)=dir%
        IF sailDist%(id%)>0 sailFirst%(link%)=sailFirst%(id%)
        sailQueue%(tail%)=link%:tail%+=1
      ENDIF
    ENDIF
  NEXT
ENDWHILE
sailDistance%=sailDist%(dest%)
IF sailDistance%<=0 sailNote$=FNtr$("No path. U undo or R restart.","Kein Weg. U zurück oder R neu."):ENDPROC
sailHint%=sailFirst%(dest%)
CASE sailHint% OF
  WHEN 0:word$=FNtr$("left","links")
  WHEN 1:word$=FNtr$("right","rechts")
  WHEN 2:word$=FNtr$("down","runter")
  WHEN 3:word$=FNtr$("up","hoch")
ENDCASE
sailNote$=FNtr$("Try ","Versuche ")+word$+FNtr$(". Moves to target ",". Züge zum Ziel ")+STR$(sailDistance%)
ENDPROC

DEF PROCsailStep(dir%)
LOCAL x%,y%,link%
IF sailFlag%=4 OR sailMoves%=200 ENDPROC
link%=FNsailNext(13*sailY%+sailX%,dir%)
IF link%=-1 sailNote$=FNtr$("Edge! Change row before crossing.","Rand! Wechsle zuerst die Reihe."):ENDPROC
IF link%=-2 sailNote$=FNtr$("Reef! Find a different approach.","Riff! Wähle eine andere Route."):ENDPROC
x%=link% MOD 13:y%=link% DIV 13
logX%(sailMoves%)=sailX%:logY%(sailMoves%)=sailY%
logFlag%(sailMoves%)=sailFlag%
sailMoves%+=1:sailX%=x%:sailY%=y%
sailNote$=FNtr$("Aim for the gold ring.","Steuere zum goldenen Ring.")
IF x%=FNsailGoalX(sailFlag%) AND y%=FNsailGoalY(sailFlag%) THEN
  sailFlag%+=1
  sailNote$=FNtr$("Buoy reached! Follow the next ring.","Boje erreicht! Zum nächsten Ring.")
  IF sailFlag%=3 sailNote$=FNtr$("One last crossing to the dock.","Jetzt noch zum Steg.")
ENDIF
IF sailMoves%=200 sailNote$=FNtr$("Log full. U undo or R restart.","Log voll. U zurück oder R Neustart.")
IF sailFlag%=4 THEN
  IF sailBest%(sailLevel%)=0 OR sailMoves%<sailBest%(sailLevel%) sailBest%(sailLevel%)=sailMoves%
  sailNote$=FNtr$("Docked! Enter for next course.","Am Steg! Enter für den nächsten Kurs.")
  IF sailLevel%=3 sailNote$=FNtr$("All three done! Enter to restart.","Drei Kurse geschafft! Enter für neu.")
ENDIF
ENDPROC

DEF PROCsailKey(key$)
CASE key$ OF
  WHEN CHR$(136):PROCsailStep(0)
  WHEN CHR$(137):PROCsailStep(1)
  WHEN CHR$(138):PROCsailStep(2)
  WHEN CHR$(139):PROCsailStep(3)
  WHEN "G":PROCsailHint
  WHEN "R":PROCsailReset(sailLevel%)
  WHEN CHR$(13)
    IF sailFlag%=4 PROCsailReset(1+sailLevel% MOD 3)
  WHEN "U"
    IF sailMoves%>0 THEN
      sailMoves%-=1
      sailX%=logX%(sailMoves%):sailY%=logY%(sailMoves%)
      sailFlag%=logFlag%(sailMoves%)
      sailNote$=FNtr$("Rewound one move.","Ein Zug zurück.")
    ENDIF
ENDCASE
ENDPROC

DEF PROCsailDraw
LOCAL i%,j%,x%,y%,start%
GCOL 0,7
FOR i%=0 TO 12
  FOR j%=0 TO 4
    x%=100+90*i%:y%=184+48*j%
    IF FNsailRock(i%,j%) THEN
      GCOL 0,0
      MOVE x%-30,y%-12:MOVE x%+32,y%-12:PLOT 85,x%+6,y%+18
      GCOL 0,7
      LINE x%-30,y%-12,x%+6,y%+18:LINE x%+6,y%+18,x%+32,y%-12
    ELSE
      CIRCLE FILL x%,y%,3
    ENDIF
  NEXT
NEXT
start%=sailMoves%-12
IF start%<0 start%=0
GCOL 0,8
IF sailMoves%>0 THEN
  MOVE 100+90*logX%(start%),184+48*logY%(start%)
  FOR i%=start% TO sailMoves%-1
    DRAW 100+90*logX%(i%),184+48*logY%(i%)
  NEXT
  DRAW 100+90*sailX%,184+48*sailY%
ENDIF
FOR i%=0 TO 3
  x%=100+90*FNsailGoalX(i%):y%=184+48*FNsailGoalY(i%)
  GCOL 0,7
  IF i%<sailFlag% GCOL 0,8
  IF i%=sailFlag% GCOL 0,9
  IF i%=3 THEN
    RECTANGLE x%-18,y%-18,36,36
  ELSE
    CIRCLE FILL x%,y%,11
  ENDIF
  IF i%=sailFlag% CIRCLE x%,y%,21:CIRCLE x%,y%,25
NEXT
boatX=100+90*sailX%:boatY=184+48*sailY%
GCOL 0,11
MOVE boatX-36,boatY:MOVE boatX+36,boatY:PLOT 85,boatX+8,boatY-16
LINE boatX,boatY,boatX,boatY+36
MOVE boatX-3,boatY+35:MOVE boatX-3,boatY+6:PLOT 85,boatX-25,boatY+6
GCOL 0,14
MOVE boatX+4,boatY+28:MOVE boatX+4,boatY+6:PLOT 85,boatX+24,boatY+6
GCOL 0,9:CIRCLE FILL boatX,boatY,7
ENDPROC

DEF PROCsailStatus
LOCAL drift$,best$
drift$=FNtr$("straight","gerade")
IF FNsailFlow(sailX%)>0 drift$=FNtr$("up one","1 hoch")
IF FNsailFlow(sailX%)<0 drift$=FNtr$("down one","1 runter")
best$="--"
IF sailBest%(sailLevel%)>0 best$=STR$(sailBest%(sailLevel%))
COLOUR 7
PROCislandLine(1,FNtr$("Course ","Kurs ")+STR$(sailLevel%)+FNtr$("/3  Moves ","/3  Züge ")+STR$(sailMoves%)+FNtr$("  Best ","  Rekord ")+best$)
COLOUR 9
PROCislandLine(2,sailNote$)
COLOUR 8
PROCislandLine(28,FNtr$("Left/Right drift ","Links/Rechts ")+drift$+"    "+STR$(sailFlag%)+"/4")
COLOUR 7
PROCislandLine(29,FNtr$("Arrows sail  G hint  U undo  R reset","Pfeile  G Tipp  U zurück  R neu"))
PROCislandLine(30,FNtr$("S sea   P pause sky   H help   Q quit","S Meer   P Pause   H Hilfe   Q Ende"))
ENDPROC

DEF PROCislandGuide
GCOL 0,0:RECTANGLE FILL 0,128,1279,766
COLOUR 9
PROCislandLine(0,"ISLAND")
PROCislandLine(1,FNtr$("Try a sea experiment","Experimentiere auf See"))
PROCislandLine(3,"")
PROCislandLine(2,"")
COLOUR 8
PROCislandLine(5,FNtr$("W   WAVE LAB","W   WELLENLABOR"))
COLOUR 7
PROCislandLine(7,FNtr$("Watch the float. It only moves up","Die Boje bewegt sich auf und ab."))
PROCislandLine(8,FNtr$("and down. The wave travels right.","Die Welle wandert nach rechts."))
PROCislandLine(10,FNtr$("Press N four times. Each step moves","Drücke viermal N. Jeder Schritt"))
PROCislandLine(11,FNtr$("the wave by a quarter of its length.","verschiebt sie um 1/4 Wellenlänge."))
PROCislandLine(13,FNtr$("Speed = wavelength / period.","Tempo = Wellenlänge / Periode."))
PROCislandLine(14,FNtr$("C adds a gold wave with fixed values.","C zeigt die goldene Vergleichswelle."))
PROCislandLine(15,FNtr$("Gold length 480. Period 3.20s.","Gold hat Länge 480, Periode 3.20s."))
PROCislandLine(16,FNtr$("Try twice the period. Which is faster?","Doppelte Periode. Welche ist flotter?"))
COLOUR 8
PROCislandLine(18,FNtr$("S   SAILING SCHOOL","S   SEGELSCHULE"))
COLOUR 7
PROCislandLine(20,FNtr$("Use arrows to land the gold dot on","Lenke den Goldpunkt mit den Pfeilen"))
PROCislandLine(21,FNtr$("three buoys, then the square dock.","zu drei Bojen, dann zum Steg (Quadrat)"))
PROCislandLine(23,FNtr$("Course 2 adds a current when moving","Kurs 2 bringt Strömung bei seitlichen"))
PROCislandLine(24,FNtr$("sideways. Check the forecast below.","Zügen. Schau auf die Angabe unten."))
PROCislandLine(25,FNtr$("Course 3 adds reefs. Sail around them.","Kurs 3 bringt Riffe. Umsegle sie."))
PROCislandLine(28,FNtr$("P freezes the sky. You can still sail.","P stoppt den Himmel, du segelst noch."))
PROCislandLine(29,"")
COLOUR 8
PROCislandLine(30,FNtr$("Press a key to return. Q quits.","Taste für zurück. Q beendet."))
ENDPROC

REM Set lang% at the top to 0 for English or 1 for Deutsch.
DEF FNtr$(en$,de$)
IF lang%=1 THEN =de$
=en$
