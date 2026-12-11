/* hal_c64.c -- Commodore 64 HAL (cc65). Console through the KERNAL jump table:
   CHROUT for output, CHRIN for input (the KERNAL screen editor, so lines can
   be edited and re-entered from anywhere on the screen, as on the C64), PLOT
   for the cursor, RDTIM for TIME, GETIN for INKEY$; RUN/STOP from the
   keyboard matrix. Screen and graphics: gfx_c64.c, bitmap.s; SOUND:
   sound_c64.c.

   Character set: the lower/upper case set (CHR$(14) at start-up). ASCII
   'a'-'z' print as PETSCII $41-$5A, 'A'-'Z' as $C1-$DA, and input is mapped
   back, so programs see plain ASCII: keywords and names may be typed in
   either case (the tokenizer folds them), strings keep their case.

   Test capture: when the harness (compact/harness/c64.mjs) writes CAP_MAGIC
   to $033C, every character the core prints is also queued in a 128-byte
   ring in the cassette buffer ($0340-$03BF; $033D head, $033E tail). The ring
   is untouched otherwise, so the cassette buffer stays free for programs. */
#include "cbasic.h"

void k_chrout(u8 c);
u8   k_chrin(void);
u16  k_plot_get(void);
void k_plot_set(u16 rowcol);
u32  k_rdtim(void);
u8   k_stopkey(void);
u8   k_getin(void);
void snd_init(void);
void k_nmi_off(void);

#define CAP      ((volatile u8 *)0x033C)
#define CAP_RING ((volatile u8 *)0x0340)
#define CAP_MAGIC 0xC6

void hal_putc(char ch)
{
    u8 c = (u8)ch, h;
    if (CAP[0] == CAP_MAGIC) {
        h = CAP[1];
        while ((u8)((h + 1) & 127) == CAP[2]) ;    /* full: harness drains */
        CAP_RING[h] = c;
        CAP[1] = (u8)((h + 1) & 127);
    }
    if (c == '\r') return;
    if (c == '\n') c = 13;
    else if (c == '\f') c = 0x93;                   /* clear screen */
    else if (c >= 'a' && c <= 'z') c -= 0x20;       /* -> $41-$5A */
    else if (c >= 'A' && c <= 'Z') c += 0x80;       /* -> $C1-$DA */
    k_chrout(c);
}

/* Input comes line by line from the screen editor. INPUT echoes the line it
   read (the core prints it after the prompt), so for INPUT the cursor is put
   back where the typed text began and the echo overwrites it in place. */
static u8 inlen, incol, inactive;

/* 1 while the screen editor waits for a new line: the test harness types
   into the keyboard buffer only then, so INKEY$ never sees typed-ahead
   input lines (volatile: only the harness reads it, and llvm-mos's
   whole-program optimisation would drop a flag nobody reads) */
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

#ifdef HAL_HAS_GRAPHICS
extern u8 gfx_bitmap;                               /* gfx_c64.c: bitmap shown */
void gfx_text(void);
#define KEYCNT (*(volatile u8 *)0xC6)               /* keys in the KERNAL's buffer */

/* Input while the bitmap is shown. INPUT in a program switches to text at
   once. At Ready (the line above the cursor reads "Ready", so the program
   ended without an error message) the picture stays until a key is typed
   or RUN/STOP is pressed; then the text screen comes back with the key. */
static void bitmap_input(void)
{
    static const u8 ready[5] = { 0x52, 5, 1, 4, 25 };   /* screen codes */
    static volatile u8 *s;
    static u8 i;
    if (!running && (u8)(k_plot_get() >> 8)) {
        s = (volatile u8 *)0x0400 + ((k_plot_get() >> 8) - 1) * 40;
        for (i = 0; i < 5 && (s[i] & 0x7F) == ready[i]; i++) ;
        if (i == 5) {
            hal_waiting = 1;
            while (!KEYCNT && !k_stopkey()) ;
        }
    }
    gfx_text();
}
#endif

int hal_getc(void)
{
    u8 c;
    u16 rc;
    if (!inactive) {
#ifdef HAL_HAS_GRAPHICS
        if (gfx_bitmap) bitmap_input();
#endif
        rc = k_plot_get();
        incol = (u8)rc;
        inlen = 0; inactive = 1;
    }
    if (!inlen) hal_waiting = 1;
    do c = k_chrin(); while (c == 3);               /* RUN/STOP queued by a Break */
    hal_waiting = 0;
    if (c == 13) {
        inactive = 0;
        if (running) {
            rc = k_plot_get();                      /* line below the input */
            /* counted back from the cursor, so this also holds when the
               screen scrolled up after input on the bottom row */
            c = (u8)(rc >> 8) - 1 - (u8)((incol + inlen) / 40);
            k_plot_set(((u16)c << 8) | incol);
        }
        return '\n';
    }
    inlen++;
    return pet2asc(c);
}

#ifdef HAL_HAS_TIME
u32 hal_time(void) { return k_rdtim() * 5; }        /* jiffies -> 1/300 s */
#endif

#ifdef HAL_HAS_INKEY
int hal_inkey(void)                                 /* GETIN: never waits */
{
    u8 c = k_getin();
    return c ? pet2asc(c) : -1;
}
#endif

#ifdef HAL_HAS_BREAK
u8 hal_break(void)
{
    if (!k_stopkey()) return 0;
    while (k_stopkey()) ;                           /* wait for release */
    return 1;
}
#endif

#ifdef HAL_HAS_PEEKPOKE
u8 hal_peek(u16 a) { return *(volatile u8 *)a; }
void hal_poke(u16 a, u8 v) { *(volatile u8 *)a = v; }
#endif

int main(void)
{
    k_nmi_off();
#ifdef HAL_HAS_SOUND
    snd_init();                                     /* SOUND, ENV, ENT */
#endif
    k_chrout(14);                                   /* lower/upper case set */
    k_chrout(0x93);                                 /* clear screen */
    basic_main();
    return 0;
}
