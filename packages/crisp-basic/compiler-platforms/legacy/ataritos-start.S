/* SPDX-License-Identifier: BSD-3-Clause */
/* Original GEMDOS startup and console bindings for the GCC 68000 C ABI.
 * The loader relocates every absolute address, including our BSS stack. */
    .section .text.startup,"ax",@progbits
    .globl _start
_start:
    lea __stack_top,%sp
    lea __bss_start,%a0
    lea __bss_end,%a1
1:
    cmpa.l %a1,%a0
    bcc 2f
    clr.b (%a0)+
    bra 1b
2:
    jsr main
    move.l %d0,-(%sp)
    jsr crispbasic_tos_exit
3:
    bra 3b

    .section .text.crispbasic_tos_putchar,"ax",@progbits
    .globl crispbasic_tos_putchar
crispbasic_tos_putchar:
    movem.l %d2-%d7/%a2-%a6,-(%sp)
    moveq #0,%d0
    move.w 50(%sp),%d0
    move.w %d0,-(%sp)
    move.w #2,-(%sp)
    trap #1
    addq.l #4,%sp
    movem.l (%sp)+,%d2-%d7/%a2-%a6
    rts

    .section .text.crispbasic_tos_getchar,"ax",@progbits
    .globl crispbasic_tos_getchar
crispbasic_tos_getchar:
    movem.l %d2-%d7/%a2-%a6,-(%sp)
    move.w #7,-(%sp)
    trap #1
    addq.l #2,%sp
    andi.l #255,%d0
    movem.l (%sp)+,%d2-%d7/%a2-%a6
    rts

    .section .text.crispbasic_tos_exit,"ax",@progbits
    .globl crispbasic_tos_exit
crispbasic_tos_exit:
    move.w 6(%sp),-(%sp)
    move.w #0x4c,-(%sp)
    trap #1
1:
    bra 1b
    .section .note.GNU-stack,"",@progbits
