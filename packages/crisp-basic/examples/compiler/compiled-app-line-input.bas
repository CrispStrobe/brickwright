REM Compiled SDL form: editable text and numeric input.
MODE 8
ON ERROR PRINT '"Input ended: ";REPORT$:END
PRINT "Enter each answer. Use arrows, Backspace or Delete to edit."
INPUT "Name: " name$
INPUT "Circles (1-8): " count%
IF count%<1 THEN count%=1
IF count%>8 THEN count%=8
INPUT LINE "Caption: " caption$
PRINT "Hello, ";name$;"!"
PRINT caption$
GCOL 0,2
FOR i%=1 TO count%
  CIRCLE FILL i%*130,400,40
NEXT
PRINT "Press any key to finish."
key%=GET
END
