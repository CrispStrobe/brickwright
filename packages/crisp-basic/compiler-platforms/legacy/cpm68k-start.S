/* SPDX-License-Identifier: BSD-3-Clause */
/* Original CP/M-68K absolute-program startup and BDOS binding.
 * GCC 68000 C ABI: arguments occupy four-byte stack slots; d2-d7/a2-a6
 * are callee-saved. BDOS takes the function in d0.w and parameter in d1.l. */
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
    clr.w %d0
    trap #2
3:
    bra 3b

    .section .text.bdos,"ax",@progbits
    .globl bdos
bdos:
    movem.l %d2-%d7/%a2-%a6,-(%sp)
    moveq #0,%d0
    move.w 50(%sp),%d0
    move.l 52(%sp),%d1
    trap #2
    movem.l (%sp)+,%d2-%d7/%a2-%a6
    rts
    .section .note.GNU-stack,"",@progbits
