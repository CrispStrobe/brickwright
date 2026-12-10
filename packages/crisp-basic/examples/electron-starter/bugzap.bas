REM SPDX-License-Identifier: BSD-3-Clause
REM Original new work: Bugzap, a sparse beam-and-bug arcade game.
PROCmain
END

DEF PROCmain
LOCAL key$,now%,last%,debt%,steps%,paint%,before%,oldscore%
MODE 1
OFF
COLOUR 0,0,0,0
COLOUR 1,235,235,235
COLOUR 2,255,224,80
COLOUR 3,255,255,255
PROCsetup
PROCnew
PROCdraw
last%=TIME:debt%=0:paint%=TIME
REPEAT
  key$=INKEY$(1)
  IF key$="l" OR key$="L" THEN
    PROCreview
    PROCdraw
    last%=TIME:paint%=last%
  ENDIF
  IF key$="q" OR key$="Q" quit%=TRUE
  IF key$="c" OR key$="C" THEN
    storm%=FALSE:challenge%=NOT challenge%
    PROCnew
    debt%=0:last%=TIME
    PROCdraw
  ENDIF
  IF key$="b" OR key$="B" THEN
    challenge%=FALSE:storm%=NOT storm%
    PROCnew
    debt%=0:last%=TIME
    PROCdraw
  ENDIF
  IF key$="r" OR key$="R" THEN
    PROCnew
    debt%=0:last%=TIME
    PROCdraw
  ENDIF
  IF key$="p" OR key$="P" THEN
    IF NOT help% AND NOT finished% paused%=NOT paused%
    debt%=0:last%=TIME
    PROCdraw
  ENDIF
  IF key$="h" OR key$="H" THEN
    PROChelpToggle
    debt%=0:last%=TIME
    PROCdraw
  ENDIF
  IF key$="1" OR key$="2" OR key$="3" THEN
    PROCdifficulty(VAL(key$))
    debt%=0:last%=TIME
    PROCdraw
  ENDIF
  before%=shot%
  PROCcontrol(key$)
  IF shot% AND NOT before% SOUND 1,-9,176,2
  now%=TIME
  IF NOT paused% debt%+=now%-last%
  last%=now%
  IF debt%>20 debt%=20
  steps%=0:oldscore%=score%:before%=lost%
  WHILE debt%>=2 AND steps%<10
    PROCphysics(0.02)
    debt%-=2:steps%+=1
  ENDWHILE
  IF score%<>oldscore% SOUND 18,-10,112,3
  IF lost% AND NOT before% SOUND 17,-10,30,6
  IF now%-paint%>=5 THEN
    PROCdraw
    paint%=now%
  ENDIF
UNTIL quit%
SOUND OFF
ON
CLS
PRINT "Bugzap signed off."
ENDPROC

DEF PROCsetup
historyCount%=0:historyRun%=0
quit%=FALSE:best%=0
beamlength=220
difficulty%=2:challenge%=FALSE:storm%=FALSE
shot%=FALSE
DIM tryRun%(23),tryMode%(23),tryLevel%(23),tryNumber%(23),tryRound%(23)
DIM tryResult%(23),tryDrop%(23),tryRunBonus%(23),tryDodge%(23),tryTotal%(23)
DIM record%(3),recordHits%(3),stormBest%(3)
ENDPROC

DEF PROCnew
IF shot% THEN
  IF NOT lost% PROCtryEntry(2)
ENDIF
historyRun%+=1
historyMode%=0:historyLevel%=difficulty%
IF challenge% historyMode%=1
IF storm% historyMode%=2
score%=0:round%=1:shots%=0:hits%=0:streak%=0
flash=0:award%=0:help%=FALSE
blocked%=FALSE:dodges%=0:lastDodge%=0
finished%=FALSE:marks$="":peak%=0
launcher=640
movetime=0:direction%=0
lost%=FALSE:paused%=FALSE
PROCround
ENDPROC

DEF PROCround
bugx=180:bugy=810:bugdir%=1:dropBonus%=0
IF round% MOD 2=0 THEN
  bugx=1100:bugdir%=-1
