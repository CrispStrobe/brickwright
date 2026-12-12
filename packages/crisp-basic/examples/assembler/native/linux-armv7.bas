REM Linux ARMv7. Execute ARM instructions at a word boundary.
DIM code% 64
code%=(code%+3)AND-4
n%=6
FOR pass%=0 TO 2 STEP 2
P%=code%
[OPT pass%
mov r1,#n%
mov r0,#0
.again
add r0,r0,#7
subs r1,r1,#1
bne again
bx lr
]
NEXT
PRINT USR code%
END
