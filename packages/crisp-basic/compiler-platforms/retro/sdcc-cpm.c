/* SPDX-License-Identifier: BSD-3-Clause */
#ifndef __SDCC_z80
#error "The CP/M Z80 byte adapter requires SDCC's Z80 target"
#endif
/* Specify the stack ABI explicitly, independently of the compiler default. */
static void cb_putchar(unsigned char value) __naked __sdcccall(0) {
    value;
    __asm
        ld hl, #2
        add hl, sp
        ld e, (hl)
        ld c, #2
        call 5
        ret
    __endasm;
}
static int cb_getchar(void) __naked __sdcccall(0) {
    __asm
        ld c, #1
        call 5
        ld l, a
        ld h, #0
        ret
    __endasm;
}
static void cb_exit(int status) __naked __sdcccall(0) {
    status;
    __asm
        jp 0
    __endasm;
}
static void cb_init(void) {}
