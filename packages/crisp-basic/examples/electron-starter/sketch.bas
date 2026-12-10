REM SPDX-License-Identifier: BSD-3-Clause
REM Original new work: a keyboard drawing studio with editable previews.
lang%=0
PROCmain
END

DEF PROCmain
LOCAL key$
MODE 9
COLOUR 0,0
COLOUR 1,255,96,100
COLOUR 2,126,222,134
COLOUR 3,255,205,75
COLOUR 4,91,156,255
COLOUR 5,238,132,229
COLOUR 6,78,222,218
COLOUR 7,237,242,250
COLOUR 128:COLOUR 7
OFF
PROCsketchInit
PROCsketchScreen
PROCsketchCursor
REPEAT
  key$=FNsketchUpper$(INKEY$(5))
  IF key$<>"" AND key$<>"Q" PROCsketchAction(key$)
UNTIL key$="Q"
IF NOT sketchHelp% AND sketchShape%>0 PROCsketchCancel:PROCsketchStatus
IF NOT sketchHelp% PROCsketchReplay
ON
ENDPROC

DEF PROCsketchInit
PRIVATE allocated%
sketchLimit%=512
IF NOT allocated% DIM sketchLines%(511,7):allocated%=TRUE
sketchX%=640:sketchY%=480
sketchAnchorX%=sketchX%:sketchAnchorY%=sketchY%
sketchOldX%=sketchX%:sketchOldY%=sketchY%
sketchPen%=TRUE:sketchColour%=1:sketchStep%=16
sketchMark%=FALSE:sketchRedraw%=FALSE:sketchCount%=0:sketchStored%=0
sketchShape%=0:sketchFilled%=FALSE:sketchHelp%=FALSE:sketchCleared%=0
sketchTape%=FALSE:sketchSpan%=FALSE:sketchTravel%=FALSE
sketchMirror%=0:sketchBrush%=0:sketchStream%=FALSE
sketchNotice$=FNtr$("Enter makes a dot. H shows a lesson.","Enter setzt Punkte. H zeigt die Übung.")
ENDPROC

DEF FNsketchClamp(value%,minimum%,maximum%)
IF value%<minimum% =minimum%
IF value%>maximum% =maximum%
=value%

DEF PROCsketchMove(dx%,dy%)
LOCAL nextX%,nextY%
sketchOldX%=sketchX%:sketchOldY%=sketchY%
nextX%=FNsketchClamp(sketchX%+dx%,64,1216)
nextY%=FNsketchClamp(sketchY%+dy%,160,800)
sketchMark%=sketchPen% AND sketchShape%=0 AND (nextX%<>sketchX% OR nextY%<>sketchY%)
IF sketchMark% AND sketchCount%>=sketchLimit% THEN
  sketchMark%=FALSE
  sketchNotice$=FNtr$("Picture full: U undo, C clear, P lift.","Bild voll. U zurück, C neu, P heben.")
  ENDPROC
ENDIF
sketchX%=nextX%:sketchY%=nextY%
IF sketchMark% THEN
  IF sketchSpan% AND sketchColour%>0 THEN
    PROCsketchRecord(sketchOldX%,sketchOldY%,6)
  ELSE
    PROCsketchRecord(sketchOldX%,sketchOldY%,0)
  ENDIF
ENDIF
ENDPROC

DEF PROCsketchRecord(x%,y%,kind%)
REM One history slot per gesture, including an entire filled shape.
sketchLines%(sketchCount%,0)=x%:sketchLines%(sketchCount%,1)=y%
sketchLines%(sketchCount%,2)=sketchX%:sketchLines%(sketchCount%,3)=sketchY%
sketchLines%(sketchCount%,4)=sketchColour%:sketchLines%(sketchCount%,5)=kind%
sketchLines%(sketchCount%,6)=sketchMirror%:sketchLines%(sketchCount%,7)=sketchBrush%
sketchCount%+=1:sketchStored%=sketchCount%:sketchCleared%=0
sketchMark%=TRUE
ENDPROC

DEF FNsketchKind
REM Keep history codes 0..6 stable. 7 bucket, 8/9 outline/solid triangle.
IF sketchShape%=5 =7
IF sketchShape%=4 =8+ABS(sketchFilled%)
IF sketchFilled% AND sketchShape%>1 =sketchShape%+2
=sketchShape%

