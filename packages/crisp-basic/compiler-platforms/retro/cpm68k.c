/* SPDX-License-Identifier: BSD-3-Clause */
/* Supplied by the independent CP/M-68K C toolchain's BDOS binding. */
extern long bdos(short function, long parameter);
static void cb_init(void) {}
static void cb_putchar(unsigned char value) { (void)bdos(2, (long)value); }
static int cb_getchar(void) { return (int)(bdos(1, 0L) & 255); }
static void cb_exit(int status) { (void)status; (void)bdos(0, 0L); for (;;) {} }
