REM Direct compiled SDL application: move with arrows, Q to quit.
MODE 8
VDU 23,1,0,0,0,0,0,0,0,0
PRINT "Move with the arrow keys. Press Q to quit."
x%=640:y%=480
REPEAT
  GCOL 0,0:CIRCLE FILL x%,y%,18
  IF INKEY(-26) THEN x%=x%-6
  IF INKEY(-122) THEN x%=x%+6
  IF INKEY(-58) THEN y%=y%+6
  IF INKEY(-42) THEN y%=y%-6
  IF x%<20 THEN x%=20
  IF x%>1258 THEN x%=1258
  IF y%<20 THEN y%=20
  IF y%>920 THEN y%=920
  GCOL 0,1:CIRCLE FILL x%,y%,18
  key%=INKEY(0)
  WAIT 2
UNTIL key%=ASC("Q") OR key%=ASC("q")
END