DEF FNsketchReady
IF sketchShape%=5 =sketchColour%>0
IF sketchShape%=1 =sketchX%<>sketchAnchorX% OR sketchY%<>sketchAnchorY%
=sketchX%<>sketchAnchorX% AND sketchY%<>sketchAnchorY%

DEF PROCsketchStart(kind%)
IF sketchCount%>=sketchLimit% THEN
  sketchNotice$=FNtr$("Picture full: U undo, C clear, P lift.","Bild voll. U zurück, C neu, P heben.")
  ENDPROC
ENDIF
IF sketchShape%=0 sketchAnchorX%=sketchX%:sketchAnchorY%=sketchY%
sketchShape%=kind%
sketchNotice$=FNtr$("Move to size. Enter draws. X cancels.","Größe ändern. Enter malt. X Abbruch.")
ENDPROC

DEF PROCsketchFinish
IF sketchShape%=5 AND sketchColour%=0 sketchNotice$=FNtr$("Choose an ink from 1 to 7 first.","Wähle zuerst eine Farbe von 1 bis 7."):ENDPROC
IF NOT FNsketchReady THEN
  sketchNotice$=FNtr$("Move across AND down or up for area.","Für Flächen diagonal bewegen.")
  IF sketchShape%=1 sketchNotice$=FNtr$("Move away from the start of the line.","Gehe vom Startpunkt der Linie weg.")
  ENDPROC
ENDIF
PROCsketchRecord(sketchAnchorX%,sketchAnchorY%,FNsketchKind)
sketchShape%=0
sketchNotice$=FNtr$("Shape drawn. U removes the whole shape.","Fertig. U entfernt die ganze Form.")
ENDPROC

DEF PROCsketchCancel
sketchX%=sketchAnchorX%:sketchY%=sketchAnchorY%
sketchShape%=0
sketchNotice$=FNtr$("Cancelled. Back at the starting point.","Abbruch. Wieder am Startpunkt.")
ENDPROC

DEF PROCsketchKey(key$)
LOCAL code%,kind%
key$=FNsketchUpper$(key$)
sketchMark%=FALSE:sketchRedraw%=(sketchShape%<>0)
IF LEN(key$)<>1 ENDPROC
IF sketchHelp% THEN
  sketchHelp%=FALSE:sketchRedraw%=TRUE
  ENDPROC
ENDIF
IF key$="H" OR key$="?" sketchHelp%=TRUE:ENDPROC
code%=ASC(key$)
IF key$="W" OR code%=139 PROCsketchMove(0,sketchStep%)
IF key$="A" OR code%=136 PROCsketchMove(-sketchStep%,0)
IF key$="S" OR code%=138 PROCsketchMove(0,-sketchStep%)
IF (key$="D" AND NOT sketchTape%) OR code%=137 PROCsketchMove(sketchStep%,0)
IF key$="J" PROCsketchMove(-sketchStep%,sketchStep%)
IF key$="K" PROCsketchMove(sketchStep%,sketchStep%)
IF key$="N" PROCsketchMove(-sketchStep%,-sketchStep%)
IF key$="M" PROCsketchMove(sketchStep%,-sketchStep%)
IF key$=" " AND sketchShape%=0 THEN
  sketchTape%=NOT sketchTape%
  sketchNotice$=FNtr$("WASD or arrows. F toggles line / fill.","WASD oder Pfeile. F Linie/Füllung.")
  IF sketchTape% sketchNotice$=FNtr$("Arrows move. D draws. F fills a row.","Pfeile bewegen. D malt. F füllt.")
ENDIF
IF key$="D" AND sketchTape% sketchSpan%=FALSE:sketchNotice$=FNtr$("Draw lines. F selects row fill.","Linien zeichnen. F füllt Zeilen.")
IF key$="F" THEN
  sketchSpan%=NOT sketchSpan%
  IF sketchTape% sketchSpan%=TRUE
  sketchNotice$=FNtr$("Line mode. F switches to row fill.","Linienmodus. F füllt Zeilen.")
  IF sketchSpan% sketchNotice$=FNtr$("Move to fill a row. Ink stops at ink.","Füllt bis zur nächsten Farbe.")
