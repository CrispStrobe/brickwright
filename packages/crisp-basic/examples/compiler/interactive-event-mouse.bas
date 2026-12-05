MODE 8
OFF
n%=0
ON MOUSE PRINT "M";@msg%;",";@wparam%;",";~@lparam%;" ";:n%+=1:RETURN
PRINT "CLICK:";
REPEAT WAIT 1:UNTIL n%>=2
ON MOUSE OFF
PRINT
END
