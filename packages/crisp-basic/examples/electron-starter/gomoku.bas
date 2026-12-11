REM SPDX-License-Identifier: BSD-3-Clause
REM Original new work: Fivefold, a 19 by 19 cell-based Gomoku game.
lang%=0
PROCmain
END

DEF PROCmain
LOCAL key$,code%,refresh%,flashtime%
MODE 1
OFF
PROCsetup
PROCchooseFirst
IF quit% THEN ON:ENDPROC
PROCrestart
PROCdraw
flashtime%=TIME
REPEAT
  key$=INKEY$(1)
  refresh%=FALSE
  IF LEN(key$)>0 THEN
    code%=ASC(key$)
    inspect%=FALSE
    REM WEB BOARD POINT
    IF key$="q" OR key$="Q" quit%=TRUE
    IF key$="r" OR key$="R" THEN
      PROCrestart
      refresh%=TRUE
    ENDIF
    IF key$="f" OR key$="F" THEN
      PROCchooseFirst
      IF NOT quit% PROCrestart
      refresh%=TRUE
    ENDIF
    IF lesson%>0 AND (key$="t" OR key$="T") THEN
      lesson%=lesson% MOD 6+1:PROCrestart:refresh%=TRUE
    ENDIF
    IF key$="v" OR key$="V" THEN
      view%=NOT view%:refresh%=TRUE
    ENDIF
    IF state%<>0 AND key$=" " THEN
      PROCrestart:refresh%=TRUE:key$="":code%=0
    ENDIF
    IF state%=0 AND turn%=1 THEN
      PROCfiveMove(key$)
      message$=""
      IF key$="E" OR key$="e" PROCinspect
      IF key$="h" OR key$="H" PROChint
      IF key$=" " OR code%=13 THEN
        PROCtryMove
        IF accepted% THEN
          SOUND 1,-9,140,2
        ELSE
          IF message$="" message$=FNtr$("That cell is occupied. Choose another.","Feld belegt. Wähle ein anderes.")
          SOUND 1,-7,44,2
        ENDIF
      ENDIF
      refresh%=TRUE
    ENDIF
    IF key$="u" OR key$="U" THEN
      PROCtakeBack:refresh%=TRUE
    ENDIF
    IF key$="c" OR key$="C" THEN
      palette%=(palette%+1) MOD 3:refresh%=TRUE
    ENDIF
  ENDIF
  IF state%>0 AND state%<3 AND TIME-flashtime%>=25 THEN
    flash%=1-flash%:flashtime%=TIME:refresh%=TRUE
  ENDIF
  IF refresh% PROCdraw
  IF state%=0 AND turn%=2 AND NOT quit% THEN
    PROCcomputer
    SOUND 1,-9,116,2
    PROCdraw
  ENDIF
UNTIL quit%
ON
CLS
PRINT FNtr$("Fivefold board closed.","Spiel beendet.")
ENDPROC

DEF PROCfiveMove(key$)
LOCAL code%
IF LEN(key$)<>1 OR state%<>0 OR turn%<>1 ENDPROC
code%=ASC(key$)
IF key$="a" OR key$="A" OR key$="z" OR key$="Z" OR code%=136 cursorx%-=1
IF key$="d" OR key$="D" OR key$="x" OR key$="X" OR code%=137 cursorx%+=1
IF key$="w" OR key$="W" OR key$=":" OR code%=139 cursory%-=1
IF key$="s" OR key$="S" OR key$="/" OR code%=138 cursory%+=1
IF cursorx%<0 cursorx%=0
IF cursorx%>=size% cursorx%=size%-1
IF cursory%<0 cursory%=0
IF cursory%>=size% cursory%=size%-1
ENDPROC

DEF PROCfivePalette
CASE palette% OF
  WHEN 0
    COLOUR 0,12,16,30
    COLOUR 1,50,175,95
    paletteName$=FNtr$("Classic","Klassik")
  WHEN 1
    COLOUR 0,0,0,0
    COLOUR 1,143,166,192
    paletteName$=FNtr$("Night","Nacht")
  WHEN 2
    COLOUR 0,255,251,228
    COLOUR 1,78,91,102
    paletteName$=FNtr$("Paper","Papier")
