/* hal_fwx.c -- the Locomotive extension hooks (HAL_HAS_LOCO, src/loco.c)
   of the firmware-hosted CPC build, on the documented firmware jumpblock
   entries (SOFT 968 interface: addresses and register conventions only).
   Each hook loads a register block and calls the entry through fw_call
   (fwx.s). ROM 3 (upper slot 2). A firmware that lacks an entry returns at
   once from it, and the hook then does nothing. */
#include "cbasic.h"

#ifdef HAL_HAS_LOCO

typedef struct { u8 a, f, c, b, e, d, l, h; u16 ix; } fwregs;
void fw_call(u16 entry, fwregs *r);

static fwregs R;   /* R.ix: IX for the call (0 = left alone by the hooks) */
#define SET_DE(v) (R.e = (u8)(v), R.d = (u8)((u16)(v) >> 8))
#define SET_HL(v) (R.l = (u8)(v), R.h = (u8)((u16)(v) >> 8))
#define GET_DE()  ((s16)(R.e | ((u16)R.d << 8)))
#define GET_HL()  ((s16)(R.l | ((u16)R.h << 8)))
#define CARRY     (R.f & 1)
#define ZERO      (R.f & 0x40)

/* the flags go in too: carry and zero clear, so an entry the firmware does
   not have (it returns at once) reports a failure where carry means success */
static void fw(u16 entry) { R.f = 0; fw_call(entry, &R); }
static void fwa(u16 entry, u8 a) { R.a = a; fw(entry); }

/* GRA MOVE / PLOT / LINE / TEST, ABSOLUTE (+3: RELATIVE): DE = x, HL = y */
static const u16 gra_entry[4] = { 0xBBC0, 0xBBEA, 0xBBF6, 0xBBF0 };
u8 hal_gra(u8 op, s16 x, s16 y)
{
    SET_DE(x); SET_HL(y);
    fw(gra_entry[op & 3] + (op & 4 ? 3 : 0));
    return R.a;
}
s16 hal_gpos(u8 w) { fw(0xBBC6); return w ? GET_HL() : GET_DE(); }   /* GRA ASK CURSOR */
void hal_origin(s16 x, s16 y) { SET_DE(x); SET_HL(y); fw(0xBBC9); }   /* GRA SET ORIGIN */
void hal_gwin(s16 l, s16 r, s16 t, s16 b)
{
    SET_DE(l); SET_HL(r); fw(0xBBCF);           /* GRA WIN WIDTH */
    SET_DE(t); SET_HL(b); fw(0xBBD2);           /* GRA WIN HEIGHT */
}
void hal_gpaper(u8 pen) { fwa(0xBBE4, pen); }   /* GRA SET PAPER */
void hal_ginkmode(u8 mode) { fwa(0xBC59, mode); }   /* SCR ACCESS */
void hal_clg(void) { fw(0xBBDB); }              /* GRA CLEAR WINDOW */
u8 hal_fill(u8 pen, u8 *buf, u16 n)             /* GRA FILL (664/6128) */
{
    SET_HL(buf); SET_DE(n);
    fwa(0xBD52, pen);
    return CARRY;
}
void hal_window(u8 l, u8 r, u8 t, u8 b)         /* TXT WIN ENABLE: physical, from 0 */
{
    R.h = (u8)(l - 1); R.d = (u8)(r - 1); R.l = (u8)(t - 1); R.e = (u8)(b - 1);
    fw(0xBB66);
}
void hal_stream(u8 s) { fwa(0xBBB4, s); }      /* TXT STR SELECT */
void hal_tag(u8 on) { fwa(0xBB63, on); }       /* TXT SET GRAPHIC */
void hal_frame(void) { fw(0xBD19); }            /* MC WAIT FLYBACK */
s16 hal_key(u8 n)                               /* KM TEST KEY: Z clear if down */
{
    R.c = 0;
    fwa(0xBB1E, n);
    return ZERO ? -1 : (s16)(R.c & 0xA0);
}
u8 hal_joy(u8 n) { fw(0xBB24); return n ? R.l : R.h; }   /* KM GET JOYSTICK */
void hal_ink2(u8 pen, u8 c1, u8 c2)             /* SCR SET INK / SCR SET BORDER */
{
    R.b = c1; R.c = c2;
    if (pen > 15) fw(0xBC38); else fwa(0xBC32, pen);
}
void hal_flash(u8 a, u8 b) { R.h = a; R.l = b; fw(0xBC3E); }   /* SCR SET FLASHING */

/* user-defined characters: one fixed 2 KiB matrix table for characters
   0..255; SYMBOL AFTER n hands the firmware the part from n on
   (TXT SET M TABLE), SYMBOL n,... sets one matrix (TXT SET MATRIX) */
