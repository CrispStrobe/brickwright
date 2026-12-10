REM SPDX-License-Identifier: BSD-3-Clause
REM Original new work: edit a maze, walk it and compare routes.
lang%=0
PROCmain
END

DEF PROCmain
LOCAL key$
MODE 1
PROCmazePalette
PROCmazeInit
mazeQuit%=0
REPEAT
  PROCmazeDraw(mazeCursorX%,mazeCursorY%)
  IF walkPrompt% THEN
    IF robotRunning% THEN
      key$=INKEY$(8)
      IF key$="Q" OR key$="q" mazeQuit%=TRUE
      IF key$<>"" THEN
        robotRunning%=FALSE:walkNotice$=FNtr$("Paused. GO resumes or STEP once.","Pause. GO weiter, STEP ein Schritt.")
      ELSE
        PROCrobotStep
      ENDIF
    ELSE
      PROCwalkCommand(FNwalkInput$)
      IF walkHelp% PROCwalkHelp
      IF robotLab% PROCrobotLab
    ENDIF
  ELSE
    REPEAT
      key$=INKEY$(3)
    UNTIL key$<>"" OR (mazeSearch%=0 AND NOT mazePaused%)
    PROCmazeKey(key$)
  ENDIF
  IF NOT mazeQuit% PROCmazeTick
UNTIL mazeQuit%
ON
ENDPROC

DEF PROCmazePalette
OFF
COLOUR 0,13,20,34
COLOUR 1,59,160,157
COLOUR 2,248,194,88
COLOUR 3,231,236,230
COLOUR 3
ENDPROC

DEF PROCmazeKey(key$)
LOCAL code%
IF key$="" ENDPROC
PROCmazeAllocate
code%=ASC(key$)
IF code%>=97 AND code%<=122 key$=CHR$(code%-32)
IF key$="Q" THEN mazeQuit%=-1:ENDPROC
IF code%=13 OR code%=10 THEN
  mazeWalking%=TRUE:walkPrompt%=TRUE:PROCmazeForget
  IF NOT walkReady% PROCwalkReset
  ENDPROC
ENDIF
IF key$="T" THEN
  mazeWalking%=NOT mazeWalking%
  PROCmazeForget
  IF mazeWalking% AND NOT walkReady% PROCwalkReset
  ENDPROC
ENDIF
IF mazeWalking% THEN
  IF key$="P" OR key$="N" THEN
    mazeWalking%=FALSE
  ELSE
    PROCwalkKey(key$)
    ENDPROC
  ENDIF
ENDIF
IF key$="P" THEN
  IF mazeSearch%<>0 THEN PROCmazeSearchStart ELSE mazePaused%=NOT mazePaused%
  ENDPROC
ENDIF
IF key$="N" THEN
  IF mazeSearch%<>0 PROCmazeSearchStart
  mazePaused%=-1:PROCmazeSearchStep
  ENDPROC
ENDIF
IF key$="X" THEN PROCmazeForget:ENDPROC
IF key$="R" OR key$="1" THEN PROCmazeInit:ENDPROC
IF key$="C" AND mazeWide% THEN PROCmazeBig(0):ENDPROC
IF key$="C" OR key$="2" THEN PROCmazeClear:ENDPROC
IF key$="8" PROCmazeBig(1):ENDPROC
IF key$="9" PROCmazeBig(2):ENDPROC
IF key$="0" PROCmazeBig(3):ENDPROC
IF key$="3" THEN PROCmazeGates:ENDPROC
IF code%>=52 AND code%<=55 PROCmazeExtra(code%-48):ENDPROC
IF key$="W" OR code%=139 THEN IF mazeCursorY%<mazeHeight% mazeCursorY%+=1
IF key$="S" OR code%=138 THEN IF mazeCursorY%>1 mazeCursorY%-=1
IF key$="A" OR code%=136 THEN IF mazeCursorX%>1 mazeCursorX%-=1
IF key$="D" OR code%=137 THEN IF mazeCursorX%<mazeWidth% mazeCursorX%+=1
IF key$=" " THEN
  IF NOT FNmazeEndpoint(mazeCursorX%,mazeCursorY%) THEN
    maze%(mazeCursorX%,mazeCursorY%)=1-maze%(mazeCursorX%,mazeCursorY%)
    walkReady%=FALSE:PROCmazeForget
  ENDIF
ENDIF
IF key$="B" THEN
  IF mazeCursorX%<>mazeEndX% OR mazeCursorY%<>mazeEndY% THEN
    mazeStartX%=mazeCursorX%:mazeStartY%=mazeCursorY%
    maze%(mazeCursorX%,mazeCursorY%)=0:walkReady%=FALSE:PROCmazeForget
  ENDIF
ENDIF
IF key$="E" THEN
  IF mazeCursorX%<>mazeStartX% OR mazeCursorY%<>mazeStartY% THEN
    mazeEndX%=mazeCursorX%:mazeEndY%=mazeCursorY%
    maze%(mazeCursorX%,mazeCursorY%)=0:walkReady%=FALSE:PROCmazeForget
  ENDIF
ENDIF
ENDPROC

DEF PROCmazeTick
IF mazeSearch%=0 AND NOT mazePaused% PROCmazeSearchStep
ENDPROC

DEF PROCmazeAllocate
PRIVATE mazeAllocated%
IF NOT mazeAllocated% THEN
  DIM maze%(31,21),mazeSeen%(31,21),mazePath%(31,21),mazeParent%(31,21)
  DIM mazeQueueX%(703),mazeQueueY%(703),walkPaint%(31,21),walkHistory%(511)
  DIM walkGlyph%(31,21),walkOldGlyph%(511),walkOldPen%(511),walkOldMark%(511)
  DIM walkOps%(575),walkArgs%(575)
  DIM robotSeen%(2815),robotTrial%(2815),robotOrders$(23),robotScores%(23)
  robotRule$="BEST":robotRunning%=FALSE:robotLab%=FALSE
  mazeWalking%=FALSE:walkReady%=FALSE
  walkHelp%=FALSE:walkPrompt%=FALSE:walkPrevious$=""
  mazeAllocated%=TRUE
ENDIF
ENDPROC

DEF PROCmazeClear
PROCmazeBoard(FALSE)
ENDPROC

REM Each board has an uneditable one-cell border around its interior.
DEF PROCmazeBoard(wide%)
LOCAL x%,y%
PROCmazeAllocate
mazeWide%=wide%
IF wide% THEN
  mazeWidth%=30:mazeHeight%=20:mazeCell%=32:mazeLeft%=128
ELSE
  mazeWidth%=15:mazeHeight%=9:mazeCell%=64:mazeLeft%=96
ENDIF
mazeStride%=mazeWidth%+2:mazeCapacity%=mazeStride%*(mazeHeight%+2)
mazeHalf%=mazeCell% DIV 2:mazeUnit%=mazeCell% DIV 32
FOR y%=0 TO mazeHeight%+1
FOR x%=0 TO mazeWidth%+1
maze%(x%,y%)=0
IF x%=0 OR x%=mazeWidth%+1 OR y%=0 OR y%=mazeHeight%+1 THEN maze%(x%,y%)=1
NEXT
NEXT
mazeStartX%=1:mazeStartY%=1:mazeEndX%=mazeWidth%:mazeEndY%=mazeHeight%
mazeCursorX%=1:mazeCursorY%=1:mazePreset%=2
mazeWalking%=FALSE:walkReady%=FALSE
PROCmazeForget
ENDPROC

