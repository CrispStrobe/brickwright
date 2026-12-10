REM SPDX-License-Identifier: BSD-3-Clause
REM Original new work: design, test and share river crossing puzzles.
lang%=0
PROCmain
END

DEF PROCmain
LOCAL key$
MODE 1
PROCriverPalette
PROCriverReset
REM WORK LOAD
riverGuided%=(Z%=&454C53 AND T%>0)
REPEAT
  PROCriverDraw
  REPEAT
    key$=INKEY$(10)
    REM WORK SAVE
  UNTIL key$<>""
  PROCriverKey(key$)
UNTIL riverQuit%
ON
ENDPROC

DEF PROCriverKey(key$)
LOCAL cargo%
IF LEN(key$)<>1 ENDPROC
IF ASC(key$)>=97 AND ASC(key$)<=122 key$=CHR$(ASC(key$)-32)
IF riverPage%>0 THEN PROCriverLabKey(key$):ENDPROC
CASE key$ OF
  WHEN "L":riverPage%=1
  WHEN "D":PROCriverDesign
  WHEN "Q":riverQuit%=TRUE
  WHEN "H":PROCriverHint
  WHEN "T":riverTrace%=NOT riverTrace%
  WHEN "B"
    PROCriverCancel
    riverGuided%=NOT riverGuided%
  WHEN "X":PROCriverCancel
  WHEN "U"
    IF riverStage%>0 THEN PROCriverCancel ELSE PROCriverUndo
  WHEN "R":PROCriverPuzzle(riverPuzzle%)
  WHEN " ",CHR$(13)
    IF riverStage%=1 THEN
      PROCriverDestination(1-bank%(0))
    ELSE
      IF riverStage%=2 THEN
        riverStage%=3
      ELSE
        IF riverStage%=3 THEN
          cargo%=riverAboard%
          PROCriverCancel
          PROCriverMove(cargo%)
        ENDIF
      ENDIF
    ENDIF
  WHEN "1",CHR$(136):PROCriverDestination(0)
  WHEN "2",CHR$(137):PROCriverDestination(1)
  OTHERWISE
    cargo%=INSTR("0FCG",key$)-1
    IF cargo%>=0 AND riverStatus%<2 THEN
      IF riverGuided% THEN PROCriverBoard(cargo%) ELSE PROCriverMove(cargo%)
    ENDIF
ENDCASE
ENDPROC

REM A preview never touches the banks or history until the landing.
DEF PROCriverCancel
riverStage%=0:riverAboard%=-1:riverPreview%=-1
riverHint$="":riverHintSteps%=0:riverHintCargo%=-1:riverFeedback$=""
ENDPROC

DEF PROCriverBoard(cargo%)
IF cargo%<0 OR cargo%>3 OR riverStatus%>=2 OR riverStage%=3 ENDPROC
PROCriverCancel
IF bank%(cargo%)<>bank%(0) THEN
  riverFeedback$=FNtr$("That passenger is on the other bank.","Diese Fracht liegt am anderen Ufer.")
  ENDPROC
ENDIF
riverAboard%=cargo%:riverStage%=1:riverStatus%=1
riverPreview%=FNriverCrossing(FNriverState,cargo%)
ENDPROC

DEF PROCriverDestination(side%)
IF riverStage%<>1 ENDPROC
IF side%<0 OR side%>1 ENDPROC
IF side%=bank%(0) THEN
  riverFeedback$=FNtr$("Already here. Pick the opposite bank.","Schon hier. Wähle das andere Ufer.")
ELSE
  riverFeedback$="":riverStage%=2
ENDIF
ENDPROC

DEF PROCriverPalette
OFF
COLOUR 0,13,28,40
COLOUR 1,47,124,112
COLOUR 2,245,185,83
COLOUR 3,242,238,215
COLOUR 3
ENDPROC

DEF PROCriverReset
PRIVATE riverAllocated%
IF NOT riverAllocated% THEN
  DIM bank%(3),riverHistory%(127),riverCargo%(127)
  DIM riverQueue%(15),riverSeen%(15),riverFirst%(15),riverDistance%(15)
  DIM riverWays%(15)
  DIM learn%(7)
  REM LEARN LOAD
  riverAllocated%=TRUE
ENDIF
riverTrace%=FALSE:riverGuided%=FALSE:riverQuit%=FALSE:riverPuzzle%=0
PROCriverPuzzle(1)
ENDPROC

DEF PROCriverPuzzle(number%)
IF number%<1 OR number%>6 ENDPROC
IF number%=6 AND riverPuzzle%<>6 ENDPROC
riverPuzzle%=number%:riverPage%=0:riverTest%=0
REM A restart of puzzle 6 reuses the committed design, never a pending edit.
IF number%<>6 THEN
  riverStart%=0:riverGoal%=15:riverRules%=3:riverPar%=7
  IF number%=2 THEN riverRules%=1:riverPar%=5
  IF number%=3 THEN riverRules%=2:riverPar%=5
  IF number%=4 THEN riverGoal%=10:riverPar%=6
  IF number%=5 THEN riverGoal%=0:riverStart%=15
ENDIF
PROCriverState(riverStart%)
riverStatus%=1:riverMoves%=0:riverHistoryCount%=0:riverCounted%=FALSE
PROCriverCancel
ENDPROC

DEF FNriverSafe
=FNriverSafeState(FNriverState)

DEF FNriverWon
=(FNriverState=riverGoal%)

DEF FNriverState
=bank%(0)+2*bank%(1)+4*bank%(2)+8*bank%(3)

DEF PROCriverState(state%)
LOCAL item%
FOR item%=0 TO 3
  bank%(item%)=state% MOD 2
  state%=state% DIV 2
NEXT
ENDPROC