ENDCASE
PROCpieceInk(2,dot%)
PROCpieceInk(3,ring%)
COLOUR 128:COLOUR 3
ENDPROC

DEF PROCpieceInk(pen%,choice%)
LOCAL ink$
REM All three colours in a palette contrast with that board's background.
CASE palette%*3+choice% OF
  WHEN 0,5:COLOUR pen%,255,105,105:ink$=FNtr$("red","rot")
  WHEN 1:COLOUR pen%,240,240,225:ink$=FNtr$("white","weiß")
  WHEN 2,4:COLOUR pen%,98,240,255:ink$="cyan"
  WHEN 3:COLOUR pen%,255,200,62:ink$="gold"
  WHEN 6:COLOUR pen%,0,65,173:ink$=FNtr$("blue","blau")
  WHEN 7:COLOUR pen%,30,22,16:ink$=FNtr$("black","schwarz")
  WHEN 8:COLOUR pen%,158,0,48:ink$=FNtr$("red","rot")
ENDCASE
IF pen%=2 THEN humanInk$=ink$ ELSE cpuInk$=ink$
ENDPROC

DEF FNnextInk(current%,other%)
current%=(current%+1) MOD 3
IF current%=other% current%=(current%+1) MOD 3
=current%

DEF PROCfiveCounter(x%,y%,who%)
GCOL 0,who%+1
CIRCLE FILL x%,y%,12
IF who%=2 THEN
  GCOL 0,0
  CIRCLE FILL x%,y%,6
ENDIF
ENDPROC

DEF PROCfiveLegend(row%)
COLOUR 2
PRINT TAB(3,row%);FNtr$("You ","Du ");humanInk$;FNtr$(" dot"," Punkt")
COLOUR 3
PRINT TAB(21,row%);FNtr$("CPU ","CPU  ");cpuInk$;FNtr$(" ring"," Ring")
PROCfiveCounter(56,1008-row%*32,1)
PROCfiveCounter(632,1008-row%*32,2)
ENDPROC

DEF PROCfiveOptions
PROCfivePalette
CLS
COLOUR 1
PRINT TAB(12,2);"F I V E F O L D"
COLOUR 3
PRINT TAB(2,5);FNtr$("Make five in a row on a 19 x 19 grid.","Fünf in einer Reihe auf 19 x 19.")
PRINT TAB(2,6);FNtr$("Horizontal, vertical or diagonal.","Waagerecht, senkrecht oder schräg.")
PRINT TAB(2,7);FNtr$("Longer lines count too.","Längere Reihen zählen auch.")
PROCfiveLegend(10)
PRINT TAB(2,12);FNtr$("C colours   ","C Farben   ");paletteName$;FNtr$("   (press to cycle)","   (zum Wechseln)")
COLOUR 1
PRINT TAB(2,13);FNtr$("D dot colour   O ring colour","D Punktfarbe   O Ringfarbe")
PRINT TAB(2,14);FNtr$("L opponent   ","L Gegner   ");FNstyle$
PRINT TAB(2,15);FNtr$("WHO GOES FIRST?","WER FÄNGT AN?")
COLOUR 3
PRINT TAB(2,17);FNtr$("Y / 1 / Space   You","Y / 1 / Leer   Du")
PRINT TAB(2,18);FNtr$("N / 2           Computer","N / 2          Computer")
PRINT TAB(2,19);FNtr$("T tactics   6 guided positions","T Taktik   6 Aufgaben")
PRINT TAB(2,21);FNtr$("Move with arrows or WASD.","Mit Pfeilen oder WASD bewegen.")
PRINT TAB(2,22);FNtr$("Z left   X right   : up   / down","Z links   X rechts   : hoch   / ab")
PRINT TAB(2,24);FNtr$("Space or Return places a counter.","Leer oder Enter setzt einen Stein.")
PRINT TAB(2,25);FNtr$("U takes back your move and the reply.","U nimmt Zug und Antwort zurück.")
PRINT TAB(2,26);FNtr$("H suggests a move and explains it.","H empfiehlt und erklärt einen Zug.")
PRINT TAB(2,27);FNtr$("V marks winning cells for each side.","V zeigt Gewinnfelder beider Seiten.")
PRINT TAB(2,29);FNtr$("E tests a move without playing it.","E prüft einen Zug vor dem Setzen.")
PRINT TAB(2,28);FNtr$("R rematch   F choose first   Q quit","R Revanche  F Startwahl  Q Ende")
ENDPROC

