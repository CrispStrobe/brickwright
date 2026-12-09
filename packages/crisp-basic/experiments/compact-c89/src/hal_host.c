/* hal_host.c -- host (gcc/clang) HAL for development and cross-checking */
#include <stdio.h>
#include "cbasic.h"
void basic_main(void);
void hal_putc(char c) { if (c != '\r') putchar(c); }
int hal_getc(void) { int c = getchar(); return c == EOF ? -1 : c; }
void hal_mark(void) { }
int main(void) { basic_main(); return 0; }