REM Three independent large puzzles. BIG 0 is a blank 30 by 20 canvas.
DEF PROCmazeBig(layout%)
LOCAL x%,y%,gap%,ring%,left%,right%,low%,high%
PROCmazeBoard(TRUE):mazePreset%=10+layout%
CASE layout% OF
  WHEN 1
    REM A sequence of weirs with staggered gates and blind side passages.
    mazeStartX%=4:mazeStartY%=2:mazeEndX%=6:mazeEndY%=14
    FOR y%=4 TO 16 STEP 3
      gap%=25
      IF y% MOD 2=1 gap%=3
      FOR x%=1 TO 30
        IF x%<>gap% maze%(x%,y%)=1
        IF x% MOD 5=0 AND x%<>gap% maze%(x%,y%+1)=1
      NEXT
    NEXT
    REM A long detour to a second gate rewards comparing routes.
    maze%(29,7)=0
    FOR x%=26 TO 30:maze%(x%,9)=1:NEXT
    maze%(30,9)=0:maze%(26,9)=0
  WHEN 2
    PROCmazeCarve
  WHEN 3
    REM Concentric courtyards have offset doorways and a central exit.
    mazeEndX%=16:mazeEndY%=10
    FOR ring%=0 TO 3
      left%=2+ring%*2:right%=31-left%
      low%=left%:high%=21-low%
      FOR x%=left% TO right%
        maze%(x%,low%)=1:maze%(x%,high%)=1
      NEXT
      FOR y%=low% TO high%
        maze%(left%,y%)=1:maze%(right%,y%)=1
      NEXT
      IF ring% MOD 2=0 THEN
        maze%(left%,high%-1)=0:maze%(right%-2,low%)=0
      ELSE
        maze%(left%+1,low%)=0:maze%(right%,high%-2)=0
      ENDIF
    NEXT
ENDCASE
mazeCursorX%=mazeStartX%:mazeCursorY%=mazeStartY%
ENDPROC

REM Deterministic depth-first carving. Use the idle search queue as a stack.
DEF PROCmazeCarve
LOCAL x%,y%,top%,seed%,dir%,n%,dx%,dy%,moved%
FOR y%=1 TO 20
  FOR x%=1 TO 30:maze%(x%,y%)=1:NEXT
NEXT
top%=0:seed%=73:mazeQueueX%(0)=1:mazeQueueY%(0)=1:maze%(1,1)=0
WHILE top%>=0
  x%=mazeQueueX%(top%):y%=mazeQueueY%(top%)
  seed%=(seed%*251+17) MOD 65521
  dir%=seed% DIV 16381:n%=0:moved%=FALSE
  WHILE n%<4 AND NOT moved%
    dx%=0:dy%=0
    CASE (dir%+n%) MOD 4 OF
      WHEN 0:dx%=1
      WHEN 1:dy%=1
      WHEN 2:dx%=-1
      WHEN 3:dy%=-1
    ENDCASE
    IF x%+dx%*2>=1 AND x%+dx%*2<=29 AND y%+dy%*2>=1 AND y%+dy%*2<=19 THEN
      IF maze%(x%+dx%*2,y%+dy%*2) THEN
        maze%(x%+dx%,y%+dy%)=0
        x%+=2*dx%:y%+=2*dy%:maze%(x%,y%)=0
        top%+=1:mazeQueueX%(top%)=x%:mazeQueueY%(top%)=y%:moved%=TRUE
      ENDIF
    ENDIF
    n%+=1
  ENDWHILE
  IF NOT moved% top%-=1
ENDWHILE
maze%(30,19)=0:maze%(30,20)=0
ENDPROC

DEF PROCmazeInit
LOCAL x%,y%,gap%
PROCmazeClear
mazePreset%=1
FOR y%=2 TO 8 STEP 2
gap%=1
IF y% MOD 4=2 THEN gap%=15
FOR x%=1 TO 15
IF x%<>gap% THEN maze%(x%,y%)=1
NEXT
NEXT
ENDPROC

DEF PROCmazeGates
LOCAL x%,y%
PROCmazeClear
mazePreset%=3
FOR x%=4 TO 12 STEP 4
  FOR y%=1 TO 9
    maze%(x%,y%)=1
  NEXT
  maze%(x%,2)=0:maze%(x%,8)=0
NEXT
ENDPROC

REM More routes to plan. Each fence leaves a gap, even in the long slalom.
DEF PROCmazeExtra(layout%)
LOCAL x%,y%,gap%
PROCmazeClear:mazePreset%=layout%
CASE layout% OF
  WHEN 4
    FOR x%=1 TO 12:maze%(x%,5)=1:NEXT
    mazeStartX%=4:mazeStartY%=2:mazeEndX%=6:mazeEndY%=8
  WHEN 5
    FOR x%=3 TO 13 STEP 2
      gap%=2+((3*x%) MOD 7)
      FOR y%=1 TO 9
        IF y%<>gap% maze%(x%,y%)=1
      NEXT
    NEXT
  WHEN 6
    FOR y%=2 TO 8 STEP 2
      FOR x%=2 TO 14 STEP 2
        maze%(x%,y%)=1
      NEXT
    NEXT
    mazeStartY%=5:mazeEndY%=5
  WHEN 7
    FOR x%=3 TO 13 STEP 2
      FOR y%=1 TO 9
        IF y%<>1 AND y%<>9 maze%(x%,y%)=1
      NEXT
    NEXT
    mazeStartY%=5:mazeEndY%=5
ENDCASE
mazeCursorX%=mazeStartX%:mazeCursorY%=mazeStartY%
ENDPROC

DEF PROCmazeForget
LOCAL x%,y%
FOR y%=0 TO mazeHeight%+1
FOR x%=0 TO mazeWidth%+1
mazeSeen%(x%,y%)=0:mazePath%(x%,y%)=0:mazeParent%(x%,y%)=-1
NEXT
NEXT
mazeHead%=0:mazeTail%=0:mazeVisited%=0:mazeSearch%=-1:mazeLength%=0
mazePaused%=0:mazeCurrentX%=-1:mazeCurrentY%=-1
ENDPROC

DEF FNmazeEndpoint(x%,y%)
=((x%=mazeStartX% AND y%=mazeStartY%) OR (x%=mazeEndX% AND y%=mazeEndY%))

DEF PROCmazeSearchStart
PROCmazeSearchFrom(mazeStartX%,mazeStartY%)
ENDPROC

DEF PROCmazeSearchFrom(fromX%,fromY%)
PROCmazeForget
mazeSearch%=2
IF fromX%<0 OR fromX%>mazeWidth%+1 OR fromY%<0 OR fromY%>mazeHeight%+1 THEN ENDPROC
IF mazeEndX%<0 OR mazeEndX%>mazeWidth%+1 OR mazeEndY%<0 OR mazeEndY%>mazeHeight%+1 THEN ENDPROC
IF maze%(fromX%,fromY%) OR maze%(mazeEndX%,mazeEndY%) THEN ENDPROC
mazeQueueX%(0)=fromX%:mazeQueueY%(0)=fromY%
mazeSeen%(fromX%,fromY%)=1:mazeTail%=1:mazeSearch%=0
ENDPROC