DEF PROCchooseFirst
LOCAL key$
lesson%=0
PROCfiveOptions
REPEAT
  key$=INKEY$(5)
  REM WEB BOARD MENU
  IF key$="L" OR key$="l" THEN
    skill%=skill% MOD 3+1
    PROCfiveOptions
  ENDIF
  IF key$="q" OR key$="Q" THEN quit%=TRUE:ENDPROC
  IF key$="T" OR key$="t" THEN lesson%=1:ENDPROC
  IF key$="D" OR key$="d" THEN dot%=FNnextInk(dot%,ring%):PROCfiveOptions
  IF key$="O" OR key$="o" THEN ring%=FNnextInk(ring%,dot%):PROCfiveOptions
  IF key$="C" OR key$="c" THEN
    palette%=(palette%+1) MOD 3
    PROCfiveOptions
  ENDIF
UNTIL key$="1" OR key$="2" OR key$="y" OR key$="Y" OR key$="n" OR key$="N" OR key$=" " OR key$=CHR$(13)
first%=1
IF key$="2" OR key$="n" OR key$="N" first%=2
ENDPROC

DEF FNstyle$
IF skill%=1 THEN =FNtr$("1 Builder","1 Aufbau")
IF skill%=2 THEN =FNtr$("2 Guard","2 Abwehr")
=FNtr$("3 Tactician","3 Taktik")

DEF PROCsetup
skill%=3
size%=19:palette%=0:dot%=0:ring%=1
DIM board%(18,18),dx%(3),dy%(3),historyX%(360),historyY%(360)
DIM results%(3),solved%(6)
lesson%=0:completed%=0
dx%()=1,0,1,1
dy%()=0,1,1,-1
quit%=FALSE:first%=1
ENDPROC

DEF PROCnew
LOCAL x%,y%
FOR y%=0 TO size%-1
  FOR x%=0 TO size%-1
    board%(x%,y%)=0
  NEXT
NEXT
cursorx%=size% DIV 2:cursory%=size% DIV 2
moves%=0:recorded%=0:turn%=first%:state%=0:accepted%=FALSE
winlen%=0:flash%=1:message$=""
lastx%=-1:lasty%=-1:view%=FALSE:inspect%=FALSE
ENDPROC

DEF PROCrestart
LOCAL i%,other%,side%
PROCnew
IF lesson%=0 ENDPROC
REM Seed stones never enter the undo history. Every lesson is yours to move.
turn%=1
IF lesson%=3 OR lesson%=4 THEN
  side%=1:IF lesson%=4 side%=2
  other%=3-side%
  FOR i%=1 TO 4
    IF i%<>2 THEN
      board%(9+i%,9)=side%:board%(9,9+i%)=side%
    ENDIF
  NEXT
  board%(14,9)=other%:board%(9,14)=other%
  board%(5,8)=other%:board%(7,5)=other%
  board%(6,13)=other%:board%(13,6)=other%
  moves%=12
  goal$=FNtr$("Create two winning replies.","Erzeuge zwei Gewinnchancen.")
  IF lesson%=4 goal$=FNtr$("Prevent a fork at the crossing.","Verhindere eine Gabel.")
  cursorx%=11:cursory%=11
  ENDPROC
ENDIF
IF lesson%=6 THEN
  FOR i%=0 TO 4
    IF i%<>3 board%(i%,4-i%)=2
    IF i%<>2 board%(12+i%,16)=1
  NEXT
  moves%=8:goal$=FNtr$("Which gap wins the race?","Welche Lücke gewinnt den Wettlauf?")
  cursorx%=3:cursory%=1
  ENDPROC
ENDIF
side%=1:IF lesson%=2 side%=2
other%=3-side%
FOR i%=0 TO 4
  IF i%<>2 board%(8+i%,9)=side%
