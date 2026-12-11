REM SPDX-License-Identifier: BSD-3-Clause
REM Original new work: a two-key kaleidoscope and a geometry studio.
lang%=0
PROCmain
END

DEF PROCmain
LOCAL key$,seed%
MODE 9
OFF
COLOUR 0,10,15,27
COLOUR 7,233,239,245
COLOUR 8,87,220,204
COLOUR 9,255,201,85
COLOUR 128:COLOUR 7
seed%=RND(-1-ABS(TIME MOD 1000000))
PROCpatternNew
REPEAT
  key$=FNpatternUpper$(INKEY$(3))
  IF key$<>"" AND key$<>"Q" PROCpatternKey(key$)
  IF key$<>"Q" AND NOT patternHelp% AND NOT patternPaused% AND patternGroups%<160 PROCpatternAdvance(4)
UNTIL key$="Q"
ON
ENDPROC

DEF PROCpatternInit
patternSaved%=FALSE:patternHelp%=FALSE:patternNotice$=""
PROCpatternRandom
ENDPROC

DEF PROCpatternRandom
patternGuide%=FALSE
patternPalette%=RND(4)
patternFamily%=RND(3)
patternOuter=280+RND(56)
patternTurn%=2+RND(11)
patternPhase=RND(1)*2*PI
patternRipple%=3+RND(9)
patternMirror%=TRUE:patternPaused%=FALSE:patternFull%=FALSE
patternDigit$="":patternPair$=""
patternGroups%=0:patternBatches%=0
ENDPROC

DEF PROCpatternNew
PROCpatternInit
PROCpatternScreen
ENDPROC

DEF PROCpatternPair(pair$)
LOCAL oldPalette%,full%
oldPalette%=patternPalette%:full%=patternFull%
PROCpatternRandom
REM The two keys nudge a new random design. The same pair can vary.
patternPair$=pair$:patternFamily%=4:patternFull%=full%
patternTurn%+=VAL(LEFT$(pair$,1))
patternRipple%+=VAL(RIGHT$(pair$,1))
IF patternPalette%=oldPalette% patternPalette%=1+oldPalette% MOD 4
ENDPROC

REM The bookmark stores a recipe and the exact construction step.
REM The display size belongs to the viewer and stays as it is.
DEF PROCpatternSave
savedFamily%=patternFamily%:savedTurn%=patternTurn%:savedRipple%=patternRipple%
savedPalette%=patternPalette%:savedMirror%=patternMirror%
savedPair$=patternPair$:savedGroups%=patternGroups%
savedPhase=patternPhase:savedOuter=patternOuter
patternSaved%=TRUE:patternPaused%=TRUE:patternNotice$=FNtr$("Saved. B to compare","Gespeichert. B Tausch")
ENDPROC

DEF PROCpatternCompare
IF NOT patternSaved% patternNotice$=FNtr$("Save first with S","Erst S zum Speichern"):ENDPROC
SWAP savedFamily%,patternFamily%:SWAP savedTurn%,patternTurn%
SWAP savedRipple%,patternRipple%:SWAP savedPalette%,patternPalette%
SWAP savedMirror%,patternMirror%:SWAP savedPair$,patternPair$
SWAP savedGroups%,patternGroups%:SWAP savedPhase,patternPhase:SWAP savedOuter,patternOuter
patternBatches%=(patternGroups%+15) DIV 16
patternPaused%=TRUE:patternRefresh%=TRUE
ENDPROC

DEF PROCpatternVary
LOCAL first%,second%
patternGuide%=FALSE
IF patternPair$<>"" PROCpatternPair(patternPair$):ENDPROC
first%=patternTurn%:second%=patternRipple%
REPEAT
  patternTurn%=RND(11):patternRipple%=RND(13)