DEF PROCmazeSearchStep
LOCAL x%,y%,nextX%,nextY%,direction%
IF mazeSearch%<>0 THEN ENDPROC
IF mazeHead%>=mazeTail% THEN mazeSearch%=2:ENDPROC
x%=mazeQueueX%(mazeHead%):y%=mazeQueueY%(mazeHead%)
mazeHead%+=1:mazeVisited%+=1
mazeSeen%(x%,y%)=2:mazeCurrentX%=x%:mazeCurrentY%=y%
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
IF nextX%>=0 AND nextX%<=mazeWidth%+1 AND nextY%>=0 AND nextY%<=mazeHeight%+1 THEN
IF maze%(nextX%,nextY%)=0 AND mazeSeen%(nextX%,nextY%)=0 THEN
IF mazeTail%<mazeCapacity% THEN
mazeSeen%(nextX%,nextY%)=1
mazeParent%(nextX%,nextY%)=y%*mazeStride%+x%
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
IF previous%>=0 THEN x%=previous% MOD mazeStride%:y%=previous% DIV mazeStride%
UNTIL previous%<0 OR mazeLength%>=mazeCapacity%
ENDPROC

DEF PROCwalkReset
LOCAL x%,y%
PROCrobotStop
FOR y%=0 TO mazeHeight%+1
  FOR x%=0 TO mazeWidth%+1
    walkPaint%(x%,y%)=0:walkGlyph%(x%,y%)=0
  NEXT
NEXT
walkX%=mazeStartX%:walkY%=mazeStartY%:walkHeading%=0
walkFree%=FALSE:walkPen%=TRUE:walkMark%=0
walkSteps%=0:walkCount%=0:walkTop%=0:walkReady%=TRUE:walkAction$="START"
walkPaint%(walkX%,walkY%)=1
PROCwalkRoute
walkBest%=walkDistance%
walkNotice$=FNtr$("Reach E. Turns cost no steps.","Geh zu E. Drehungen kosten nichts.")
IF walkBest%<0 walkNotice$=FNtr$("No route. T returns to the editor.","Kein Weg. Mit T zum Editor.")
ENDPROC

DEF FNwalkWon
=(walkX%=mazeEndX% AND walkY%=mazeEndY%)

DEF FNwalkFace$(heading%)
IF heading%=0 THEN =FNtr$("North","Nord")
IF heading%=1 THEN =FNtr$("East","Ost")
IF heading%=2 THEN =FNtr$("South","Süd")
IF heading%=3 THEN ="West"
IF heading%=4 THEN =FNtr$("NE","NO")
IF heading%=5 THEN =FNtr$("SE","SO")
IF heading%=6 THEN ="SW"
="NW"

DEF PROCwalkRoute
LOCAL cell%,before%,x%,y%
REM Reuse the animated search from the current cell. Only disclose one move.
PROCmazeSearchFrom(walkX%,walkY%)
WHILE mazeSearch%=0
  PROCmazeSearchStep
ENDWHILE
walkDistance%=-1:walkHint%=-1
IF mazeSearch%=1 THEN
  walkDistance%=mazeLength%-1
  IF walkDistance%>0 THEN
    cell%=mazeEndY%*mazeStride%+mazeEndX%
    REPEAT
      before%=cell%
      cell%=mazeParent%(cell% MOD mazeStride%,cell% DIV mazeStride%)
    UNTIL cell%=walkY%*mazeStride%+walkX%
    x%=before% MOD mazeStride%:y%=before% DIV mazeStride%
    IF y%>walkY% walkHint%=0
    IF x%>walkX% walkHint%=1
    IF y%<walkY% walkHint%=2
    IF x%<walkX% walkHint%=3
  ENDIF
ENDIF
PROCmazeForget
ENDPROC

DEF PROCwalkHint
LOCAL action$
IF walkFree% walkNotice$=FNtr$("Free walk. SAFE resets for hints.","Freies Gehen. SAFE Neustart mit Tipps."):ENDPROC
PROCwalkRoute
IF walkHint%<0 THEN walkNotice$=FNtr$("No route. T returns to the editor.","Kein Weg. Mit T zum Editor."):ENDPROC
CASE (walkHint%-walkHeading%+4) MOD 4 OF
  WHEN 0:action$=FNtr$("Move ahead","Geradeaus nach")
  WHEN 1:action$=FNtr$("Turn right, then move","Rechts, dann nach")
  WHEN 2:action$=FNtr$("Turn around, then move","Umkehren, dann nach")
  WHEN 3:action$=FNtr$("Turn left, then move","Links, dann nach")
ENDCASE
walkNotice$=FNtr$("Hint  ","Tipp  ")+action$+" "+FNwalkFace$(walkHint%)
ENDPROC

DEF PROCwalkRemember
REM Pack cell and heading into one entry. Keep the most recent 512 actions.
walkHistory%(walkTop%)=(walkY%*mazeStride%+walkX%)*8+walkHeading%
walkOldGlyph%(walkTop%)=walkGlyph%(walkX%,walkY%)
walkOldPen%(walkTop%)=walkPen%:walkOldMark%(walkTop%)=walkMark%
walkTop%=(walkTop%+1) MOD 512
IF walkCount%<512 walkCount%+=1
ENDPROC

DEF PROCwalkUndo
LOCAL previous%,cell%
IF walkCount%=0 THEN walkNotice$=FNtr$("No earlier action to undo.","Nichts mehr zum Zurücknehmen."):ENDPROC
walkTop%=(walkTop%+511) MOD 512:walkCount%-=1
previous%=walkHistory%(walkTop%):cell%=previous% DIV 8
walkPen%=walkOldPen%(walkTop%):walkMark%=walkOldMark%(walkTop%)
IF cell%<>walkY%*mazeStride%+walkX% THEN
  IF walkPen% walkPaint%(walkX%,walkY%)-=1
  walkSteps%-=1
ENDIF
walkX%=cell% MOD mazeStride%:walkY%=cell% DIV mazeStride%:walkHeading%=previous% MOD 8
walkGlyph%(walkX%,walkY%)=walkOldGlyph%(walkTop%)
walkAction$="UNDO":walkNotice$=FNtr$("One action undone.","Letzte Aktion zurückgenommen.")
ENDPROC

DEF PROCwalkAhead
walkAheadX%=walkX%:walkAheadY%=walkY%
CASE walkHeading% OF
  WHEN 0,4,7:walkAheadY%+=1
  WHEN 2,5,6:walkAheadY%-=1
ENDCASE
CASE walkHeading% OF
  WHEN 1,4,5:walkAheadX%+=1
  WHEN 3,6,7:walkAheadX%-=1
ENDCASE
walkAhead$=FNtr$("open","frei")
IF maze%(walkAheadX%,walkAheadY%) walkAhead$=FNtr$("wall","Wand")
IF walkAheadX%=mazeEndX% AND walkAheadY%=mazeEndY% walkAhead$=FNtr$("exit","Ausgang")
ENDPROC

DEF PROCwalkMode(free%)
IF free% THEN
  walkFree%=TRUE:walkNotice$=FNtr$("Free walk. Walls can be crossed.","Du kannst jetzt durch Wände gehen.")
ELSE
  IF walkFree% PROCwalkReset
ENDIF
ENDPROC

DEF PROCwalkKey(key$)
LOCAL code%
PROCrobotStop
IF key$="R" THEN PROCwalkReset:ENDPROC
IF key$="U" THEN PROCwalkUndo:ENDPROC
IF key$="G" THEN PROCwalkMode(NOT walkFree%):ENDPROC
IF FNwalkWon ENDPROC
IF key$="H" THEN PROCwalkHint:ENDPROC
code%=ASC(key$)
IF key$="A" OR code%=136 PROCwalkTurn(-90)
IF key$="D" OR code%=137 PROCwalkTurn(90)
IF key$="S" OR code%=138 PROCwalkTurn(180)
IF key$="W" OR key$=" " OR code%=139 PROCwalkStep
ENDPROC