NEXT
board%(10,6)=other%:board%(10,7)=other%:board%(10,8)=other%
board%(13,5)=other%
goal$=FNtr$("Complete the broken four.","Schließe die Viererlücke.")
IF lesson%=2 goal$=FNtr$("Block the broken four.","Blockiere die Viererlücke.")
IF lesson%=5 THEN
  board%(13,5)=0:board%(10,5)=2
  goal$=FNtr$("They have two wins. Beat them.","Zwei CPU-Chancen. Sei schneller!")
ENDIF
moves%=8:cursorx%=9:cursory%=10
ENDPROC

DEF PROCtryMove
LOCAL ok%
accepted%=FALSE
IF board%(cursorx%,cursory%)<>0 ENDPROC
IF lesson%>0 AND recorded%=0 THEN
  REM Grade the actual position, not a stored coordinate or a particular hint.
  ok%=FNwouldwin(cursorx%,cursory%,1)
  CASE lesson% OF
    WHEN 2:ok%=FNwouldwin(cursorx%,cursory%,2)
    WHEN 3:ok%=FNvalue(cursorx%,cursory%,1)>=1000000
    WHEN 4:ok%=FNvalue(cursorx%,cursory%,2)>=1000000
  ENDCASE
  IF NOT ok% THEN
    message$=FNtr$("Try again. Look for a gap.","Noch mal. Suche eine Lücke.")
    IF lesson%=3 OR lesson%=4 message$=FNtr$("Try a cell shared by two lines.","Suche den Schnittpunkt zweier Reihen.")
    IF lesson%>=5 message$=FNtr$("Win now instead of defending.","Gewinne sofort, ohne zu blockieren.")
    ENDPROC
  ENDIF
  IF NOT solved%(lesson%) completed%+=1
  solved%(lesson%)=TRUE:view%=TRUE
ENDIF
PROCplace(cursorx%,cursory%,1)
ENDPROC

DEF FNinside(x%,y%)
=(x%>=0 AND x%<size% AND y%>=0 AND y%<size%)

DEF PROCplace(x%,y%,who%)
accepted%=FALSE
IF state%<>0 OR who%<>turn% ENDPROC
IF NOT FNinside(x%,y%) ENDPROC
IF board%(x%,y%)<>0 ENDPROC
board%(x%,y%)=who%
historyX%(recorded%)=x%:historyY%(recorded%)=y%:recorded%+=1
moves%+=1:accepted%=TRUE
lastx%=x%:lasty%=y%
IF FNwin(x%,y%,who%) THEN
  state%=who%
  PROCwinningLine(x%,y%,who%)
ENDIF
IF state%=0 AND moves%=size%*size% state%=3
IF state%=0 turn%=3-who%
IF state%<>0 AND lesson%=0 results%(state%)+=1
ENDPROC

DEF PROCtakeBack
LOCAL target%
accepted%=FALSE
target%=recorded%-1
REM A computer opening has no human move before it. Leave it in place.
IF target%>=0 THEN
  IF board%(historyX%(target%),historyY%(target%))=2 target%-=1
ENDIF
IF target%<0 THEN
  message$=FNtr$("No move of yours to take back.","Du hast noch keinen Zug gemacht.")
  ENDPROC
ENDIF
cursorx%=historyX%(target%):cursory%=historyY%(target%)
IF state%<>0 AND lesson%=0 results%(state%)-=1
WHILE recorded%>target%
  recorded%-=1:moves%-=1
  board%(historyX%(recorded%),historyY%(recorded%))=0
ENDWHILE
lastx%=-1:lasty%=-1
IF recorded%>0 THEN
  lastx%=historyX%(recorded%-1):lasty%=historyY%(recorded%-1)
ENDIF
state%=0:winlen%=0:flash%=1:turn%=1
message$=FNtr$("Move taken back. Try another cell.","Zug zurück. Teste ein anderes Feld.")
ENDPROC

DEF PROCstart(who%)
IF who%<1 OR who%>2 ENDPROC
first%=who%
PROCnew
ENDPROC

