DIM c% 63
FOR pass%=0 TO 2 STEP 2
P%=c%
[OPT pass%
.entry
STZ &70
SMB3 &70
BBS3 &70,ok
LDA #0
BRA finish
.ok LDA #41
INC A
.finish STA c%+63
RTS
]
NEXT
PRINT USR(entry) AND 255
PRINT c%?63
END