DEF FNriverSafeState(state%)
=(FNriverRisk(state%)=0)

DEF FNriverRisk(state%)
=FNriverRiskFor(state%,riverRules%)

REM The unattended bank is the set of bits opposite the farmer.
REM Bits 1,2,4 in the rule mask stand for F+C, C+G and F+G.
DEF FNriverRiskFor(state%,rules%)
LOCAL risk%
IF state% MOD 2=1 state%=15 EOR state%
risk%=0
IF (state% AND 6)=6 risk%+=1
IF (state% AND 12)=12 risk%+=2
IF (state% AND 10)=10 risk%+=4
=risk% AND rules%

DEF FNriverCrossing(state%,cargo%)
LOCAL mask%
IF state%<0 OR state%>15 OR cargo%<0 OR cargo%>3 THEN =-1
mask%=0
IF cargo%=1 mask%=2
IF cargo%=2 mask%=4
IF cargo%=3 mask%=8
IF mask%>0 THEN
  IF (state% DIV mask%) MOD 2<>state% MOD 2 THEN =-1
ENDIF
=state% EOR 1 EOR mask%

DEF FNriverNext(state%,cargo%)
=FNriverNextFor(state%,cargo%,riverRules%)

DEF FNriverNextFor(state%,cargo%,rules%)
LOCAL next%
next%=FNriverCrossing(state%,cargo%)
IF next%<0 =-1
IF FNriverRiskFor(next%,rules%)<>0 THEN =-1
=next%

DEF PROCriverMove(cargo%)
LOCAL item%
IF riverStatus%=2 OR riverStatus%=3 THEN ENDPROC
PROCriverCancel
riverStatus%=0
IF cargo%<0 OR cargo%>3 THEN ENDPROC
IF cargo%>0 THEN
  IF bank%(cargo%)<>bank%(0) THEN ENDPROC
ENDIF
REM Keep the most recent 128 crossings; long experiments remain bounded.
IF riverHistoryCount%=128 THEN
  FOR item%=1 TO 127
    riverHistory%(item%-1)=riverHistory%(item%)
    riverCargo%(item%-1)=riverCargo%(item%)
  NEXT
  riverHistoryCount%=127
ENDIF
riverHistory%(riverHistoryCount%)=FNriverState
riverCargo%(riverHistoryCount%)=cargo%
riverHistoryCount%+=1
bank%(0)=1-bank%(0)
IF cargo%>0 THEN bank%(cargo%)=bank%(0)
riverMoves%+=1:riverStatus%=1
IF NOT FNriverSafe THEN riverStatus%=2
PROCriverCount(2)
IF riverStatus%=2 PROCriverCount(3)
IF FNriverWon THEN
  riverStatus%=3
  REM Replaying a final step with undo cannot earn extra completions.
  IF NOT riverCounted% THEN
    riverCounted%=TRUE
    PROCriverCount(0)
    IF riverMoves%=riverPar% PROCriverCount(1)
    IF riverPuzzle%<=5 learn%(7)=learn%(7) OR (1 << (riverPuzzle%-1))
  ENDIF
ENDIF
PROCriverRecord
ENDPROC

DEF PROCriverUndo
PROCriverCancel
IF riverHistoryCount%=0 THEN riverFeedback$=FNtr$("No crossings to undo yet.","Du bist noch nicht gefahren."):ENDPROC
riverHistoryCount%-=1
PROCriverState(riverHistory%(riverHistoryCount%))
riverMoves%-=1:riverStatus%=1
riverFeedback$=FNtr$("Crossing undone. Try another passenger.","Zurück am Ufer. Wähle neue Fracht.")
ENDPROC

DEF PROCriverHint
PROCriverCount(6):PROCriverRecord
riverHintCargo%=-1:riverHintSteps%=0:riverFeedback$=""
IF riverStatus%=2 THEN riverHint$=FNtr$("U undoes the unsafe crossing.","U nimmt die letzte Fahrt zurück."):ENDPROC
IF FNriverWon THEN
  IF riverPar%=7 THEN riverHint$=FNtr$("Seven crossings is the shortest route.","Mit sieben Fahrten geht es am besten.") ELSE riverHint$=FNtr$("Fewest crossings: ","Kürzeste Lösung: ")+STR$(riverPar%)
  ENDPROC
ENDIF
PROCriverSearch(FNriverState)
riverHintCargo%=riverFirst%(riverGoal%):riverHintSteps%=riverDistance%(riverGoal%)
riverHint$=FNtr$("Hint: ","Tipp: ")+FNriverPassenger$(riverHintCargo%)+FNtr$("; ",", noch ")+STR$(riverHintSteps%)+FNtr$(" crossings left."," bis zum Ziel.")
ENDPROC

DEF PROCriverSearch(state%)
PROCriverPaths(state%,riverRules%)
ENDPROC

REM FIFO order counts all shortest paths before expanding the next depth.
REM The editor can inspect the whole graph without changing the live rules.
DEF PROCriverPaths(state%,rules%)
LOCAL head%,tail%,current%,cargo%,next%,item%
FOR item%=0 TO 15
  riverSeen%(item%)=0:riverFirst%(item%)=-1:riverDistance%(item%)=0:riverWays%(item%)=0
NEXT
riverQueue%(0)=state%:riverSeen%(state%)=1:riverWays%(state%)=1:head%=0:tail%=1
WHILE head%<tail%
  current%=riverQueue%(head%):head%+=1
  FOR cargo%=0 TO 3
    next%=FNriverNextFor(current%,cargo%,rules%)
    IF next%>=0 THEN
      IF riverSeen%(next%)=0 AND tail%<16 THEN
        riverSeen%(next%)=1:riverQueue%(tail%)=next%:tail%+=1
        riverDistance%(next%)=riverDistance%(current%)+1
        riverFirst%(next%)=riverFirst%(current%)
        IF current%=state% riverFirst%(next%)=cargo%
      ENDIF
      IF riverDistance%(next%)=riverDistance%(current%)+1 riverWays%(next%)+=riverWays%(current%)
    ENDIF
  NEXT
