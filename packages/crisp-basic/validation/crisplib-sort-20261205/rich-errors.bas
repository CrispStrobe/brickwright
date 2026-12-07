10 PRINT ;FNclsortafter(0.5,0);",";FNclsortafter(0,-0.5)
20 e%=0:s%=0
30 FOR i%=1 TO 25:PROCleft:PROCright:NEXT
40 PRINT ;e%;",";s%
50 END
100 DEF PROCleft
110 ON ERROR LOCAL IF ERR=6 AND ERL=120 THEN e%=e%+1:ENDPROC ELSE ERROR 200,"unexpected left error"
120 n%=FNclsortafter(STRING$(80,"x"),FNside)
130 ENDPROC
200 DEF PROCright
210 ON ERROR LOCAL IF ERR=6 AND ERL=220 THEN e%=e%+1:ENDPROC ELSE ERROR 200,"unexpected right error"
220 n%=FNclsortafter(FNside,STRING$(80,"x"))
230 ENDPROC
300 DEF FNside
310 s%=s%+1
320 =1
