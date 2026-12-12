/* gfx_c64.c -- screen and graphics hooks of the C64 HAL (HAL_HAS_GRAPHICS):
   CLS, MODE, INK, BORDER, PEN, PAPER, LOCATE, PLOT, DRAW, MOVE, on the
   documented VIC-II registers, colour RAM and the KERNAL's PLOT ($FFF0).

   Colours: INK and BORDER take the CPC's colour numbers 0-26 and show the
   nearest of the C64's 16 colours (cpc2c64 below). Pens 0-15 hold a C64
   colour each, initially the CPC's default inks: pen 0 blue, 1 yellow,
   2 cyan, 3 red, ...

   Text (MODE 0 and 1; both 40x25): PEN sets the KERNAL's text colour ($0286),
   PAPER the screen background ($D021, one colour for the whole screen: the
   VIC-II has no per-character background in standard text mode). INK pen,c
   recolours what was drawn in that pen: the background if it is the paper
   pen, and every colour-RAM cell (and bitmap cell) that holds the pen's old
   colour -- so pens that share a colour change together.

   Graphics (MODE 2, or the first PLOT / DRAW in text mode): standard hires
   bitmap, 320x200, in VIC bank 3. The CPC's 640x400 logical coordinates
   (origin bottom left) are halved (and clamped to +-8000, which only bends
   lines aimed far off the screen). Each 8x8 cell has one foreground and one
   background colour (the VIC-II's hires colour rule): a point in the cell's
   background colour clears pixels, any other pen sets them and makes that
   pen's colour the foreground of the whole cell.

     $D000-$D3E7  bitmap colour matrix (RAM under the I/O area: written with
                  I/O and the KERNAL banked out, $01 = $34, interrupts off)
     $E000-$FF3F  bitmap (RAM under the KERNAL ROM: writes reach it with the
                  ROM in; reads need it banked out)
   Neither is used by anything else, so the bitmap costs no program memory.
   The text screen stays at $0400 underneath; PRINT goes there while the
   bitmap is shown, and the screen returns to text whenever input is read
   (at Ready, at INPUT). CLS clears the text screen and, while it is shown,
   the bitmap. */
#include <string.h>
#include "cbasic.h"

void k_chrout(u8 c);
void k_plot_set(u16 rowcol);

#define VICCR1  (*(volatile u8 *)0xD011)
#define VICMEM  (*(volatile u8 *)0xD018)
#define BORDER  (*(volatile u8 *)0xD020)
#define BGCOL   (*(volatile u8 *)0xD021)
#define CIA2PA  (*(volatile u8 *)0xDD00)
#define COLRAM  ((volatile u8 *)0xD800)
#define TXTCOL  (*(volatile u8 *)0x0286)
#define CPUPORT (*(volatile u8 *)0x0001)
#define BMCOL   ((u8 *)0xD000)
#define BM      ((u8 *)0xE000)

/* CPC colour 0-26 (9*green + 3*red + blue, each 0/1/2) -> C64 colour */
static const u8 cpc2c64[27] = {
    0, 6, 14, 2, 4, 4, 2, 4, 4, 5, 3, 14, 8, 12, 14,
    8, 10, 10, 13, 13, 3, 7, 13, 3, 7, 7, 1
};
/* pens: the CPC's default inks 1,24,20,6,26,0,2,8,10,12,14,16,18,22,1,16 */
static u8 ink[16] = { 6, 7, 3, 2, 1, 0, 14, 4, 4, 8, 14, 10, 13, 13, 6, 10 };
static u8 txtpen = 1, paperpen = 0, gpen = 1;
static s16 gx, gy;                                  /* graphics position, logical */
static u8 vic18;                                    /* $D018 of the text screen */
u8 gfx_bitmap;

#define ALLRAM()  { __asm__("sei"); CPUPORT = 0x34; }
#define ROMSIO()  { CPUPORT = 0x36; __asm__("cli"); }

