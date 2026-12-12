10 REM Double a positive real by raising its exponent.
20 DIM code% 31
30 value=10.5
40 P%=code%
50 [OPT 2
60 LDA &601:STA &70
70 LDA &602:STA &71
80 LDY #0
90 LDA (&70),Y:CLC:ADC #1
100 STA (&70),Y:RTS
110 ]
120 PRINT value
130 CALL code%,value
140 PRINT value
150 CALL code%,value
160 PRINT value
170 END
