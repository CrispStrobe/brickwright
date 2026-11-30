/* SPDX-License-Identifier: BSD-3-Clause */
/* Fixed 1 MHz W65C02, W65C51 ACIA at $5000, 19200 8N1. */
#include <stdlib.h>
static void cb_init(void) {
    *(volatile unsigned char *)0x5001 = 0;
    *(volatile unsigned char *)0x5002 = 0x0b;
    *(volatile unsigned char *)0x5003 = 0x1f;
}
static void cb_putchar(unsigned char value) {
    volatile unsigned int delay;
    *(volatile unsigned char *)0x5000 = value;
    /* W65C51 TDRE is unreliable; this conservative loop exceeds a byte time. */
    for (delay = 0; delay < 128; ++delay) {}
}
static int cb_getchar(void) {
    while ((*(volatile unsigned char *)0x5001 & 8) == 0) {}
    return (int)*(volatile unsigned char *)0x5000;
}
static void cb_exit(int status) { exit(status); }