DEF PROCwalkTurn(angle%)
LOCAL eighth%
REM Headings 0..3 stay cardinal for the search. 4..7 are NE, SE, SW, NW.
PROCwalkRemember
eighth%=(2*(walkHeading% MOD 4)+walkHeading% DIV 4+8+angle% DIV 45) MOD 8
walkHeading%=eighth% DIV 2+4*(eighth% MOD 2)
IF angle%<0 THEN walkAction$="L "+STR$(-angle%) ELSE walkAction$="R "+STR$(angle%)
walkNotice$=FNtr$("Facing ","Blick nach ")+FNwalkFace$(walkHeading%)+"."
ENDPROC

DEF PROCwalkStep
PROCwalkAhead
walkBlocked%=TRUE
IF walkFree% THEN
  IF walkAheadX%<1 OR walkAheadX%>mazeWidth% OR walkAheadY%<1 OR walkAheadY%>mazeHeight% THEN
    walkNotice$=FNtr$("Edge of the map. Turn or undo.","Kartenrand. Drehen oder zurück."):ENDPROC
  ENDIF
ELSE
  IF maze%(walkAheadX%,walkAheadY%) THEN walkNotice$=FNtr$("Wall ahead. Turn or ask for a hint.","Wand voraus. Drehe dich oder hol Tipps."):ENDPROC
ENDIF
walkBlocked%=FALSE
PROCwalkRemember
walkAction$="F 1"
IF walkPen% THEN
  REM Mark the cell being left, even when it is an interior wall.
  IF walkMark%=0 THEN walkGlyph%(walkX%,walkY%)=-1 ELSE walkGlyph%(walkX%,walkY%)=walkMark%
ENDIF
walkX%=walkAheadX%:walkY%=walkAheadY%:walkSteps%+=1
IF walkPen% walkPaint%(walkX%,walkY%)+=1
walkNotice$=FNtr$("Follow the trail from S.","Folge der Spur ab S.")
IF NOT walkPen% walkNotice$=FNtr$("Pen up. PD puts it down.","Stift oben. PD senkt ihn.")
IF FNwalkWon THEN
  walkNotice$=FNtr$("Finished! Extra steps ","Am Ziel! Zusätzliche Schritte ")+STR$(walkSteps%-walkBest%)
  IF walkSteps%=walkBest% walkNotice$=FNtr$("Finished! A shortest route.","Am Ziel! Kürzester Weg gefunden.")
  IF walkFree% walkNotice$=FNtr$("Exit reached in free walk. No score.","Frei gegangen. Am Ziel ohne Wertung.")
ENDIF
ENDPROC

REM The command line accepts only these words and bounded literal arguments.
DEF FNwalkTrim$(text$)
WHILE LEFT$(text$,1)=" ":text$=MID$(text$,2):ENDWHILE
WHILE RIGHT$(text$,1)=" ":text$=LEFT$(text$,LEN(text$)-1):ENDWHILE
=text$

DEF FNwalkInput$
LOCAL text$,code%,overflow%,prefix$
REPEAT
  prefix$=">"
  IF LEN(text$)>37 prefix$="<"
  IF LEN(text$)>120 prefix$="!"
  PRINT TAB(0,30);SPC(39);TAB(0,30);prefix$;RIGHT$(text$,37);
  code%=GET
  IF code%=139 AND LEN(text$)=0 text$=walkPrevious$
  IF code%=8 OR code%=127 THEN
    IF overflow%>0 THEN
      overflow%-=1
    ELSE
      IF LEN(text$)>0 text$=LEFT$(text$,LEN(text$)-1)
    ENDIF
  ENDIF
  IF code%>=32 AND code%<=126 THEN
    IF code%>=97 AND code%<=122 code%-=32
    IF LEN(text$)<121 THEN text$+=CHR$(code%) ELSE overflow%+=1
  ENDIF
UNTIL code%=13 OR code%=10
=text$

DEF FNwalkNumber(text$)
LOCAL i%,code%
IF LEN(text$)=0 OR LEN(text$)>3 THEN =-1
FOR i%=1 TO LEN(text$)
  code%=ASC(MID$(text$,i%,1))
  IF code%<48 OR code%>57 THEN =-1
NEXT
=VAL(text$)

REM Read at most three digits per operand and keep intermediates bounded.
DEF FNwalkValue(text$,index%)
LOCAL start%,pos%,op$,c$,item$,value%,sum%,term%
sum%=0:term%=0:start%=1:op$="+"
FOR pos%=1 TO LEN(text$)+1
  c$=MID$(text$+"+",pos%,1)
  IF INSTR("+-*",c$)>0 THEN
    item$=FNwalkTrim$(MID$(text$,start%,pos%-start%))
    IF item$="I" THEN value%=index% ELSE value%=FNwalkNumber(item$)
    IF value%<0 THEN =-1
    IF op$="*" THEN
      term%*=value%
    ELSE
      sum%+=term%:term%=value%
      IF op$="-" term%=-term%
    ENDIF
    IF ABS(term%)>999 OR ABS(sum%)>999 THEN =-1
    op$=c$:start%=pos%+1
  ENDIF
NEXT
IF sum%+term%>999 THEN =-1
=sum%+term%

DEF PROCwalkParse(part$)
LOCAL pos%,word$,arg$,n%,op%,dot%
part$=FNwalkTrim$(part$)
op%=0:n%=0:arg$="":word$=part$
IF LEFT$(part$,4)="PROC" THEN
  pos%=INSTR(part$,"(")
  IF pos%>=6 AND RIGHT$(part$,1)=")" AND LEN(part$)>pos%+1 THEN
    word$=MID$(part$,5,pos%-5)
    arg$=FNwalkTrim$(MID$(part$,pos%+1,LEN(part$)-pos%-1))
    IF word$<>"RIGHT" AND word$<>"LEFT" AND word$<>"FORWARD" AND word$<>"GETMAZE" AND word$<>"CHANGEPAINT" word$=""
  ENDIF
  IF word$="PROCPENUP" word$="PU"
  IF word$="PROCPENDOWN" word$="PD"
ELSE
  pos%=INSTR(part$," ")
  IF pos%>0 word$=LEFT$(part$,pos%-1):arg$=FNwalkTrim$(MID$(part$,pos%+1))
ENDIF
CASE word$ OF
  WHEN "F","FORWARD":op%=1
  WHEN "R","RIGHT":op%=2
  WHEN "L","LEFT":op%=3
  WHEN "PU","PENUP":op%=4
  WHEN "PD","PENDOWN":op%=5
  WHEN "PAINT","CHANGEPAINT":op%=6
  WHEN "MAZE","GETMAZE":op%=7
ENDCASE
IF op%=0 walkValid%=FALSE:walkNotice$=FNtr$("Unknown command. Type H for help.","Unbekannter Befehl. H für Hilfe."):ENDPROC
IF op%=6 THEN
  IF word$="CHANGEPAINT" AND LEN(arg$)<>3 arg$=""
  IF LEN(arg$)=3 AND LEFT$(arg$,1)=CHR$(34) AND RIGHT$(arg$,1)=CHR$(34) arg$=MID$(arg$,2,1)
  IF LEN(arg$)<>1 OR arg$=CHR$(34) walkValid%=FALSE:walkNotice$=FNtr$("One symbol only. Try PAINT X.","Nur ein Zeichen. Probiere PAINT X."):ENDPROC
  n%=ASC(arg$)