ENDIF
bugspeed=90+round%*15
IF bugspeed>255 bugspeed=255
IF difficulty%=1 bugspeed*=0.65
IF difficulty%=3 bugspeed*=1.25
shot%=FALSE
dodgeBonus%=0
PROCcharge
ENDPROC

DEF PROCcharge
REM Timings are in active game seconds. The target locks before the flash.
stormPhase%=0
delay=4.6-0.65*difficulty%-0.07*round%
IF delay<1.3 delay=1.3
ENDPROC

DEF PROCstorm(dt)
IF stormPhase%=2 THEN
  trail+=dt/travel
  IF trail>=1 THEN
    IF ABS(launcher-lockX)<=32 THEN
      blocked%=TRUE:lost%=TRUE
    ELSE
      dodges%+=1
      IF dodgeBonus%<30 dodgeBonus%+=10
      PROCcharge
    ENDIF
  ENDIF
  ENDPROC
ENDIF
delay-=dt
IF delay>0 ENDPROC
IF stormPhase%=0 THEN
  lockX=launcher:stormPhase%=1
  delay=1.25-0.2*difficulty%
ELSE
  stormPhase%=2:originX=bugx:originY=bugy:trail=0
  travel=0.35+(originY-148)/840
ENDIF
ENDPROC

DEF PROCstormDraw
LOCAL x,y
IF stormPhase%=0 OR lost% ENDPROC
GCOL 0,2
REM The brackets show the whole danger zone including the collision margin.
LINE lockX-32,118,lockX-32,161
LINE lockX+32,118,lockX+32,161
IF stormPhase%=1 THEN
  CIRCLE bugx,bugy,32
  LINE bugx,bugy,lockX,148
  ENDPROC
ENDIF
x=originX+trail*(lockX-originX)
y=originY+trail*(148-originY)
CIRCLE FILL x,y,10
LINE x-18,y,x+18,y
LINE x,y-18,x,y+18
ENDPROC

DEF PROCdifficulty(value%)
IF value%<1 OR value%>3 ENDPROC
difficulty%=value%
PROCnew
ENDPROC

DEF PROChelpToggle
IF help% THEN
  help%=FALSE:paused%=helpPaused%
ELSE
  helpPaused%=paused%:help%=TRUE:paused%=TRUE
ENDIF
ENDPROC

DEF FNstreakBonus
=FNrunBonus(streak%-1)

DEF FNrunBonus(count%)
IF count%<0 count%=0
IF count%>4 count%=4
=count%*5

DEF PROCcontrol(key$)
LOCAL code%
IF LEN(key$)=0 OR lost% OR finished% OR paused% ENDPROC
code%=ASC(key$)
IF key$="a" OR key$="A" OR key$="z" OR key$="Z" OR code%=136 THEN
  direction%=-1:movetime=0.18
ENDIF
IF key$="d" OR key$="D" OR key$="x" OR key$="X" OR code%=137 THEN
  direction%=1:movetime=0.18
ENDIF
IF key$=" " OR key$="w" OR key$="W" OR code%=139 PROCfire
ENDPROC

DEF PROCfire
IF lost% OR finished% OR shot% OR paused% ENDPROC
shot%=TRUE:shots%+=1
boltx=launcher:bolty=156
ENDPROC

DEF FNaccuracy
IF shots%=0 THEN =100
=INT(hits%*100/shots%)

DEF FNlead
LOCAL tx,ty,tip,dir%
REM Predict the tip reaching the target on this 50 Hz course, including
REM a possible wall bounce. The mark only teaches aim, never steers a shot.
tx=bugx:ty=bugy:tip=156:dir%=bugdir%
WHILE tip<ty
  tx+=dir%*bugspeed*0.02
  IF tx>1140 tx=1140:dir%=-1:ty-=68
  IF tx<140 tx=140:dir%=1:ty-=68
  IF ty<=190 THEN =0
  tip+=620*0.02
ENDWHILE
=tx

