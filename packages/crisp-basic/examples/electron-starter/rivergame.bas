REM SPDX-License-Identifier: BSD-3-Clause
REM Original new work: farmer, fox, chicken, grain, with undo and optional hints.
PROCmain
END

DEF PROCmain
LOCAL key$
MODE 1
PROCriverPalette
PROCriverReset
riverGuided%=(Z%=&454C53 AND T%>0)
REPEAT
  PROCriverDraw
  REPEAT
    key$=INKEY$(10)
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
  riverFeedback$="That passenger is on the other bank."
  ENDPROC
ENDIF
riverAboard%=cargo%:riverStage%=1:riverStatus%=1
riverPreview%=FNriverCrossing(FNriverState,cargo%)
ENDPROC

DEF PROCriverDestination(side%)
IF riverStage%<>1 ENDPROC
IF side%<0 OR side%>1 ENDPROC
IF side%=bank%(0) THEN
  riverFeedback$="Already here. Pick the opposite bank."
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
  DIM learn%(7)
  REM LEARN LOAD
  riverAllocated%=TRUE
ENDIF
riverTrace%=FALSE:riverGuided%=FALSE:riverQuit%=FALSE
PROCriverPuzzle(1)
ENDPROC

DEF PROCriverPuzzle(number%)
IF number%<1 OR number%>5 ENDPROC
riverPuzzle%=number%:riverPage%=0:riverTest%=0:riverGoal%=15:riverPar%=7
PROCriverState(0)
IF number%=2 OR number%=3 riverPar%=5
IF number%=4 riverGoal%=10:riverPar%=6
IF number%=5 THEN riverGoal%=0:PROCriverState(15)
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

REM Return the two independent hazards as bits. A boat can leave both behind.
DEF FNriverRisk(state%)
LOCAL farmer%,fox%,chicken%,grain%,risk%
farmer%=state% MOD 2:fox%=(state% DIV 2) MOD 2
chicken%=(state% DIV 4) MOD 2:grain%=(state% DIV 8) MOD 2
IF farmer%=chicken% =0
risk%=0
IF fox%=chicken% AND riverPuzzle%<>3 risk%+=1
IF chicken%=grain% AND riverPuzzle%<>2 risk%+=2
=risk%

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
LOCAL next%
next%=FNriverCrossing(state%,cargo%)
IF next%<0 =-1
IF NOT FNriverSafeState(next%) THEN =-1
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
    learn%(7)=learn%(7) OR (1 << (riverPuzzle%-1))
  ENDIF
ENDIF
PROCriverRecord
ENDPROC

DEF PROCriverUndo
PROCriverCancel
IF riverHistoryCount%=0 THEN riverFeedback$="No crossings to undo yet.":ENDPROC
riverHistoryCount%-=1
PROCriverState(riverHistory%(riverHistoryCount%))
riverMoves%-=1:riverStatus%=1
riverFeedback$="Crossing undone. Try another passenger."
ENDPROC

DEF PROCriverHint
PROCriverCount(6):PROCriverRecord
riverHintCargo%=-1:riverHintSteps%=0:riverFeedback$=""
IF riverStatus%=2 THEN riverHint$="U undoes the unsafe crossing.":ENDPROC
IF FNriverWon THEN
  IF riverPar%=7 THEN riverHint$="Seven crossings is the shortest route." ELSE riverHint$="Fewest crossings: "+STR$(riverPar%)
  ENDPROC
ENDIF
PROCriverSearch(FNriverState)
riverHintCargo%=riverFirst%(riverGoal%):riverHintSteps%=riverDistance%(riverGoal%)
riverHint$="Hint: "+FNriverPassenger$(riverHintCargo%)+"; "+STR$(riverHintSteps%)+" crossings left."
ENDPROC

DEF PROCriverSearch(state%)
LOCAL head%,tail%,current%,cargo%,next%,item%
FOR item%=0 TO 15
  riverSeen%(item%)=0:riverFirst%(item%)=-1:riverDistance%(item%)=0