ELSE
  IF op%=4 OR op%=5 THEN
    IF arg$<>"" walkValid%=FALSE:walkNotice$=FNtr$("PU and PD take no number.","PU und PD brauchen keine Zahl."):ENDPROC
  ELSE
    REM The book form truncates a positive decimal distance to whole cells.
    IF op%=1 AND LEFT$(part$,4)="PROC" THEN
      dot%=INSTR(arg$,".")
      IF dot%>1 AND FNwalkNumber(LEFT$(arg$,dot%-1))>=0 AND FNwalkNumber(MID$(arg$,dot%+1))>=0 arg$=LEFT$(arg$,dot%-1)
    ENDIF
    n%=FNwalkValue(arg$,walkIndex%)
    IF n%<1 walkValid%=FALSE:walkNotice$=FNtr$("Use a whole number. Try F 3.","Nur ganze Zahlen. Probiere F 3."):ENDPROC
    IF op%=7 AND (n%>7 OR walkSize%>0 OR walkMore%) walkValid%=FALSE:walkNotice$=FNtr$("Use MAZE 1 to MAZE 7 on its own.","MAZE 1 bis MAZE 7 in eigener Zeile."):ENDPROC
    IF op%=2 OR op%=3 THEN
      IF n% MOD 45<>0 OR n%>360 walkValid%=FALSE:walkNotice$=FNtr$("Turn by 45, 90 ... up to 360.","Um 45, 90 ... bis 360 Grad drehen."):ENDPROC
      IF n% MOD 90<>0 AND NOT walkFree% walkValid%=FALSE:walkNotice$=FNtr$("Use FREE for 45 degree turns.","45 Grad sind in FREE erlaubt."):ENDPROC
    ENDIF
  ENDIF
ENDIF
walkOps%(walkSize%)=op%:walkArgs%(walkSize%)=n%
walkSize%+=1
ENDPROC

DEF PROCwalkCommand(text$)
LOCAL pos%,colon%,part$,i%,n%,times%,body$,parts%
walkValid%=TRUE
IF LEN(text$)>120 walkValid%=FALSE:walkNotice$=FNtr$("Too long. Limit 120 characters.","Zu lang. Maximal 120 Zeichen."):ENDPROC
text$=FNwalkTrim$(text$)
IF LEFT$(text$,4)="BIG " THEN
  n%=FNwalkNumber(FNwalkTrim$(MID$(text$,5)))
  IF n%<0 OR n%>3 walkValid%=FALSE:walkNotice$=FNtr$("Try BIG 1-3 or BIG 0 to edit.","BIG 1-3 oder BIG 0 für leere Karte."):ENDPROC
  PROCmazeBig(n%):mazeWalking%=TRUE:PROCwalkReset
  ENDPROC
ENDIF
IF text$="STEP" OR text$="GO" THEN
  IF walkFree% walkNotice$=FNtr$("Type SAFE before using the robot.","Erst SAFE eingeben, dann starten."):ENDPROC
  IF FNwalkWon walkNotice$=FNtr$("Try RESET, Z or another MAZE.","Probiere RESET, Z oder MAZE 1 bis 7."):ENDPROC
  robotRunning%=(text$="GO")
  PROCrobotStep
  ENDPROC
ENDIF
IF text$="LAB" PROCrobotCompare:robotLab%=TRUE:ENDPROC
IF text$="H" walkHelp%=TRUE:ENDPROC
IF LEFT$(text$,5)="RULE " PROCrobotChoose(FNwalkTrim$(MID$(text$,6))):ENDPROC
IF text$="" PROCrobotStop:walkPrompt%=FALSE:ENDPROC
IF text$="Q" mazeQuit%=TRUE:ENDPROC
IF text$="FREE" OR text$="SAFE" PROCrobotStop:PROCwalkMode(text$="FREE"):ENDPROC
IF text$="UNDO" OR text$="Z" PROCrobotStop:PROCwalkUndo:ENDPROC
IF text$="RESET" PROCwalkReset:ENDPROC
IF text$="?" THEN
  IF NOT FNwalkWon PROCwalkHint
  ENDPROC
ENDIF
walkPrevious$=text$:walkSize%=0:walkIndex%=-1:times%=1
IF LEFT$(text$,11)="FOR I=1 TO " AND RIGHT$(text$,5)=":NEXT" THEN
  pos%=INSTR(text$,":")
  IF pos%<13 OR pos%>=LEN(text$)-5 walkValid%=FALSE:walkNotice$=FNtr$("Try FOR I=1 TO 3:F I:NEXT","Teste FOR I=1 TO 3:F I:NEXT"):ENDPROC
  times%=FNwalkNumber(FNwalkTrim$(MID$(text$,12,pos%-12)))
  IF times%<1 OR times%>36 walkValid%=FALSE:walkNotice$=FNtr$("Use 1 to 36 repeats.","Wiederhole 1- bis 36-mal."):ENDPROC
  text$=MID$(text$,pos%+1,LEN(text$)-pos%-5):walkIndex%=1
ENDIF
body$=text$
FOR i%=1 TO times%
  text$=body$:parts%=0
  REPEAT
    pos%=INSTR(text$,";"):colon%=INSTR(text$,":")
    IF colon%>0 AND (pos%=0 OR colon%<pos%) pos%=colon%
    walkMore%=(pos%>0)
    part$=text$
    IF walkMore% part$=LEFT$(text$,pos%-1):text$=MID$(text$,pos%+1)
    parts%+=1
    IF parts%>16 walkValid%=FALSE:walkNotice$=FNtr$("Limit 16 commands per line.","Maximal 16 Befehle pro Zeile."):ENDPROC
    IF walkIndex%>0 walkMore%=TRUE
    PROCwalkParse(part$)
    IF NOT walkValid% ENDPROC
  UNTIL pos%=0
  IF walkIndex%>0 walkIndex%+=1
NEXT
PROCrobotStop
walkBlocked%=FALSE:i%=0
WHILE i%<walkSize% AND NOT walkBlocked%
  n%=walkArgs%(i%)
  IF FNwalkWon AND walkOps%(i%)<>7 THEN
    IF i%=0 walkNotice$=FNtr$("Try RESET, Z or another MAZE.","Probiere RESET, Z oder MAZE 1 bis 7.")
    ENDPROC
  ENDIF
  CASE walkOps%(i%) OF
    WHEN 1
      WHILE n%>0 AND NOT walkBlocked% AND NOT FNwalkWon
        PROCwalkStep:n%-=1
      ENDWHILE
    WHEN 2:PROCwalkTurn(n%)
    WHEN 3:PROCwalkTurn(-n%)
    WHEN 4,5
      PROCwalkRemember:walkPen%=(walkOps%(i%)=5)
      IF walkPen% THEN walkAction$="PD":walkNotice$=FNtr$("Pen down.","Stift unten.") ELSE walkAction$="PU":walkNotice$=FNtr$("Pen up.","Stift oben.")
    WHEN 6
      PROCwalkRemember:walkMark%=n%
      walkAction$="PAINT "+CHR$(n%):walkNotice$=FNtr$("Mark set. PD lowers the pen.","Zeichen gesetzt. PD senkt den Stift.")
    WHEN 7
      mazeWalking%=FALSE:PROCmazeKey(STR$(n%)):mazeWalking%=TRUE:PROCwalkReset
  ENDCASE
  i%+=1
