DATA hello world,42,3.5
READ s$,n%,r
@%=&2020A
PRINT s$
PRINT r
PROCshow(n%)
PRINT 1/3
RESTORE
READ t$
PRINT t$
END
DEF PROCshow(x%)
LOCAL @%
@%=&90A
PRINT ;x%
ENDPROC