UNTIL (patternTurn%<>first% OR patternRipple%<>second%) AND patternTurn%<>patternRipple%
patternPhase=RND(1)*2*PI:patternPalette%=1+(patternPalette%+RND(3)-1) MOD 4
patternDigit$="":patternGroups%=0:patternBatches%=0:patternPaused%=FALSE
ENDPROC

DEF PROCpatternPreset
patternPhase=PI/6:patternOuter=318:patternPalette%=1
patternMirror%=patternFamily%<5
patternTurn%=7:patternRipple%=9
IF patternFamily%=5 patternTurn%=3:patternRipple%=2
IF patternFamily%=6 patternTurn%=1:patternRipple%=5
IF patternFamily%=7 patternTurn%=2:patternRipple%=7
IF patternFamily%=8 patternTurn%=2:patternRipple%=1
patternPair$="":patternRefresh%=TRUE
ENDPROC

DEF PROCpatternControl(key$)
LOCAL code%,seed%
patternRefresh%=FALSE:patternStepOnce%=FALSE
IF LEN(key$)<>1 ENDPROC
key$=FNpatternUpper$(key$):code%=ASC(key$)
IF key$="H" patternHelp%=NOT patternHelp%:patternRefresh%=TRUE:ENDPROC
IF patternHelp% THEN
  IF key$="F" THEN
    patternFamily%=1+patternFamily% MOD 8
    patternDigit$="":patternNotice$="":PROCpatternPreset
  ELSE
    patternHelp%=FALSE:patternRefresh%=TRUE
  ENDIF
  ENDPROC
ENDIF
patternNotice$=""
IF key$="G" THEN
  patternGuide%=NOT patternGuide%:patternRefresh%=TRUE:patternPaused%=TRUE
  IF patternGuide% AND patternGroups%=0 patternGroups%=1:patternBatches%=1
  ENDPROC
ENDIF
IF key$="J" PROCpatternVary:patternRefresh%=TRUE:ENDPROC
IF key$="S" patternDigit$="":PROCpatternSave:ENDPROC
IF key$="B" patternDigit$="":PROCpatternCompare:ENDPROC
IF key$="F" OR key$="D" THEN
  IF key$="F" patternFamily%=1+patternFamily% MOD 8
  patternDigit$="":PROCpatternPreset
  IF patternGroups%=0 OR key$="D" patternGroups%=160:patternBatches%=10
  ENDPROC
ENDIF
IF key$="U" THEN
  IF patternGroups%>0 patternGroups%-=1
  patternBatches%=(patternGroups%+15) DIV 16
  patternRefresh%=TRUE:patternPaused%=TRUE:ENDPROC
ENDIF
IF code%>=48 AND code%<=57 THEN
  IF patternDigit$="" THEN
    patternDigit$=key$
  ELSE
    PROCpatternPair(patternDigit$+key$)
    patternRefresh%=TRUE
  ENDIF
  ENDPROC
ENDIF
IF code%=8 OR code%=127 OR key$="X" patternDigit$="":ENDPROC
IF key$="N" OR key$="R" THEN
  IF key$="R" seed%=RND(-1-ABS(TIME MOD 1000000))
  PROCpatternRandom
  patternRefresh%=TRUE
  ENDPROC
ENDIF
IF (key$="P" OR code%=13) AND patternGuide% patternGuide%=FALSE:patternRefresh%=TRUE
IF key$="P" AND patternGroups%<160 patternPaused%=NOT patternPaused%
IF code%=13 OR (key$=" " AND patternGroups%=160) OR (key$="P" AND patternGroups%=160) THEN
  patternGroups%=0:patternBatches%=0:patternPaused%=FALSE:patternRefresh%=TRUE
