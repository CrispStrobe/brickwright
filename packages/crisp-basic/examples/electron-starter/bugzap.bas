REM SPDX-License-Identifier: BSD-3-Clause
REM Original new work: Bugzap, a sparse beam-and-bug arcade game.
lang%=0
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
  IF key$="t" OR key$="T" THEN
    PROCtimingLab
    PROCdraw
    debt%=0:last%=TIME:paint%=last%
  ENDIF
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
PRINT FNtr$("Bugzap signed off.","Bugzap beendet.")
ENDPROC

DEF PROCsetup
historyCount%=0:historyRun%=0
quit%=FALSE:best%=0:practice%=FALSE
beamlength=220
relay%=FALSE:relayBest%=0:relayLimit%=0
DIM relayPoints%(6),relayAt%(6),relayOutcome%(6),relayGuide%(6)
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

REM One model for the live field, practice and forecast. The caller owns
REM scoring, records and loss checks. Return 1 for contact, 2 for a miss.
DEF FNflight(dt)
LOCAL oldbolt,oldbugx,oldbugy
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
  IF FNbeamHit(oldbugx,oldbugy,oldbolt) THEN =1
  IF bolty>935 THEN =2
ENDIF
=0

DEF PROCphysics(dt)
LOCAL active,flight%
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
flight%=FNflight(dt)
IF flight%=1 THEN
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
ENDIF
IF flight%=2 THEN
  PROCtryEntry(0)
  shot%=FALSE:streak%=0
  IF challenge% marks$+="-"
  IF storm% THEN
    bugy-=68:dropBonus%+=5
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
  IF difficulty%=1 OR practice% THEN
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
IF practice% THEN PROClabPanel:ENDPROC
COLOUR 2
PRINT TAB(0,0);FNtr$("BUGZAP  SCORE ","BUGZAP  PUNKTE ");score%;FNtr$("  ROUND ","  RUNDE ");round%;TAB(33,0);FNtr$("L Log","L Log")
COLOUR 3
IF challenge% THEN
  PRINT TAB(0,1);FNtr$("TEN TRIES  ","10 MAL     ");marks$;STRING$(10-LEN(marks$),".");FNtr$("  BEST ","  REKORD ");record%(difficulty%)
ELSE
  IF storm% THEN
    PRINT TAB(0,1);FNtr$("STORM Best ","STURM Rekord ");stormBest%(difficulty%);FNtr$("   Dodges ","   Entkommen ");dodges%
  ELSE
    PRINT TAB(0,1);FNtr$("BEST ","REKORD ");best%;FNtr$("  HIT RATE ","  TREFFER ");FNaccuracy;"%"
  ENDIF
ENDIF
IF difficulty%=1 THEN mode$=FNtr$("TRAINER","ÜBUNG")
IF difficulty%=2 THEN mode$="NORMAL"
IF difficulty%=3 THEN mode$=FNtr$("QUICK","SCHNELL")
IF NOT finished% AND NOT lost% THEN
  IF storm% THEN
    PRINT TAB(0,2);FNtr$("Value ","Wert ");FNnextAward;"  D+";dropBonus%;" R+";FNrunBonus(streak%);" E+";dodgeBonus%
  ELSE
    PRINT TAB(0,2);FNtr$("Value ","Wert ");FNnextAward;FNtr$("   Drop +","   Fall +");dropBonus%;FNtr$("  Run +","  Serie +");FNrunBonus(streak%)
  ENDIF
ENDIF
IF shot% THEN ready$=FNtr$("BEAM IN FLIGHT","STRAHL AKTIV") ELSE ready$=FNtr$("READY TO FIRE","BEREIT")
IF finished% ready$=FNtr$("COMPLETE","FERTIG")
COLOUR 2
PRINT TAB(0,3);mode$;FNtr$("  STREAK ","  SERIE ");streak%;"  ";ready$
IF NOT help% PROCfeedback
COLOUR 3
IF storm% THEN
  PRINT TAB(0,29);FNtr$("Z/X SPACE fire P pause H help B normal","Z/X Leer feuern P Pause H Hilfe B aus")
ELSE
  PRINT TAB(0,29);FNtr$("Z/X SPACE fire P pause H help B storm","Z/X Leer feuern P Pause H Hilfe B Sturm")
