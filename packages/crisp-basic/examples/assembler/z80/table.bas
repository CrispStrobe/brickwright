10 REM Z80. Write eight multiples into a BASIC buffer.
20 DIM code% 31,table% 7
30 n%=6
40 FOR pass%=0 TO 2 STEP 2
50 P%=code%
60 [OPT pass%
70 LD HL,table%:LD B,8:XOR A
80 .again ADD A,n%
90 LD (HL),A:INC HL:DJNZ again
100 RET
110 ]
120 NEXT
130 CALL code%
140 FOR i%=0 TO 7
150 PRINT ;table%?i%
160 NEXT
170 END
