MODE 8
OFF
PRINT "MOUSE:";
a%=GET
MOUSE x%,y%,b%
PRINT ;x%;":";y%;":";b%;":";INKEY(-10);":";INKEY(-1)
END