NEXT
riverQueue%(0)=state%:riverSeen%(state%)=1:head%=0:tail%=1
REM Breadth-first search reveals only the next safe move, never plays it.
WHILE head%<tail% AND riverSeen%(riverGoal%)=0
  current%=riverQueue%(head%):head%+=1
  FOR cargo%=0 TO 3
    next%=FNriverNext(current%,cargo%)
    IF next%>=0 THEN
      IF riverSeen%(next%)=0 AND tail%<16 THEN
        riverSeen%(next%)=1:riverQueue%(tail%)=next%:tail%+=1
        riverDistance%(next%)=riverDistance%(current%)+1
        riverFirst%(next%)=riverFirst%(current%)
        IF current%=state% riverFirst%(next%)=cargo%
      ENDIF
    ENDIF
  NEXT
ENDWHILE
ENDPROC

DEF FNriverPassenger$(cargo%)
IF cargo%=0 THEN ="0 alone"
IF cargo%=1 THEN ="F fox"
IF cargo%=2 THEN ="C chicken"
IF cargo%=3 THEN ="G grain"
="no safe move"

DEF FNriverTrail$
LOCAL item%,first%,result$
result$="Recent: "
first%=riverHistoryCount%-7
IF first%<0 first%=0
IF riverHistoryCount%=0 THEN =result$+"your crossings appear here"
FOR item%=first% TO riverHistoryCount%-1
  result$+=MID$("0FCG",riverCargo%(item%)+1,1)
  IF riverHistory%(item%) MOD 2=0 THEN result$+="> " ELSE result$+="< "
NEXT
=result$

DEF FNriverMessage$
IF riverFeedback$<>"" THEN =riverFeedback$
IF riverStage%=1 THEN ="1 Near / 2 Far / Space for opposite"
IF riverStage%=2 THEN
  IF FNriverSafeState(riverPreview%) THEN ="Safe. SPACE to cross, X to cancel."
  IF FNriverRisk(riverPreview%) AND 1 THEN ="Risk: fox eats chicken! SPACE / X"
  ="Risk: chicken eats grain! SPACE / X"
ENDIF
IF riverStage%=3 THEN ="Docked. SPACE to land, X to cancel."
IF riverStatus%=0 THEN ="Choose someone on the farmer's bank."
IF riverStatus%=2 THEN
  IF FNriverRisk(FNriverState) AND 1 THEN ="Fox and chicken alone! U undoes."
  ="Chicken and grain alone! U undoes."
ENDIF
IF riverStatus%=3 THEN
  IF riverMoves%=riverPar% THEN ="SAFE ACROSS! A shortest solution."
  IF riverPar%<>7 THEN ="SAFE ACROSS! Try for "+STR$(riverPar%)+" crossings."
  ="SAFE ACROSS! Can you do it in seven?"
ENDIF
IF riverGuided% THEN ="Board one passenger, or choose 0."
="Choose a passenger, or cross alone."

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
before%=FNriverState:after%=before%:label$="Now"
IF riverStage%>0 THEN
  after%=riverPreview%:label$="Plan"
ELSE
  IF riverHistoryCount%>0 before%=riverHistory%(riverHistoryCount%-1)
ENDIF
PRINT TAB(0,2);"Before   ";FNriverBank$(before%,0);TAB(18,2);"M=farmer";TAB(29,2);FNriverBank$(before%,1)
PRINT TAB(0,3);label$;TAB(9,3);FNriverBank$(after%,0);TAB(29,3);FNriverBank$(after%,1)
ENDPROC

DEF PROCriverDraw
LOCAL item%,x%,y%,wave%,side%

CLS
IF riverPage%>0 THEN PROCriverLabDraw:ENDPROC
COLOUR 2:PRINT TAB(0,0);"RIVERGAME"
IF riverGuided% THEN
  PRINT TAB(11,0);"B Quick play"
ELSE
  PRINT TAB(11,0);"B Guided boat"
ENDIF
PRINT TAB(30,0);"T Trace"
PRINT TAB(0,1);"L Lab";TAB(10,1);FNriverTitle$(riverPuzzle%)
COLOUR 3
IF riverTrace% THEN
  PROCriverTrace
