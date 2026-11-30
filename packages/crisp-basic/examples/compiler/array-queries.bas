REM Observe rank, upper bounds, numeric SUM, string SUM and byte-length SUMLEN.
DIM numbers%(1),words$(1)
numbers%()=3,4
words$()="a","bc"
PRINT ;DIM(numbers%());",";DIM(numbers%(),1);",";SUM numbers%();":";SUM words$();":";SUMLEN words$()
END
