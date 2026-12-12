DIM code% 31
P%=code%
[OPT 2
LDA &601:STA &70:LDA &602:STA &71
LDY #1:LDA (&70),Y:EOR #&80:STA (&70),Y:RTS
]
FOR exponent%=-128 TO 126
FOR sign%=-1 TO 1 STEP 2
x=sign%*1.625*2^exponent%
y=x
CALL code%,x
IF x<>-y THEN PRINT exponent%
NEXT
NEXT
PRINT 1
END
