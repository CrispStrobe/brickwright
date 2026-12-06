n%=0
ON MOVE PRINT ;@msg%;",";@wparam%>0;",";~@lparam%;" ";:n%+=1:RETURN
PRINT "ready";
REPEAT WAIT 5:UNTIL n%>=2
PRINT
END
