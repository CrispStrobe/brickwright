/* SPDX-License-Identifier: BSD-3-Clause
 * Original CrispBASIC RV32 console startup. The ELF loader owns initialized
 * segments; this entry initializes integer registers and uninitialized data.
 */
.section .text.cb_start,"ax",@progbits
.global _start
.type _start,@function
_start:
    .option push
    .option norelax
    la gp, __global_pointer$
    la tp, __tls_base
    .option pop
    lui sp, %hi(__stack_top)
    addi sp, sp, %lo(__stack_top)
    la t0, __bss_start
    la t1, __bss_end
1:  bgeu t0, t1, 2f
    sw zero, 0(t0)
    addi t0, t0, 4
    j 1b
2:  call main
    call exit
3:  j 3b
.size _start, .-_start