static void bm_clear(void)
{
    u8 c = (u8)(ink[gpen] << 4) | ink[paperpen];
    memset(BM, 0, 8000);
    ALLRAM();
    memset(BMCOL, c, 1000);
    ROMSIO();
}

static void bm_show(void)
{
    if (gfx_bitmap) return;
    vic18 = VICMEM;
    CIA2PA &= 0xFC;                                 /* VIC bank 3: $C000-$FFFF */
    VICMEM = 0x48;                                  /* matrix $D000, bitmap $E000 */
    VICCR1 |= 0x20;                                 /* bitmap mode */
    gfx_bitmap = 1;
}

/* back to the text screen at $0400 (bank 0) */
void gfx_text(void)
{
    VICCR1 &= 0xDF;
    VICMEM = vic18;
    CIA2PA |= 3;
    gfx_bitmap = 0;
}

void hal_cls(void)
{
    k_chrout(0x93);
    if (gfx_bitmap) bm_clear();
}

void hal_mode(u8 mode)
{
    k_chrout(0x93);
    gx = gy = 0;
    if (mode == 2) { bm_clear(); bm_show(); }
    else if (gfx_bitmap) gfx_text();
}

void hal_ink(u8 pen, u8 colour)
{
    static u8 *p, o, n, b;
    o = ink[pen];
    n = cpc2c64[colour];
    ink[pen] = n;
    if (pen == paperpen) BGCOL = n;
    if (pen == txtpen) TXTCOL = n;
    if (o == n) return;
    /* (pointer loops: cc65 2.19 -Oirs drops the low byte of an indexed
       base address in the equivalent COLRAM[i] loop) */
    for (p = (u8 *)COLRAM; p != (u8 *)COLRAM + 1000; p++)
        if ((*p & 15) == o) *p = n;
    ALLRAM();
    for (p = BMCOL; p != BMCOL + 1000; p++) {
        b = *p;
        if ((b >> 4) == o) b = (b & 15) | (u8)(n << 4);
        if ((b & 15) == o) b = (b & 0xF0) | n;
        *p = b;
    }
    ROMSIO();
}

void hal_border(u8 colour) { BORDER = cpc2c64[colour]; }
void hal_pen(u8 pen) { txtpen = pen; TXTCOL = ink[pen]; }
void hal_paper(u8 pen) { paperpen = pen; BGCOL = ink[pen]; }

void hal_locate(u8 x, u8 y)
{
    if (x > 40) x = 40;
    if (y > 25) y = 25;
    k_plot_set(((u16)(y - 1) << 8) | (u8)(x - 1));
}

void hal_gpen(u8 pen) { gpen = pen; }
void hal_move(s16 x, s16 y) { gx = x; gy = y; }

/* bitmap.s: points and lines in C64 pixels, (0,0) top left */
extern s16 bm_x0, bm_y0, bm_x1, bm_y1;
#pragma zpsym ("bm_x0")
#pragma zpsym ("bm_y0")
extern u8 bm_fg;
void bm_pset(void);
void bm_line(void);

/* logical (640x400, origin bottom left) -> pixel, kept within +-4000 so
   that the line's error terms fit 16 bits */
static s16 clamp(s16 v) { return v < -4000 ? -4000 : v > 4000 ? 4000 : v; }
static s16 px(s16 x) { return clamp(x >> 1); }
static s16 py(s16 y) { return clamp(199 - (y >> 1)); }

static void gstart(s16 x, s16 y)
{
    if (!gfx_bitmap) { bm_clear(); bm_show(); }      /* graphics from text mode */
    bm_fg = ink[gpen];
    bm_x0 = px(gx); bm_y0 = py(gy);
    gx = x; gy = y;
}

void hal_plot(s16 x, s16 y)
{
    gstart(x, y);
    bm_x0 = px(x); bm_y0 = py(y);
    bm_pset();
}

void hal_draw(s16 x, s16 y)
{
    gstart(x, y);
    bm_x1 = px(x); bm_y1 = py(y);
    bm_line();
}
