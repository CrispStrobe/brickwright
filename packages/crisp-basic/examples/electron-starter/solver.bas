REM SPDX-License-Identifier: BSD-3-Clause
REM Original new work: edit a maze and watch a search.
PROCmain
END

DEF PROCmain
LOCAL key$,cursorX%,cursorY%,quit%
MODE 1
PROCmazeInit
cursorX%=1:cursorY%=1:quit%=0
REPEAT
PROCmazeDraw(cursorX%,cursorY%)
REPEAT
key$=INKEY$(10)
UNTIL key$<>""
IF key$="q" OR key$="Q" THEN quit%=-1
IF key$="w" OR key$="W" THEN IF cursorY%<9 THEN cursorY%+=1
IF key$="s" OR key$="S" THEN IF cursorY%>1 THEN cursorY%-=1
IF key$="a" OR key$="A" THEN IF cursorX%>1 THEN cursorX%-=1
IF key$="d" OR key$="D" THEN IF cursorX%<15 THEN cursorX%+=1
IF key$="r" OR key$="R" THEN PROCmazeInit:cursorX%=1:cursorY%=1
IF key$="c" OR key$="C" THEN PROCmazeClear
IF key$=" " THEN
IF NOT FNmazeEndpoint(cursorX%,cursorY%) THEN
maze%(cursorX%,cursorY%)=1-maze%(cursorX%,cursorY%)
PROCmazeForget
ENDIF
ENDIF
IF key$="b" OR key$="B" THEN
IF cursorX%<>mazeEndX% OR cursorY%<>mazeEndY% THEN
mazeStartX%=cursorX%:mazeStartY%=cursorY%:maze%(cursorX%,cursorY%)=0
PROCmazeForget
ENDIF
ENDIF
IF key$="e" OR key$="E" THEN
IF cursorX%<>mazeStartX% OR cursorY%<>mazeStartY% THEN
mazeEndX%=cursorX%:mazeEndY%=cursorY%:maze%(cursorX%,cursorY%)=0
PROCmazeForget
ENDIF
ENDIF
IF key$="p" OR key$="P" THEN
PROCmazeSearchStart
REPEAT
PROCmazeSearchStep
PROCmazeDraw(cursorX%,cursorY%)
key$=INKEY$(3)
IF key$="q" OR key$="Q" THEN quit%=-1
UNTIL mazeSearch%<>0 OR quit%
ENDIF
UNTIL quit%
ENDPROC

DEF PROCmazeAllocate
DIM maze%(16,10),mazeSeen%(16,10),mazePath%(16,10),mazeParent%(16,10)
DIM mazeQueueX%(186),mazeQueueY%(186)
ENDPROC

DEF PROCmazeClear
LOCAL x%,y%
PROCmazeAllocate
FOR y%=0 TO 10
FOR x%=0 TO 16
maze%(x%,y%)=0
IF x%=0 OR x%=16 OR y%=0 OR y%=10 THEN maze%(x%,y%)=1
NEXT
NEXT
mazeStartX%=1:mazeStartY%=1:mazeEndX%=15:mazeEndY%=9
PROCmazeForget
ENDPROC

DEF PROCmazeInit
LOCAL x%,y%,gap%
PROCmazeClear
FOR y%=2 TO 8 STEP 2
gap%=1
IF y% MOD 4=2 THEN gap%=15
FOR x%=1 TO 15
IF x%<>gap% THEN maze%(x%,y%)=1
NEXT
NEXT
ENDPROC

DEF PROCmazeForget
LOCAL x%,y%
FOR y%=0 TO 10
FOR x%=0 TO 16
mazeSeen%(x%,y%)=0:mazePath%(x%,y%)=0:mazeParent%(x%,y%)=-1
NEXT
NEXT
mazeHead%=0:mazeTail%=0:mazeVisited%=0:mazeSearch%=-1:mazeLength%=0
ENDPROC

DEF FNmazeEndpoint(x%,y%)
=((x%=mazeStartX% AND y%=mazeStartY%) OR (x%=mazeEndX% AND y%=mazeEndY%))