ENDIF
PRINT TAB(0,30);FNtr$("123 speed R new T lab Q end ","123 Tempo R neu T Labor Q Ende ");
IF challenge% THEN PRINT FNtr$("C endless","C endlos") ELSE PRINT FNtr$("C ten tries","C 10 Mal")
IF finished% THEN
  GCOL 0,0:RECTANGLE FILL 64,320,1152,416
  GCOL 0,2:RECTANGLE 64,320,1152,416
  COLOUR 2:PRINT TAB(4,11);FNtr$("TEN TRIES   ","10 VERSUCHE   ");mode$
  COLOUR 3:PRINT TAB(4,13);FNtr$("Hits ","Treffer ");hits%;FNtr$("/10   Longest streak ","/10   Beste Serie ");peak%
  PRINT TAB(4,15);FNtr$("Score ","Punkte ");score%;FNtr$("    Best ","    Rekord ");record%(difficulty%)
  PRINT TAB(4,17);FNtr$("Best run had ","Im besten Spiel ");recordHits%(difficulty%);FNtr$(" hits."," Treffer.")
  COLOUR 2:PRINT TAB(4,19);FNtr$("R try again    C endless","R noch mal    C endlos")
  PRINT TAB(4,20);FNtr$("1/2/3 new speed    Q finish","1/2/3 neues Tempo   Q Ende")
ENDIF
IF lost% THEN
  GCOL 0,0:RECTANGLE FILL 96,256,1088,160
  COLOUR 2
  IF blocked% THEN
    PRINT TAB(5,20);FNtr$("CAUGHT BY A SPARK - R TO RETRY","FUNKE TRIFFT DICH - R NEU")
  ELSE
    PRINT TAB(5,20);FNtr$("FIELD BREACHED - R TO RESTART","LINIE ERREICHT - R NEUSTART")
  ENDIF
  COLOUR 3
  PRINT TAB(5,22);hits%;FNtr$(" hits from "," Treffer bei ");shots%;FNtr$(" shots."," Versuchen.")
ENDIF
IF paused% AND NOT help% THEN
  GCOL 0,0:RECTANGLE FILL 256,520,768,96
  COLOUR 2:PRINT TAB(9,13);FNtr$("PAUSED - P resumes","PAUSE - P weiter")
ENDIF
IF help% PROChelpDraw
ENDPROC

DEF PROCfeedback
IF finished% THEN PRINT TAB(0,4);FNtr$("+ hit   - miss","+ Treffer   - vorbei"):ENDPROC
IF flash>0 THEN
  IF storm% THEN
    PRINT TAB(0,4);FNtr$("HIT +","TREFFER +");award%;"  D+";lastDrop%;" R+";FNstreakBonus;" E+";lastDodge%
  ELSE
    PRINT TAB(0,4);FNtr$("HIT +","TREFFER +");award%;FNtr$("  Drop +","  Fall +");lastDrop%;FNtr$("  Run +","  Serie +");FNstreakBonus
  ENDIF
  ENDPROC
ENDIF
IF lost% ENDPROC
IF storm% THEN
  IF stormPhase%>0 THEN
    IF ABS(launcher-lockX)<=32 THEN
      PRINT TAB(0,4);FNtr$("DODGE NOW! Move outside the marks.","AUSWEICHEN! Raus aus der Markierung.")
    ELSE
      PRINT TAB(0,4);FNtr$("Stay clear until the spark lands.","Warte, bis der Funke landet.")
    ENDIF
    ENDPROC
  ENDIF
  PRINT TAB(0,4);FNtr$("Lock in ","Ziel in ");INT(delay*10+0.99)/10;FNtr$(" s   Miss = drop   H help"," s  Daneben = Fall  H Hilfe")
  ENDPROC
ENDIF
IF bugy<330 THEN PRINT TAB(0,4);FNtr$("DANGER: stop the bug above the rail.","ACHTUNG! Vor der Linie treffen!"):ENDPROC
IF difficulty%=1 THEN PRINT TAB(0,4);FNtr$("Line up with V. Fire at the circle.","Auf V zielen. Beim Kreis feuern.") ELSE PRINT TAB(0,4);FNtr$("Each drop adds 5. How long to wait?","Je Fall +5. Wie lange wartest du?")
ENDPROC