DEF FNbeamHit(oldx,oldy,oldtip)
LOCAL axis%,position,speed,low,high,t0,t1,enter,leave,temp
REM Intersect both swept axes in time: a fast bug cannot slip through a beam.
REM The visible 220-unit beam is also its collision segment, behind its tip.
t0=0:t1=1
FOR axis%=0 TO 1
  IF axis%=0 THEN
    position=boltx-oldx:speed=oldx-bugx:low=-22:high=22
  ELSE
    position=oldtip-oldy:speed=(bolty-oldtip)-(bugy-oldy)
    low=-18:high=beamlength+18
  ENDIF
  IF speed=0 THEN
    IF position<low OR position>high THEN =FALSE
  ELSE
    enter=(low-position)/speed:leave=(high-position)/speed
    IF enter>leave THEN
      temp=enter:enter=leave:leave=temp
    ENDIF
    IF enter>t0 t0=enter
    IF leave<t1 t1=leave
    IF t0>t1 THEN =FALSE
  ENDIF
NEXT
=(t0<=1 AND t1>=0)

DEF FNnextAward
=25*round%+dropBonus%+FNrunBonus(streak%)+dodgeBonus%

DEF PROCphysics(dt)
LOCAL active,oldbolt,oldbugx,oldbugy
IF lost% OR finished% OR dt<=0 OR paused% ENDPROC
flash-=dt
IF flash<0 flash=0
active=dt
IF active>movetime active=movetime
IF active<0 active=0
launcher+=direction%*365*active
IF launcher<90 launcher=90
IF launcher>1190 launcher=1190
movetime-=dt
IF movetime<0 movetime=0
oldbugx=bugx:oldbugy=bugy
bugx+=bugdir%*bugspeed*dt
IF bugx>1140 THEN
  bugx=1140:bugdir%=-1:bugy-=68:dropBonus%+=5
ENDIF
IF bugx<140 THEN
  bugx=140:bugdir%=1:bugy-=68:dropBonus%+=5
ENDIF
IF shot% THEN
  oldbolt=bolty
  bolty+=620*dt
  IF FNbeamHit(oldbugx,oldbugy,oldbolt) THEN
    lastDrop%=dropBonus%:lastDodge%=dodgeBonus%
    PROCtryEntry(1)
    award%=FNnextAward:streak%+=1
    score%+=award%:hits%+=1
    flashx=bugx:flashy=bugy:flash=0.45
    IF streak%>peak% peak%=streak%
    IF storm% THEN
      IF score%>stormBest%(difficulty%) stormBest%(difficulty%)=score%
    ELSE
      IF score%>best% AND NOT challenge% best%=score%
    ENDIF
    IF challenge% marks$+="+"
    round%+=1
    PROCround
  ELSE
    IF bolty>935 THEN
      PROCtryEntry(0)
      shot%=FALSE:streak%=0
      IF challenge% marks$+="-"
      IF storm% THEN
        bugy-=68:dropBonus%+=5
      ENDIF
    ENDIF
  ENDIF
ENDIF
IF challenge% AND LEN(marks$)=10 THEN
  finished%=TRUE:flash=0
  IF score%>record%(difficulty%) THEN
    record%(difficulty%)=score%:recordHits%(difficulty%)=hits%
  ENDIF
ELSE
  IF bugy<=190 lost%=TRUE
  IF storm% AND NOT lost% PROCstorm(dt)
  IF lost% AND shot% PROCtryEntry(2)
ENDIF
ENDPROC

DEF PROCdraw
LOCAL tail,leg%,i%,starx%,stary%,radius,mode$,ready$,aim
CLS
REM The rail and warning line make the space between shot and breach readable.
GCOL 0,1
FOR i%=0 TO 35
  starx%=48+(i%*167 MOD 1184):stary%=240+(i%*109 MOD 592)
  PLOT 69,starx%,stary%
NEXT
GCOL 0,2
FOR i%=80 TO 1200 STEP 64
  LINE i%,190,i%+24,190
NEXT
GCOL 0,3
LINE 80,112,1200,112
FOR i%=80 TO 1200 STEP 80
  LINE i%,104,i%,112
