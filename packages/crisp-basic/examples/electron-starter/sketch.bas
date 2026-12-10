REM SPDX-License-Identifier: BSD-3-Clause
REM Original new work: keyboard sketch activity.
PROCmain
END

DEF PROCmain
LOCAL key$
MODE 1
COLOUR 0,0
COLOUR 1,7
COLOUR 2,6
COLOUR 3,3
COLOUR 1
OFF
PROCsketchInit
PROCsketchScreen
PROCsketchCursor
REPEAT
key$=FNsketchUpper$(INKEY$(5))
IF key$<>"" PROCsketchAction(key$)
UNTIL key$="Q"
PROCsketchCursor
ON
ENDPROC

DEF PROCsketchInit
sketchX%=640
sketchY%=480
sketchOldX%=sketchX%
sketchOldY%=sketchY%
sketchPen%=TRUE
sketchColour%=1
sketchMark%=FALSE
ENDPROC

DEF FNsketchClamp(value%,minimum%,maximum%)
IF value%<minimum% =minimum%
IF value%>maximum% =maximum%
=value%

DEF PROCsketchMove(dx%,dy%)
sketchOldX%=sketchX%
sketchOldY%=sketchY%
sketchX%=FNsketchClamp(sketchX%+dx%,64,1216)
sketchY%=FNsketchClamp(sketchY%+dy%,160,800)
sketchMark%=sketchPen% AND (sketchX%<>sketchOldX% OR sketchY%<>sketchOldY%)
ENDPROC

DEF PROCsketchKey(key$)
key$=FNsketchUpper$(key$)
sketchMark%=FALSE
IF key$="W" PROCsketchMove(0,16)
IF key$="A" PROCsketchMove(-16,0)
IF key$="S" PROCsketchMove(0,-16)
IF key$="D" PROCsketchMove(16,0)
IF key$="P" sketchPen%=NOT sketchPen%
IF key$="1" OR key$="2" OR key$="3" sketchColour%=VAL(key$)
ENDPROC

DEF PROCsketchAction(key$)
PROCsketchCursor
PROCsketchKey(key$)
IF key$="C" PROCsketchClear
IF sketchMark% GCOL 0,sketchColour%:MOVE sketchOldX%,sketchOldY%:DRAW sketchX%,sketchY%
PROCsketchStatus
PROCsketchCursor
ENDPROC

DEF PROCsketchScreen
CLS
PRINT TAB(0,0);"SKETCH - make your own picture"
PRINT TAB(0,2);"W up  A left  S down  D right"
PRINT TAB(0,3);"P pen up/down     1 2 3 choose ink"
PRINT TAB(0,4);"C clear                         Q quit"
GCOL 0,1
RECTANGLE 52,148,1176,664
PROCsketchStatus
ENDPROC

DEF PROCsketchClear
GCOL 0,0
RECTANGLE FILL 64,160,1152,640
ENDPROC

DEF PROCsketchStatus
LOCAL pen$
pen$="up  "
IF sketchPen% pen$="down"
COLOUR 1
PRINT TAB(0,28);SPC(39)
PRINT TAB(0,28);"Pen ";pen$;"   Ink ";sketchColour%;"   Step 16"
PRINT TAB(0,29);SPC(39)
PRINT TAB(0,29);"Position ";sketchX%;", ";sketchY%
PRINT TAB(0,30);"Lift the pen to move without drawing."
ENDPROC

DEF PROCsketchCursor
GCOL 3,3
MOVE sketchX%-8,sketchY%
DRAW sketchX%+8,sketchY%
MOVE sketchX%,sketchY%-8
DRAW sketchX%,sketchY%+8
GCOL 0,sketchColour%
ENDPROC

DEF FNsketchUpper$(key$)
IF LEN(key$)<>1 =key$
IF ASC(key$)>=97 AND ASC(key$)<=122 =CHR$(ASC(key$)-32)
=key$