DEF PROChelpDraw
GCOL 0,0:RECTANGLE FILL 64,264,1152,616
GCOL 0,2:RECTANGLE 64,264,1152,616
COLOUR 2
PRINT TAB(4,5);FNtr$("BUGZAP / RANGE GUIDE","BUGZAP / ANLEITUNG")
COLOUR 3
PRINT TAB(4,7);FNtr$("Z/X or arrows move the launcher.","Mit Z/X oder Pfeilen bewegen.")
PRINT TAB(4,8);FNtr$("SPACE fires one long beam.","Leer sendet einen Lichtstrahl.")
PRINT TAB(4,9);FNtr$("On 1, aim for V on the rail.","Bei 1 auf V an der Linie zielen.")
PRINT TAB(4,11);FNtr$("Hit = 25 x round + bonuses","Wert = 25 x Runde plus Boni")
PRINT TAB(4,12);FNtr$("D drop +5   R run +5 up to +20","D Fall +5   R Serie +5 bis +20")
PRINT TAB(4,13);FNtr$("A miss ends your run.","Daneben? Die Serie endet.")
PRINT TAB(4,14);FNtr$("T timing lab. Resets this run.","T Zeitlabor. Startet neu.")
COLOUR 2
PRINT TAB(4,15);FNtr$("B storm / standard","B Sturm / normal")
COLOUR 3
PRINT TAB(4,16);FNtr$("Storm: dodge the spark. A miss","Sturm: Weiche dem Funken aus.")
PRINT TAB(4,17);FNtr$("drops the bug. E dodge +10 to +30","Daneben? Bug sinkt! E Ausweichen")
PRINT TAB(4,18);FNtr$("on your next hit. It stops sparks.","+10 bis +30 beim nächsten Treffer.")
PRINT TAB(4,20);FNtr$("C starts ten tries or endless.","C startet 10 Mal oder endlos.")
PRINT TAB(4,21);FNtr$("1 trainer / 2 normal / 3 quick","1 Übung / 2 normal / 3 schnell")
PRINT TAB(4,22);FNtr$("H returns. P pauses. Q quits.","H zurück. P Pause. Q Ende.")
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
COLOUR 2:PRINT TAB(1,1);FNtr$("BUGZAP / REVIEW","BUGZAP / RÜCKBLICK");TAB(24,1);at%;"/";historyCount%
COLOUR 3
IF shot% AND NOT lost% PRINT TAB(1,3);FNtr$("Current attempt still in flight.","Aktueller Versuch läuft noch.")
IF at%=0 THEN
  PRINT TAB(1,9);FNtr$("No attempts to review yet.","Noch keine Versuche.")
  PRINT TAB(1,12);FNtr$("Try C for ten attempts.","C startet zehn Versuche.")
  PRINT TAB(1,14);FNtr$("Use L after the last one.","Drücke nach dem letzten Versuch L.")
ELSE
  k%=(at%-1) MOD 24
  mode$=FNtr$("Endless","Endlos")
  IF tryMode%(k%)=1 mode$=FNtr$("Ten tries","Zehn Mal")
  IF tryMode%(k%)=2 mode$=FNtr$("Storm","Sturm")
  PRINT TAB(1,5);FNtr$("Game ","Spiel ");tryRun%(k%);TAB(14,5);mode$;TAB(28,5);FNtr$("Speed ","Tempo ");tryLevel%(k%)
  PRINT TAB(1,7);FNtr$("Try ","Versuch ");tryNumber%(k%);TAB(14,7);FNtr$("Round ","Runde ");tryRound%(k%)
  value%=25*tryRound%(k%)+tryDrop%(k%)+tryRunBonus%(k%)+tryDodge%(k%)
  earned%=0
  COLOUR 2
  CASE tryResult%(k%) OF
    WHEN 1:PRINT TAB(1,9);FNtr$("Hit","Treffer"):earned%=value%
    WHEN 0:PRINT TAB(1,9);FNtr$("Miss. Streak reset.","Daneben. Die Serie endet.")
    WHEN 2:PRINT TAB(1,9);FNtr$("Interrupted before the result.","Vor dem Ergebnis abgebrochen.")
  ENDCASE
  COLOUR 3
  PRINT TAB(1,12);FNtr$("Base 25 x ","Basis 25 x ");tryRound%(k%);TAB(25,12);25*tryRound%(k%)
  PRINT TAB(1,13);FNtr$("Drops","Sinken");TAB(24,13);"+";tryDrop%(k%)
  PRINT TAB(1,14);FNtr$("Streak","Serie");TAB(24,14);"+";tryRunBonus%(k%)
  PRINT TAB(1,15);FNtr$("Dodges","Ausweichen");TAB(24,15);"+";tryDodge%(k%)
  PRINT TAB(1,17);FNtr$("Value ","Wert ");value%;TAB(21,17);FNtr$("Earned ","Erzielt ");earned%
  COLOUR 2:PRINT TAB(1,19);FNtr$("Score after try ","Punkte danach ");tryTotal%(k%)
  IF tryResult%(k%)=0 AND tryMode%(k%)=2 PRINT TAB(1,21);FNtr$("Storm miss adds one more drop.","Im Sturm sinkt er bei Fehlschuss.")
  first%=historyCount%-23
  IF first%<1 first%=1
  FOR i%=first% TO historyCount%
    COLOUR 3
    IF i%=at% THEN COLOUR 2:PRINT TAB(2+i%-first%,23);"v"
    PRINT TAB(2+i%-first%,24);MID$("-+.",tryResult%((i%-1) MOD 24)+1,1);
  NEXT
  COLOUR 3:PRINT TAB(1,25);FNtr$("+ hit    - miss    . interrupted","+ Treffer   - daneben   . Abbruch")