NEXT
LINE launcher-20,122,launcher,148
LINE launcher,148,launcher+20,122
LINE launcher-20,122,launcher+20,122
RECTANGLE FILL launcher-3,146,6,14
IF NOT shot% AND NOT lost% AND NOT finished% THEN
  GCOL 0,2
  LINE launcher-6,165,launcher+6,165
  IF difficulty%=1 THEN
    aim=FNlead
    IF aim>0 THEN
      LINE aim-15,210,aim,195
      LINE aim+15,210,aim,195
      IF ABS(launcher-aim)<=22 CIRCLE aim,202,18
    ENDIF
  ENDIF
ENDIF
GCOL 0,3
IF shot% THEN
  tail=bolty-beamlength
  IF tail<156 tail=156
  LINE boltx,tail,boltx,bolty
ENDIF
IF bugy<330 THEN GCOL 0,2
MOVE bugx-18,bugy
DRAW bugx-9,bugy+12
DRAW bugx+9,bugy+12
DRAW bugx+18,bugy
DRAW bugx+9,bugy-12
DRAW bugx-9,bugy-12
DRAW bugx-18,bugy
FOR leg%=-1 TO 1 STEP 2
  LINE bugx+leg%*10,bugy+10,bugx+leg%*23,bugy+23
  LINE bugx+leg%*15,bugy-5,bugx+leg%*28,bugy-16
NEXT
CIRCLE FILL bugx-6,bugy+3,2
CIRCLE FILL bugx+6,bugy+3,2
IF storm% PROCstormDraw
IF flash>0 THEN
  GCOL 0,2
  radius=18+(0.45-flash)*70
  CIRCLE flashx,flashy,radius
  FOR i%=0 TO 7
    LINE flashx+radius*COS(i%*PI/4),flashy+radius*SIN(i%*PI/4),flashx+(radius+12)*COS(i%*PI/4),flashy+(radius+12)*SIN(i%*PI/4)
  NEXT
ENDIF
GCOL 0,0
RECTANGLE FILL 0,864,1280,160
RECTANGLE FILL 0,0,1280,96
COLOUR 2
PRINT TAB(0,0);"BUGZAP  SCORE ";score%;"  ROUND ";round%;TAB(33,0);"L Log"
COLOUR 3
IF challenge% THEN
  PRINT TAB(0,1);"TEN TRIES  ";marks$;STRING$(10-LEN(marks$),".");"  BEST ";record%(difficulty%)
ELSE
  IF storm% THEN
    PRINT TAB(0,1);"STORM Best ";stormBest%(difficulty%);"   Dodges ";dodges%
  ELSE
    PRINT TAB(0,1);"BEST ";best%;"  HIT RATE ";FNaccuracy;"%"
  ENDIF
ENDIF
IF difficulty%=1 THEN mode$="TRAINER"
IF difficulty%=2 THEN mode$="NORMAL"
IF difficulty%=3 THEN mode$="QUICK"
IF NOT finished% AND NOT lost% THEN
  IF storm% THEN
    PRINT TAB(0,2);"Value ";FNnextAward;"  D+";dropBonus%;" R+";FNrunBonus(streak%);" E+";dodgeBonus%
  ELSE
    PRINT TAB(0,2);"Value ";FNnextAward;"   Drop +";dropBonus%;"  Run +";FNrunBonus(streak%)
  ENDIF
ENDIF
IF shot% THEN ready$="BEAM IN FLIGHT" ELSE ready$="READY TO FIRE"
IF finished% ready$="COMPLETE"
COLOUR 2
PRINT TAB(0,3);mode$;"  STREAK ";streak%;"  ";ready$
IF NOT help% PROCfeedback
COLOUR 3
IF storm% THEN
  PRINT TAB(0,29);"Z/X SPACE fire P pause H help B normal"
ELSE
  PRINT TAB(0,29);"Z/X SPACE fire P pause H help B storm"