ENDIF
IF key$="8" THEN
  sketchPen%=FALSE:sketchTravel%=TRUE
  sketchNotice$=FNtr$("Move only. Pick ink 0-7 to draw again.","Nur bewegen. 0-7 zum Weitermalen.")
ENDIF
IF key$="P" THEN
  sketchPen%=NOT sketchPen%:sketchTravel%=FALSE
  sketchNotice$=FNtr$("Pen lifted. You can still add shapes.","Stift oben. Formen bleiben möglich.")
  IF sketchPen% sketchNotice$=FNtr$("Pen down. Move to draw freehand.","Stift unten. Jetzt frei zeichnen.")
ENDIF
IF INSTR("01234567",key$)>0 THEN
  IF sketchTravel% sketchPen%=TRUE:sketchTravel%=FALSE
  sketchColour%=VAL(key$)
  sketchNotice$=FNtr$("Ink: ","Farbe: ")+FNsketchName$(sketchColour%)
  IF sketchColour%=0 sketchNotice$=FNtr$("Eraser: draw over ink. U restores it.","Radierer. U holt die Farbe zurück.")
ENDIF
IF key$="+" OR key$="=" OR key$="]" sketchStep%=FNsketchClamp(sketchStep%*2,4,64)
IF key$="-" OR key$="[" sketchStep%=FNsketchClamp(sketchStep% DIV 2,4,64)
IF key$="R" sketchMirror%=(sketchMirror%+1) MOD 4:sketchNotice$=FNtr$("R cycles symmetry. U undoes one mark.","R wählt die Achse. U geht zurück.")
IF key$="E" sketchBrush%=(sketchBrush%+1) MOD 3:sketchNotice$=FNtr$("E sets the width of lines and dots.","E ändert die Linien- und Punktdicke.")
kind%=INSTR("LBOTG",key$)
IF kind%>0 PROCsketchStart(kind%)
IF sketchShape%<>0 THEN
  IF key$=" " AND sketchShape%>1 AND sketchShape%<5 sketchFilled%=NOT sketchFilled%
  IF code%=13 PROCsketchFinish
  IF key$="X" OR code%=8 OR code%=127 PROCsketchCancel
  IF key$="U" OR key$="Y" OR key$="C" sketchNotice$=FNtr$("Enter to finish first, or X to cancel.","Erst Enter zum Zeichnen oder X zurück.")
  ENDPROC
ENDIF
IF code%=13 THEN
  IF sketchCount%>=sketchLimit% sketchNotice$=FNtr$("Picture full: U undo, C clear, P lift.","Bild voll. U zurück, C neu, P heben."):ENDPROC
  PROCsketchRecord(sketchX%,sketchY%,0)
  sketchNotice$=FNtr$("Dot placed. E changes its size.","Punkt gesetzt. E ändert seine Größe.")
ENDIF
IF key$="U" PROCsketchUndo
IF key$="Y" PROCsketchRedo
IF key$="C" PROCsketchResetPicture
ENDPROC

DEF PROCsketchUndo
sketchMark%=FALSE
IF sketchCleared%>0 THEN
  sketchStored%=sketchCleared%:sketchCount%=sketchCleared%:sketchCleared%=0
  sketchRedraw%=TRUE:sketchNotice$=FNtr$("Picture restored. C clears it again.","Bild wieder da. C löscht es erneut.")
  ENDPROC
ENDIF
IF sketchCount%=0 THEN
  sketchNotice$=FNtr$("Nothing to undo. Draw a line first.","Noch kein Strich. Male eine Linie.")
  ENDPROC
ENDIF
sketchCount%-=1
sketchX%=sketchLines%(sketchCount%,0)
sketchY%=sketchLines%(sketchCount%,1)
sketchOldX%=sketchX%:sketchOldY%=sketchY%
sketchRedraw%=TRUE
sketchNotice$=FNtr$("Last mark removed. Y restores it.","Letzte Form entfernt. Y holt sie.")
ENDPROC

DEF PROCsketchRedo
sketchMark%=FALSE
IF sketchCount%>=sketchStored% THEN
  sketchNotice$=FNtr$("Nothing to redo. U undoes a mark.","Nichts zu wiederholen. U geht zurück.")
  ENDPROC
