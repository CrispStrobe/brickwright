REM SPDX-License-Identifier: BSD-3-Clause
REM Original new work: a small typing practice.
PROCmain
END

DEF PROCmain
LOCAL exercise%,key$,started%,elapsed%,again%,phrases$()
DIM phrases$(3)
phrases$(0)="a small step starts a long journey"
phrases$(1)="bright stars shine over calm water"
phrases$(2)="slow and steady fingers find a rhythm"
phrases$(3)="write a line and watch it come alive"
exercise%=0
MODE 6
REPEAT
CLS
PRINT "KEYBOARD - find your typing rhythm"
PRINT
PRINT "Type the lower-case line exactly."
PRINT "A wrong key counts as one error."
PRINT "It does not move to the next letter."
PRINT "Q exits at any time."
PRINT
PRINT "Press SPACE to start."
REPEAT
key$=INKEY$(10)
UNTIL key$=" " OR key$="q" OR key$="Q"
IF key$="q" OR key$="Q" THEN ENDPROC
PROCtypeReset(phrases$(exercise%))
CLS
PRINT "KEYBOARD                  Q: quit"
PRINT
PRINT "Copy this line:"
PRINT
PRINT typingTarget$
PRINT
PRINT "Your progress:"
started%=TIME
REPEAT
key$=INKEY$(1)
IF key$<>"" THEN
PROCtypeKey(key$)
PRINT TAB(0,8);LEFT$(typingTarget$,typingGood%);"_"
PRINT TAB(0,10);"Correct: ";typingGood%;"  Errors: ";typingErrors%;"   "
ENDIF
UNTIL typingDone% OR typingQuit%
IF typingQuit% THEN ENDPROC
elapsed%=TIME-started%
PRINT TAB(0,13);"Finished in ";INT(elapsed%/100);" seconds."
PRINT "Accuracy: ";INT(FNtypingAccuracy*100+0.5);" percent"
PRINT "Correct characters/min: ";INT(FNtypingRate(elapsed%))
PRINT
PRINT "R: another exercise   Q: exit"
REPEAT
key$=INKEY$(10)
UNTIL key$="r" OR key$="R" OR key$="q" OR key$="Q"
again%=(key$="r" OR key$="R")
exercise%=(exercise%+1) MOD 4
UNTIL NOT again%
ENDPROC

DEF PROCtypeReset(target$)
typingTarget$=target$
typingGood%=0:typingErrors%=0
typingDone%=(LEN(target$)=0):typingQuit%=0
ENDPROC

DEF PROCtypeKey(key$)
IF key$="" OR typingDone% OR typingQuit% THEN ENDPROC
IF key$="q" OR key$="Q" THEN typingQuit%=-1:ENDPROC
IF ASC(key$)<32 OR ASC(key$)>126 THEN ENDPROC
IF key$=MID$(typingTarget$,typingGood%+1,1) THEN
typingGood%+=1
ELSE
typingErrors%+=1
ENDIF
typingDone%=(typingGood%=LEN(typingTarget$))
ENDPROC

DEF FNtypingAccuracy
IF typingGood%+typingErrors%=0 THEN =1
=typingGood%/(typingGood%+typingErrors%)

DEF FNtypingRate(centiseconds%)
IF centiseconds%<1 THEN centiseconds%=1
=typingGood%*6000/centiseconds%
