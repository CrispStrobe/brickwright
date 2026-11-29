REM Every refusal is an ordinary, catchable BASIC error with a fixed ERR and text.
FOR case% = 1 TO 9
  PROCtry(case%)
NEXT
PRINT "Elapsed: " + STR$(FNmillis)
END
DEF PROCtry(n%)
ON ERROR LOCAL PRINT STR$(ERR) + " " + REPORT$ : ENDPROC
IF n% = 1 THEN PROCpinMode(13, "out")
IF n% = 2 THEN PROCpinMode(70000, "output")
IF n% = 3 THEN PROCpinMode(2.5, "output")
IF n% = 4 THEN PROCdigitalWrite(13, 2)
IF n% = 5 THEN PROCdigitalWrite(13, 1)
IF n% = 6 THEN PROCdigitalToggle(13)
IF n% = 7 THEN PROCdelay(-1)
IF n% = 8 THEN PROCdelay(1.5)
IF n% = 9 THEN PRINT FNdigitalRead(23)
PRINT "unexpected success"
ENDPROC