ENDIF
IF key$=" " patternPaused%=TRUE:patternStepOnce%=TRUE
IF key$="V" patternFull%=NOT patternFull%:patternRefresh%=TRUE
IF key$="M" patternMirror%=NOT patternMirror%:patternRefresh%=TRUE
IF key$="C" patternPalette%=1+patternPalette% MOD 4:patternRefresh%=TRUE
IF code%>=136 AND code%<=139 THEN
  IF code%=136 AND patternTurn%>1 patternTurn%-=1
  IF code%=137 AND patternTurn%<30 patternTurn%+=1
  IF code%=138 AND patternRipple%>1 patternRipple%-=1
  IF code%=139 AND patternRipple%<30 patternRipple%+=1
  patternRefresh%=TRUE
ENDIF
ENDPROC

DEF PROCpatternKey(key$)
PROCpatternControl(key$)
IF patternHelp% PROCpatternGuide:ENDPROC
IF patternGuide% AND patternStepOnce% THEN
  patternGroups%+=1:patternBatches%=(patternGroups%+15) DIV 16
  patternRefresh%=TRUE:patternStepOnce%=FALSE
ENDIF
IF patternRefresh% THEN
  PROCpatternScreen
ELSE
  PROCpatternStatus
ENDIF
IF patternStepOnce% PROCpatternAdvance(1)
ENDPROC

DEF PROCpatternColours
CASE patternPalette% OF
  WHEN 1
    patternColours$=FNtr$("Reef","Riff")
    COLOUR 1,61,123,237:COLOUR 2,26,218,223:COLOUR 3,70,231,167
    COLOUR 4,255,218,83:COLOUR 5,255,125,91:COLOUR 6,238,84,129
  WHEN 2
    patternColours$="Frost"
    COLOUR 1,81,86,211:COLOUR 2,74,135,246:COLOUR 3,90,198,251
    COLOUR 4,160,249,241:COLOUR 5,83,219,183:COLOUR 6,21,171,183
  WHEN 3
    patternColours$=FNtr$("Bloom","Blüte")
    COLOUR 1,163,98,235:COLOUR 2,251,141,220:COLOUR 3,253,103,165
    COLOUR 4,255,173,119:COLOUR 5,254,229,105:COLOUR 6,146,213,136
  WHEN 4
    patternColours$=FNtr$("Ember","Glut")
    COLOUR 1,208,54,110:COLOUR 2,246,76,78:COLOUR 3,255,135,48
    COLOUR 4,255,187,73:COLOUR 5,253,239,131:COLOUR 6,249,156,156
ENDCASE
ENDPROC

DEF FNpatternFamily$
CASE patternFamily% OF
  WHEN 1:=FNtr$("Pinwheel","Windrad")
  WHEN 2:=FNtr$("Braids","Zöpfe")
  WHEN 3:=FNtr$("Petals","Blätter")
  WHEN 4:=FNtr$("Fans","Fächer")
  WHEN 5:="Lissajous"
  WHEN 6:=FNtr$("Rose","Rose")
  WHEN 7:=FNtr$("Twin wheels","Doppelrad")
ENDCASE
=FNtr$("Chord wheel","Sehnenrad")

