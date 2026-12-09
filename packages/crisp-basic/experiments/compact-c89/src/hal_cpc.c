/* hal_cpc.c -- Z80 HAL: byte rings in RAM shared with the Node harness.
   0xBE00..0xBEFF input ring, 0xBF00..0xBFFF output ring,
   0xBD00 in_head (harness), 0xBD01 in_tail (cpu),
   0xBD02 out_head (cpu), 0xBD03 out_tail (harness), 0xBD04 state */
#include "cbasic.h"
void basic_main(void);
#define RIN   ((volatile u8 *)0xBE00)
#define ROUT  ((volatile u8 *)0xBF00)
#define CTL   ((volatile u8 *)0xBD00)

void hal_putc(char c)
{
    u8 h = CTL[2];
    while ((u8)(h + 1) == CTL[3]) ;          /* full: wait for harness */
    ROUT[h] = (u8)c;
    CTL[2] = (u8)(h + 1);
}

int hal_getc(void)
{
    u8 t = CTL[1], c;
    while (CTL[0] == t) CTL[4] = 1;          /* empty: harness refills */
    CTL[4] = 0;
    c = RIN[t];
    CTL[1] = (u8)(t + 1);
    return c;
}

void hal_mark(void)
{
    __asm__("nop");                          /* breakpoint target */
}

void main(void) { basic_main(); for (;;) CTL[4] = 2; }
