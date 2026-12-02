REM Original CrispBASIC scalar/array RETURN and PRIVATE fixture, BSD-3-Clause.
n%=3
s$="go"
DIM values%(0)
values%(0)=4
ON (n%>0)+3 PROCupdate(values%(0),s$,n%),PROCupdate(n%,s$,values%(0))
PRINT ;n%;":";s$;":";values%(0)
PROCmake(created%())
PROCmake(created%())
PRINT ;n%;":";created%(0)
END
DEF PROCupdate(RETURN number%,RETURN text$,RETURN element%)
number%+=5
text$+="!"
element%+=6
ENDPROC
DEF PROCmake(RETURN result%())
PRIVATE n%
n%+=1
DIM result%(0)
result%(0)=n%
ENDPROC
