/* hal_cpc.c -- compiler-neutral copy of hal/cpc/hal_cpc.c for the toolchain
   comparison (compact/toolchains). The same RAM-ring console that
   harness/cpc.mjs drives; hal_mark has a plain C body instead of SDCC's
   __asm__ (the harness only needs its address for a breakpoint).
   0xBE00..0xBEFF input ring, 0xBF00..0xBFFF output ring,
   0xBD00 in_head (harness), 0xBD01 in_tail (cpu),
   0xBD02 out_head (cpu), 0xBD03 out_tail (harness), 0xBD04 state */
#include "cbasic.h"

/* The rings are addressed as *(volatile u8 *)(base + i), not as
   ((volatile u8 *)base)[i] like hal/cpc/hal_cpc.c: z88dk 2.5's sccz80
   compares the address instead of the byte for CTL(0) == t and drops
   (u8)(h + 1) == CTL(3) as "always false" (see TOOLCHAINS.md). */
#define RIN(i)  (*(volatile u8 *)(0xBE00 + (i)))
#define ROUT(i) (*(volatile u8 *)(0xBF00 + (i)))
#define CTL(i)  (*(volatile u8 *)(0xBD00 + (i)))

void hal_putc(char c)
{
    u8 h = CTL(2);
    while ((u8)(h + 1) == CTL(3)) ;          /* full: wait for harness */
    ROUT(h) = (u8)c;
    CTL(2) = (u8)(h + 1);
}

int hal_getc(void)
{
    u8 t = CTL(1), c;
    while (CTL(0) == t) CTL(4) = 1;          /* empty: harness refills */
    CTL(4) = 0;
    c = RIN(t);
    CTL(1) = (u8)(t + 1);
    return c;
}

static volatile u8 marks;
void hal_mark(void)
{
    marks++;                                 /* breakpoint target */
}

int main(void) { basic_main(); for (;;) CTL(4) = 2; return 0; }