ENDIF
COLOUR 3:PRINT TAB(1,27);FNtr$("Left older   Right newer   Last 24","Links älter  Rechts neuer   Letzte 24")
COLOUR 2:PRINT TAB(1,29);FNtr$("L or Space back             Q quit","L oder Leer zurück          Q Ende")
ENDPROC

REM A practice visit starts fresh. Only an interrupted real attempt goes
REM in the log. Relay practice keeps a separate best for this session.
DEF PROCtimingLab
LOCAL key$,originalSpeed%,wasStorm%,wasChallenge%,last%,now%,debt%,paint%
originalSpeed%=difficulty%:wasStorm%=storm%:wasChallenge%=challenge%
IF shot% AND NOT lost% PROCtryEntry(2)
PROClabStart(1):PROCdraw
last%=TIME:paint%=last%:debt%=0
REPEAT
  key$=INKEY$(1)
  now%=TIME
  IF labLive% debt%+=now%-last%
  last%=now%
  IF debt%>20 debt%=20
  IF debt%>=2 PROClabStep(debt% DIV 2):debt%=debt% MOD 2
  IF key$="q" OR key$="Q" quit%=TRUE
  IF key$=" " AND NOT shot% AND labResult%=0 SOUND 1,-9,176,2
  IF key$<>"" PROClabKey(key$)
  IF NOT labLive% debt%=0
  IF key$<>"" OR (labLive% AND now%-paint%>=5) OR labRefresh% THEN
    PROCdraw
    paint%=now%:labRefresh%=FALSE
  ENDIF
UNTIL quit% OR key$="t" OR key$="T"
practice%=FALSE:relay%=FALSE:storm%=wasStorm%:challenge%=wasChallenge%
shot%=FALSE:difficulty%=originalSpeed%
PROCnew
ENDPROC

DEF PROClabStart(scene%)
practice%=TRUE:relay%=FALSE:labLive%=FALSE:labRefresh%=FALSE
labScene%=scene%:labFrame%=0:labResult%=0
storm%=FALSE:challenge%=FALSE:help%=FALSE:flash=0
finished%=FALSE:lost%=FALSE:paused%=FALSE
streak%=0:difficulty%=2:round%=scene%*2-1
PROCround
boltx=0:bolty=0
CASE scene% OF
  WHEN 1:bugx=375:launcher=640
  WHEN 2:bugx=1100:bugy=674:dropBonus%=10:launcher=1120
  WHEN 3:bugx=1060:bugy=198:dropBonus%=45:launcher=1140
ENDCASE
ENDPROC

REM The second lap mirrors each scene and shortens the launch window.
REM Count only active simulation frames. Reading and review take no time.
DEF PROCrelayStart
relayTurn%=1:relayTotal%=0:relayRun%=0:relayHits%=0
relayRecord%=FALSE
PROCrelayRound
ENDPROC

DEF PROCrelayRound
PROClabStart(1+((relayTurn%-1) MOD 3))
relay%=TRUE:streak%=relayRun%
CASE labScene% OF
  WHEN 1:relayLimit%=90
  WHEN 2:relayLimit%=45
  WHEN 3:relayLimit%=22
ENDCASE
IF relayTurn%>3 THEN
  bugx=1280-bugx:launcher=1280-launcher:bugdir%=-bugdir%
  relayLimit%=relayLimit%*4 DIV 5
