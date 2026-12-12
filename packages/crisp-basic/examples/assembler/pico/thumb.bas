REM PicoBB. Enter at the aligned labels, return via LR.
DIM code% 31,buf% 7
n%=2
FOR pass%=0 TO 2 STEP 2
P%=code%
[OPT pass%
.entry B later
MOVS R0,#0
.later ADDS R0,R0,#n%
BX LR
.write STR R1,[R0,#0]
BX LR
]
NEXT
A%=40
PRINT USR(entry)
A%=70
PRINT USR(entry)
!buf%=0
A%=buf%
B%=&12345678
CALL write
PRINT ~!buf%
END