DEF PROCwinningLine(x%,y%,who%)
LOCAL axis%,left%,right%
winlen%=0
FOR axis%=0 TO 3
  left%=FNcount(x%,y%,-dx%(axis%),-dy%(axis%),who%)
  right%=FNcount(x%,y%,dx%(axis%),dy%(axis%),who%)
  IF left%+right%+1>=5 THEN
    winx%=x%-left%*dx%(axis%):winy%=y%-left%*dy%(axis%)
    windx%=dx%(axis%):windy%=dy%(axis%)
    winlen%=left%+right%+1
    ENDPROC
  ENDIF
NEXT
ENDPROC

DEF FNcount(x%,y%,sx%,sy%,who%)
LOCAL n%,nx%,ny%
n%=0:nx%=x%+sx%:ny%=y%+sy%
WHILE FNinside(nx%,ny%)
  IF board%(nx%,ny%)<>who% THEN =n%
  n%+=1:nx%+=sx%:ny%+=sy%
ENDWHILE
=n%

DEF FNwin(x%,y%,who%)
LOCAL axis%,n%
IF NOT FNinside(x%,y%) THEN =FALSE
IF who%<1 OR who%>2 THEN =FALSE
IF board%(x%,y%)<>who% THEN =FALSE
FOR axis%=0 TO 3
  n%=1+FNcount(x%,y%,dx%(axis%),dy%(axis%),who%)+FNcount(x%,y%,-dx%(axis%),-dy%(axis%),who%)
  IF n%>=5 THEN =TRUE
NEXT
=FALSE

DEF FNwouldwin(x%,y%,who%)
LOCAL axis%,n%
FOR axis%=0 TO 3
  n%=1+FNcount(x%,y%,dx%(axis%),dy%(axis%),who%)+FNcount(x%,y%,-dx%(axis%),-dy%(axis%),who%)
  IF n%>=5 THEN =TRUE
NEXT
=FALSE

DEF PROCcomputer
IF state%<>0 OR turn%<>2 ENDPROC
PROCchoose(2)
IF chosenx%<0 THEN state%=3:ENDPROC
PROCplace(chosenx%,choseny%,2)
message$="CPU: "+reason$
ENDPROC

DEF PROChint
IF state%<>0 OR turn%<>1 ENDPROC
PROCchoose(1)
IF chosenx%<0 ENDPROC
cursorx%=chosenx%:cursory%=choseny%
message$=FNtr$("Hint: ","Tipp: ")+reason$
ENDPROC

REM Probe a move without entering it in history or touching the tally.
DEF PROCinspect
LOCAL x%,y%
inspect%=FALSE
IF state%<>0 OR turn%<>1 ENDPROC
IF board%(cursorx%,cursory%)<>0 THEN message$=FNtr$("That cell is occupied. Choose another.","Feld belegt. Wähle ein anderes."):ENDPROC
inspect%=TRUE:myCount%=0:theirCount%=0:mine$="":theirs$=""
IF FNwouldwin(cursorx%,cursory%,1) THEN message$=FNtr$("That move wins now.","Dieser Zug gewinnt sofort."):ENDPROC
board%(cursorx%,cursory%)=1
FOR y%=0 TO size%-1
  FOR x%=0 TO size%-1
    IF board%(x%,y%)=0 THEN
      IF FNwouldwin(x%,y%,1) THEN
        myCount%+=1
        IF myCount%<=3 mine$+=CHR$(65+x%)+STR$(y%+1)+" "
      ENDIF
      IF FNwouldwin(x%,y%,2) THEN
        theirCount%+=1
        IF theirCount%<=3 theirs$+=CHR$(65+x%)+STR$(y%+1)+" "
      ENDIF
    ENDIF
  NEXT
NEXT
board%(cursorx%,cursory%)=0
message$=FNtr$("Neither side can finish in one.","Noch kein direkter Gewinnzug.")
IF myCount%=1 message$=FNtr$("One threat. Expect a block.","Eine Drohung. Rechne mit Abwehr.")
IF myCount%>=2 message$=FNtr$("Two wins or more. One block fails.","Mehrere Chancen. Ein Block scheitert.")
IF theirCount%>0 message$=FNtr$("Careful! The CPU can win first.","Achtung! Die CPU gewinnt zuerst.")
ENDPROC

