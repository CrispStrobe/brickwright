REM Paint with the left button, erase with the right, Q to quit.
MODE 8
OFF
MOUSE ON 3
PRINT "Left draws. Right erases. Press Q to quit."
GCOL 0,3
MOUSE TO 640,512
REPEAT
  MOUSE x%,y%,buttons%
  IF y%<970 AND (buttons% AND 4) THEN GCOL 0,3:CIRCLE FILL x%,y%,10
  IF y%<970 AND (buttons% AND 1) THEN GCOL 0,0:CIRCLE FILL x%,y%,20
  key%=INKEY(0)
  WAIT 1
UNTIL key%=ASC("Q") OR key%=ASC("q")
MOUSE ON
END
