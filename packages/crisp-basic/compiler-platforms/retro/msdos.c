/* SPDX-License-Identifier: BSD-3-Clause */
/* ACK raw DOS handle I/O avoids a second CRLF translation in stdio. */
#include <stdlib.h>
extern int _sys_rawwrite(int fd, const char *buffer, unsigned int length);
extern int _sys_rawread(int fd, char *buffer, unsigned int length);
static void cb_init(void) {}
static void cb_putchar(unsigned char value) {
    char byte = (char)value;
    if (_sys_rawwrite(1, &byte, 1) != 1) exit(1);
}
static int cb_getchar(void) {
    unsigned char byte;
    return _sys_rawread(0, (char *)&byte, 1) == 1 ? byte : -1;
}
static void cb_exit(int status) { exit(status); }
