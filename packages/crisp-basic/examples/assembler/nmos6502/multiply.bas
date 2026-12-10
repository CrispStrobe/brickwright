DIM code% 31
base%=7
FOR n%=base% TO base%+2 STEP 2
FOR pass%=0 TO 2 STEP 2
P%=code%
[OPT pass%
.entry
LDA #0
CPX #0
BEQ done
.again
CLC
ADC #n%
DEX
BNE again
.done
STA code%+31
RTS
]
NEXT
X%=6
PRINT USR(entry) AND 255
X%=10
CALL entry
PRINT code%?31
X%=0
PRINT USR(entry) AND 255
NEXT
END