ENDIF
relayAt%(relayTurn%)=-1
ENDPROC

DEF PROCrelayFinish
LOCAL i%
relayOutcome%(relayTurn%)=labResult%
relayPoints%(relayTurn%)=0
IF labResult%=1 THEN
  relayPoints%(relayTurn%)=FNnextAward
  relayTotal%+=relayPoints%(relayTurn%)
  relayRun%+=1:relayHits%+=1
ELSE
  relayRun%=0
ENDIF
IF relayTurn%=6 AND relayTotal%>relayBest% THEN
  relayBest%=relayTotal%:relayRecord%=TRUE
  FOR i%=1 TO 6
    relayGuide%(i%)=-1
    IF relayOutcome%(i%)=1 relayGuide%(i%)=relayAt%(i%)
  NEXT
ENDIF
ENDPROC

DEF PROClabKey(key$)
IF key$="m" OR key$="M" THEN
  IF relay% THEN PROClabStart(1) ELSE PROCrelayStart
  ENDPROC
ENDIF
IF relay% THEN
  IF key$="r" OR key$="R" THEN PROCrelayStart:ENDPROC
  IF key$="1" OR key$="2" OR key$="3" ENDPROC
  IF key$=CHR$(13) AND labResult%<>0 AND relayTurn%<6 THEN
    relayTurn%+=1:PROCrelayRound
    ENDPROC
  ENDIF
ENDIF
IF key$="r" OR key$="R" THEN PROClabStart(labScene%):ENDPROC
IF key$="1" OR key$="2" OR key$="3" THEN PROClabStart(VAL(key$)):ENDPROC
IF labResult%<>0 ENDPROC
IF key$="p" OR key$="P" labLive%=NOT labLive%
IF key$="n" OR key$="N" labLive%=FALSE:PROClabStep(1)
IF key$="j" OR key$="J" labLive%=FALSE:PROClabStep(10)
IF shot% OR labResult%<>0 ENDPROC
IF key$="z" OR key$="Z" OR key$=CHR$(136) launcher-=20
IF key$="x" OR key$="X" OR key$=CHR$(137) launcher+=20
IF launcher<90 launcher=90
IF launcher>1190 launcher=1190
IF key$=" " THEN
  shot%=TRUE:boltx=launcher:bolty=156
  IF relay% relayAt%(relayTurn%)=labFrame%
ENDIF
ENDPROC

DEF FNlabFrame
LOCAL outcome%
outcome%=FNflight(0.02)
IF outcome%<>1 AND bugy<=190 THEN =3
=outcome%

DEF PROClabStep(count%)
WHILE count%>0 AND labResult%=0
  labFrame%+=1:count%-=1
  labResult%=FNlabFrame
  IF relay% AND NOT shot% AND labFrame%>=relayLimit% labResult%=4
  IF labResult%<>0 THEN
    labLive%=FALSE:labRefresh%=TRUE
    IF relay% PROCrelayFinish
  ENDIF
ENDWHILE
ENDPROC

REM Forecast an immediate launch, or continue the current beam. Save only
REM the fields changed by FNflight and restore them before accepting input.
DEF PROClabForecast
LOCAL x,y,dir%,drop%,beam%,bx,by
x=bugx:y=bugy:dir%=bugdir%:drop%=dropBonus%
beam%=shot%:bx=boltx:by=bolty
IF NOT shot% shot%=TRUE:boltx=launcher:bolty=156
forecastSteps%=0
REPEAT
  forecastSteps%+=1
  forecast%=FNlabFrame
UNTIL forecast%<>0
forecastX=bugx:forecastY=bugy:forecastValue%=FNnextAward
bugx=x:bugy=y:bugdir%=dir%:dropBonus%=drop%
shot%=beam%:boltx=bx:bolty=by
ENDPROC