ENDIF
sketchX%=sketchLines%(sketchCount%,2)
sketchY%=sketchLines%(sketchCount%,3)
sketchOldX%=sketchX%:sketchOldY%=sketchY%
sketchCount%+=1:sketchRedraw%=TRUE
sketchNotice$=FNtr$("Mark restored with its original ink.","In der alten Farbe wiederhergestellt.")
ENDPROC

DEF PROCsketchResetPicture
REM Clearing leaves the underlying slots intact until the next committed mark.
IF sketchCount%>0 sketchCleared%=sketchCount%
sketchCount%=0:sketchStored%=0:sketchMark%=FALSE:sketchRedraw%=TRUE
sketchNotice$=FNtr$("Canvas cleared. Pen settings kept.","Bild gelöscht. Stift wie vorher.")
IF sketchCleared%>0 sketchNotice$=FNtr$("U restores the picture until you draw.","U holt das Bild bis zum ersten Strich.")
ENDPROC

DEF PROCsketchAction(key$)
LOCAL wasHelp%
wasHelp%=sketchHelp%
PROCsketchKey(key$)
IF sketchHelp% PROCsketchGuide:ENDPROC
IF wasHelp% THEN
  PROCsketchScreen
ELSE
  REM The software SDL renderer may ignore XOR. Rebuild under the cursor.
  PROCsketchReplay
  PROCsketchStatus
ENDIF
PROCsketchCursor
ENDPROC

DEF PROCsketchScreen
CLS
COLOUR 6
PRINT TAB(0,0);FNtr$("SKETCH - make your own picture","SKETCH - Zeichne dein Bild")
COLOUR 3
PRINT TAB(32,0);FNtr$("H help","H Hilfe")
GCOL 0,6
RECTANGLE 48,144,1184,672
PROCsketchReplay
PROCsketchStatus
ENDPROC

DEF PROCsketchClear
PROCsketchResetPicture
PROCsketchReplay
ENDPROC

DEF PROCsketchReplay
LOCAL i%
GCOL 0,0
RECTANGLE FILL 50,146,1180,668
FOR i%=0 TO sketchCount%-1
  PROCsketchStroke(i%)
NEXT
REM A preview uses the actual ink, even when erasing a filled area.
IF sketchShape%>0 AND FNsketchReady THEN
  GCOL 0,sketchColour%
  PROCsketchStamp(sketchAnchorX%,sketchAnchorY%,sketchX%,sketchY%,FNsketchKind,sketchMirror%,sketchBrush%)
ENDIF
ENDPROC

DEF PROCsketchStroke(index%)
IF index%<0 OR index%>=sketchCount% ENDPROC
GCOL 0,sketchLines%(index%,4)
PROCsketchStamp(sketchLines%(index%,0),sketchLines%(index%,1),sketchLines%(index%,2),sketchLines%(index%,3),sketchLines%(index%,5),sketchLines%(index%,6),sketchLines%(index%,7))
ENDPROC

DEF PROCsketchStamp(x%,y%,ex%,ey%,kind%,mirror%,brush%)
REM Preview and replay use the same reflections about x=640 and y=480.
PROCsketchPlot(x%,y%,ex%,ey%,kind%,brush%)
IF (mirror% AND 1)<>0 PROCsketchPlot(1280-x%,y%,1280-ex%,ey%,kind%,brush%)
IF (mirror% AND 2)<>0 PROCsketchPlot(x%,960-y%,ex%,960-ey%,kind%,brush%)
IF mirror%=3 PROCsketchPlot(1280-x%,960-y%,1280-ex%,960-ey%,kind%,brush%)
ENDPROC

DEF FNsketchBlank(x%,y%)
REM BBCSDL can start a flood BESIDE a seed on ink. Check it first.
REM A write-only VDU reports 255. Its canvas checks the seed instead.
IF sketchStream% =TRUE
ON ERROR LOCAL IF ERR=255 THEN sketchStream%=TRUE:=TRUE ELSE RESTORE ERROR:ERROR ERR,REPORT$
=POINT(x%,y%)=0

DEF PROCsketchPlot(x%,y%,endX%,endY%,kind%,brush%)
LOCAL width%,height%
REM Fill a horizontal span only as far as existing ink (or the frame).
IF kind%=6 PLOT 77,endX%,endY%:ENDPROC
IF kind%=7 THEN
  IF FNsketchBlank(endX%,endY%) PLOT 133,endX%,endY%
  ENDPROC