DEF PROCpatternGuide
CLS
COLOUR 8
PRINT TAB(0,0);FNtr$("PATTERNS / LAB","MUSTER / LABOR")
PRINT TAB(0,2);patternFamily%;"/8 ";FNpatternFamily$
COLOUR 7
CASE patternFamily% OF
  WHEN 1,2,3
    PRINT TAB(0,5);FNtr$("One line turns through four corners.","Eine Linie dreht sich in vier Ecken.")
    PRINT TAB(0,7);FNtr$("M adds a reflection at each turn.","M spiegelt jede dieser Linien.")
    PRINT TAB(0,9);FNtr$("Try a turn of 10, then 9 degrees.","Versuche erst 10, dann 9 Grad.")
    PRINT TAB(0,11);FNtr$("How often does each angle repeat?","Wie oft kommt jeder Winkel vor?")
  WHEN 4
    PRINT TAB(0,5);FNtr$("Four fans sweep across the page.","Vier Fächer füllen das Blatt.")
    PRINT TAB(0,7);FNtr$("Spread moves two of their origins.","Weite verschiebt zwei Startpunkte.")
    PRINT TAB(0,9);FNtr$("Look for the waves in the other ends.","Wo siehst du Wellen an den Enden?")
    PRINT TAB(0,11);FNtr$("Type two digits for a fresh design.","Zwei Ziffern für einen neuen Entwurf.")
  WHEN 5
    PRINT TAB(0,5);FNtr$("A dot swings across and up and down.","Ein Punkt schwingt quer und aufwärts.")
    PRINT TAB(0,7);FNtr$("Turn counts horizontal swings.","Winkel zählt waagrechte Schwingungen.")
    PRINT TAB(0,9);FNtr$("Ripple counts vertical swings.","Welle zählt senkrechte Schwingungen.")
    PRINT TAB(0,11);FNtr$("Compare 3 and 2 with 6 and 4.","Vergleiche 3 und 2 mit 6 und 4.")
  WHEN 6
    PRINT TAB(0,5);FNtr$("Turn counts laps around the centre.","Winkel zählt Runden um die Mitte.")
    PRINT TAB(0,7);FNtr$("Ripple counts the changes in radius.","Welle zählt den Wechsel des Radius.")
    PRINT TAB(0,9);FNtr$("Set turn to 1. Try ripple 5 then 6.","Winkel auf 1. Welle auf 5, dann 6.")
    PRINT TAB(0,11);FNtr$("How many petals can you count?","Wie viele Blätter zählst du?")
  WHEN 7
    PRINT TAB(0,5);FNtr$("Two arms rotate in opposite ways.","Zwei Arme drehen sich gegenläufig.")
    PRINT TAB(0,7);FNtr$("Turn drives the longer arm.","Winkel bewegt den längeren Arm.")
    PRINT TAB(0,9);FNtr$("Ripple drives the shorter arm.","Welle bewegt den kürzeren Arm.")
    PRINT TAB(0,11);FNtr$("Try 2 and 7. Then 3 and 6.","Versuche 2 und 7. Dann 3 und 6.")
  WHEN 8
    PRINT TAB(0,5);FNtr$("Number 160 points around a circle.","Nummeriere 160 Punkte am Kreis.")
    PRINT TAB(0,7);FNtr$("Join each to its number times turn,","Verbinde jeden mit Nummer mal Winkel")
    PRINT TAB(0,9);FNtr$("plus ripple, wrapping around at 160.","plus Welle. Ab 160 von vorn.")
    PRINT TAB(0,11);FNtr$("Compare turn 2, 3 and 4.","Vergleiche Winkel 2, 3 und 4.")
ENDCASE
COLOUR 9
PRINT TAB(0,14);FNtr$("D preset    F next family","D Vorlage   F nächste Form")
PRINT TAB(0,16);FNtr$("Return redraw    U back one group","Enter neu zeichnen    U zurück")
COLOUR 7
PRINT TAB(0,18);FNtr$("J varies this design at random.","J würfelt eine neue Variante aus.")
PRINT TAB(0,20);FNtr$("S keeps a drawing at this step.","S merkt sich den aktuellen Stand.")
PRINT TAB(0,21);FNtr$("Change it. B swaps the two versions.","Ändere ihn. B tauscht beide Bilder.")
PRINT TAB(0,23);FNtr$("S replaces your bookmark.","S ersetzt das gemerkte Bild.")
PRINT TAB(0,25);FNtr$("N random radial   R new random seed","N Zufallsbild   R neuer Zufallsstart")
PRINT TAB(0,27);FNtr$("G shows how each step is built.","G zeigt, wie jeder Schritt entsteht.")
COLOUR 8
PRINT TAB(0,29);FNtr$("H back    F change family    Q quit","H zurück   F nächste Form   Q Ende")
ENDPROC