DEF PROClabPanel
LOCAL caption$,outcome%,value%,state$,cue$
IF relay% THEN PROCrelayPanel:ENDPROC
state$=FNtr$("FROZEN","PAUSE")
IF labLive% state$=FNtr$("LIVE","LÄUFT")
IF labResult%<>0 state$=FNtr$("RESULT","ZIEL")
COLOUR 2
PRINT TAB(0,0);FNtr$("TIMING LAB ","ZEITLABOR ");labScene%;"  ";state$;TAB(25,0);FNtr$("Frame ","Bild ");labFrame%
COLOUR 3
PRINT TAB(0,1);FNtr$("1 Timing  2 Bounce  3 Drop  M Relay","1 Warten  2 Wende  3 Fall  M Staffel")
IF labResult%=0 THEN
  PROClabForecast
  outcome%=forecast%:value%=forecastValue%
  caption$=FNtr$("Fire now","Jetzt")
  IF shot% caption$=FNtr$("In flight","Im Flug")
  GCOL 0,2
  CIRCLE forecastX,forecastY,25
  PRINT TAB(0,2);FNtr$("Ring marks bug at beam end or breach.","Ring zeigt Ziel am Ende der Aktion.")
ELSE
  outcome%=labResult%:value%=FNnextAward:caption$=FNtr$("Result","Ergebnis")
  PRINT TAB(0,2);FNtr$("Practice only. Records unchanged.","Übung ohne Eintrag in die Rekorde.")
ENDIF
COLOUR 2
CASE outcome% OF
  WHEN 1:cue$=FNtr$("Hit +","Treffer +")+STR$(value%)
  WHEN 2:cue$=FNtr$("Miss","Daneben")
  WHEN 3:cue$=FNtr$("Breach","Zu tief")
ENDCASE
IF labResult%=0 cue$+=" in "+STR$(forecastSteps%*20)+" ms"
PRINT TAB(0,3);caption$;"   ";cue$
COLOUR 3
IF labResult%<>0 THEN
  CASE labResult% OF
    WHEN 1:PRINT TAB(0,4);FNtr$("Base ","Basis ");round%*25;FNtr$("   Drop +","   Fall +");dropBonus%;FNtr$("   R retry","   R neu")
    WHEN 2:PRINT TAB(0,4);FNtr$("Retry. Line up with V or wait.","Nochmal. Auf V zielen oder warten.")
    WHEN 3:PRINT TAB(0,4);FNtr$("Too late. Try an earlier frame.","Zu spät. Versuche es früher.")
  ENDCASE
ELSE
  IF shot% THEN
    PRINT TAB(0,4);FNtr$("N single step or P to watch it fly.","N Einzelbild oder P für den Flug.")
  ELSE
    IF bugy<330 THEN
      PRINT TAB(0,4);FNtr$("Last pass! Hit before the next drop.","Letzte Chance vor dem nächsten Fall!")
    ELSE
      PRINT TAB(0,4);FNtr$("Z/X aim for V. Space starts the beam.","Z/X zum V. Leer startet den Strahl.")
    ENDIF
  ENDIF
ENDIF
PRINT TAB(0,29);FNtr$("N step  J +10  P run/pause  R retry","N Schritt J +10 P Start/Pause R neu")
PRINT TAB(0,30);FNtr$("Z/X aim   Space fire   T new game   Q","Z/X zielen  Leer feuern  T neu  Q Ende")
ENDPROC

DEF FNrelayResult$(code%)
CASE code% OF
  WHEN 1:=FNtr$("Hit","Treffer")
  WHEN 2:=FNtr$("Miss","Daneben")
  WHEN 3:=FNtr$("Breach","Zu tief")
  WHEN 4:=FNtr$("Time up","Zeit um")
ENDCASE
=""

REM The bar drains in simulation time. A tick recalls a successful
REM launch from the best complete relay, even when it was at frame 0.
DEF PROCrelayGauge
LOCAL x%,target%
GCOL 0,1:RECTANGLE 48,842,1184,13
x%=1180*(relayLimit%-labFrame%) DIV relayLimit%
GCOL 0,2:RECTANGLE FILL 50,844,x%,9
target%=relayGuide%(relayTurn%)
IF relayBest%>0 AND target%>=0 THEN
  x%=1230-1180*target% DIV relayLimit%
  GCOL 0,3:RECTANGLE FILL x%-2,837,4,23
  PRINT TAB(27,2);FNtr$("Best at ","Bestbild ");target%
ENDIF
ENDPROC