ENDIF
IF kind%>=8 THEN
  MOVE x%,y%
  IF kind%=9 THEN
    MOVE endX%,y%:PLOT 85,x%,endY%
  ELSE
    DRAW endX%,y%:DRAW x%,endY%:DRAW x%,y%
  ENDIF
  ENDPROC
ENDIF
IF kind%<2 THEN
  PROCsketchLine(x%,y%,endX%,endY%,brush%)
  ENDPROC
ENDIF
width%=ABS(endX%-x%):height%=ABS(endY%-y%)
IF endX%<x% x%=endX%
IF endY%<y% y%=endY%
IF kind%=2 RECTANGLE x%,y%,width%,height%
IF kind%=4 RECTANGLE FILL x%,y%,width%,height%
IF kind%=3 ELLIPSE x%+width%/2,y%+height%/2,width%/2,height%/2
IF kind%=5 ELLIPSE FILL x%+width%/2,y%+height%/2,width%/2,height%/2
ENDPROC

DEF PROCsketchLine(x%,y%,ex%,ey%,brush%)
LOCAL radius%,length,sideX%,sideY%
IF brush%=0 THEN
  IF x%=ex% AND y%=ey% PLOT 69,x%,y%:ENDPROC
  MOVE x%,y%:DRAW ex%,ey%
  ENDPROC
ENDIF
REM Round caps plus two triangles. The perpendicular keeps a diagonal
REM stroke as wide as a horizontal one, independent of the step size.
radius%=brush%*6
CIRCLE FILL x%,y%,radius%
IF x%=ex% AND y%=ey% ENDPROC
length=SQR((ex%-x%)^2+(ey%-y%)^2)
sideX%=INT((ey%-y%)*radius%/length+0.5)
sideY%=INT((x%-ex%)*radius%/length+0.5)
MOVE x%+sideX%,y%+sideY%:MOVE x%-sideX%,y%-sideY%
PLOT 85,ex%+sideX%,ey%+sideY%:PLOT 85,ex%-sideX%,ey%-sideY%
CIRCLE FILL ex%,ey%,radius%
ENDPROC

DEF FNsketchName$(ink%)
=MID$(FNtr$("ERASE  RED    GREEN  YELLOW BLUE   MAGENTACYAN   WHITE  ","RADIER ROT    GRÜN   GELB   BLAU   MAGENTACYAN   WEISS  "),ink%*7+1,7)

DEF PROCsketchStatus
LOCAL pen$,i%,label$,column%,tool$,message$,mirror$,brush$
COLOUR 6
PRINT TAB(0,1);SPC(39)
IF sketchShape%=0 THEN
  PRINT TAB(0,1);FNtr$("G bucket    T triangle    Enter dot","G Eimer   T Dreieck   Enter Punkt")
ELSE
  PRINT TAB(0,1);FNtr$("Preview    Enter draws    X cancels","Vorschau    Enter malt    X Abbruch")
ENDIF
mirror$=FNtr$("off","aus")
IF sketchMirror%=1 mirror$=FNtr$("left-right","links-rechts")
IF sketchMirror%=2 mirror$=FNtr$("top-bottom","oben-unten")
IF sketchMirror%=3 mirror$=FNtr$("both axes","beide")
brush$=FNtr$("fine","fein")
IF sketchBrush%=1 brush$=FNtr$("medium","mittel")
IF sketchBrush%=2 brush$=FNtr$("bold","dick")
PRINT TAB(0,5);SPC(39)
PRINT TAB(0,5);FNtr$("R mirror ","R Achse ");mirror$;TAB(21,5);FNtr$("E line ","E Linie ");brush$
COLOUR 7
PRINT TAB(0,2);SPC(39)
PRINT TAB(0,2);"X ";sketchX%;"  Y ";sketchY%;FNtr$("  STEP ","  WEITE ");sketchStep%;FNtr$("  MARKS ","  ZÜGE ");sketchCount%;"/512"
PRINT TAB(0,3);SPC(39)
PRINT TAB(0,4);SPC(39)
COLOUR 3
message$=sketchNotice$
IF sketchShape%=0 THEN
  pen$=FNtr$("LINE","LINIE")
  IF sketchSpan% pen$=FNtr$("ROW FILL","FÜLLEN")
  IF sketchColour%=0 pen$=FNtr$("ERASE","RADIEREN")
  IF NOT sketchPen% pen$=FNtr$("MOVE","BEWEGEN")
  PRINT TAB(0,3);pen$;
  IF sketchTape% THEN
    PRINT TAB(9,3);FNtr$("Arrows D line F fill Space: PC","Pfeile D malt F füllt Leer PC")
  ELSE
    PRINT TAB(9,3);FNtr$("WASD/arrows F fill Space: tape","WASD/Pfeile F füllt Leer Band")
  ENDIF