DEF PROCpatternScreen
LOCAL i%,parameter$
PROCpatternColours
CLS
patternLeft%=24:patternBase%=176:patternWidth%=1230:patternHeight%=662
IF patternFull% THEN
  patternLeft%=0:patternBase%=0:patternWidth%=1278:patternHeight%=1022
ELSE
  COLOUR 8
  PRINT TAB(0,0);"PATTERNS"
  COLOUR 7
  PRINT TAB(33,0);FNtr$("Q quit","Q Ende")
  parameter$=FNtr$("turn","Winkel")
  IF patternFamily%=4 parameter$=FNtr$("spread","Weite")
  PRINT TAB(0,2);FNpatternUpper$(LEFT$(parameter$,1));MID$(parameter$,2);" ";patternTurn%;FNtr$("   Ripple ","   Welle ");patternRipple%;
  IF patternFamily%<5 THEN
    IF patternMirror% THEN PRINT TAB(23,2);FNtr$("8 lines / group","8 Linien/Gruppe") ELSE PRINT TAB(23,2);FNtr$("4 lines / group","4 Linien/Gruppe")
  ELSE
    IF patternMirror% THEN PRINT TAB(23,2);FNtr$("2 lines / group","2 Linien/Gruppe") ELSE PRINT TAB(23,2);FNtr$("1 line / group","1 Linie/Gruppe")
  ENDIF
  PRINT TAB(0,4);patternColours$
  FOR i%=1 TO 6
    GCOL 0,i%:RECTANGLE FILL 192+(i%-1)*52,874,44,14
  NEXT
  PRINT TAB(0,1);FNtr$("F family  D preset  J vary  U back  H ?","F Form  D Vorlage J neu  U zurück  H ?")
  PRINT TAB(0,27);FNtr$("Left/right ","Links/rechts ");parameter$;TAB(21,27);FNtr$("Up/down ripple","Auf/ab Welle")
  PRINT TAB(0,28);FNtr$("M mirror   C colours   Return replay","M spiegeln  C Farben  Enter wiederholen")
  PRINT TAB(0,29);FNtr$("P pause   Space step   V full screen","P Pause   Leer Schritt   V Vollbild")
  PRINT TAB(0,30);FNtr$("S save   B swap   N radial   X cancel","S merken   B Tausch   N neu   X Abbruch")
  COLOUR 8
  IF patternGuide% THEN
    PRINT TAB(0,31);FNtr$("G hide guide   Space next   U back","G aus   Leer weiter   U zurück");
  ELSE
    PRINT TAB(0,31);FNtr$("Type two digits for fans   G guide","Zwei Ziffern für Fächer   G Aufbau");
  ENDIF
ENDIF
REM Repaint exactly the same groups after editing a paused drawing.
IF patternGroups%>0 THEN
  FOR i%=0 TO patternGroups%-1
    PROCpatternGroup(i%)
  NEXT
  IF patternGuide% PROCpatternInspect(patternGroups%-1)
ENDIF
PROCpatternStatus
ENDPROC

DEF PROCpatternStatus
LOCAL message$,state$
IF patternFull% ENDPROC
message$=FNpatternFamily$+"  00-99"
IF patternPair$<>"" message$=FNtr$("Fans ","Fächer ")+patternPair$+FNtr$("   Next: __","   Neu: __")
IF patternNotice$<>"" message$=patternNotice$
IF patternDigit$<>"" message$=FNtr$("Second digit: ","Zweite Ziffer: ")+patternDigit$+"_"
COLOUR 9
PRINT TAB(11,0);message$;SPC(21-LEN(message$))
state$=FNtr$("Drawing","Zeichne")
IF patternPaused% state$=FNtr$("Paused","Pause")
IF patternGroups%=160 state$=FNtr$("Complete","Fertig")
COLOUR 8
PRINT TAB(18,4);SPC(21)
PRINT TAB(18,4);state$;"  ";patternGroups%;"/160"
COLOUR 7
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

