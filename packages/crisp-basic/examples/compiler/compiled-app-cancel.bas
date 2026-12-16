REM No input, graphics request or BASIC clock read is needed to cancel.
ON ERROR PRINT "BASIC error handler must not catch host cancellation":END
PRINT "Running a compiled loop; the host deadline or Ctrl-C stops it."
n%=0
REPEAT
n%=(n%+1) AND 65535
UNTIL FALSE
