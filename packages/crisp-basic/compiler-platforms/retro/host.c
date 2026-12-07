/* SPDX-License-Identifier: BSD-3-Clause */
#include <stdio.h>
#include <stdlib.h>
#ifdef _WIN32
#include <fcntl.h>
#include <io.h>
#endif
static void cb_init(void) {
#ifdef _WIN32
    /* BASIC already emits CRLF; preserve input Ctrl-Z and every output byte. */
    if (_setmode(_fileno(stdin), _O_BINARY) == -1 ||
        _setmode(_fileno(stdout), _O_BINARY) == -1 ||
        _setmode(_fileno(stderr), _O_BINARY) == -1)
        cb_fail("cannot select binary standard streams");
#endif
}
static void cb_putchar(unsigned char value) { (void)putchar(value); }
static int cb_getchar(void) { return getchar(); }
static void cb_exit(int status) { exit(status); }
