REM Original CrispBASIC target qualification fixture, BSD-3-Clause.
DIM values%(5),words$(1)
words$()="CrispBASIC ","target qualification"
total%=0
FOR i%=0 TO DIM(values%(),1)
  values%(i%)=i%*i%
  total%+=values%(i%)
NEXT
PRINT LEFT$(SUM words$(),SUMLEN words$())
PRINT SUM values%()
PRINT 1.25+2.5
END
