REM Compiled native soundboard: keyboard, mouse, graphics and sound.
MODE 8
ENVELOPE 1,1,0,0,0,0,0,0,126,-2,-1,-12,126,90
PRINT "Compiled SDL soundboard"
PRINT "Press 1, 2 or 3 for a note; click to draw and play. Q quits."
GCOL 0,2
CIRCLE FILL 160,160,40
PRINT "Startup pixel: ";POINT(160,160)
SOUND 1,1,101,4
MOUSE ON
previous%=0
REPEAT
  key%=INKEY(2)
  MOUSE x%,y%,buttons%
  IF key%>=49 AND key%<=51 THEN SOUND &11,1,101+(key%-49)*16,4
  IF (buttons% AND 4)<>0 AND (previous% AND 4)=0 THEN
    GCOL 0,2
    CIRCLE FILL x%,y%,20
    SOUND &12,1,149,4
  ENDIF
  previous%=buttons%
UNTIL key%=81 OR key%=113
SOUND OFF
MOUSE OFF
END
