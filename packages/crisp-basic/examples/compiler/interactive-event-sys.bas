*SYS 4
n%=0
ON SYS PRINT ;~@msg%;",";@wparam%;",";~@lparam%;" ";:n%+=1:RETURN
PRINT "ready";
REPEAT WAIT 5:UNTIL n%>=1
PRINT
END
