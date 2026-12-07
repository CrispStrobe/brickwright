/* SPDX-License-Identifier: BSD-3-Clause */
/* Expanded NMOS KIM-1 with the monitor's 300-baud TTY interface. */
#ifndef __CC65__
#error "The KIM-1 adapter requires cc65"
#endif
#include <stdlib.h>
static unsigned char cb_kim_byte;
static void cb_init(void) {}
static void cb_putchar(unsigned char value) {
    cb_kim_byte = value;
    __asm__("lda %v", cb_kim_byte);
    __asm__("jsr $1ea0");
}
static int cb_getchar(void) {
    __asm__("jsr $1e5a");
    __asm__("sta %v", cb_kim_byte);
    return (int)cb_kim_byte;
}
static void cb_exit(int status) { exit(status); }
