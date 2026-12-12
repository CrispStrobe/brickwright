REM Linux x86-64. Each pass assembles the same loop at code%%.
DIM code%% 64
n%=6
FOR pass%=0 TO 2 STEP 2
P%=code%%
[OPT pass%
mov ecx,n%
xor eax,eax
.again
add eax,7
dec ecx
jnz again
ret
]
NEXT
PRINT USR code%%
END
