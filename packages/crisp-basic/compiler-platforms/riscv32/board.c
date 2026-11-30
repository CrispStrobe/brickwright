/* SPDX-License-Identifier: BSD-3-Clause
 * Original CrispBASIC adapter for the RV32IMAC console-machine ABI.
 * The machine exposes write(64) and exit(93), using a0/a1/a2 and a7.
 * These are a console-machine contract, not an assertion of Linux support.
 */
#include <stdint.h>
#include <stddef.h>

static intptr_t cb_ecall(intptr_t number, intptr_t first, intptr_t second, intptr_t third) {
    register intptr_t a0 __asm__("a0") = first;
    register intptr_t a1 __asm__("a1") = second;
    register intptr_t a2 __asm__("a2") = third;
    register intptr_t a7 __asm__("a7") = number;
    __asm__ volatile("ecall" : "+r"(a0) : "r"(a1), "r"(a2), "r"(a7) : "memory");
    return a0;
}

static uint32_t cb_logical_ms;
void cb_board_init(void) { cb_logical_ms = 0; }
void cb_board_putchar(unsigned char byte) { (void)cb_ecall(64, 1, (intptr_t)&byte, 1); }
int cb_board_getchar(void) { return -1; } /* No input ECALL is defined. */
uint32_t cb_board_millis(void) { return cb_logical_ms; }
/* The target has no wall-clock syscall. DELAY advances a deterministic logical
 * clock; metadata identifies this behavior and no real-time delay is claimed. */
void cb_board_delay(uint32_t milliseconds) { cb_logical_ms += milliseconds; }
__attribute__((noreturn)) void _exit(int status) {
    (void)cb_ecall(93, status, 0, 0);
    for (;;) __asm__ volatile("j .");
}