static u8 symtab[2048];
u8 hal_symbol_after(u16 n)
{
    SET_DE(n);                                  /* D <> 0 (n = 256): no table */
    SET_HL(symtab + (n & 255) * 8);
    fw(0xBBAB);
    return 1;
}
u8 hal_symbol(u8 ch, const u8 *rows)
{
    SET_HL(rows);
    fwa(0xBBA8, ch);
    return CARRY;
}
u8 hal_sq(u8 ch) { fwa(0xBCAD, ch); return R.a; }   /* SOUND CHECK */
void hal_release(u8 chs) { fwa(0xBCB3, chs); }     /* SOUND RELEASE */
/* CALL: the Locomotive convention, A = argument count, IX -> the arguments
   (two bytes each, the last one first), DE = the last argument */
void hal_call(u16 addr, u8 n, u16 *args)
{
    R.ix = (u16)args;
    SET_DE(n ? args[0] : 0);
    R.b = R.c = R.h = R.l = 0;
    fwa(addr, n);
    R.ix = 0;
}
u8 hal_pos(u8 w) { fw(0xBB78); return w ? R.l : R.h; }   /* TXT GET CURSOR */

/* Compact's own RAM: the common code and data from &4000, the arena up to
   HIMEM (program, variables, strings, file buffers), and from the direct-
   mode line (DBUF, &AB80) the stack up to &B0FF (hal/cpc/crt0_fw.s). RAM
   below &4000 and between HIMEM and DBUF is the program's. */
u8 hal_owned(u16 a, u16 n)
{
    u16 e;
    if (!n) return 0;
    e = a + n - 1;
    if (e < a) e = 0xFFFF;
    return (e >= 0x4000 && a < (u16)str_top) || (e >= (u16)DBUF && a < 0xB100);
}
s16 hal_rdchar(void) { fw(0xBB60); return CARRY ? R.a : -1; }   /* TXT RD CHAR */

#ifdef HAL_HAS_FILES
/* files through the cassette manager's entries, which AMSDOS takes over
   for discs: CAS IN/OUT OPEN with a 2 KiB buffer (B = name length, HL =
   name, DE = buffer; carry = done, else Z = ESC). AMSDOS, and Open CPC
   firmware as it does, reports a missing file itself ("NAME    .EXT not
   found") and returns Z with A bit 7 set (A = &92: an error already
   reported): that is "File not found", not ESC. */
static u8 cas_open(u16 entry, const u8 *name, u8 len, u8 *buf)
{
    R.b = len; SET_HL(name); SET_DE(buf);
    fw(entry);
    return CARRY ? 0 : (ZERO && !(R.a & 0x80)) ? E_BREAK : E_NOTFOUND;
}
#define FT_KIND (R.a & 0x0E)            /* file type: 0 BASIC, 2 binary, 6 ASCII */
u8 hal_fopen(u8 out, const u8 *name, u8 len, u8 *buf)
{
    u8 e = cas_open(out ? 0xBC8C : 0xBC77, name, len, buf);
    if (e || out) return e && out ? E_NOFILE : e;
    if (FT_KIND != 6) { fw(0xBC7D); return E_FTYPE; }   /* not ASCII: CAS IN ABANDON */
    return 0;
}
int hal_fgetc(void)                             /* CAS IN CHAR; &1A ends ASCII files */
{
    fw(0xBC80);
    return CARRY && R.a != 0x1A ? R.a : -1;
}
u8 hal_feof(void) { fw(0xBC89); return !CARRY; }   /* CAS TEST EOF */
void hal_fputc(u8 c) { fwa(0xBC95, c); }        /* CAS OUT CHAR */
void hal_fclose(u8 out) { fw(out ? 0xBC8F : 0xBC7A); }   /* CAS OUT / IN CLOSE */
u8 hal_fload(const u8 *name, u8 len, u16 addr, u8 *buf)
{
    u8 e = cas_open(0xBC77, name, len, buf);
    if (e) return e;
    if (!FT_KIND || FT_KIND == 6) { fw(0xBC7D); return E_FTYPE; }   /* BASIC or ASCII */
    if (!addr) addr = (u16)GET_DE();            /* the address in the header */
    if (hal_owned(addr, (u16)(R.c | ((u16)R.b << 8)))) { fw(0xBC7D); return E_MEM; }   /* over Compact */
    SET_HL(addr);
    fw(0xBC83);                                 /* CAS IN DIRECT */
    e = CARRY ? 0 : E_EOF;
    fw(0xBC7A);
    return e;
}
u8 hal_fsave(const u8 *name, u8 len, u16 addr, u16 n, u16 entry, u8 *buf)
{
    if (cas_open(0xBC8C, name, len, buf)) return E_NOFILE;
    SET_HL(addr); SET_DE(n); R.c = (u8)entry; R.b = (u8)(entry >> 8);
    fwa(0xBC98, 2);                             /* CAS OUT DIRECT, binary */
    if (!CARRY) { fw(0xBC92); return E_NOFILE; }
    fw(0xBC8F);
    return 0;
}
u8 hal_fcat(u8 *buf) { SET_DE(buf); fw(0xBC9B); return 0; }   /* CAS CATALOG */
#endif

#endif
