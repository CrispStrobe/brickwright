10 REM Position the cursor and read the first letter back.
20 DIM code% 95
30 FOR pass%=0 TO 2 STEP 2
40 P%=code%
50 [OPT pass%
60 LDX #0
70 .again LDA message,X
80 JSR &FFEE
90 INX:CPX #11:BNE again
100 LDA #135:JSR &FFF4
110 STX &70:STY &71
120 LDA #13:JMP &FFE3
130 .message EQUB 31:EQUB 5:EQUB 2
140 EQUS "Hello":EQUB 31:EQUB 5:EQUB 2
150 ]
160 NEXT
170 CALL code%
180 PRINT "First byte ";?&70
190 PRINT "Mode ";?&71
200 END