ENDWHILE
ENDPROC

DEF PROCwalkHelp
LOCAL key$
CLS
COLOUR 2
PRINT FNtr$("SOLVER    Type a line and press Return","SOLVER    Zeile tippen, Enter drücken")
COLOUR 3
PRINT
PRINT FNtr$("MAZE 1-7 or PROCGETMAZE(4) loads a map.","Karte mit MAZE 1-7 oder PROCGETMAZE(4)")
PRINT FNtr$("BIG 1-3 large maps. BIG 0 blank 30x20.","BIG 1-3 groß, BIG 0 leer mit 30x20.")
PRINT FNtr$("R 90 turns right. L 90 turns left.","R 90 dreht nach rechts. L 90 links.")
PRINT FNtr$("Join actions with : or ; like this","Verbinde Befehle mit : oder ;")
PRINT "  R 90:F 9:L 90:F 4:L 90:F 7"
PRINT
PRINT FNtr$("? hint    Z undo step    RESET restart","? Tipp   Z zurück   RESET Neustart")
PRINT FNtr$("PU lifts the pen. PD lowers it.","PU hebt den Stift. PD senkt ihn.")
PRINT FNtr$("PAINT X stamps a symbol as you move.","Mit PAINT X stempelst du beim Gehen.")
PRINT
COLOUR 2
PRINT FNtr$("FREE allows walls and diagonals.","FREE geht diagonal und durch Wände.")
COLOUR 3
PRINT FNtr$("Type RESET, then FREE. Now try","Tippe RESET, dann FREE. Probiere nun")
PRINT "  PROCCHANGEPAINT(";CHR$(34);"X";CHR$(34);")"
PRINT "  PROCRIGHT(45):PROCFORWARD(3)"
PRINT "  PROCPENUP:PROCLEFT(45)"
PRINT "  PROCPENDOWN:PROCFORWARD(1)"
PRINT FNtr$("SAFE restarts with walls and scoring.","SAFE startet mit Wänden und Wertung.")
PRINT FNtr$("Free walks leave the maze intact.","Das Labyrinth bleibt dabei erhalten.")
PRINT
PRINT FNtr$("16 actions, 120 characters per line.","16 Befehle, 120 Zeichen pro Zeile.")
PRINT FNtr$("Backspace edits. Up recalls a line.","Rücktaste löscht. Hoch letzte Zeile.")
PRINT FNtr$("Empty Return switches to key controls.","Leere Zeile und Enter zur Steuerung.")
PRINT FNtr$("Try FOR I=1 TO 3:F I:NEXT","Teste FOR I=1 TO 3:F I:NEXT")
PRINT FNtr$("LAB tests 24 rules on this maze.","LAB prüft hier 24 Regeln.")
PRINT FNtr$("RULE RFLB   STEP once   GO run","RULE RFLB   STEP Schritt   GO Start")
PRINT FNtr$("RULE BEST uses a shortest path.","RULE BEST nimmt einen kürzesten Weg.")
COLOUR 2
PRINT FNtr$("Q quits. Any other key goes back.","Q Ende. Andere Taste zurück.")
key$=GET$
IF key$="q" OR key$="Q" mazeQuit%=TRUE
walkHelp%=FALSE
ENDPROC

DEF PROCwalkDraw
LOCAL x%,y%,dx%,dy%
x%=mazeLeft%+mazeHalf%+walkX%*mazeCell%:y%=192+mazeHalf%+walkY%*mazeCell%
PROCwalkAhead
dx%=walkAheadX%-walkX%:dy%=walkAheadY%-walkY%
GCOL 0,2
IF mazeWide% THEN
  CIRCLE FILL x%,y%,12
  GCOL 0,3:CIRCLE FILL x%+dx%*11,y%+dy%*11,4
  GCOL 0,0:CIRCLE x%,y%,5
ELSE
  CIRCLE FILL x%,y%,18
  CIRCLE FILL x%-16,y%-16,5:CIRCLE FILL x%-16,y%+16,5
  CIRCLE FILL x%+16,y%-16,5:CIRCLE FILL x%+16,y%+16,5
  GCOL 0,3
  CIRCLE FILL x%+dx%*23,y%+dy%*23,7
  GCOL 0,0
  IF FNmazeEndpoint(walkX%,walkY%) THEN
    MOVE x%-16,y%+16:VDU 5
    IF FNwalkWon THEN PRINT "E"; ELSE PRINT "S";
    VDU 4
  ELSE
    CIRCLE x%,y%,11
  ENDIF
ENDIF
COLOUR 2
PRINT TAB(0,27);walkNotice$
COLOUR 3
IF walkPrompt% THEN
  IF robotRunning% THEN
    PRINT TAB(0,28);FNtr$("Robot ","Roboter ");robotRule$;"   ";walkAction$
    PRINT TAB(0,29);FNtr$("Q quits. Any other key pauses.","Q Ende. Jede andere Taste pausiert.")
    ENDPROC
  ENDIF
  PRINT TAB(0,28);FNtr$("H help   Z undo   Up recall   Q quit","H Hilfe  Z zurück  Hoch holen  Q Ende")
  PRINT TAB(0,29);"LAB  RULE ";robotRule$;FNtr$("  STEP GO  Enter keys","  STEP GO  Enter Tasten")
  ENDPROC
ENDIF
PRINT TAB(0,28);FNtr$("H hint  U undo  R reset  Return type","H Tipp U zurück R neu Enter Befehle")
PRINT TAB(0,29);FNtr$("T edit  P search  N step  G mode Q quit","T Editor P Suche N Schritt G frei Q aus")
COLOUR 1
PRINT TAB(0,30);FNtr$("Ahead ","Voraus ");walkAhead$;TAB(17,30);FNtr$("Last action ","Zuletzt ");walkAction$
ENDPROC

DEF PROCmazeDraw(cursorX%,cursorY%)
LOCAL x%,y%,screenX%,screenY%
CLS
IF mazeWalking% THEN
  COLOUR 2
  PRINT TAB(0,0);"TURTLE   X ";walkX%;"  Y ";walkY%;FNtr$("   Facing ","   Blick ");FNwalkFace$(walkHeading%)
  COLOUR 3
  PRINT TAB(0,1);FNtr$("Steps ","Schritte ");walkSteps%;
  IF walkFree% THEN
    PRINT TAB(17,1);FNtr$("FREE   walls open","FREE   Wände offen")
  ELSE
    PRINT TAB(17,1);FNtr$("Shortest ","Kürzester Weg ");
    IF walkBest%>=0 THEN PRINT STR$(walkBest%) ELSE PRINT FNtr$("no route","keiner")
  ENDIF
  IF walkPrompt% THEN
    PROCwalkAhead
    PRINT TAB(0,2);FNtr$("Ahead ","Voraus ");walkAhead$;"  ";
    IF walkPen% THEN PRINT FNtr$("Pen down ","Stift unten "); ELSE PRINT FNtr$("Pen up ","Stift oben ");
    IF walkMark%>0 PRINT "[";CHR$(walkMark%);"]";
    PRINT TAB(0,3);FNtr$("MAZE 1-7   BIG 0-3   FREE/SAFE   ? hint","MAZE 1-7   BIG 0-3   FREE/SAFE   ? Tipp")
  ELSE
    PRINT TAB(0,2);FNtr$("Left/Right turn   Up or Space advance","Links/rechts drehen   Hoch/Leer gehen")
    IF walkFree% THEN
      PRINT TAB(0,3);FNtr$("G restarts with walls and scoring","G Neustart mit Wänden und Wertung")
    ELSE
      PRINT TAB(0,3);FNtr$("WASD moves    G crosses walls freely","WASD bewegen   G durch Wände gehen")
    ENDIF
  ENDIF