ENDWHILE
ENDPROC

DEF FNriverPassenger$(cargo%)
IF cargo%=0 THEN =FNtr$("0 alone","0 allein")
IF cargo%=1 THEN =FNtr$("F fox","F Fuchs")
IF cargo%=2 THEN =FNtr$("C chicken","C Huhn")
IF cargo%=3 THEN =FNtr$("G grain","G Korn")
=FNtr$("no safe move","kein sicherer Zug")

DEF FNriverTrail$
LOCAL item%,first%,result$
result$=FNtr$("Recent: ","Zuletzt: ")
first%=riverHistoryCount%-7
IF first%<0 first%=0
IF riverHistoryCount%=0 THEN =result$+FNtr$("your crossings appear here","Hier siehst du deine Fahrten")
FOR item%=first% TO riverHistoryCount%-1
  result$+=MID$("0FCG",riverCargo%(item%)+1,1)
  IF riverHistory%(item%) MOD 2=0 THEN result$+="> " ELSE result$+="< "
NEXT
=result$

DEF FNriverMessage$
LOCAL risks%
IF riverFeedback$<>"" THEN =riverFeedback$
IF riverStage%=1 THEN =FNtr$("1 Near / 2 Far / Space for opposite","1 links / 2 rechts / Leer gegenüber")
IF riverStage%=2 THEN
  risks%=FNriverRisk(riverPreview%)
  IF risks%=0 THEN =FNtr$("Safe. SPACE to cross, X to cancel.","Sicher. Leer losfahren, X Abbruch.")
  IF riverPuzzle%=6 THEN =FNtr$("Risk   ","Gefahr   ")+FNriverPairs$(risks%)+FNtr$(" SPACE / X"," LEER / X")
  IF risks% AND 1 THEN =FNtr$("Risk: fox eats chicken! SPACE / X","Fuchs frisst das Huhn! LEER / X")
  =FNtr$("Risk: chicken eats grain! SPACE / X","Huhn frisst das Korn! LEER / X")
ENDIF
IF riverStage%=3 THEN =FNtr$("Docked. SPACE to land, X to cancel.","Am Ufer. Leer aussteigen, X Abbruch.")
IF riverStatus%=0 THEN =FNtr$("Choose someone on the farmer's bank.","Wähle Fracht am Ufer des Bauern.")
IF riverStatus%=2 THEN
  risks%=FNriverRisk(FNriverState)
  IF riverPuzzle%=6 THEN =FNtr$("Unguarded   ","Unbewacht   ")+FNriverPairs$(risks%)+FNtr$(" U undoes."," U zurück.")
  IF risks% AND 1 THEN =FNtr$("Fox and chicken alone! U undoes.","Fuchs und Huhn allein! U zurück.")
  =FNtr$("Chicken and grain alone! U undoes.","Huhn und Korn allein! U zurück.")
ENDIF
IF riverStatus%=3 THEN
  IF riverMoves%=riverPar% THEN =FNtr$("SAFE ACROSS! A shortest solution.","GESCHAFFT! Das war der kürzeste Weg.")
  IF riverPar%<>7 THEN =FNtr$("SAFE ACROSS! Try for ","GESCHAFFT! Versuche ")+STR$(riverPar%)+FNtr$(" crossings."," Fahrten.")
  =FNtr$("SAFE ACROSS! Can you do it in seven?","GESCHAFFT! Geht es in sieben Fahrten?")
ENDIF
IF riverGuided% THEN =FNtr$("Board one passenger, or choose 0.","Lade die Fracht ein oder wähle 0.")
=FNtr$("Choose a passenger, or cross alone.","Wähle Fracht oder fahre allein.")

DEF FNriverBank$(state%,side%)
LOCAL item%,result$
result$=""
FOR item%=0 TO 3
  IF state% MOD 2=side% result$+=MID$("MFCG",item%+1,1)
  state%=state% DIV 2
NEXT
IF result$="" result$="-"
=result$

DEF PROCriverTrace
LOCAL before%,after%,label$
before%=FNriverState:after%=before%:label$=FNtr$("Now","Jetzt")
IF riverStage%>0 THEN
  after%=riverPreview%:label$="Plan"
ELSE
  IF riverHistoryCount%>0 before%=riverHistory%(riverHistoryCount%-1)
ENDIF
PRINT TAB(0,2);FNtr$("Before   ","Vorher   ");FNriverBank$(before%,0);TAB(18,2);FNtr$("M=farmer","M=Bauer");TAB(29,2);FNriverBank$(before%,1)
PRINT TAB(0,3);label$;TAB(9,3);FNriverBank$(after%,0);TAB(29,3);FNriverBank$(after%,1)
ENDPROC

DEF PROCriverDraw
LOCAL item%,x%,y%,wave%,side%

CLS
IF riverPage%>0 THEN PROCriverLabDraw:ENDPROC
COLOUR 2:PRINT TAB(0,0);"RIVERGAME"
IF riverGuided% THEN
  PRINT TAB(11,0);FNtr$("B Quick play","B Schnellspiel")
ELSE
  PRINT TAB(11,0);FNtr$("B Guided boat","B Schrittweise")
ENDIF
PRINT TAB(30,0);FNtr$("T Trace","T Verlauf")
PRINT TAB(0,1);FNtr$("L Lab","L Labor");TAB(8,1);FNriverTitle$(riverPuzzle%)
PRINT TAB(32,1);FNtr$("D Build","D Bauen")
COLOUR 3
IF riverTrace% THEN
  PROCriverTrace