DEF PROCchoose(who%)
LOCAL x%,y%,best%,value%,attack%,defence%,blockx%,blocky%,policy%
REM Guided positions and hints always use the full tactical evaluation.
policy%=3
IF who%=2 AND lesson%=0 policy%=skill%
IF moves%=0 THEN
  chosenx%=size% DIV 2:choseny%=size% DIV 2
  reason$=FNtr$("Control the centre.","Mitte besetzen.")
  ENDPROC
ENDIF
REM A hint uses the same priorities as the opponent without placing a stone.
blockx%=-1:blocky%=-1
best%=-1:chosenx%=-1:choseny%=-1
FOR y%=0 TO size%-1
  FOR x%=0 TO size%-1
    IF board%(x%,y%)=0 THEN
      IF FNnear(x%,y%) THEN
        IF FNwouldwin(x%,y%,who%) THEN
          chosenx%=x%:choseny%=y%:reason$=FNtr$("Complete five.","Die Fünf vollenden.")
          ENDPROC
        ENDIF
        IF blockx%<0 THEN
          IF policy%>=2 AND FNwouldwin(x%,y%,3-who%) THEN
            blockx%=x%:blocky%=y%
          ELSE
            attack%=FNvalue(x%,y%,who%):defence%=0
            IF policy%=3 defence%=FNvalue(x%,y%,3-who%)
            value%=attack%*6+defence%*5+50-ABS(size% DIV 2-x%)-ABS(size% DIV 2-y%)
            IF value%>best% THEN
              best%=value%:chosenx%=x%:choseny%=y%
              reason$=FNtr$("Build an open line.","Offene Reihe bilden.")
              IF defence%>attack% reason$=FNtr$("Break up a line.","Reihe unterbrechen.")
              IF defence%>=100000 reason$=FNtr$("Prevent a threat.","Drohung verhindern.")
              IF attack%>=100000 reason$=FNtr$("Threaten five next turn.","Mit einer Fünf drohen.")
              IF defence%>=1000000 reason$=FNtr$("Stop a double threat.","Doppeldrohung verhindern.")
              IF attack%>=1000000 reason$=FNtr$("Make two winning threats.","Zwei Gewinnwege schaffen.")
            ENDIF
          ENDIF
        ENDIF
      ENDIF
    ENDIF
  NEXT
NEXT
IF blockx%>=0 THEN
  chosenx%=blockx%:choseny%=blocky%:reason$=FNtr$("Block an immediate win.","Sofortigen Sieg verhindern.")
ENDIF
REM A finite fallback also handles externally prepared boards.
IF chosenx%<0 THEN
  FOR y%=0 TO size%-1
    FOR x%=0 TO size%-1
      IF board%(x%,y%)=0 AND chosenx%<0 THEN
        chosenx%=x%:choseny%=y%:reason$=FNtr$("Start a new line.","Neue Reihe beginnen.")
      ENDIF
    NEXT
  NEXT
ENDIF
ENDPROC

DEF FNnear(x%,y%)
LOCAL ox%,oy%,nx%,ny%
FOR oy%=-2 TO 2
  FOR ox%=-2 TO 2
    nx%=x%+ox%:ny%=y%+oy%
    IF FNinside(nx%,ny%) THEN
      IF board%(nx%,ny%)<>0 THEN =TRUE
    ENDIF
  NEXT
NEXT
=FALSE

DEF FNopen(x%,y%)
IF NOT FNinside(x%,y%) THEN =0
IF board%(x%,y%)=0 THEN =1
=0

