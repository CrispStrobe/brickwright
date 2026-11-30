/* SPDX-License-Identifier: BSD-3-Clause */
/* The BK-0010 monitor binding is linked by the direct PDP-11 C driver. */
extern void crispbasic_bk_putchar(unsigned char value);
extern int crispbasic_bk_getchar(void);
extern void crispbasic_bk_exit(int status);
static void cb_init(void) {}
static void cb_putchar(unsigned char value) { crispbasic_bk_putchar(value); }
static int cb_getchar(void) { return crispbasic_bk_getchar(); }
static void cb_exit(int status) { crispbasic_bk_exit(status); for (;;) {} }