ELSE
  IF riverPuzzle%=1 THEN
    PRINT TAB(0,2);FNtr$("Fox + chicken / chicken + grain need","Fuchs + Huhn und Huhn + Korn brauchen")
    PRINT TAB(0,3);FNtr$("the farmer nearby. Boat: one passenger.","den Bauern. Nur eine Fracht pro Fahrt.")
  ELSE
    PRINT TAB(0,2);FNriverRule$
    PRINT TAB(0,3);FNtr$("Goal   ","Ziel   ");FNriverBank$(riverGoal%,0);TAB(17,3);FNtr$("M=farmer","M=Bauer");TAB(29,3);FNriverBank$(riverGoal%,1)
  ENDIF
ENDIF
PRINT TAB(3,5);FNtr$("NEAR BANK","UFER 1"):PRINT TAB(28,5);FNtr$("FAR BANK","UFER 2")
GCOL 0,1
RECTANGLE FILL 48,256,416,560
RECTANGLE FILL 816,256,416,560
GCOL 0,2
MOVE 464,256:DRAW 464,816:MOVE 816,256:DRAW 816,816
GCOL 0,1
FOR wave%=0 TO 9
  y%=288+wave%*48
  MOVE 500,y%:DRAW 532,y%+8:DRAW 564,y%
  MOVE 696,y%+24:DRAW 728,y%+32:DRAW 760,y%+24
NEXT
FOR item%=1 TO 3
  IF item%<>riverAboard% THEN
    x%=256+bank%(item%)*768:y%=732-(item%-1)*168
    PROCriverIcon(item%,x%,y%)
    COLOUR 3
    IF item%=1 THEN PRINT TAB(x% DIV 32-2,(1024-y%+64) DIV 32);FNtr$("F FOX","F FUCHS")
    IF item%=2 THEN PRINT TAB(x% DIV 32-4,(1024-y%+64) DIV 32);FNtr$("C CHICKEN","C HUHN")
    IF item%=3 THEN PRINT TAB(x% DIV 32-3,(1024-y%+64) DIV 32);FNtr$("G GRAIN","G KORN")
  ENDIF
NEXT
side%=bank%(0)
IF riverStage%=3 side%=1-side%
x%=548+side%*184
GCOL 0,2
IF riverStage%>0 THEN
  REM The ferry changes sides, carrying the chosen icon.
  x%=544+side%*192
  MOVE x%-144,328:MOVE x%-118,284:PLOT 85,x%+118,284
  MOVE x%-144,328:MOVE x%+118,284:PLOT 85,x%+144,328
  IF riverAboard%>0 PROCriverIcon(riverAboard%,x%+54,382)
  x%-=88
ELSE
  MOVE x%-72,328:MOVE x%-44,288:PLOT 85,x%+44,288
  MOVE x%-72,328:MOVE x%+44,288:PLOT 85,x%+72,328
ENDIF
GCOL 0,3
CIRCLE FILL x%,408,16
RECTANGLE FILL x%-8,344,16,48
MOVE x%-40,368:DRAW x%+40,368
MOVE x%,344:DRAW x%-24,324:MOVE x%,344:DRAW x%+24,324
GCOL 0,2
IF bank%(0)=0 THEN
  MOVE 568,796:DRAW 712,796:DRAW 688,820:MOVE 712,796:DRAW 688,772
ELSE
  MOVE 712,796:DRAW 568,796:DRAW 592,820:MOVE 568,796:DRAW 592,772
ENDIF
COLOUR 2
CASE riverStage% OF
  WHEN 1:PRINT TAB(0,25);FNtr$("1 BOARD   ","1 LADEN   ");FNriverPassenger$(riverAboard%);FNtr$("   X cancel","   X Abbruch")
  WHEN 2:PRINT TAB(0,25);FNtr$("2 CHECK   ","2 PRÜFEN    ");FNriverPassenger$(riverAboard%);FNtr$("   Space sails","   Leer losfahren")
  WHEN 3:PRINT TAB(0,25);FNtr$("3 ARRIVE  ","3 ANKUNFT   ");FNriverPassenger$(riverAboard%);FNtr$("   X cancel","   X Abbruch")
  OTHERWISE:PRINT TAB(0,25);FNtr$("Crossings ","Fahrten ");riverMoves%;FNtr$("   Undo ","   Zurück ");riverHistoryCount%;FNtr$("   Goal ","   Ziel ");riverPar%
ENDCASE
COLOUR 3
PRINT TAB(0,26);FNriverMessage$
IF riverHint$<>"" THEN COLOUR 2:PRINT TAB(0,27);riverHint$
COLOUR 3
IF riverStage%=3 THEN
  IF bank%(0)=0 THEN PRINT TAB(0,28);FNtr$("Near -> Far","Ufer 1 -> Ufer 2") ELSE PRINT TAB(0,28);FNtr$("Far -> Near","Ufer 2 -> Ufer 1")
ELSE
  PRINT TAB(0,28);FNtr$("0 Alone  F Fox  C Chicken  G Grain","0 Allein  F Fuchs  C Huhn  G Korn")
ENDIF
PRINT TAB(0,29);FNtr$("U Undo   H Hint   R Restart   Q Quit","U Zurück   H Tipp   R Neu   Q Ende")
COLOUR 2:PRINT TAB(0,30);FNriverTrail$
ENDPROC

