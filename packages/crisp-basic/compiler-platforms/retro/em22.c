/* SPDX-License-Identifier: BSD-3-Clause */
/* ACK EM22 libsys calls on em_int: int, unsigned int and pointers are 16-bit. */
extern int write(int fd, const void *buffer, unsigned int length);
extern int read(int fd, void *buffer, unsigned int length);
extern void _exit(int status);
static unsigned char cb_em_byte;
static void cb_init(void) {}
static void cb_putchar(unsigned char value) {
    cb_em_byte = value;
    if (write(1, &cb_em_byte, 1) != 1) _exit(1);
}
static int cb_getchar(void) {
    return read(0, &cb_em_byte, 1) == 1 ? cb_em_byte : -1;
}
static void cb_exit(int status) { _exit(status); for (;;) {} }