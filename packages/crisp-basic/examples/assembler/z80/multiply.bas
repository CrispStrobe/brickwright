10 REM Z80. Return the low word in alternate HL.
20 DIM code% 31
30 n%=6
40 FOR pass%=0 TO 2 STEP 2
50 P%=code%
60 [OPT pass%
70 LD B,n%:LD HL,0:LD DE,7
80 .again ADD HL,DE:DJNZ again
90 EXX:LD HL,0:RET
100 ]
110 NEXT
120 PRINT USR(code%)
130 END
