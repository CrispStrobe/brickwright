/* SPDX-License-Identifier: BSD-3-Clause */
/* Original 68000-only C compiler arithmetic helpers. Linux cross-toolchain
 * libgcc may require a 68020, so these small routines avoid that dependency.
 * All three implement the GCC 32-bit integer calling convention. */
    .section .text.__mulsi3,"ax",@progbits
    .globl __mulsi3
__mulsi3:
    move.l %d2,-(%sp)
    move.l 8(%sp),%d1
    move.l 12(%sp),%d2
    moveq #0,%d0
1:
    lsr.l #1,%d2
    bcc 2f
    add.l %d1,%d0
2:
    add.l %d1,%d1
    tst.l %d2
    bne 1b
    move.l (%sp)+,%d2
    rts

    .section .text.__udivsi3,"ax",@progbits
    .globl __udivsi3
__udivsi3:
    movem.l %d2-%d3,-(%sp)
    move.l 12(%sp),%d0
    move.l 16(%sp),%d1
    bsr .Ldivide
    movem.l (%sp)+,%d2-%d3
    rts

    .section .text.__umodsi3,"ax",@progbits
    .globl __umodsi3
__umodsi3:
    movem.l %d2-%d3,-(%sp)
    move.l 12(%sp),%d0
    move.l 16(%sp),%d1
    bsr .Ldivide
    move.l %d2,%d0
    movem.l (%sp)+,%d2-%d3
    rts

    .section .text.crispbasic_divide,"ax",@progbits
.Ldivide:
    tst.l %d1
    bne 1f
    /* The BASIC runtime checks its divisors; this protects the helper ABI. */
    illegal
0:
    bra 0b
1:
    moveq #0,%d2
    moveq #31,%d3
2:
    add.l %d0,%d0
    addx.l %d2,%d2
    bcs 3f
    cmp.l %d1,%d2
    bcs 4f
3:
    sub.l %d1,%d2
    addq.l #1,%d0
4:
    dbra %d3,2b
    rts
    .section .note.GNU-stack,"",@progbits
