10 REM A non-integer BBCZ80 real has its exponent last.
20 DIM code% 31
30 value=10.5
40 P%=code%
50 [OPT 2
60 LD L,(IX+2):LD H,(IX+3)
70 LD DE,4:ADD HL,DE
80 INC (HL):RET
90 ]
100 PRINT value
110 CALL code%,value
120 PRINT value
130 END
