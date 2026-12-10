/* hal_c64.c -- the console-only C64 HAL of the toolchain comparison
   (compact/toolchains): what every compiler builds on the same machine as
   harness/c64.mjs drives it. It is hal/c64/hal_c64.c without the optional
   features (no HAL_HAS_*: TIME reads 0, no graphics/sound/INKEY$/break) and
   without the cursor handling of INPUT's echo, so that its only assembly
   is two KERNAL calls, which each toolchain supplies in its own syntax and
   calling convention:
     void k_chrout(u8 c)   JSR $FFD2 (CHROUT) with c in A
     u8   k_chrin(void)    JSR $FFCF (CHRIN), the character read in A
   Output goes to the KERNAL screen editor and, when the harness has
   written CAP_MAGIC to $033C, into its 128-byte capture ring ($0340-$03BF;
   $033D head, $033E tail). hal_waiting is 1 while the screen editor waits
   for a new line: the harness types into the keyboard buffer only then.
   hal_mark is a plain C function: the harness sets a breakpoint on it. */
#include "cbasic.h"

void k_chrout(u8 c);
u8   k_chrin(void);

#define CAP(i)      (*(volatile u8 *)(0x033C + (i)))
#define CAP_RING(i) (*(volatile u8 *)(0x0340 + (i)))
#define CAP_MAGIC 0xC6

void hal_putc(char ch)
{
    u8 c = (u8)ch, h;
    if (CAP(0) == CAP_MAGIC) {
        h = CAP(1);
        while ((u8)((h + 1) & 127) == CAP(2)) ;    /* full: harness drains */
        CAP_RING(h) = c;
        CAP(1) = (u8)((h + 1) & 127);
    }
    if (c == '\r') return;
    if (c == '\n') c = 13;
    else if (c == '\f') c = 0x93;                   /* clear screen */
    else if (c >= 'a' && c <= 'z') c -= 0x20;       /* -> $41-$5A */
    else if (c >= 'A' && c <= 'Z') c += 0x80;       /* -> $C1-$DA */
    k_chrout(c);
}

static u8 inlen;
volatile u8 hal_waiting;

/* PETSCII from the keyboard (lower/upper case set) to ASCII */
static u8 pet2asc(u8 c)
{
    if (c >= 0x41 && c <= 0x5A) return c + 0x20;    /* unshifted -> a-z */
    if (c >= 0xC1 && c <= 0xDA) return c - 0x80;    /* shifted -> A-Z */
    if (c == 0xC0 || (c >= 0xDB && c <= 0xDF)) return c - 0x60;   /* ` { | } ~ */
    if (c >= 0x61 && c <= 0x7A) return c - 0x20;
    if (c == 0xA0) return ' ';                      /* shifted space */
    return c;
}

int hal_getc(void)
{
    u8 c;
    if (!inlen) hal_waiting = 1;
    do c = k_chrin(); while (c == 3);
    hal_waiting = 0;
    if (c == 13) { inlen = 0; return '\n'; }
    inlen++;
    return pet2asc(c);
}

/* not inlined by whole-program optimisers (llvm-mos -flto): the harness
   needs the function's address */
#if defined(__GNUC__) || defined(__clang__)
__attribute__((noinline))
#endif
void hal_mark(void);
static volatile u8 marks;
void hal_mark(void)
{
    marks++;                                        /* breakpoint target */
}

int main(void)
{
    k_chrout(14);                                   /* lower/upper case set */
    k_chrout(0x93);                                 /* clear screen */
    basic_main();
    return 0;
}