ELSE
  COLOUR 2
  IF mazeWide% THEN
    PRINT TAB(0,0);"SOLVER  X ";cursorX%;TAB(15,0);"Y ";cursorY%;TAB(21,0);FNtr$("C clear   1 small","C leeren  1 klein")
  ELSE
    PRINT TAB(0,0);FNtr$("S O L V E R      see how a search works","S O L V E R      So findet man den Weg")
  ENDIF
  COLOUR 3
  IF mazePreset%=1 PRINT TAB(0,1);FNtr$("1 Long corridor - follow every turn","1 Langer Gang mit vielen Kurven")
  IF mazePreset%=2 PRINT TAB(0,1);FNtr$("2 Open field - watch the wave spread","2 Freies Feld - verfolge die Welle")
  IF mazePreset%=3 PRINT TAB(0,1);FNtr$("3 Gates - compare competing routes","3 Tore - vergleiche die Wege")
  IF mazePreset%=4 PRINT TAB(0,1);FNtr$("4 Reach the exit beyond the wall","4 Zum Ausgang hinter der Wand")
  IF mazePreset%=5 PRINT TAB(0,1);FNtr$("5 Slalom - find each narrow gap","5 Slalom - finde alle Lücken")
  IF mazePreset%=6 PRINT TAB(0,1);FNtr$("6 Pillars - weave or go around?","6 Säulen - hindurch oder außen herum?")
  IF mazePreset%=7 PRINT TAB(0,1);FNtr$("7 Two routes - above or below?","7 Zwei Wege - oben oder unten?")
  IF mazePreset%=10 PRINT TAB(0,1);FNtr$("30x20   Blank - build your own puzzle","30x20   Leer - bau dein Labyrinth")
  IF mazePreset%=11 PRINT TAB(0,1);FNtr$("8  30x20   Weirs - find the shortcut","8  30x20   Wehre - finde die Abkürzung")
  IF mazePreset%=12 PRINT TAB(0,1);FNtr$("9  30x20   Tunnels - avoid dead ends","9  30x20   Tunnel mit Sackgassen")
  IF mazePreset%=13 PRINT TAB(0,1);FNtr$("0  30x20   Courtyards - reach the core","0  30x20   Höfe - finde die Mitte")
  PRINT TAB(0,2);FNtr$("WASD/arrows move  SPACE wall  B/E ends","WASD/Pfeile  Leer Wand  B/E Start/Ziel")
  PRINT TAB(0,3);FNtr$("P run/pause N step X stop 1-7 Big 8 9 0","P an/aus N Schritt X Halt 1-7 Groß 890")
ENDIF
FOR y%=0 TO mazeHeight%+1
  FOR x%=0 TO mazeWidth%+1
    screenX%=mazeLeft%+x%*mazeCell%:screenY%=192+y%*mazeCell%
    IF maze%(x%,y%) THEN
      GCOL 0,3:RECTANGLE FILL screenX%+2,screenY%+2,mazeCell%-4,mazeCell%-4
    ELSE
      GCOL 0,1:RECTANGLE screenX%+2,screenY%+2,mazeCell%-4,mazeCell%-4
      IF mazeSeen%(x%,y%)=2 THEN
        GCOL 0,1:RECTANGLE FILL screenX%+9*mazeUnit%,screenY%+9*mazeUnit%,14*mazeUnit%,14*mazeUnit%
      ENDIF
      IF mazeSeen%(x%,y%)=1 THEN
        GCOL 0,2:CIRCLE FILL screenX%+mazeHalf%,screenY%+mazeHalf%,4*mazeUnit%
      ENDIF
      IF mazePath%(x%,y%) THEN
        GCOL 0,2:RECTANGLE FILL screenX%+5*mazeUnit%,screenY%+5*mazeUnit%,22*mazeUnit%,22*mazeUnit%
      ENDIF
    ENDIF
    IF mazeWalking% AND walkGlyph%(x%,y%)=-1 THEN
      GCOL 0,1:CIRCLE FILL screenX%+mazeHalf%,screenY%+mazeHalf%,6*mazeUnit%
    ENDIF
    IF mazeWalking% AND walkGlyph%(x%,y%)>32 THEN
      GCOL 0,0:RECTANGLE FILL screenX%+mazeHalf%-16,screenY%+mazeHalf%-16,32,32
      GCOL 0,2:MOVE screenX%+mazeHalf%-16,screenY%+mazeHalf%+16:VDU 5
      PRINT CHR$(walkGlyph%(x%,y%));
      VDU 4
    ENDIF
    IF FNmazeEndpoint(x%,y%) THEN
      GCOL 0,0:RECTANGLE FILL screenX%+mazeHalf%-16,screenY%+mazeHalf%-16,32,32
      GCOL 0,3:MOVE screenX%+mazeHalf%-16,screenY%+mazeHalf%+16:VDU 5
      IF x%=mazeStartX% AND y%=mazeStartY% THEN PRINT "S"; ELSE PRINT "E";
      VDU 4
    ENDIF
  NEXT
NEXT
IF mazeWalking% THEN PROCwalkDraw:ENDPROC
IF mazeSearch%=0 AND mazeCurrentX%>=0 THEN
  GCOL 0,3
  CIRCLE mazeLeft%+mazeHalf%+mazeCurrentX%*mazeCell%,192+mazeHalf%+mazeCurrentY%*mazeCell%,11*mazeUnit%
ENDIF
GCOL 0,2
screenX%=mazeLeft%+cursorX%*mazeCell%:screenY%=192+cursorY%*mazeCell%
RECTANGLE screenX%+4,screenY%+4,mazeCell%-8,mazeCell%-8
COLOUR 3
IF mazeSearch%=-1 PRINT TAB(0,27);FNtr$("READY: P run, or N one cell at a time.","BEREIT. P starten oder N feldweise.")
IF mazeSearch%=0 THEN
  IF mazePaused% THEN PRINT TAB(0,27);FNtr$("PAUSED: N next cell. P resumes.","PAUSE. N nächstes Feld. P weiter.") ELSE PRINT TAB(0,27);FNtr$("SEARCHING: shortest route in layers","SUCHE. Schichtweise zum Ziel.")
ENDIF
IF mazeSearch%=1 PRINT TAB(0,27);FNtr$("FOUND: shortest route = ","ZIEL. Kürzester Weg = ");mazeLength%-1;FNtr$(" steps."," Schritte.")
IF mazeSearch%=2 PRINT TAB(0,27);FNtr$("NO ROUTE: edit a wall and try again.","KEIN WEG. Ändere eine Wand.")
PRINT TAB(0,28);FNtr$("Explored ","Besucht ");mazeVisited%;FNtr$("   Frontier ","   Offen ");mazeTail%-mazeHead%
COLOUR 2:PRINT TAB(0,29);FNtr$(". Frontier   ",". Offen   ");
COLOUR 1:PRINT FNtr$("[] Explored   ","[] Besucht   ");
COLOUR 2:PRINT FNtr$("Route","Weg")
COLOUR 3:IF walkReady% THEN
  PRINT TAB(0,30);FNtr$("T resume  Return type  C clear  Q quit","T weiter Enter Befehle C leeren Q Ende")
