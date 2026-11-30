! SPDX-License-Identifier: BSD-3-Clause
! Original DX-DOS startup and byte-console C ABI for the BK PDP-11 family.
! Load at 01000 octal; reserve the upper 1 KiB of the low 16 KiB for the stack.
.sect .text; .sect .rom; .sect .data; .sect .bss; .sect .text
.define _start,_crispbasic_bk_putchar,_crispbasic_bk_getchar,_crispbasic_bk_exit
.define EXIT,trp~,fat~,retar,retend
_start:
    mov $040000,sp
    ! VM1 has no hardware EIS. Require and enable the system ROM emulator.
    cmp *$0160016,$0167
    bne bk_no_eis
    mov $0160016,*$010
    ! Select the EIS emulator in the SMK00 ROM when that controller is present.
    cmp *$0167776,$0176000
    bge 1f
    clr *$0175774
1:
    jsr pc,_main
_crispbasic_bk_exit:
EXIT:
trp~:
fat~:
    iot
    .data2 0
    br _crispbasic_bk_exit

bk_no_eis:
    mov $bk_eis_message,r1
1:
    clr r0
    bisb (r1)+,r0
    beq _crispbasic_bk_exit
    mov r1,-(sp)
    iot
    .data2 2
    mov (sp)+,r1
    br 1b

.sect .rom
bk_eis_message:
    .ascii "CrispBASIC BK requires EIS ROM\r\n\0"
.sect .text

_crispbasic_bk_putchar:
    mov r1,-(sp)
    mov r2,-(sp)
    mov r3,-(sp)
    mov r4,-(sp)
    mov r5,-(sp)
    movb 12(sp),r0
    bic $0177400,r0
    iot
    .data2 2
    mov (sp)+,r5
    mov (sp)+,r4
    mov (sp)+,r3
    mov (sp)+,r2
    mov (sp)+,r1
    rts pc

_crispbasic_bk_getchar:
    mov r1,-(sp)
    mov r2,-(sp)
    mov r3,-(sp)
    mov r4,-(sp)
    mov r5,-(sp)
    iot
    .data2 1
    bic $0177400,r0
    mov (sp)+,r5
    mov (sp)+,r4
    mov (sp)+,r3
    mov (sp)+,r2
    mov (sp)+,r1
    rts pc

.sect .bss
retar:
    .space 16
retend:
