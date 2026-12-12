DIM code% 199
DIM cells%(2),strings$(1)
cells%(0)=15
cells%(1)=8
strings$(1)="OK"
P%=code%
[OPT 2
LDA &601:STA &70:LDA &602:STA &71
LDA &604:STA &72:LDA &605:STA &73
LDY #0:LDA (&70),Y:SEC:SBC #1:STA (&70),Y
LDA (&72),Y:ASL A:STA (&72),Y
LDA &607:STA &70:LDA &608:STA &71
LDA (&70),Y:STA &72:INY:LDA (&70),Y:STA &73
LDA #88:STA (&72),Y
RTS
]
CALL code%,cells%(1),cells%(1),strings$(1),strings$(1)
PRINT cells%(0)
PRINT cells%(1)
PRINT strings$(1)
END