ELSE
  IF sketchShape%=5 THEN
    PRINT TAB(0,3);FNtr$("BUCKET   Move onto black. Pick 1-7.","EIMER   Auf Schwarz gehen. 1-7 Farbe.")
    message$=FNtr$("Check the area before pressing Enter.","Prüfe die Fläche vor dem Bestätigen.")
    IF sketchColour%=0 message$=FNtr$("Choose an ink from 1 to 7 first.","Wähle zuerst eine Farbe von 1 bis 7.")
  ELSE
    tool$=FNtr$("LINE","LINIE")
    IF sketchShape%=2 tool$=FNtr$("BOX","RECHTECK")
    IF sketchShape%=3 tool$="OVAL"
    IF sketchShape%=4 tool$=FNtr$("TRIANGLE","DREIECK")
    PRINT TAB(0,3);tool$;" ";ABS(sketchX%-sketchAnchorX%);" x ";ABS(sketchY%-sketchAnchorY%)
    IF sketchShape%>1 THEN
      label$=FNtr$("Space to fill","Leer füllen")
      IF sketchFilled% label$=FNtr$("Space for outline","Leer für Umriss")
      PRINT TAB(20,3);label$
    ENDIF
    IF FNsketchReady message$=FNtr$("0-7 ink. Arrows adjust the preview.","0-7 Farbe. Pfeile ändern die Vorschau.")
  ENDIF
ENDIF
COLOUR 7
PRINT TAB(0,4);message$
PRINT TAB(0,28);SPC(39)
PRINT TAB(0,28);FNtr$(" 0 Rub"," 0 Rad")
IF sketchColour%=0 AND NOT sketchTravel% PRINT TAB(0,28);">"
FOR i%=1 TO 7
  column%=6+(i%-1)*4
  COLOUR i%
  PRINT TAB(column%,28);" ";i%
  IF sketchColour%=i% AND NOT sketchTravel% PRINT TAB(column%,28);">"
  GCOL 0,i%
  RECTANGLE FILL column%*32+68,104,20,16
NEXT
COLOUR 7
PRINT TAB(33,28);FNtr$(" 8 Move"," 8 Geh")
IF sketchTravel% PRINT TAB(33,28);">"
PRINT TAB(0,29);FNtr$("P pen    +/- step    U undo    Y redo","P Stift  +/- Schritt  U zurück  Y vor")
PRINT TAB(0,30);FNtr$("L line  B box  O oval  C clear  Q quit","L Linie B Rechteck O Oval C neu Q Ende")
ENDPROC

DEF PROCsketchCursor
REM Black surround and white tips stay visible on any of the seven inks.
IF (sketchMirror% AND 1)<>0 AND sketchX%<>640 PROCsketchEcho(1280-sketchX%,sketchY%)
IF (sketchMirror% AND 2)<>0 AND sketchY%<>480 PROCsketchEcho(sketchX%,960-sketchY%)
IF sketchMirror%=3 AND sketchX%<>640 AND sketchY%<>480 PROCsketchEcho(1280-sketchX%,960-sketchY%)
GCOL 0,0
IF sketchShape%>0 RECTANGLE sketchAnchorX%-8,sketchAnchorY%-8,16,16
RECTANGLE FILL sketchX%-12,sketchY%-2,8,4
RECTANGLE FILL sketchX%+4,sketchY%-2,8,4
RECTANGLE FILL sketchX%-2,sketchY%-12,4,8
RECTANGLE FILL sketchX%-2,sketchY%+4,4,8
GCOL 0,7
IF sketchShape%>0 RECTANGLE sketchAnchorX%-10,sketchAnchorY%-10,20,20
LINE sketchX%-12,sketchY%,sketchX%-4,sketchY%
LINE sketchX%+4,sketchY%,sketchX%+12,sketchY%
LINE sketchX%,sketchY%-12,sketchX%,sketchY%-4
LINE sketchX%,sketchY%+4,sketchX%,sketchY%+12
GCOL 0,sketchColour%
ENDPROC

