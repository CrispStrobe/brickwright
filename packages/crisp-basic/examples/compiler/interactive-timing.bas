TIME=123
start%=TIME
WAIT 10
elapsed%=TIME-start%
IF elapsed%<10 OR elapsed%>500 ERROR 255,"unexpected WAIT duration"
PRINT "timing-ok"
END