DEF PROCmazeSearchStart
PROCmazeForget
mazeSearch%=2
IF mazeStartX%<0 OR mazeStartX%>16 OR mazeStartY%<0 OR mazeStartY%>10 THEN ENDPROC
IF mazeEndX%<0 OR mazeEndX%>16 OR mazeEndY%<0 OR mazeEndY%>10 THEN ENDPROC
IF maze%(mazeStartX%,mazeStartY%) OR maze%(mazeEndX%,mazeEndY%) THEN ENDPROC
mazeQueueX%(0)=mazeStartX%:mazeQueueY%(0)=mazeStartY%
mazeSeen%(mazeStartX%,mazeStartY%)=1:mazeTail%=1:mazeSearch%=0
ENDPROC

DEF PROCmazeSearchStep
LOCAL x%,y%,nextX%,nextY%,direction%
IF mazeSearch%<>0 THEN ENDPROC
IF mazeHead%>=mazeTail% THEN mazeSearch%=2:ENDPROC
x%=mazeQueueX%(mazeHead%):y%=mazeQueueY%(mazeHead%)
mazeHead%+=1:mazeVisited%+=1
IF x%=mazeEndX% AND y%=mazeEndY% THEN
mazeSearch%=1
PROCmazeTrace
ENDPROC
ENDIF
FOR direction%=0 TO 3
nextX%=x%:nextY%=y%
IF direction%=0 THEN nextX%+=1
IF direction%=1 THEN nextY%+=1
IF direction%=2 THEN nextX%-=1
IF direction%=3 THEN nextY%-=1
IF nextX%>=0 AND nextX%<=16 AND nextY%>=0 AND nextY%<=10 THEN
IF maze%(nextX%,nextY%)=0 AND mazeSeen%(nextX%,nextY%)=0 THEN
IF mazeTail%<187 THEN
mazeSeen%(nextX%,nextY%)=1
mazeParent%(nextX%,nextY%)=y%*17+x%
mazeQueueX%(mazeTail%)=nextX%:mazeQueueY%(mazeTail%)=nextY%
mazeTail%+=1
ENDIF
ENDIF
ENDIF
NEXT
IF mazeHead%>=mazeTail% THEN mazeSearch%=2
ENDPROC

DEF PROCmazeTrace
LOCAL x%,y%,previous%
x%=mazeEndX%:y%=mazeEndY%:mazeLength%=0
REPEAT
mazePath%(x%,y%)=1:mazeLength%+=1
previous%=mazeParent%(x%,y%)
IF previous%>=0 THEN x%=previous% MOD 17:y%=previous% DIV 17
UNTIL previous%<0 OR mazeLength%>=187
ENDPROC

DEF PROCmazeDraw(cursorX%,cursorY%)
LOCAL x%,y%,screenX%,screenY%,colour%
CLS
PRINT "SOLVER - build a route, or block it"
PRINT "WASD move   SPACE wall   B begin E end"
PRINT "P search    C clear      R reset Q quit"
FOR y%=0 TO 10
FOR x%=0 TO 16
screenX%=96+x%*64:screenY%=192+y%*64
colour%=0
IF maze%(x%,y%) THEN colour%=3
IF mazeSeen%(x%,y%) THEN colour%=1
IF mazePath%(x%,y%) THEN colour%=2
GCOL 0,colour%
RECTANGLE FILL screenX%+2,screenY%+2,60,60
IF FNmazeEndpoint(x%,y%) THEN
GCOL 0,3
MOVE screenX%+8,screenY%+8:DRAW screenX%+56,screenY%+56
MOVE screenX%+8,screenY%+56:DRAW screenX%+56,screenY%+8
ENDIF
NEXT
NEXT
GCOL 0,3
screenX%=96+cursorX%*64:screenY%=192+cursorY%*64
MOVE screenX%+4,screenY%+4:DRAW screenX%+60,screenY%+4:DRAW screenX%+60,screenY%+60:DRAW screenX%+4,screenY%+60:DRAW screenX%+4,screenY%+4
PRINT TAB(0,27);"Begin ";mazeStartX%;",";mazeStartY%;"  End ";mazeEndX%;",";mazeEndY%
IF mazeSearch%=-1 THEN PRINT "Edit the maze, then press P."
IF mazeSearch%=0 THEN PRINT "Searching: ";mazeVisited%;" cells visited"
IF mazeSearch%=1 THEN PRINT "Route found: ";mazeLength%-1;" steps."
IF mazeSearch%=2 THEN PRINT "No route. Edit a wall and try again."
COLOUR 1:PRINT "Searched  ";
COLOUR 2:PRINT "Route  ";
COLOUR 3:PRINT "X: endpoints"
ENDPROC
