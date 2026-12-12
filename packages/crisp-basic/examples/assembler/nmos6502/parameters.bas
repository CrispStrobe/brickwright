DIM code% 127
DIM scores%(2)
scores%(0)=18
scores%(1)=24
total%=0
label$="Sum?"
P%=code%
[OPT 2
; Read three little-endian addresses from the CALL table.
LDA &601:STA &70
LDA &602:STA &71
LDA &604:STA &72
LDA &605:STA &73
LDA &607:STA &74
LDA &608:STA &75
; Add the low bytes of two scores. Keep the sum in the third slot and total%.

LDY #0
LDA (&72),Y
LDY #4
CLC
ADC (&72),Y
LDY #8
STA (&72),Y
LDY #0
STA (&70),Y
; Follow the string descriptor to change the last character to a colon.

LDA (&74),Y:STA &76
INY
LDA (&74),Y:STA &77
LDY #3
LDA #58
STA (&76),Y
RTS
]
CALL code%,total%,scores%(),label$
PRINT label$
PRINT total%
PRINT scores%(2)
END
