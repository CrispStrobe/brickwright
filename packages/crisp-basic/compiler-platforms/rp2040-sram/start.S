/* SPDX-License-Identifier: BSD-3-Clause
 * Original SRAM loader entry for CrispBASIC, Cortex-M0+ / RP2040.
 * A debugger/loader installs the ELF segments, MSP and Thumb reset vector.
 */
.syntax unified
.cpu cortex-m0plus
.thumb

.section .vectors,"a",%progbits
.global cb_vectors
cb_vectors:
    .word __stack_top
    .word cb_reset
    .rept 46
    .word cb_fault
    .endr

.section .text.cb_reset,"ax",%progbits
.global cb_reset
.type cb_reset,%function
.thumb_func
cb_reset:
    cpsid i
    ldr r0, =__stack_top
    mov sp, r0
    ldr r0, =cb_vectors
    ldr r1, =0xe000ed08
    str r0, [r1]
    ldr r0, =__bss_start
    ldr r1, =__bss_end
    movs r2, #0
1:  cmp r0, r1
    bhs 2f
    str r2, [r0]
    adds r0, #4
    b 1b
2:  bl main
    bl exit
3:  b 3b
.size cb_reset, .-cb_reset

.section .text.cb_fault,"ax",%progbits
.global cb_fault
.type cb_fault,%function
.thumb_func
cb_fault:
    movs r0, #127
    bl _exit
    b cb_fault
