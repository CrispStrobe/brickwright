n%=0
ON TIME n%+=1:RETURN
REPEAT UNTIL n%>=2
ON TIME OFF
PRINT ;-(n%>=2);",";@msg%;",";@wparam%;",";@lparam%
END
