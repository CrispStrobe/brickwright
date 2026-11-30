/* SPDX-License-Identifier: BSD-3-Clause */
/* Direct BDOS calls preserve bytes; ACK stdio adds CR before LF. */
#include <cpm.h>
static void cb_init(void) {}
static void cb_putchar(unsigned char value) { cpm_conout(value); }
static int cb_getchar(void) { return (int)cpm_conin(); }
static void cb_exit(int status) { (void)status; cpm_exit(); for (;;) {} }
