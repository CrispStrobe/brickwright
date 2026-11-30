REM Original CrispBASIC dynamic binary64 SDK linkage fixture, BSD-3-Clause.
REM Supply 2 on the board console. INPUT prevents constant-folded math checks.
INPUT "number";n
DIM roots(2)
roots()=(ABS(n)+\
\0)
roots()=roots(0),roots(1)+1,roots(2)+2
PROCroots(roots())
PRINT SUM roots()
PRINT SIN(n)
PRINT COS(n)
PRINT TAN(n/10)
PRINT ATN(n)
PRINT LN(ABS(n)+1)
PRINT LOG(ABS(n)+1)
PRINT EXP(n/10)
PRINT (ABS(n)+1)^1.5
PRINT -7 DIV 2
PRINT -7 MOD 2
PRINT -2147483648
DIM words$(1)
words$()="direct ","SDK binary64"
a$=FNjoin$(words$())
PRINT MID$(a$,8,3)
PRINT DIM(words$());SUMLEN words$()
PRINT FNscaled(n)
END
DEF FNscaled(x)=x*1.5
DEF PROCroots(values())
LOCAL i%
FOR i%=0 TO DIM(values(),1)
  values(i%)=SQR(values(i%))
  PRINT values(i%)
NEXT
ENDPROC
DEF FNjoin$(text$())=SUM text$()
