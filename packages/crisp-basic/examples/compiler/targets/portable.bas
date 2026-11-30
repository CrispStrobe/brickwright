REM Original CrispBASIC target qualification fixture, BSD-3-Clause.
DIM values%(5)
total%=0
FOR i%=0 TO 5
  values%(i%)=i%*i%
  total%+=values%(i%)
NEXT
PRINT "CrispBASIC target qualification"
PRINT total%
PRINT 1.25+2.5
END