DEF FNvalue(x%,y%,who%)
LOCAL axis%,left%,right%,length%,open%,total%,weight%,sx%,sy%,threats%,side%,gx%,gy%,offset%
total%=0:threats%=0
FOR axis%=0 TO 3
  sx%=dx%(axis%):sy%=dy%(axis%)
  left%=FNcount(x%,y%,-sx%,-sy%,who%)
  right%=FNcount(x%,y%,sx%,sy%,who%)
  length%=1+left%+right%
  REM A distinct winning reply is the first gap on either side of this run,
  REM even if the rest of the five lies beyond the gap. Count each cell once.
  open%=0
  FOR side%=-1 TO 1 STEP 2
    IF side%<0 THEN offset%=-left%-1 ELSE offset%=right%+1
    gx%=x%+offset%*sx%:gy%=y%+offset%*sy%
    IF FNopen(gx%,gy%) THEN
      open%+=1
      IF length%+FNcount(gx%,gy%,side%*sx%,side%*sy%,who%)>=4 threats%+=1
    ENDIF
  NEXT
  weight%=0
  IF open%>0 THEN
    CASE length% OF
      WHEN 1:weight%=1
      WHEN 2:weight%=12
      WHEN 3:weight%=95
      WHEN 4:weight%=900
      OTHERWISE:weight%=9000
    ENDCASE
    IF open%=2 weight%*=3
  ENDIF
  total%+=weight%
NEXT
IF threats%>=2 THEN =total%+1000000
IF threats%=1 THEN =total%+100000
=total%

DEF FNboardX(x%)
=298+x%*36+18

DEF FNboardY(y%)
=848-y%*36-18

DEF PROCwinningCells
LOCAL x%,y%,gx%,gy%
REM Distinct symbols survive a change of palette. One cell can show both.
FOR y%=0 TO size%-1
  FOR x%=0 TO size%-1
    IF board%(x%,y%)=0 THEN
      gx%=FNboardX(x%):gy%=FNboardY(y%)
      IF FNwouldwin(x%,y%,1) THEN
        GCOL 0,2
        LINE gx%-10,gy%,gx%+10,gy%
        LINE gx%,gy%-10,gx%,gy%+10
      ENDIF
      IF FNwouldwin(x%,y%,2) THEN
        GCOL 0,3
        LINE gx%-10,gy%-10,gx%+10,gy%+10
        LINE gx%-10,gy%+10,gx%+10,gy%-10
      ENDIF
    ENDIF
  NEXT
NEXT
ENDPROC

DEF PROCdraw
LOCAL x%,y%,gx%,gy%,i%,last$
PROCfivePalette
CLS
GCOL 0,1
FOR x%=0 TO size%
  gx%=298+x%*36
  LINE gx%,164,gx%,848
NEXT
FOR y%=0 TO size%
  gy%=848-y%*36
  LINE 298,gy%,982,gy%
NEXT
REM Twenty lines enclose nineteen cells. Counters occupy cell centres.
FOR y%=0 TO size%-1
  FOR x%=0 TO size%-1
    IF board%(x%,y%)<>0 THEN
      PROCfiveCounter(FNboardX(x%),FNboardY(y%),board%(x%,y%))
    ENDIF
  NEXT
NEXT
IF view% AND state%=0 PROCwinningCells
last$="--"
IF lastx%>=0 THEN
  last$=CHR$(65+lastx%)+STR$(lasty%+1)
  gx%=FNboardX(lastx%):gy%=FNboardY(lasty%)
  GCOL 0,2
  LINE gx%-12,gy%-16,gx%+12,gy%-16
  LINE gx%-12,gy%+16,gx%+12,gy%+16
ENDIF
IF winlen%>0 AND flash% THEN
  GCOL 0,3
  FOR i%=0 TO winlen%-1
    CIRCLE FNboardX(winx%+i%*windx%),FNboardY(winy%+i%*windy%),16
  NEXT
ENDIF
IF state%=0 AND turn%=1 THEN
  GCOL 0,3
  RECTANGLE FNboardX(cursorx%)-16,FNboardY(cursory%)-16,32,32
ENDIF
REM Labels are drawn in graphics coordinates to match every cell precisely.
GCOL 0,3
VDU 5
FOR x%=0 TO size%-1
  MOVE FNboardX(x%)-14,883
  PRINT CHR$(65+x%);
NEXT
FOR y%=0 TO size%-1
  MOVE 222,FNboardY(y%)+16
  PRINT RIGHT$(" "+STR$(y%+1),2);
