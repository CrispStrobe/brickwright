REM Original CrispBASIC target qualification fixture, BSD-3-Clause.
DIM values%(5),words$(1)
words$()="CrispBASIC ","target qualification"
PROCfill(values%())
PRINT FNtitle$(words$())
PRINT FNtotal(values%())
PRINT 1.25+2.5
END
DEF PROCfill(numbers%())
LOCAL i%,total%
total%=0
FOR i%=0 TO DIM(numbers%(),1)
  numbers%(i%)=i%*i%
  total%+=numbers%(i%)
NEXT
ENDPROC
DEF FNtitle$(text$())=LEFT$(SUM text$(),SUMLEN text$())
DEF FNtotal(numbers%())=SUM numbers%()
