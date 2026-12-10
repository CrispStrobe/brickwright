REM SPDX-License-Identifier: BSD-3-Clause
REM Original new work: farmer, fox, chicken, grain.
PROCmain
END

DEF PROCmain
LOCAL key$,cargo%,quit%
MODE 1
PROCriverReset
quit%=0
REPEAT
PROCriverDraw
REPEAT
key$=INKEY$(10)
UNTIL key$<>""
IF key$="q" OR key$="Q" THEN quit%=-1
IF key$="r" OR key$="R" THEN PROCriverReset
cargo%=-1
IF key$="0" THEN cargo%=0
IF key$="f" OR key$="F" THEN cargo%=1
IF key$="c" OR key$="C" THEN cargo%=2
IF key$="g" OR key$="G" THEN cargo%=3
IF cargo%>=0 AND riverStatus%<>2 AND riverStatus%<>3 THEN PROCriverMove(cargo%)
UNTIL quit%
ENDPROC

DEF PROCriverReset
LOCAL item%
DIM bank%(3)
FOR item%=0 TO 3
bank%(item%)=0
NEXT
riverStatus%=1:riverMoves%=0
ENDPROC

DEF FNriverSafe
IF bank%(0)=bank%(2) THEN =-1
IF bank%(1)=bank%(2) OR bank%(2)=bank%(3) THEN =0
=-1

DEF FNriverWon
=(bank%(0)=1 AND bank%(1)=1 AND bank%(2)=1 AND bank%(3)=1)

DEF PROCriverMove(cargo%)
IF riverStatus%=2 OR riverStatus%=3 THEN ENDPROC
riverStatus%=0
IF cargo%<0 OR cargo%>3 THEN ENDPROC
IF cargo%>0 THEN
IF bank%(cargo%)<>bank%(0) THEN ENDPROC
ENDIF
bank%(0)=1-bank%(0)
IF cargo%>0 THEN bank%(cargo%)=bank%(0)
riverMoves%+=1:riverStatus%=1
IF NOT FNriverSafe THEN riverStatus%=2
IF FNriverWon THEN riverStatus%=3
ENDPROC

DEF PROCriverDraw
LOCAL item%,x%,y%,wave%
CLS
PRINT "RIVERGAME - get everyone across"
PRINT "Never leave fox with chicken, or"
PRINT "chicken with grain, without farmer."
PRINT "Boat: farmer plus at most one item."
GCOL 0,2
MOVE 48,224:DRAW 464,224:DRAW 464,800:DRAW 48,800:DRAW 48,224
MOVE 816,224:DRAW 1232,224:DRAW 1232,800:DRAW 816,800:DRAW 816,224
GCOL 0,1
FOR wave%=0 TO 5
y%=280+wave%*80
MOVE 512,y%:DRAW 560,y%+16:DRAW 608,y%:DRAW 656,y%+16:DRAW 704,y%:DRAW 752,y%+16
NEXT
FOR item%=1 TO 3
x%=240+bank%(item%)*800
y%=800-item%*128
GCOL 0,3
MOVE x%-96,y%-40:DRAW x%+96,y%-40:DRAW x%+96,y%+40:DRAW x%-96,y%+40:DRAW x%-96,y%-40
IF item%=1 THEN PRINT TAB(x% DIV 32-1,(1024-y%) DIV 32);"FOX"
IF item%=2 THEN PRINT TAB(x% DIV 32-2,(1024-y%) DIV 32);"CHICK"
IF item%=3 THEN PRINT TAB(x% DIV 32-2,(1024-y%) DIV 32);"GRAIN"
NEXT
x%=400+bank%(0)*480
GCOL 0,2
MOVE x%-80,280:DRAW x%-48,240:DRAW x%+48,240:DRAW x%+80,280:DRAW x%-80,280
GCOL 0,3
MOVE x%,288:DRAW x%,360
MOVE x%-32,320:DRAW x%+32,320
MOVE x%,288:DRAW x%-24,272
MOVE x%,288:DRAW x%+24,272
MOVE x%-16,368:DRAW x%+16,368:DRAW x%+16,400:DRAW x%-16,400:DRAW x%-16,368
PRINT TAB(0,25);"Crossings: ";riverMoves%
IF riverStatus%=0 THEN PRINT "That item is not beside the farmer."
IF riverStatus%=1 THEN PRINT "Choose the passenger, or go alone."
IF riverStatus%=2 THEN PRINT "An unsafe pair was left alone! R: retry"
IF riverStatus%=3 THEN PRINT "All safe across! R: play again"
PRINT TAB(0,28);"0 Alone   F Fox   C Chicken   G Grain"
PRINT "R Restart                 Q Exit"
ENDPROC