DEF PROCpatternEnds(group%)
LOCAL angle,wave,radius,tip,twist
angle=patternPhase+group%*patternTurn%*PI/180
wave=group%*patternRipple%*PI/180
radius=72+(patternOuter-72)*(1+SIN(wave))/2
tip=patternOuter:twist=patternTurn%*PI/60
IF patternFamily%=2 THEN
  tip=patternOuter*(0.8+0.2*COS(wave))
  twist=PI/3+SIN(wave)/2
ENDIF
IF patternFamily%=3 THEN
  radius=patternOuter*(0.65+0.32*COS(wave))
  tip=patternOuter*(0.65-0.32*COS(wave))
  twist=0.7*SIN(wave)
ENDIF
PROCpatternPoint(radius,angle)
patternX1=patternX:patternY1=patternY
PROCpatternPoint(tip,angle+twist)
patternX2=patternX:patternY2=patternY
ENDPROC

DEF PROCpatternRay(x1,y1,x2,y2,reflection%)
IF reflection% x1=1-x1:x2=1-x2
MOVE patternLeft%+patternWidth%*x1,patternBase%+patternHeight%*y1
DRAW patternLeft%+patternWidth%*x2,patternBase%+patternHeight%*y2
ENDPROC

DEF PROCpatternFans(group%)
LOCAL t,u,offset,reflection%
REM Two even sweeps and two rippling sweeps. The second pair of origins
REM moves along the outer edges as the learner adjusts the spread.
t=group%/159
u=t+0.3*t*(1-t)*SIN(patternPhase+t*PI*patternRipple%/2)
offset=patternTurn%/130
FOR reflection%=0 TO -patternMirror%
  GCOL 0,1+(group% DIV 12) MOD 6
  PROCpatternRay(0,0,0.15+0.85*t,1,reflection%)
  PROCpatternRay(0,0,1,0.18+0.82*t,reflection%)
  GCOL 0,1+(2+group% DIV 4) MOD 6
  PROCpatternRay(offset,0,0.25+0.75*u,1,reflection%)
  PROCpatternRay(0,offset,1,0.25+0.75*u,reflection%)
NEXT
ENDPROC

REM A complete turn consists of 160 samples. Use integer frequencies
REM so that the final segment always meets the first.
DEF PROCcurvePoint(sample%)
LOCAL angle,turn,ripple,radius
angle=2*PI*sample%/160
turn=patternTurn%*angle:ripple=patternRipple%*angle
CASE patternFamily% OF
  WHEN 5
    patternX=patternOuter*SIN(turn+patternPhase)
    patternY=patternOuter*SIN(ripple)
  WHEN 6
    radius=patternOuter*COS(ripple)
    PROCpatternPoint(radius,turn)
  WHEN 7
    patternX=patternOuter*(0.65*COS(turn)+0.35*COS(ripple+patternPhase))
    patternY=patternOuter*(0.65*SIN(turn)-0.35*SIN(ripple+patternPhase))
  WHEN 8
    PROCpatternPoint(patternOuter,angle)
ENDCASE
ENDPROC

DEF PROCpatternSegment(group%,scale)
LOCAL stretch,x,y
stretch=scale
IF patternFamily%=5 stretch=scale*1.25
PROCcurvePoint(group%)
x=stretch*patternX:y=scale*patternY
IF patternFamily%=8 THEN
  PROCcurvePoint((group%*patternTurn%+patternRipple%) MOD 160)
ELSE
  PROCcurvePoint(group%+1)
ENDIF
patternX1=x:patternY1=y
patternX2=stretch*patternX:patternY2=scale*patternY
ENDPROC

DEF PROCpatternCurve(group%,scale,cy)
PROCpatternSegment(group%,scale)
GCOL 0,1+(group% DIV 8) MOD 6
LINE 640+patternX1,cy+patternY1,640+patternX2,cy+patternY2
IF patternMirror% LINE 640-patternX1,cy+patternY1,640-patternX2,cy+patternY2
ENDPROC