DEF PROCriverIcon(item%,x%,y%)
LOCAL side%,offset%
GCOL 0,2
IF item%=1 THEN
  RECTANGLE FILL x%-44,y%-12,88,36
  MOVE x%-52,y%:MOVE x%-100,y%+36:PLOT 85,x%-84,y%-12
  MOVE x%+28,y%+20:MOVE x%+52,y%+60:PLOT 85,x%+68,y%+20
  MOVE x%+44,y%+20:MOVE x%+84,y%:PLOT 85,x%+44,y%-12
  RECTANGLE FILL x%-32,y%-36,12,28:RECTANGLE FILL x%+24,y%-36,12,28
  GCOL 0,0:CIRCLE FILL x%+56,y%+20,4
ENDIF
IF item%=2 THEN
  GCOL 0,3
  CIRCLE FILL x%,y%,32:CIRCLE FILL x%+28,y%+32,20
  MOVE x%-20,y%+8:MOVE x%-64,y%+32:PLOT 85,x%-36,y%-12
  GCOL 0,2
  MOVE x%+44,y%+36:MOVE x%+68,y%+28:PLOT 85,x%+44,y%+20
  MOVE x%-12,y%-28:DRAW x%-12,y%-48:DRAW x%-24,y%-48
  MOVE x%+12,y%-28:DRAW x%+12,y%-48:DRAW x%+24,y%-48
  GCOL 0,0:CIRCLE FILL x%+32,y%+36,4
ENDIF
IF item%=3 THEN
  FOR side%=-1 TO 1
    offset%=side%*32
    MOVE x%+offset%,y%-44:DRAW x%+offset%,y%+48
    MOVE x%+offset%,y%+8:DRAW x%+offset%-20,y%+28
    MOVE x%+offset%,y%+16:DRAW x%+offset%+20,y%+36
    MOVE x%+offset%,y%+32:DRAW x%+offset%-16,y%+48
    MOVE x%+offset%,y%+40:DRAW x%+offset%+16,y%+56
  NEXT
  GCOL 0,3:RECTANGLE FILL x%-48,y%-24,96,8
ENDIF
ENDPROC

REM A completed design also counts as a win but never unlocks a preset.
DEF PROCriverCount(index%)
IF learn%(index%)<9999 learn%(index%)+=1
ENDPROC

DEF PROCriverRecord
REM LEARN SAVE
ENDPROC

DEF FNriverTitle$(number%)
CASE number% OF
  WHEN 1:=FNtr$("1 Everyone across","1 Alle hinüber")
  WHEN 2:=FNtr$("2 Sealed grain","2 Korn unter Verschluss")
  WHEN 3:=FNtr$("3 Friendly fox","3 Zahmer Fuchs")
  WHEN 4:=FNtr$("4 Leave F + G far","4 Nur F + G ans Ufer 2")
  WHEN 5:=FNtr$("5 Everyone back","5 Alle zurück")
  WHEN 6:=FNtr$("My puzzle ","Mein Rätsel ")+FNriverCode$(riverStart%,riverGoal%,riverRules%)
ENDCASE
=""

DEF FNriverRule$
IF riverPuzzle%=6 THEN
  IF riverRules%=0 =FNtr$("No pairs need supervision.","Kein Paar braucht Aufsicht.")
  =FNtr$("Guard pairs    ","Hüte die Paare   ")+FNriverPairs$(riverRules%)
ENDIF
IF riverPuzzle%=2 =FNtr$("Only fox + chicken need supervision.","Nur Fuchs + Huhn brauchen Aufsicht.")
IF riverPuzzle%=3 =FNtr$("Only chicken + grain need supervision.","Nur Huhn + Korn brauchen Aufsicht.")
=FNtr$("Guard fox + chicken, chicken + grain.","Hüte Fuchs + Huhn sowie Huhn + Korn.")

DEF FNriverWhy$(risk%)
CASE risk% OF
  WHEN 0:=FNtr$("Safe. Nobody here needs a guard.","Sicher. Hier droht keine Gefahr.")
  WHEN 1:=FNtr$("The fox could catch the chicken.","Der Fuchs könnte das Huhn fangen.")
  WHEN 2:=FNtr$("The chicken could eat the grain.","Das Huhn könnte das Korn fressen.")
  WHEN 3:=FNtr$("Both pairs would be unguarded.","Beide Paare wären unbewacht.")
  WHEN 4:=FNtr$("The fox might scatter the grain.","Der Fuchs könnte das Korn verteilen.")
  OTHERWISE:=FNtr$("Unguarded   ","Unbewacht   ")+FNriverPairs$(risk%)
ENDCASE
=""

DEF PROCriverLabKey(key$)
LOCAL cargo%,choice%
IF key$="Q" THEN riverQuit%=TRUE:ENDPROC
IF riverPage%=7 THEN PROCriverCodeKey(key$):ENDPROC
IF key$="L" OR key$="X" THEN riverPage%=0:ENDPROC
CASE riverPage% OF
  WHEN 1
    IF key$="D" THEN PROCriverDesign:ENDPROC
    IF INSTR("12345",key$)>0 THEN PROCriverPuzzle(VAL(key$)):ENDPROC
    IF key$="T" AND riverHistoryCount%>0 riverPage%=2:riverStep%=riverHistoryCount%-1
    IF key$="C" AND riverStatus%<2 riverPage%=3
  WHEN 2
    IF (key$=CHR$(136) OR key$="1") AND riverStep%>0 riverStep%-=1
    IF (key$=CHR$(137) OR key$="2") AND riverStep%+1<riverHistoryCount% riverStep%+=1
    IF key$=" " riverPage%=1
  WHEN 3
    cargo%=INSTR("0FCG",key$)-1
    IF FNriverCrossing(FNriverState,cargo%)>=0 THEN
      riverTest%=cargo%:riverPage%=4
    ENDIF
  WHEN 4
    IF INSTR("0123",key$)>0 OR ((riverRules% AND 4)<>0 AND INSTR("4567",key$)>0) THEN
      choice%=VAL(key$)
      riverAnswer%=choice%
      PROCriverCount(5)
      IF choice%=FNriverRisk(FNriverCrossing(FNriverState,riverTest%)) PROCriverCount(4)
      PROCriverRecord
      riverPage%=5
    ENDIF
  WHEN 5
    IF key$="C" riverPage%=3
    IF key$=" " OR key$=CHR$(13) THEN
      riverPage%=0
      PROCriverCancel
      IF riverGuided% THEN PROCriverBoard(riverTest%) ELSE PROCriverMove(riverTest%)
    ENDIF
  WHEN 6:PROCriverDesignKey(key$)
