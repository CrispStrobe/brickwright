*ESC OFF
PRINT "waiting";
a%=GET
PRINT ;a%
b%=INKEY(60000)
PRINT ;b%
*ESC ON
PRINT "armed";
c%=GET
END
