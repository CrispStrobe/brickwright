REM Linux AArch64. Reserve room for instruction alignment.
DIM code%% 64
code%%=(code%%+3)AND-4
n%=6
FOR pass%=0 TO 2 STEP 2
P%=code%%
[OPT pass%
mov w1,#n%
mov w0,#0
.again
add w0,w0,#7
subs w1,w1,#1
b.ne again
ret
]
NEXT
PRINT USR code%%
END
