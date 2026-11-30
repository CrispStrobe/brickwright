REM Exercise UART reception, CRLF, typed fields and INPUT LINE on each MCU.
INPUT "name: " name$
INPUT "pair: " count%,factor
INPUT LINE "line: " note$
PRINT name$
PRINT ;count%;",";factor
PRINT note$
PRINT "input done"
END