ELSE
  PRINT TAB(0,30);FNtr$("T turtle  Return type  C clear  Q quit","T gehen  Enter Befehle C leeren Q Ende")
ENDIF
ENDPROC

REM A rule ranks relative choices. Test each neighbour without moving the pen.
DEF PROCrobotStop
robotRunning%=FALSE:robotSeen%()=0
ENDPROC

DEF PROCrobotChoose(order$)
LOCAL i%
walkValid%=FALSE:walkNotice$=FNtr$("Use BEST or each of R F L B once.","Nimm BEST oder R F L B je einmal.")
IF order$<>"BEST" THEN
  IF LEN(order$)<>4 ENDPROC
  FOR i%=1 TO 4
    IF INSTR(order$,MID$("RFLB",i%,1))=0 ENDPROC
  NEXT
ENDIF
PROCrobotStop
robotRule$=order$:walkValid%=TRUE:walkNotice$=FNtr$("STEP once or GO until the exit.","STEP einzeln oder GO bis zum Ziel.")
ENDPROC

DEF FNrobotChoice(x%,y%,heading%,order$)
LOCAL i%,dir%,dx%,dy%
FOR i%=1 TO 4
  dir%=(heading%+INSTR("FRBL",MID$(order$,i%,1))-1) MOD 4
  dx%=0:dy%=0
  CASE dir% OF
    WHEN 0:dy%=1
    WHEN 1:dx%=1
    WHEN 2:dy%=-1
    WHEN 3:dx%=-1
  ENDCASE
  IF maze%(x%+dx%,y%+dy%)=0 THEN =dir%
NEXT
=-1

REM Position plus heading determine every subsequent rule decision.
DEF PROCrobotStep
LOCAL state%,next%,turn%,action$
IF walkFree% OR FNwalkWon robotRunning%=FALSE:ENDPROC
state%=(walkY%*mazeStride%+walkX%)*4+walkHeading%
IF robotSeen%(state%) THEN
  robotRunning%=FALSE:walkNotice$=FNtr$("Loop! RESET and try a new RULE.","Schleife! RESET und neue RULE testen.")
  ENDPROC
ENDIF
robotSeen%(state%)=1
IF robotRule$="BEST" THEN
  PROCwalkRoute:next%=walkHint%
ELSE
  next%=FNrobotChoice(walkX%,walkY%,walkHeading%,robotRule$)
ENDIF
IF next%<0 robotRunning%=FALSE:walkNotice$=FNtr$("No route. T returns to the editor.","Kein Weg. Mit T zum Editor."):ENDPROC
turn%=(next%-walkHeading%+4) MOD 4
IF turn%=3 turn%=-1
action$=""
IF turn%<>0 PROCwalkTurn(turn%*90):action$=walkAction$+":"
PROCwalkStep
walkAction$=action$+"F 1"
IF FNwalkWon THEN
  robotRunning%=FALSE
ELSE
  walkNotice$=robotRule$+"  "+walkAction$+"  "+FNwalkFace$(walkHeading%)
ENDIF
ENDPROC

REM Run from S facing north. Trials use their own scratch space, never undo.
DEF FNrobotTrial(order$)
LOCAL x%,y%,direction%,state%,steps%
x%=mazeStartX%:y%=mazeStartY%:direction%=0:steps%=0
robotTrial%()=0
REPEAT
  state%=(y%*mazeStride%+x%)*4+direction%
  IF robotTrial%(state%) THEN =-1
  robotTrial%(state%)=1
  direction%=FNrobotChoice(x%,y%,direction%,order$)
  CASE direction% OF
    WHEN 0:y%+=1
    WHEN 1:x%+=1
    WHEN 2:y%-=1
    WHEN 3:x%-=1
    OTHERWISE:=-2
  ENDCASE
  steps%+=1
UNTIL x%=mazeEndX% AND y%=mazeEndY%
=steps%

DEF PROCrobotCompare
LOCAL a%,b%,c%,d%,n%,order$
robotSolved%=0:robotOptimal%=0:n%=0
FOR a%=1 TO 4
  FOR b%=1 TO 4
    FOR c%=1 TO 4
      IF a%<>b% AND a%<>c% AND b%<>c% THEN
        d%=10-a%-b%-c%
        order$=MID$("RFLB",a%,1)+MID$("RFLB",b%,1)+MID$("RFLB",c%,1)+MID$("RFLB",d%,1)
        robotOrders$(n%)=order$:robotScores%(n%)=FNrobotTrial(order$)
        IF robotScores%(n%)>0 THEN
          robotSolved%+=1
          IF robotScores%(n%)=walkBest% robotOptimal%+=1
        ENDIF
        n%+=1
      ENDIF
    NEXT
  NEXT
NEXT
ENDPROC

DEF PROCrobotLab
LOCAL n%,x%,y%,key$,score%
CLS:COLOUR 2
PRINT FNtr$("SOLVER    24 robots from S facing north","SOLVER   24 Roboter ab S nach Norden")
COLOUR 3
PRINT FNtr$("Each checks four directions in order.","Jeder prüft vier Richtungen der Reihe")
PRINT FNtr$("F forward  R right  L left  B back","nach. F vor R rechts L links B zurück")
PRINT FNtr$("RFLB tries right, then forward, then","RFLB geht rechts, sonst vor, sonst")
PRINT FNtr$("left. It turns back at a dead end.","links. In der Sackgasse kehrt er um.")
PRINT FNtr$("Numbers count moves to E. * shortest","Schritte bis E. * kürzester Weg")
FOR n%=0 TO 23
  x%=(n% DIV 12)*20:y%=7+n% MOD 12
  score%=robotScores%(n%)
  COLOUR 3:PRINT TAB(x%,y%);robotOrders$(n%);"  ";
  IF score%<0 THEN
    COLOUR 1
    IF score%=-1 THEN PRINT FNtr$("loop","Schleife") ELSE PRINT FNtr$("trapped","blockiert")
  ELSE
    COLOUR 2:PRINT STR$(score%);
    IF score%=walkBest% PRINT "*";
  ENDIF
NEXT
COLOUR 2
PRINT TAB(0,20);FNtr$("Solved ","Am Ziel ");robotSolved%;"/24   Optimal ";robotOptimal%
COLOUR 3
PRINT FNtr$("Predict your first move in maze 7.","Wohin geht es in Karte 7 zuerst?")
PRINT FNtr$("Try RULE RFLB then STEP then GO.","Teste RULE RFLB, dann STEP und GO.")
PRINT FNtr$("RESET. Compare with RULE LFRB.","RESET. Vergleiche mit RULE LFRB.")
PRINT FNtr$("Can you make both rules loop?","Schaffst du bei beiden eine Schleife?")
PRINT FNtr$("RULE BEST can use the entire map.","RULE BEST kennt die ganze Karte.")
PRINT
PRINT FNtr$("Q quits. Any other key goes back.","Q Ende. Andere Taste zurück.")
key$=GET$:robotLab%=FALSE
IF key$="q" OR key$="Q" mazeQuit%=TRUE
ENDPROC

REM Set lang% at the top to 0 for English or 1 for Deutsch.
DEF FNtr$(en$,de$)
IF lang%=1 THEN =de$
=en$
