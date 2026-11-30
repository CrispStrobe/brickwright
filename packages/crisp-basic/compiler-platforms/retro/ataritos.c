/* SPDX-License-Identifier: BSD-3-Clause */
/* Direct 68000 C bindings supplied by our GEMDOS startup. */
extern void crispbasic_tos_putchar(int value);
extern int crispbasic_tos_getchar(void);
extern void crispbasic_tos_exit(int status);
static void cb_init(void) {}
static void cb_putchar(unsigned char value) { crispbasic_tos_putchar((int)value); }
static int cb_getchar(void) { return crispbasic_tos_getchar(); }
static void cb_exit(int status) { crispbasic_tos_exit(status); for (;;) {} }