ENDCASE
ENDPROC

DEF PROCriverLabDraw
LOCAL item%,before%,cargo%,after%,risk%
IF riverPage%=6 THEN PROCriverDesignDraw:ENDPROC
IF riverPage%=7 THEN PROCriverCodeDraw:ENDPROC
COLOUR 2:PRINT TAB(1,1);FNtr$("RIVER LAB","FLUSSLABOR");TAB(15,1);FNriverTitle$(riverPuzzle%)
COLOUR 3:PRINT TAB(1,3);FNriverRule$
IF riverPage%=1 THEN
  COLOUR 2:PRINT TAB(1,5);FNtr$("Start a new puzzle","Neue Aufgabe starten");TAB(30,5);FNtr$("Solved","Gelöst")
  FOR item%=1 TO 5
    COLOUR 3:PRINT TAB(1,5+item%*2);FNriverTitle$(item%)
    IF learn%(7) AND (1 << (item%-1)) THEN COLOUR 2:PRINT TAB(32,5+item%*2);"OK"
  NEXT
  COLOUR 2
  PRINT TAB(1,16);FNtr$("D  Design or load a puzzle","D  Rätsel bauen oder laden")
  IF riverHistoryCount%>0 THEN PRINT TAB(1,18);FNtr$("T  Replay each decision","T  Jede Fahrt einzeln ansehen") ELSE PRINT TAB(1,18);FNtr$("T  Replay after your first crossing","T  Rückblick ab der ersten Fahrt")
  IF riverStatus%<2 THEN PRINT TAB(1,20);FNtr$("C  Predict a crossing","C  Eine Fahrt vorhersagen") ELSE PRINT TAB(1,20);FNtr$("Undo or restart to predict again.","Für Vorhersagen U oder R drücken.")
  COLOUR 3
  PRINT TAB(1,23);FNtr$("Wins ","Siege ");learn%(0);TAB(20,23);FNtr$("Shortest ","Optimal ");learn%(1)
  PRINT TAB(1,24);FNtr$("Crossings ","Fahrten ");learn%(2);TAB(20,24);FNtr$("Unsafe ","Gefahr ");learn%(3)
  PRINT TAB(1,25);FNtr$("Correct ","Richtig ");learn%(4);"/";learn%(5);TAB(20,25);FNtr$("Hints ","Tipps ");learn%(6)
ELSE
  before%=FNriverState:cargo%=riverTest%
  IF riverPage%=2 THEN
    before%=riverHistory%(riverStep%):cargo%=riverCargo%(riverStep%)
    PRINT TAB(1,5);FNtr$("Replay crossing ","Rückblick Fahrt ");riverMoves%-riverHistoryCount%+riverStep%+1;"/";riverMoves%
  ELSE
    PRINT TAB(1,5);FNtr$("Predict before you cross","Was wird dir bei der Fahrt drohen?")
  ENDIF
  COLOUR 2
  PRINT TAB(1,7);FNtr$("M=farmer","M=Bauer");TAB(14,7);FNtr$("Near","Ufer 1");TAB(28,7);FNtr$("Far","Ufer 2")
  COLOUR 3
  PRINT TAB(1,9);FNtr$("Before","Vorher");TAB(14,9);FNriverBank$(before%,0);TAB(28,9);FNriverBank$(before%,1)
  IF riverPage%=3 THEN
    PRINT TAB(1,12);FNtr$("Who goes with the farmer?","Was nimmt der Bauer mit?")
    FOR item%=0 TO 3
      IF FNriverCrossing(before%,item%)>=0 PRINT TAB(4,14+item%*2);FNriverPassenger$(item%)
    NEXT
  ELSE
    after%=FNriverCrossing(before%,cargo%):risk%=FNriverRisk(after%)
    PRINT TAB(1,11);FNtr$("On board    ","An Bord     ");FNriverPassenger$(cargo%)
    IF riverPage%=4 THEN
      PRINT TAB(1,14);FNtr$("Which danger will you leave behind?","Wer gerät ohne den Bauern in Gefahr?")
      PRINT TAB(4,17);FNtr$("0  Safe","0  Keine Gefahr")
      PRINT TAB(4,19);FNtr$("1  Fox + chicken","1  Fuchs + Huhn")
      PRINT TAB(4,21);FNtr$("2  Chicken + grain","2  Huhn + Korn")
      IF riverRules% AND 4 THEN
        PRINT TAB(4,23);FNtr$("4  Fox + grain","4  Fuchs + Korn")
        PRINT TAB(4,25);FNtr$("Add the numbers for several risks.","Bei mehreren Gefahren addieren.")
      ELSE
        PRINT TAB(4,23);FNtr$("3  Both pairs","3  Beide Paare")
      ENDIF
    ELSE
      PROCriverExplain(before%,after%,risk%)
    ENDIF
  ENDIF
ENDIF
COLOUR 2:PRINT TAB(1,29);FNtr$("L or X  Back to boat         Q Quit","L oder X  Zum Boot          Q Ende")
ENDPROC