ENDIF
PRINT TAB(0,30);"1/2/3 speed R retry Q quit ";
IF challenge% THEN PRINT "C endless" ELSE PRINT "C ten tries"
IF finished% THEN
  GCOL 0,0:RECTANGLE FILL 64,320,1152,416
  GCOL 0,2:RECTANGLE 64,320,1152,416
  COLOUR 2:PRINT TAB(4,11);"TEN TRIES   ";mode$
  COLOUR 3:PRINT TAB(4,13);"Hits ";hits%;"/10   Longest streak ";peak%
  PRINT TAB(4,15);"Score ";score%;"    Best ";record%(difficulty%)
  PRINT TAB(4,17);"Best run had ";recordHits%(difficulty%);" hits."
  COLOUR 2:PRINT TAB(4,19);"R try again    C endless"
  PRINT TAB(4,20);"1/2/3 new speed    Q finish"
ENDIF
IF lost% THEN
  GCOL 0,0:RECTANGLE FILL 96,256,1088,160
  COLOUR 2
  IF blocked% THEN
    PRINT TAB(5,20);"CAUGHT BY A SPARK - R TO RETRY"
  ELSE
    PRINT TAB(5,20);"FIELD BREACHED - R TO RESTART"
  ENDIF
  COLOUR 3
  PRINT TAB(5,22);hits%;" hits from ";shots%;" shots."
ENDIF
IF paused% AND NOT help% THEN
  GCOL 0,0:RECTANGLE FILL 256,520,768,96
  COLOUR 2:PRINT TAB(9,13);"PAUSED - P resumes"
ENDIF
IF help% PROChelpDraw
ENDPROC

DEF PROCfeedback
IF finished% THEN PRINT TAB(0,4);"+ hit   - miss":ENDPROC
IF flash>0 THEN
  IF storm% THEN
    PRINT TAB(0,4);"HIT +";award%;"  D+";lastDrop%;" R+";FNstreakBonus;" E+";lastDodge%
  ELSE
    PRINT TAB(0,4);"HIT +";award%;"  Drop +";lastDrop%;"  Run +";FNstreakBonus
  ENDIF
  ENDPROC
ENDIF
IF lost% ENDPROC
IF storm% THEN
  IF stormPhase%>0 THEN
    IF ABS(launcher-lockX)<=32 THEN
      PRINT TAB(0,4);"DODGE NOW! Move outside the marks."
    ELSE
      PRINT TAB(0,4);"Stay clear until the spark lands."
    ENDIF
    ENDPROC
  ENDIF
  PRINT TAB(0,4);"Lock in ";INT(delay*10+0.99)/10;" s   Miss = drop   H help"
  ENDPROC
ENDIF
IF bugy<330 THEN PRINT TAB(0,4);"DANGER: stop the bug above the rail.":ENDPROC
IF difficulty%=1 THEN PRINT TAB(0,4);"Line up with V. Fire at the circle." ELSE PRINT TAB(0,4);"Each drop adds 5. How long to wait?"
ENDPROC

DEF PROChelpDraw
GCOL 0,0:RECTANGLE FILL 64,264,1152,616
GCOL 0,2:RECTANGLE 64,264,1152,616
COLOUR 2
PRINT TAB(4,5);"BUGZAP / RANGE GUIDE"
COLOUR 3
PRINT TAB(4,7);"Z/X or arrows move the launcher."
PRINT TAB(4,8);"SPACE fires one long beam."
PRINT TAB(4,9);"On 1, aim for V on the rail."
PRINT TAB(4,11);"Hit = 25 x round + bonuses"
PRINT TAB(4,12);"D drop +5   R run +5 up to +20"
PRINT TAB(4,13);"A miss ends your run."
COLOUR 2
PRINT TAB(4,15);"B storm / standard"
COLOUR 3
PRINT TAB(4,16);"Storm: dodge the spark. A miss"
PRINT TAB(4,17);"drops the bug. E dodge +10 to +30"
PRINT TAB(4,18);"on your next hit. It stops sparks."
PRINT TAB(4,20);"C starts ten tries or endless."
PRINT TAB(4,21);"1 trainer / 2 normal / 3 quick"
PRINT TAB(4,22);"H returns. P pauses. Q quits."
ENDPROC