NEXT
VDU 4
COLOUR 1
PRINT TAB(12,0);"F I V E F O L D"
IF lesson%=0 PRINT TAB(1,0);FNtr$("CPU ","CPU  ");skill%
COLOUR 3
IF lesson%=0 THEN
  PRINT TAB(4,1);FNtr$("Wins: you ","Siege: du ");results%(1);"  CPU ";results%(2);FNtr$("  Draws ","  Remis ");results%(3)
ELSE
  PRINT TAB(1,1);FNtr$("Tactics ","Taktik ");lesson%;FNtr$("/6   Solved ","/6   Gelöst ");completed%;"/6"
  IF recorded%>0 PRINT TAB(28,1);FNtr$("Correct!","Richtig!")
ENDIF
PROCfiveLegend(2)
PRINT TAB(2,3);FNtr$("Cell ","Feld ");CHR$(65+cursorx%);cursory%+1;TAB(15,3);FNtr$("Moves ","Züge ");moves%;TAB(28,3);FNtr$("Last ","Zuletzt ");last$
IF inspect% THEN
  COLOUR 1:PRINT TAB(1,27);message$
  COLOUR 3
  PRINT TAB(1,28);FNtr$("Your wins ","Deine Chancen ");myCount%;TAB(20,28);mine$
  PRINT TAB(1,29);FNtr$("CPU wins ","CPU-Chancen ");theirCount%;TAB(20,29);theirs$
  PRINT TAB(1,30);FNtr$("Move, then E again. Space places.","Bewegen, dann E. Leer setzt.")
  ENDPROC
ENDIF
IF state%>0 THEN
  PRINT TAB(1,28);FNtr$("U takes back the last exchange.","U nimmt Zug und Antwort zurück.")
ELSE
  IF view% THEN
    PRINT TAB(1,28);FNtr$("Winning cells: + you   X CPU   V hide","Gewinnfelder: + Du  X CPU  V aus")
  ELSE
    PRINT TAB(1,28);FNtr$("Arrows move   Space places   V wins","Pfeile ziehen  Leer setzen  V Gewinne")
  ENDIF
ENDIF
PRINT TAB(1,29);FNtr$("E test  H hint  U undo  C ","E Test H Tipp U zurück C ");paletteName$
IF lesson%=0 THEN
  PRINT TAB(1,30);FNtr$("R rematch   F setup/tactics   Q quit","R Revanche   F Wahl/Taktik   Q Ende")
ELSE
  PRINT TAB(1,30);FNtr$("T next   R retry   F setup   Q quit","T weiter   R neu   F Wahl   Q Ende")
ENDIF
IF lesson%>0 AND state%>0 THEN
  IF state%=1 PRINT TAB(1,27);FNtr$("You win! Space repeats the puzzle.","Du gewinnst! Leer wiederholt.")
  IF state%=2 PRINT TAB(1,27);FNtr$("CPU wins. Space repeats the puzzle.","CPU gewinnt. Leer wiederholt.")
  IF state%=3 PRINT TAB(1,27);FNtr$("Draw. Space repeats the puzzle.","Remis. Leer wiederholt.")
  ENDPROC
ENDIF
CASE state% OF
  WHEN 0:
    IF turn%=1 AND message$="" THEN
      IF lesson%>0 AND recorded%=0 THEN PRINT TAB(2,27);goal$ ELSE PRINT TAB(3,27);FNtr$("Your move. Find a line of five.","Dein Zug. Bilde eine Fünferreihe.")
    ENDIF
    IF turn%=2 PRINT TAB(5,27);FNtr$("Computer is considering a move...","Der Computer überlegt ...")
    IF message$<>"" PRINT TAB(1,27);message$
  WHEN 1:COLOUR 2:PRINT TAB(5,27);FNtr$("YOU WIN! SPACE: play again","GEWONNEN! Leer für Revanche")
  WHEN 2:PRINT TAB(5,27);FNtr$("Computer wins. SPACE: rematch","CPU gewinnt. Leer für Revanche")
  WHEN 3:PRINT TAB(5,27);FNtr$("Full board. SPACE: rematch","Remis. Leer für Revanche")
ENDCASE
ENDPROC

REM Set lang% at the top to 0 for English or 1 for Deutsch.
DEF FNtr$(en$,de$)
IF lang%=1 THEN =de$
=en$
