n%=0
ON CLOSE PRINT "<";@msg%;",";@lparam%;">";:n%+=1:RETURN
PRINT "ready";
REPEAT WAIT 5:UNTIL n%>=2
PRINT
PRINT "end"
END