ELSE
  IF riverPuzzle%=1 THEN
    PRINT TAB(0,2);"Fox + chicken / chicken + grain need"
    PRINT TAB(0,3);"the farmer nearby. Boat: one passenger."
  ELSE
    PRINT TAB(0,2);FNriverRule$
    PRINT TAB(0,3);"Goal   ";FNriverBank$(riverGoal%,0);TAB(17,3);"M=farmer";TAB(29,3);FNriverBank$(riverGoal%,1)
  ENDIF
ENDIF
PRINT TAB(3,5);"NEAR BANK":PRINT TAB(28,5);"FAR BANK"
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
    IF item%=1 THEN PRINT TAB(x% DIV 32-2,(1024-y%+64) DIV 32);"F FOX"
    IF item%=2 THEN PRINT TAB(x% DIV 32-4,(1024-y%+64) DIV 32);"C CHICKEN"
    IF item%=3 THEN PRINT TAB(x% DIV 32-3,(1024-y%+64) DIV 32);"G GRAIN"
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
  WHEN 1:PRINT TAB(0,25);"1 BOARD   ";FNriverPassenger$(riverAboard%);"   X cancel"
  WHEN 2:PRINT TAB(0,25);"2 CHECK   ";FNriverPassenger$(riverAboard%);"   Space sails"
  WHEN 3:PRINT TAB(0,25);"3 ARRIVE  ";FNriverPassenger$(riverAboard%);"   X cancel"
  OTHERWISE:PRINT TAB(0,25);"Crossings ";riverMoves%;"   Undo ";riverHistoryCount%;"   Goal ";riverPar%
ENDCASE
COLOUR 3
PRINT TAB(0,26);FNriverMessage$
IF riverHint$<>"" THEN COLOUR 2:PRINT TAB(0,27);riverHint$
COLOUR 3
IF riverStage%=3 THEN
  IF bank%(0)=0 THEN PRINT TAB(0,28);"Near -> Far" ELSE PRINT TAB(0,28);"Far -> Near"
ELSE
  PRINT TAB(0,28);"0 Alone  F Fox  C Chicken  G Grain"
ENDIF
PRINT TAB(0,29);"U Undo   H Hint   R Restart   Q Quit"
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

REM The lab reads the play state. Only puzzle selection or an explicit
REM confirmation after a prediction can replace the current journey.
DEF PROCriverCount(index%)
IF learn%(index%)<9999 learn%(index%)+=1
ENDPROC

DEF PROCriverRecord
REM LEARN SAVE
ENDPROC

DEF FNriverTitle$(number%)
CASE number% OF
  WHEN 1:="1 Everyone across"
  WHEN 2:="2 Sealed grain"
  WHEN 3:="3 Friendly fox"
  WHEN 4:="4 Leave F + G far"
  WHEN 5:="5 Everyone back"
ENDCASE
=""

DEF FNriverRule$
IF riverPuzzle%=2 ="Only fox + chicken need supervision."
IF riverPuzzle%=3 ="Only chicken + grain need supervision."
="Guard fox + chicken, chicken + grain."

DEF FNriverWhy$(risk%)
CASE risk% OF
  WHEN 0:="Safe. Nobody here needs a guard."
  WHEN 1:="The fox could catch the chicken."
  WHEN 2:="The chicken could eat the grain."
  WHEN 3:="Both pairs would be unguarded."
ENDCASE
=""

DEF PROCriverLabKey(key$)
LOCAL cargo%,choice%
IF key$="Q" THEN riverQuit%=TRUE:ENDPROC
IF key$="L" OR key$="X" THEN riverPage%=0:ENDPROC
CASE riverPage% OF
  WHEN 1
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
    IF INSTR("0123",key$)>0 THEN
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
ENDCASE
ENDPROC