REM Rebuild the last step from its sample number, without recording a trail.
DEF PROCpatternInspect(group%)
LOCAL scale,cy,x,y,t,jointX,jointY
scale=1:cy=496
IF patternFull% scale=1.5:cy=512
GCOL 0,8
IF patternFamily%=4 THEN
  t=group%/159
  PROCpatternRay(0,0,0.15+0.85*t,1,FALSE)
  PROCpatternRay(0,0,1,0.18+0.82*t,FALSE)
  GCOL 0,9
  IF patternMirror% PROCpatternRay(0,0,0.15+0.85*t,1,TRUE)
  IF patternMirror% PROCpatternRay(0,0,1,0.18+0.82*t,TRUE)
  ENDPROC
ENDIF
IF patternFamily%<4 THEN
  PROCpatternEnds(group%)
  patternX1*=scale:patternY1*=scale
  patternX2*=scale:patternY2*=scale
ELSE
  PROCpatternSegment(group%,scale)
ENDIF
x=640+patternX2:y=cy+patternY2
CASE patternFamily% OF
  WHEN 5
    LINE 640,cy,x,cy:LINE x,cy,x,y
    LINE 640,cy,640,y:LINE 640,y,x,y
  WHEN 6
    LINE 640,cy,x,y
  WHEN 7
    t=2*PI*patternTurn%*(group%+1)/160
    jointX=640+0.65*patternOuter*scale*COS(t)
    jointY=cy+0.65*patternOuter*scale*SIN(t)
    LINE 640,cy,jointX,jointY
    CIRCLE jointX,jointY,8
    LINE jointX,jointY,x,y
  OTHERWISE
    LINE 640,cy,640+patternX1,cy+patternY1
    LINE 640,cy,x,y
ENDCASE
GCOL 0,9
LINE 640+patternX1,cy+patternY1,x,y
CIRCLE FILL x,y,7
ENDPROC

DEF PROCpatternGroup(group%)
LOCAL turn%,reflection%,startX,startY,scale,cy
IF patternFamily%=4 PROCpatternFans(group%):ENDPROC
scale=1:cy=496
IF patternFull% scale=1.5:cy=512
IF patternFamily%>=5 PROCpatternCurve(group%,scale,cy):ENDPROC
PROCpatternEnds(group%)
GCOL 0,1+(group% DIV 8) MOD 6
FOR reflection%=0 TO -patternMirror%
  FOR turn%=0 TO 3
    PROCpatternMirror(patternX1,patternY1,turn%,reflection%)
    startX=640+scale*mirrorX:startY=cy+scale*mirrorY
    PROCpatternMirror(patternX2,patternY2,turn%,reflection%)
    MOVE startX,startY
    DRAW 640+scale*mirrorX,cy+scale*mirrorY
  NEXT
NEXT
ENDPROC

DEF PROCpatternAdvance(count%)
LOCAL i%
IF count%<1 OR patternGroups%>=160 ENDPROC
IF count%>16 count%=16
IF count%>160-patternGroups% count%=160-patternGroups%
FOR i%=1 TO count%
  PROCpatternGroup(patternGroups%)
  patternGroups%+=1
NEXT
patternBatches%=(patternGroups%+15) DIV 16
PROCpatternStatus
ENDPROC

DEF PROCpatternBatch
PROCpatternAdvance(16)
ENDPROC

DEF FNpatternUpper$(key$)
IF LEN(key$)<>1 =key$
IF ASC(key$)>=97 AND ASC(key$)<=122 =CHR$(ASC(key$)-32)
=key$

REM Set lang% at the top to 0 for English or 1 for Deutsch.
DEF FNtr$(en$,de$)
IF lang%=1 THEN =de$
=en$