DEF PROCrelayPanel
LOCAL mode$,i%,when$
IF labResult%<>0 AND relayTurn%=6 THEN
  CLS
  COLOUR 2:PRINT TAB(1,1);FNtr$("RELAY RESULTS","STAFFELERGEBNIS");TAB(24,1);FNtr$("Hits ","Treffer ");relayHits%;"/6"
  COLOUR 3:PRINT TAB(1,4);FNtr$("Leg    Fired at    Result     Points","Lauf   Startbild   Ergebnis   Punkte")
  FOR i%=1 TO 6
    when$="-"
    IF relayAt%(i%)>=0 when$=STR$(relayAt%(i%))
    PRINT TAB(2,4+i%*2);i%;TAB(10,4+i%*2);when$;TAB(20,4+i%*2);FNrelayResult$(relayOutcome%(i%));TAB(32,4+i%*2);relayPoints%(i%)
  NEXT
  COLOUR 2:PRINT TAB(1,19);FNtr$("Total ","Gesamt ");relayTotal%;TAB(20,19);FNtr$("Best ","Rekord ");relayBest%
  IF relayRecord% PRINT TAB(1,21);FNtr$("New personal best this session!","Neuer Rekord in dieser Sitzung!")
  COLOUR 3
  IF relayBest%>0 THEN
    PRINT TAB(1,24);FNtr$("Ticks show hits from your best run.","Striche zeigen deine Rekordtreffer.")
  ELSE
    PRINT TAB(1,24);FNtr$("Try a different launch frame.","Versuche ein anderes Startbild.")
  ENDIF
  PRINT TAB(1,26);FNtr$("R retry all six   M solo practice","R alle sechs neu  M einzeln üben")
  PRINT TAB(1,28);FNtr$("T new game   Q quit","T neues Spiel   Q Ende")
  ENDPROC
ENDIF
mode$=FNtr$("PAUSED","PAUSE")
IF labLive% mode$=FNtr$("LIVE","LÄUFT")
IF labResult%<>0 mode$=FNtr$("RESULT","ZIEL")
COLOUR 2:PRINT TAB(0,0);FNtr$("RELAY ","STAFFEL ");relayTurn%;"/6  ";mode$;TAB(24,0);FNtr$("Frame ","Bild ");labFrame%
COLOUR 3:PRINT TAB(0,1);FNtr$("Total ","Gesamt ");relayTotal%;TAB(14,1);FNtr$("Best ","Rekord ");relayBest%;TAB(28,1);FNtr$("Hits ","Treffer ");relayHits%
IF labResult%<>0 THEN
  COLOUR 2:PRINT TAB(0,2);FNrelayResult$(labResult%);" +";relayPoints%(relayTurn%);FNtr$("  Streak ","  Serie ");relayRun%
  COLOUR 3
  IF labResult%=1 THEN
    PRINT TAB(0,3);FNtr$("Base ","Basis ");round%*25;FNtr$(" Drop +"," Fall +");dropBonus%;FNtr$(" Run +"," Serie +");FNrunBonus(streak%)
  ELSE
    PRINT TAB(0,3);FNtr$("Fire before zero. Aim for the V.","Vor Null feuern. Ziele auf das V.")
  ENDIF
  COLOUR 2:PRINT TAB(0,4);FNtr$("Return for the next leg","Enter für den nächsten Lauf")
ELSE
  IF shot% THEN
    PRINT TAB(0,2);FNtr$("Fired at frame ","Start in Bild ");relayAt%(relayTurn%)
    PRINT TAB(0,3);FNtr$("P watch or J skip ten frames","P zuschauen oder J zehn Bilder vor")
  ELSE
    PRINT TAB(0,2);FNtr$("Frames left to fire ","Zeitfenster in Bildern ");relayLimit%-labFrame%
    PROCrelayGauge
    IF relayTurn%>3 THEN
      PRINT TAB(0,3);FNtr$("Mirrored! Z/X aim for V. Space fires.","Gespiegelt! Z/X zum V. Leer feuert.")
    ELSE
      PRINT TAB(0,3);FNtr$("Z/X aim for V. Fire before zero.","Z/X zum V. Vor Null feuern.")
    ENDIF
  ENDIF
  COLOUR 2:PRINT TAB(0,4);FNtr$("Hit value ","Trefferwert ");FNnextAward;FNtr$("  Streak ","  Serie ");relayRun%
ENDIF
COLOUR 3:PRINT TAB(0,29);FNtr$("P run/pause  N step  J +10  Space fire","P Start/Pause N +1 J +10 Leer feuern")
PRINT TAB(0,30);FNtr$("R restart   M solo   T new game   Q","R neu   M einzeln   T Spiel   Q Ende")
ENDPROC

REM Set lang% at the top to 0 for English or 1 for Deutsch.
DEF FNtr$(en$,de$)
IF lang%=1 THEN =de$
=en$
