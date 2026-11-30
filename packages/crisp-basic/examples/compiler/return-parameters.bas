REM Original CrispBASIC scalar copy-in/copy-out fixture, BSD-3-Clause.
n%=3
s$="go"
DIM values%(0)
values%(0)=4
PROCupdate(n%,s$,values%(0))
PRINT ;n%;":";s$;":";values%(0)
END
DEF PROCupdate(RETURN number%,RETURN text$,RETURN element%)
number%+=5
text$+="!"
element%+=6
ENDPROC
