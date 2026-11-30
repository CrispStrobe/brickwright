/* SPDX-License-Identifier: BSD-3-Clause */
/* STC89C52RC, 11.0592 MHz crystal, 12T, UART 9600 8N1. */
#ifndef __SDCC_mcs51
#error "The STC89C52RC adapter requires SDCC's MCS-51 target"
#endif
#include <8052.h>
static void cb_init(void) {
    SCON = 0x50;
    PCON &= 0x7f;
    TMOD = (TMOD & 0x0f) | 0x20;
    TH1 = 0xfd;
    TL1 = 0xfd;
    TR1 = 1;
    TI = 1;
}
static void cb_putchar(unsigned char value) {
    while (!TI) {}
    TI = 0;
    SBUF = value;
}
static int cb_getchar(void) {
    unsigned char value;
    while (!RI) {}
    value = SBUF;
    RI = 0;
    return (int)value;
}
static void cb_exit(int status) {
    (void)status;
    while (!TI) {}
    for (;;) {}
}