DEF PROCriverExplain(before%,after%,risk%)
LOCAL distance%
PRINT TAB(1,13);FNtr$("After","Danach");TAB(14,13);FNriverBank$(after%,0);TAB(28,13);FNriverBank$(after%,1)
COLOUR 2
IF riverPage%=5 THEN
  IF riverAnswer%=risk% THEN PRINT TAB(1,15);FNtr$("Correct!","Richtig!") ELSE PRINT TAB(1,15);FNtr$("Check again. Answer ","Schau genau hin. Lösung ");risk%
ENDIF
PRINT TAB(1,17);FNtr$("Left alone   ","Ohne Bauer   ");FNriverBank$(after%,before% MOD 2)
COLOUR 3
PRINT TAB(1,19);FNriverWhy$(risk%)
IF risk%=0 THEN
  PROCriverSearch(before%):distance%=riverDistance%(riverGoal%)
  PROCriverSearch(after%)
  PRINT TAB(1,21);FNtr$("Distance to goal ","Fahrten bis zum Ziel ");distance%;" -> ";riverDistance%(riverGoal%)
  IF riverDistance%(riverGoal%)<distance% THEN
    PRINT TAB(1,23);FNtr$("One step closer.","Einen Schritt näher.")
  ELSE
    PRINT TAB(1,23);FNtr$("A safe detour. Try another passenger.","Sicherer Umweg. Andere Fracht wählen?")
  ENDIF
ELSE
  IF riverPuzzle%=6 THEN
    PROCriverSearch(before%)
    PRINT TAB(1,21);FNtr$("Try   ","Versuch   ");FNriverPassenger$(riverFirst%(riverGoal%))
  ELSE
    PRINT TAB(1,21);FNtr$("Try taking the chicken away.","Versuche es mit dem Huhn.")
  ENDIF
ENDIF
COLOUR 2
IF riverPage%=2 THEN
  PRINT TAB(1,26);FNtr$("1/2 or arrows  Browse    Space  Lab","1/2 oder Pfeile  Blättern   Leer Labor")
ELSE
  IF riverGuided% THEN PRINT TAB(1,26);FNtr$("Space  Board       C  Predict again","Leer  Einladen      C  Neue Prognose") ELSE PRINT TAB(1,26);FNtr$("Space  Cross       C  Predict again","Leer  Fahren        C  Neue Prognose")
ENDIF
ENDPROC

REM A five-digit challenge carries start (00-15), goal (00-15) and rules (0-7).
DEF FNriverCode$(start%,goal%,rules%)
=RIGHT$("0"+STR$(start%),2)+RIGHT$("0"+STR$(goal%),2)+STR$(rules%)

DEF FNriverPairs$(mask%)
LOCAL pairs$
pairs$=""
IF mask% AND 1 pairs$+="F+C "
IF mask% AND 2 pairs$+="C+G "
IF mask% AND 4 pairs$+="F+G "
=pairs$

DEF PROCriverDesign
draftStart%=riverStart%:draftGoal%=riverGoal%:draftRules%=riverRules%
draftEnd%=FALSE:riverPage%=6
PROCriverCheck
ENDPROC

DEF PROCriverCheck
LOCAL risk%
draftPar%=0:draftWays%=0:draftWhy$=""
risk%=FNriverRiskFor(draftStart%,draftRules%)
IF risk%<>0 THEN draftWhy$=FNtr$("Unsafe start   ","Gefahr am Start   ")+FNriverPairs$(risk%):ENDPROC
risk%=FNriverRiskFor(draftGoal%,draftRules%)
IF risk%<>0 THEN draftWhy$=FNtr$("Unsafe goal   ","Gefahr am Ziel   ")+FNriverPairs$(risk%):ENDPROC
IF draftGoal%=draftStart% THEN draftWhy$=FNtr$("Start and goal are identical.","Start und Ziel sind gleich."):ENDPROC
PROCriverPaths(draftStart%,draftRules%)
IF riverSeen%(draftGoal%)=0 THEN draftWhy$=FNtr$("No route. Try removing a rule.","Kein Weg. Entferne eine Regel."):ENDPROC
draftPar%=riverDistance%(draftGoal%):draftWays%=riverWays%(draftGoal%)
ENDPROC

DEF PROCriverDesignKey(key$)
LOCAL bit%
CASE key$ OF
  WHEN "T",CHR$(138),CHR$(139):draftEnd%=NOT draftEnd%:ENDPROC
  WHEN "M","F","C","G"
    bit%=1 << (INSTR("MFCG",key$)-1)
    IF draftEnd% THEN draftGoal%=draftGoal% EOR bit% ELSE draftStart%=draftStart% EOR bit%
  WHEN "1","2","4":draftRules%=draftRules% EOR VAL(key$)
  WHEN "R":PROCriverDesign:ENDPROC
  WHEN "K":draftCode$="":riverPage%=7:ENDPROC
  WHEN CHR$(13)," "
    IF draftPar%>0 THEN
      riverStart%=draftStart%:riverGoal%=draftGoal%:riverRules%=draftRules%
      riverPar%=draftPar%:riverPuzzle%=6
      PROCriverPuzzle(6)
    ENDIF
    ENDPROC
  OTHERWISE:ENDPROC
ENDCASE
PROCriverCheck
ENDPROC

DEF PROCriverCodeKey(key$)
CASE key$ OF
  WHEN "X","L":riverPage%=6
  WHEN CHR$(8),CHR$(127)
    IF LEN(draftCode$)>0 draftCode$=LEFT$(draftCode$,LEN(draftCode$)-1)
  WHEN CHR$(13)," "
    IF FNriverCodeValid(draftCode$) THEN
      draftStart%=VAL(LEFT$(draftCode$,2)):draftGoal%=VAL(MID$(draftCode$,3,2))
      draftRules%=VAL(RIGHT$(draftCode$,1))
      draftEnd%=FALSE:riverPage%=6
      PROCriverCheck
    ENDIF
  OTHERWISE
    IF LEN(draftCode$)<5 AND INSTR("0123456789",key$)>0 draftCode$+=key$
