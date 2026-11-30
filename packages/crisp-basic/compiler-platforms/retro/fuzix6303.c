/* SPDX-License-Identifier: BSD-3-Clause */
/* Direct FUZIX read/write/_exit bindings; no stdio translation or buffering. */
extern int cb_oswrite(int fd, const void *buffer, unsigned int length);
extern int cb_osread(int fd, void *buffer, unsigned int length);
extern void cb_osexit(int status);
static unsigned char cb_fuzix_byte;
static void cb_init(void) {}
static void cb_putchar(unsigned char value) {
    cb_fuzix_byte = value;
    if (cb_oswrite(1, &cb_fuzix_byte, 1) != 1)
        cb_osexit(1);
}
static int cb_getchar(void) {
    return cb_osread(0, &cb_fuzix_byte, 1) == 1 ? cb_fuzix_byte : -1;
}
static void cb_exit(int status) { cb_osexit(status); for (;;) {} }
