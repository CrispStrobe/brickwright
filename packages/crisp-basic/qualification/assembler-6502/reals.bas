DIM code% 31
P%=code%
[OPT 2
LDA &601:STA &70:LDA &602:STA &71
LDY #1:LDA (&70),Y:EOR #&80:STA (&70),Y:RTS
]
v=1.625
FOR i%=1 TO 128
v=v/2
NEXT
FOR exponent%=-128 TO 126
FOR sign%=-1 TO 1 STEP 2
x=sign%*v
y=x
CALL code%,x
IF x<>-y THEN PRINT exponent%
NEXT
IF exponent%<126 THEN v=v*2
NEXT
PRINT 1
END
