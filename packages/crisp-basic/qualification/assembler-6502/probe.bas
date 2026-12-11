DIM code% 199,buf% 15
DIM scores%(2)
scores%(0)=18
scores%(1)=24
total%=7
label$="sum?"
value=3.625
!buf%=&12345678
$(buf%+8)="abc"
P%=code%
[OPT 2
LDA &604:STA &70:LDA &605:STA &71
LDA &607:STA &72:LDA &608:STA &73
LDA &60A:STA &74:LDA &60B:STA &75
LDY #0:LDA (&72),Y:CLC:ADC (&74),Y
STA (&70),Y:STA (&74),Y
LDA &60D:STA &70:LDA &60E:STA &71
LDA (&70),Y:STA &72:INY:LDA (&70),Y:STA &73
LDY #3:LDA #58:STA (&72),Y
LDA &610:STA &70:LDA &611:STA &71
LDY #1:LDA (&70),Y:EOR #&80:STA (&70),Y
LDA &613:STA &70:LDA &614:STA &71
LDY #0:LDA #90:STA (&70),Y
LDA &619:STA &70:LDA &61A:STA &71
LDY #1:LDA #90:STA (&70),Y
RTS
]
CALL code%,total%,total%,scores%(0),scores%(1),label$,value,?buf%,!buf%,$(buf%+8)
PRINT total%
PRINT scores%(1)
PRINT label$
PRINT value
PRINT !buf% AND 255
PRINT $(buf%+8)
END
