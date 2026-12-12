DIM code% 63
label$="abcd"
P%=code%
[OPT 2
LDA &601:STA &70:LDA &602:STA &71
LDY #3:LDA #2:STA (&70),Y
RTS
.zero LDA &600:STA &72:RTS
]
CALL code%,label$
PRINT label$
?&600=77
CALL zero
PRINT ?&72
?&600=77
PRINT USR(zero) AND 255
PRINT ?&72
END