DEF PROCriverLabDraw
LOCAL item%,before%,cargo%,after%,risk%
COLOUR 2:PRINT TAB(1,1);"RIVER LAB";TAB(15,1);FNriverTitle$(riverPuzzle%)
COLOUR 3:PRINT TAB(1,3);FNriverRule$
IF riverPage%=1 THEN
  COLOUR 2:PRINT TAB(1,5);"Start a new puzzle";TAB(30,5);"Solved"
  FOR item%=1 TO 5
    COLOUR 3:PRINT TAB(1,5+item%*2);FNriverTitle$(item%)
    IF learn%(7) AND (1 << (item%-1)) THEN COLOUR 2:PRINT TAB(32,5+item%*2);"OK"
  NEXT
  COLOUR 2
  IF riverHistoryCount%>0 THEN PRINT TAB(1,18);"T  Replay each decision" ELSE PRINT TAB(1,18);"T  Replay after your first crossing"
  IF riverStatus%<2 THEN PRINT TAB(1,20);"C  Predict a crossing" ELSE PRINT TAB(1,20);"Undo or restart to predict again."
  COLOUR 3
  PRINT TAB(1,23);"Wins ";learn%(0);TAB(20,23);"Shortest ";learn%(1)
  PRINT TAB(1,24);"Crossings ";learn%(2);TAB(20,24);"Unsafe ";learn%(3)
  PRINT TAB(1,25);"Correct ";learn%(4);"/";learn%(5);TAB(20,25);"Hints ";learn%(6)
ELSE
  before%=FNriverState:cargo%=riverTest%
  IF riverPage%=2 THEN
    before%=riverHistory%(riverStep%):cargo%=riverCargo%(riverStep%)
    PRINT TAB(1,5);"Replay crossing ";riverMoves%-riverHistoryCount%+riverStep%+1;"/";riverMoves%
  ELSE
    PRINT TAB(1,5);"Predict before you cross"
  ENDIF
  COLOUR 2
  PRINT TAB(1,7);"M=farmer";TAB(14,7);"Near";TAB(28,7);"Far"
  COLOUR 3
  PRINT TAB(1,9);"Before";TAB(14,9);FNriverBank$(before%,0);TAB(28,9);FNriverBank$(before%,1)
  IF riverPage%=3 THEN
    PRINT TAB(1,12);"Who goes with the farmer?"
    FOR item%=0 TO 3
      IF FNriverCrossing(before%,item%)>=0 PRINT TAB(4,14+item%*2);FNriverPassenger$(item%)
    NEXT
  ELSE
    after%=FNriverCrossing(before%,cargo%):risk%=FNriverRisk(after%)
    PRINT TAB(1,11);"On board    ";FNriverPassenger$(cargo%)
    IF riverPage%=4 THEN
      PRINT TAB(1,14);"Which danger will you leave behind?"
      PRINT TAB(4,17);"0  Safe"
      PRINT TAB(4,19);"1  Fox + chicken"
      PRINT TAB(4,21);"2  Chicken + grain"
      PRINT TAB(4,23);"3  Both pairs"
    ELSE
      PROCriverExplain(before%,after%,risk%)
    ENDIF
  ENDIF
ENDIF
COLOUR 2:PRINT TAB(1,29);"L or X  Back to boat         Q Quit"
ENDPROC

DEF PROCriverExplain(before%,after%,risk%)
LOCAL distance%
PRINT TAB(1,13);"After";TAB(14,13);FNriverBank$(after%,0);TAB(28,13);FNriverBank$(after%,1)
COLOUR 2
IF riverPage%=5 THEN
  IF riverAnswer%=risk% THEN PRINT TAB(1,15);"Correct!" ELSE PRINT TAB(1,15);"Check again. Answer ";risk%
ENDIF
PRINT TAB(1,17);"Left alone   ";FNriverBank$(after%,before% MOD 2)
COLOUR 3
PRINT TAB(1,19);FNriverWhy$(risk%)
IF risk%=0 THEN
  PROCriverSearch(before%):distance%=riverDistance%(riverGoal%)
  PROCriverSearch(after%)
  PRINT TAB(1,21);"Distance to goal ";distance%;" -> ";riverDistance%(riverGoal%)
  IF riverDistance%(riverGoal%)<distance% THEN
    PRINT TAB(1,23);"One step closer."
  ELSE
    PRINT TAB(1,23);"A safe detour. Try another passenger."
  ENDIF
ELSE
  PRINT TAB(1,21);"Try taking the chicken away."
ENDIF
COLOUR 2
IF riverPage%=2 THEN
  PRINT TAB(1,26);"1/2 or arrows  Browse    Space  Lab"
ELSE
  IF riverGuided% THEN PRINT TAB(1,26);"Space  Board       C  Predict again" ELSE PRINT TAB(1,26);"Space  Cross       C  Predict again"
ENDIF
ENDPROC
