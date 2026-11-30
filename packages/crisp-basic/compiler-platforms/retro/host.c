/* SPDX-License-Identifier: BSD-3-Clause */
#include <stdio.h>
#include <stdlib.h>
static void cb_init(void) {}
static void cb_putchar(unsigned char value) { (void)putchar(value); }
static int cb_getchar(void) { return getchar(); }
static void cb_exit(int status) { exit(status); }