ENDCASE
ENDPROC

DEF FNriverCodeValid(code$)
LOCAL i%
IF LEN(code$)<>5 =FALSE
FOR i%=1 TO 5
  IF INSTR("0123456789",MID$(code$,i%,1))=0 =FALSE
NEXT
=VAL(LEFT$(code$,2))<16 AND VAL(MID$(code$,3,2))<16 AND VAL(RIGHT$(code$,1))<8

DEF PROCriverDesignDraw
LOCAL i%,pair$
COLOUR 2:PRINT TAB(1,1);FNtr$("PUZZLE MAKER","RÄTSELWERKSTATT");TAB(23,1);"Code ";FNriverCode$(draftStart%,draftGoal%,draftRules%)
COLOUR 3:PRINT TAB(1,3);FNtr$("T  Pick row. Letters switch banks.","T  Zeile    M F C G  Ufer wechseln")
PRINT TAB(1,4);FNtr$("M  Farmer   F  Fox   C  Hen   G  Grain","M  Bauer   F  Fuchs   C  Huhn  G  Korn")
COLOUR 2:PRINT TAB(13,6);FNtr$("Near","Ufer 1");TAB(26,6);FNtr$("Far","Ufer 2")
IF NOT draftEnd% THEN PRINT TAB(1,8);">" ELSE COLOUR 3
PRINT TAB(3,8);"Start";TAB(13,8);FNriverBank$(draftStart%,0);TAB(26,8);FNriverBank$(draftStart%,1)
COLOUR 3
IF draftEnd% THEN COLOUR 2:PRINT TAB(1,10);">"
PRINT TAB(3,10);FNtr$("Goal","Ziel");TAB(13,10);FNriverBank$(draftGoal%,0);TAB(26,10);FNriverBank$(draftGoal%,1)
COLOUR 2:PRINT TAB(1,12);FNtr$("1 2 4  Which pairs need the farmer?","1 2 4  Wer braucht den Bauern?")
FOR i%=1 TO 3
  COLOUR 3
  IF i%=1 pair$=FNtr$("Fox + chicken","Fuchs + Huhn")
  IF i%=2 pair$=FNtr$("Chicken + grain","Huhn + Korn")
  IF i%=3 pair$=FNtr$("Fox + grain","Fuchs + Korn")
  PRINT TAB(3,13+i%);1 << (i%-1);"   ";pair$
  IF draftRules% AND (1 << (i%-1)) THEN COLOUR 2:PRINT TAB(27,13+i%);"[X]" ELSE PRINT TAB(27,13+i%);"[ ]"
NEXT
COLOUR 2
IF draftPar%>0 THEN
  PRINT TAB(1,19);FNtr$("Fewest crossings: ","Kürzeste Lösung: ");draftPar%
  PRINT TAB(1,20);FNtr$("Shortest routes   ","Kürzeste Wege   ");draftWays%
  PRINT TAB(1,23);FNtr$("Enter  Play and replace this journey","Enter  Spielen und Fahrt ersetzen")
ELSE
  PRINT TAB(1,19);draftWhy$
  PRINT TAB(1,23);FNtr$("Change a bank or a rule to play.","Ändere ein Ufer oder eine Regel.")
ENDIF
COLOUR 3
PRINT TAB(1,25);FNtr$("K  Load a code    R  Reset design","K  Code laden    R  Entwurf zurück")
PRINT TAB(1,27);FNtr$("Share the five digits with a friend.","Gib die fünf Ziffern weiter.")
PRINT TAB(1,29);FNtr$("X  Cancel changes              Q Quit","X  Abbrechen                   Q Ende")
ENDPROC

DEF PROCriverCodeDraw
COLOUR 2:PRINT TAB(1,1);FNtr$("LOAD A PUZZLE","RÄTSEL LADEN")
COLOUR 3:PRINT TAB(1,5);FNtr$("Type all five digits, including 0.","Tippe alle fünf Ziffern mit Nullen.")
PRINT TAB(1,7);FNtr$("Start 00-15    Goal 00-15   Rules 0-7","Start 00-15    Ziel 00-15   Regeln 0-7")
PRINT TAB(1,9);FNtr$("1 F+C   2 C+G   4 F+G   Add to mix.","1 F+C   2 C+G   4 F+G   Addiere sie.")
COLOUR 2:PRINT TAB(1,12);FNtr$("Try 00155. Who has to go first?","Teste 00155. Wer muss zuerst fahren?")
PRINT TAB(1,14);FNtr$("Try 00157. Can you fix this one?","Teste 00157. Was musst du ändern?")
COLOUR 3:PRINT TAB(1,18);"> ";draftCode$;STRING$(5-LEN(draftCode$),"_")
IF LEN(draftCode$)=5 THEN
  COLOUR 2
  IF FNriverCodeValid(draftCode$) THEN PRINT TAB(1,20);FNtr$("Enter  Inspect this design","Enter  Entwurf ansehen") ELSE PRINT TAB(1,20);FNtr$("Check the number ranges above.","Prüfe die Zahlenbereiche oben.")
ENDIF
COLOUR 3:PRINT TAB(1,25);FNtr$("Backspace  Delete the last digit","Rücktaste  Letzte Ziffer löschen")
PRINT TAB(1,29);FNtr$("X  Back to design              Q Quit","X  Zum Entwurf                 Q Ende")
ENDPROC

REM Set lang% at the top to 0 for English or 1 for Deutsch.
DEF FNtr$(en$,de$)
IF lang%=1 THEN =de$
=en$
