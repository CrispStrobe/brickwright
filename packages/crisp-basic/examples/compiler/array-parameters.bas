REM Original fixture: array parameters share elements and retain array queries.
DIM numbers%(1),words$(1)
numbers%()=3,4
words$()="a","bc"
PROCupdate(numbers%(),words$())
PRINT ;DIM(numbers%());",";DIM(numbers%(),1);",";FNtotal(numbers%());":";SUM words$();":";SUMLEN words$()
END
DEF PROCupdate(values%(),text$())
values%(0)+=5
text$(1)+="!"
ENDPROC
DEF FNtotal(values%())=SUM values%()
