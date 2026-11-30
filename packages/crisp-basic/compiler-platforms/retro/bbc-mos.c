/* SPDX-License-Identifier: BSD-3-Clause */
/* BBC MOS byte calls also apply to the Tube MOS interface. */
#ifndef __CC65__
#error "The BBC MOS adapter requires cc65"
#endif
#include <stdlib.h>
static unsigned char cb_mos_byte;
static void cb_init(void) {}
static void cb_putchar(unsigned char value) {
    cb_mos_byte = value;
    __asm__("lda %v", cb_mos_byte);
    __asm__("jsr $ffee");
}
static int cb_getchar(void) {
    __asm__("jsr $ffe0");
    __asm__("sta %v", cb_mos_byte);
    return (int)cb_mos_byte;
}
static void cb_exit(int status) { exit(status); }
