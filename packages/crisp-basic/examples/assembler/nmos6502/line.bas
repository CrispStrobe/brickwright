10 REM OSWORD 0. Read up to 15 letters and a carriage return.
20 DIM code% 63
30 ?&700=&10:?&701=7
40 ?&702=15:?&703=32:?&704=126
50 P%=code%
60 [OPT 2
70 LDA #0:LDX #0:LDY #7
80 JSR &FFF1
90 STY &70
100 RTS
110 ]
120 PRINT "Name? ";
130 CALL code%
140 PRINT "Hello, ";$&710
150 PRINT "Length ";?&70
160 END