REM A modal reader suspends the simulation. Returning restores the exact
REM prior pause/help state and excludes reading time from the accumulator.
DEF PROCreview
LOCAL key$,at%,oldest%
at%=historyCount%:oldest%=historyCount%-24+1
IF oldest%<1 oldest%=1
REPEAT
  PROCreviewDraw(at%)
  key$=GET$
  IF key$=CHR$(136) AND at%>oldest% at%-=1
  IF key$=CHR$(137) AND at%<historyCount% at%+=1
  IF key$="q" OR key$="Q" quit%=TRUE
UNTIL key$="l" OR key$="L" OR key$=" " OR quit%
ENDPROC

REM Record potential points before the round advances or a miss ends a run.
DEF PROCtryEntry(result%)
LOCAL k%
k%=historyCount% MOD 24:historyCount%+=1
tryRun%(k%)=historyRun%:tryMode%(k%)=historyMode%:tryLevel%(k%)=historyLevel%
tryNumber%(k%)=shots%:tryRound%(k%)=round%:tryResult%(k%)=result%
tryDrop%(k%)=dropBonus%:tryRunBonus%(k%)=FNrunBonus(streak%):tryDodge%(k%)=dodgeBonus%
tryTotal%(k%)=score%
IF result%=1 tryTotal%(k%)+=FNnextAward
ENDPROC

DEF PROCreviewDraw(at%)
LOCAL k%,value%,earned%,i%,first%,mode$
CLS
COLOUR 2:PRINT TAB(1,1);"BUGZAP / REVIEW";TAB(24,1);at%;"/";historyCount%
COLOUR 3
IF shot% AND NOT lost% PRINT TAB(1,3);"Current attempt still in flight."
IF at%=0 THEN
  PRINT TAB(1,9);"No attempts to review yet."
  PRINT TAB(1,12);"Try C for ten attempts."
  PRINT TAB(1,14);"Use L after the last one."
ELSE
  k%=(at%-1) MOD 24
  mode$="Endless"
  IF tryMode%(k%)=1 mode$="Ten tries"
  IF tryMode%(k%)=2 mode$="Storm"
  PRINT TAB(1,5);"Game ";tryRun%(k%);TAB(14,5);mode$;TAB(28,5);"Speed ";tryLevel%(k%)
  PRINT TAB(1,7);"Try ";tryNumber%(k%);TAB(14,7);"Round ";tryRound%(k%)
  value%=25*tryRound%(k%)+tryDrop%(k%)+tryRunBonus%(k%)+tryDodge%(k%)
  earned%=0
  COLOUR 2
  CASE tryResult%(k%) OF
    WHEN 1:PRINT TAB(1,9);"Hit":earned%=value%
    WHEN 0:PRINT TAB(1,9);"Miss. Streak reset."
    WHEN 2:PRINT TAB(1,9);"Interrupted before the result."
  ENDCASE
  COLOUR 3
  PRINT TAB(1,12);"Base 25 x ";tryRound%(k%);TAB(25,12);25*tryRound%(k%)
  PRINT TAB(1,13);"Drops";TAB(24,13);"+";tryDrop%(k%)
  PRINT TAB(1,14);"Streak";TAB(24,14);"+";tryRunBonus%(k%)
  PRINT TAB(1,15);"Dodges";TAB(24,15);"+";tryDodge%(k%)
  PRINT TAB(1,17);"Value ";value%;TAB(21,17);"Earned ";earned%
  COLOUR 2:PRINT TAB(1,19);"Score after try ";tryTotal%(k%)
  IF tryResult%(k%)=0 AND tryMode%(k%)=2 PRINT TAB(1,21);"Storm miss adds one more drop."
  first%=historyCount%-23
  IF first%<1 first%=1
  FOR i%=first% TO historyCount%
    COLOUR 3
    IF i%=at% THEN COLOUR 2:PRINT TAB(2+i%-first%,23);"v"
    PRINT TAB(2+i%-first%,24);MID$("-+.",tryResult%((i%-1) MOD 24)+1,1);
  NEXT
  COLOUR 3:PRINT TAB(1,25);"+ hit    - miss    . interrupted"
ENDIF
COLOUR 3:PRINT TAB(1,27);"Left older   Right newer   Last 24"
COLOUR 2:PRINT TAB(1,29);"L or Space back             Q quit"
ENDPROC
