/* kernal_c64.c -- the two KERNAL calls of toolchains/hal/hal_c64.c for SDCC's
   mos6502 port (non-reentrant default ABI: a single byte argument arrives in
   A, a byte result is returned in A). */
void k_chrout(unsigned char c) __naked
{
    (void)c;
    __asm
        jmp 0xffd2
    __endasm;
}
unsigned char k_chrin(void) __naked
{
    __asm
        jmp 0xffcf
    __endasm;
}