DEF PROCsketchEcho(x%,y%)
GCOL 0,0:CIRCLE x%,y%,12
GCOL 0,3:CIRCLE x%,y%,8
ENDPROC

DEF PROCsketchGuide
CLS
COLOUR 6
PRINT TAB(1,1);FNtr$("SKETCH    /    Drawing with the keys","SKETCH    /    Zeichnen mit Tasten")
COLOUR 7
PRINT TAB(1,3);FNtr$("Arrows move. +/- changes step size.","Pfeile bewegen. +/- ändert die Weite.")
PRINT TAB(1,4);FNtr$("J K up-left/right, N M down-left/right","J K schräg nach oben, N M nach unten")
PRINT TAB(1,5);FNtr$("0 erases. 1-7 draw in colour.","0 radiert. 1-7 malen in Farbe.")
PRINT TAB(1,6);FNtr$("8 moves until you choose an ink.","8 bewegt ohne Strich bis zur Farbwahl.")
PRINT TAB(1,7);FNtr$("P lifts or lowers the pen manually.","P hebt oder senkt den Stift.")
PRINT TAB(1,8);FNtr$("E changes width. Enter adds a dot.","E für die Dicke. Enter setzt Punkte.")
PRINT TAB(1,9);FNtr$("R mirrors marks at the gold circles.","R spiegelt an den goldenen Kreisen.")
PRINT TAB(1,10);FNtr$("F fills a row. F again draws lines.","F füllt Zeilen, nochmal F für Linien.")
PRINT TAB(1,11);FNtr$("Space switches to cassette controls.","Leertaste wechselt zum Kassettenmodus.")
PRINT TAB(1,12);FNtr$("There D draws lines. F fills rows.","D malt dort Linien. F füllt Zeilen.")
COLOUR 3
PRINT TAB(1,14);FNtr$("Make a stained glass window","Ein buntes Glasfenster")
COLOUR 7
PRINT TAB(1,15);FNtr$("1. Start at centre. Press R 3 times.","1. Drücke in der Mitte dreimal R.")
PRINT TAB(1,16);FNtr$("2. Try + + 6 T K K K and Enter.","2. Drücke + + 6 T K K K und Enter.")
PRINT TAB(1,17);FNtr$("3. Press 8 N N to move inside.","3. Gehe mit 8 N N ins Innere.")
PRINT TAB(1,18);FNtr$("4. Try 5 G to preview a bucket fill.","4. Mit 5 G siehst du die Füllung.")
PRINT TAB(1,19);FNtr$("5. Enter paints all four panes.","5. Enter färbt alle vier Scheiben.")
PRINT TAB(1,21);FNtr$("G only spreads through black.","G füllt nur schwarze Flächen.")
PRINT TAB(1,22);FNtr$("X cancels and goes back to the start.","X bricht ab und geht zum Start zurück.")
PRINT TAB(1,23);FNtr$("B box, O oval, T triangle or L line.","B Rechteck, O Oval, T Dreieck, L Linie")
PRINT TAB(1,24);FNtr$("Space fills shapes or outlines them.","Leer wechselt Füllung und Umriss.")
PRINT TAB(1,26);FNtr$("U undoes a mark. Y redoes it.","U geht zurück. Y wiederholt.")
PRINT TAB(1,27);FNtr$("C clears. U restores before you draw.","C löscht. U holt dein Bild zurück.")
COLOUR 6
PRINT TAB(1,29);FNtr$("Q quit    Any other key to return","Q Ende    Andere Taste zurück")
ENDPROC

DEF FNsketchUpper$(key$)
IF LEN(key$)<>1 =key$
IF ASC(key$)>=97 AND ASC(key$)<=122 =CHR$(ASC(key$)-32)
=key$

REM Set lang% at the top to 0 for English or 1 for Deutsch.
DEF FNtr$(en$,de$)
IF lang%=1 THEN =de$
=en$
