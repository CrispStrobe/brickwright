/* fp.c -- 5-byte floating point core: add/sub/mul/div/compare/conversions */
#include "cbasic.h"
#include <string.h>

u32 fa_m, fb_m;
s16 fa_e, fb_e;
u8  fa_s, fb_s;

void f_zero(u8 *p) { p[0] = p[1] = p[2] = p[3] = p[4] = 0; }
#ifndef FP_ASM_COPY   /* hand-written in m6502/fp_6502.s */
void f_copy(u8 *d, const u8 *s) { memcpy(d, s, FSZ); }
#endif

void f_unpa(const u8 *p)
{
    fa_e = p[4];
    fa_s = p[3] & 0x80;
    fa_m = *(const u32 *)p | 0x80000000UL;
}

void f_unpb(const u8 *p)
{
    fb_e = p[4];
    fb_s = p[3] & 0x80;
    fb_m = *(const u32 *)p | 0x80000000UL;
}

void f_packa(u8 *p)
{
    if (fa_e <= 0 || !fa_m) { f_zero(p); return; }
    if (fa_e > 255) error(E_OVERFLOW);
    *(u32 *)p = fa_m & 0x7FFFFFFFUL;
    p[3] |= fa_s;
    p[4] = (u8)fa_e;
}

void f_norma(void)
{
    if (!fa_m) { fa_e = 0; return; }
    while (!((u8)(fa_m >> 24))) { fa_m <<= 8; fa_e -= 8; }
    while (!(fa_m & 0x80000000UL)) { fa_m <<= 1; fa_e--; }
}

#define MANT(p) (*(const u32 *)(p))

#ifndef FP_ASM   /* hand-written versions in fp_z80.s */
/* store mantissa m (bit 31 set), sign s (0/0x80), exponent e into p */
static void store(u8 *p, u32 m, u8 s, u8 e)
{
    *(u32 *)p = m;
    p[3] = (p[3] & 0x7F) | s;
    p[4] = e;
}

/* Hot path: mantissas are kept in local u32 variables so SDCC can hold them
   in registers (globals are shifted in memory through IY, ~4x slower). */
void f_add(u8 *a, const u8 *b)
{
    u32 ma, mb, t;
    u8 ea, eb, d, sa, sb, r;
    eb = b[4];
    if (!eb) return;
    ea = a[4];
    if (!ea) { f_copy(a, b); return; }
    ma = MANT(a) | 0x80000000UL; sa = a[3] & 0x80;
    mb = MANT(b) | 0x80000000UL; sb = b[3] & 0x80;
    if (ea < eb) {
        t = ma; ma = mb; mb = t;
        r = sa; sa = sb; sb = r;
        d = eb - ea; ea = eb;
    } else d = ea - eb;
    if (d > 32) { store(a, ma, sa, ea); return; }
    r = 0;
    if (d) {
        while (d > 8) { mb >>= 8; d -= 8; }
        while (--d) mb >>= 1;
        r = (u8)mb & 1;
        mb >>= 1;
    }
    if (sa == sb) {
        t = ma + mb;
        if (t < ma) {                     /* carry out of bit 31 */
            r = (u8)t & 1;
            t = (t >> 1) | 0x80000000UL;
            if (!++ea) error(E_OVERFLOW);
        }
        if (r && !++t) { t = 0x80000000UL; if (!++ea) error(E_OVERFLOW); }
    } else {
        if (ma >= mb) t = ma - mb;
        else { t = mb - ma; sa = sb; }
        if (!t) { f_zero(a); return; }
        while (!(u8)(t >> 24)) { if (ea <= 8) { f_zero(a); return; } t <<= 8; ea -= 8; }
        while (!(t & 0x80000000UL)) { if (ea == 1) { f_zero(a); return; } t <<= 1; ea--; }
    }
    store(a, t, sa, ea);
}

#endif
void f_neg(u8 *a) { if (a[4]) a[3] ^= 0x80; }

#ifndef FP_ASM   /* hand-written versions in fp_z80.s */
void f_sub(u8 *a, const u8 *b)
{
    u8 t[5];
    f_copy(t, b);
    f_neg(t);
    f_add(a, t);
}

/* kept out of line so SDCC emits its 16x16->32 helper, not __mullong */
static u32 mul16(u16 a, u16 b) { return (u32)a * b; }

/* result exponent from biased exponents e1+e2-128 (+adj), with range check */
static u8 mexp(u8 *a, s16 e)
{
    if (e > 255) error(E_OVERFLOW);
    if (e <= 0) { f_zero(a); return 0; }
    return (u8)e;
}

void f_mul(u8 *a, const u8 *b)
{
    u16 ah, al, bh, bl;
    u32 t, c, m;
    s16 e;
    u8 rb;
    if (!a[4]) return;
    if (!b[4]) { f_zero(a); return; }
    t = MANT(a) | 0x80000000UL; ah = (u16)(t >> 16); al = (u16)t;
    t = MANT(b) | 0x80000000UL; bh = (u16)(t >> 16); bl = (u16)t;
    t = (al && bl) ? mul16(al, bl) >> 16 : 0;
    if (bl) t += mul16(ah, bl);
    c = t >> 16; t &= 0xFFFF;
    if (al) t += mul16(al, bh);
    m = mul16(ah, bh) + c + (t >> 16);
    e = (s16)a[4] + b[4] - 128;
    if (!(m & 0x80000000UL)) {
        m = (m << 1) | ((u8)(t >> 15) & 1);
        e--;
        rb = (u8)(t >> 14) & 1;
    } else rb = (u8)(t >> 15) & 1;
    if (rb && !++m) { m = 0x80000000UL; e++; }
    rb = (a[3] ^ b[3]) & 0x80;
    if (!mexp(a, e)) return;
    store(a, m, rb, (u8)e);
}

void f_div(u8 *a, const u8 *b)
{
    u32 r, d, q;
    s16 e;
    u8 i, c, s;
    if (!b[4]) error(E_DIV0);
    if (!a[4]) return;
    r = MANT(a) | 0x80000000UL;
    d = MANT(b) | 0x80000000UL;
    e = (s16)a[4] - b[4] + 128;
    s = (a[3] ^ b[3]) & 0x80;
    q = 0; c = 0;
    if (r < d) { c = 1; r <<= 1; }        /* c = 33rd bit */
    else e++;
    for (i = 32; i; i--) {
        q <<= 1;
        if (c || r >= d) { r -= d; q |= 1; }
        c = (u8)(r >> 31);
        r <<= 1;
    }
    if ((c || r >= d) && !++q) { q = 0x80000000UL; e++; }
    if (!mexp(a, e)) return;
    store(a, q, s, (u8)e);
}

s8 f_cmp(const u8 *a, const u8 *b)
{
    u8 sa = a[3] & 0x80, sb = b[3] & 0x80;
    s8 res;
    u32 ma, mb;
    if (!a[4]) { if (!b[4]) return 0; return sb ? 1 : -1; }
    if (!b[4]) return sa ? -1 : 1;
    if (sa != sb) return sa ? -1 : 1;
    if (a[4] != b[4]) res = a[4] > b[4] ? 1 : -1;
    else {
        ma = *(const u32 *)a & 0x7FFFFFFFUL;
        mb = *(const u32 *)b & 0x7FFFFFFFUL;
        if (ma == mb) return 0;
        res = ma > mb ? 1 : -1;
    }
    return sa ? -res : res;
}

#endif
/* hot path: 16-bit work, locals only (no u32 globals) */
static void from_u16(u8 *p, u16 v, u8 neg)
{
    u8 e = 128 + 16;
    if (!v) { f_zero(p); return; }
    while (!(v & 0xFF00U)) { v <<= 8; e -= 8; }
    while (!(v & 0x8000U)) { v <<= 1; e--; }
    p[0] = 0; p[1] = 0;
    p[2] = (u8)v;
    p[3] = (u8)(((u8)(v >> 8) & 0x7F) | neg);
    p[4] = e;
}

void f_from_u32(u8 *p, u32 v, u8 neg)
{
    if (!(v >> 16)) { from_u16(p, (u16)v, neg ? 0x80 : 0); return; }
    fa_m = v; fa_e = 128 + 32; fa_s = neg ? 0x80 : 0;
    f_norma();
    f_packa(p);
}

void f_from_s16(u8 *p, s16 v)
{
    if (v < 0) from_u16(p, (u16)(-v), 0x80);
    else from_u16(p, (u16)v, 0);
}

s16 f_to_s16(const u8 *p)
{
    u8 n, e = p[4];
    u16 m;
    if (e < 128) return 0;
    if (e > 128 + 16) error(E_OVERFLOW);
    m = *(const u16 *)(p + 2) | 0x8000;   /* top 16 mantissa bits */
    n = (u8)(128 + 16 - e);               /* fraction bits within them: 0..16 */
    if (!n) {                             /* |x| >= 32768: only -32768 fits */
        if (m == 0x8000 && (p[3] & 0x80) && !(p[1] & 0x80)) return (s16)-32767 - 1;
        error(E_OVERFLOW);
    }
    n--;
    if (n >= 8) { m >>= 8; n -= 8; }
    while (n) { m >>= 1; n--; }
    m = (m >> 1) + (m & 1);               /* round half away from zero */
    if (m > 32767 + ((p[3] & 0x80) ? 1 : 0)) error(E_OVERFLOW);
    return (p[3] & 0x80) ? -(s16)m : (s16)m;
}

/* exact non-negative integer below 2^32 ? */
u8 f_isint(const u8 *p, u32 *out)
{
    u8 n;
    u32 m;
    if (!p[4]) { *out = 0; return 1; }
    if ((p[3] & 0x80) || p[4] <= 128 || p[4] > 128 + 32) return 0;
    f_unpa(p);
    n = (u8)(128 + 32 - fa_e);
    m = fa_m;
    while (n >= 8) { if ((u8)m) return 0; m >>= 8; n -= 8; }
    while (n) { if ((u8)m & 1) return 0; m >>= 1; n--; }
    *out = m;
    return 1;
}

void f_floor(u8 *p)
{
    u8 n, e = p[4];
    u32 m, mask;
    if (!e || e >= 128 + 32) return;
    if (e <= 128) {                         /* |x| < 1 */
        if (p[3] & 0x80) f_from_s16(p, -1); else f_zero(p);
        return;
    }
    /* NB: an earlier version built a mask from the constant 0xFFFFFFFF with
       a shift loop; SDCC 4.5 constant-folded the loop away (miscompile). */
    n = (u8)(128 + 32 - e);                 /* number of fraction bits 1..31 */
    m = MANT(p) | 0x80000000UL;
    mask = m;
    while (n >= 8) { mask >>= 8; n -= 8; }
    while (n) { mask >>= 1; n--; }          /* mask = integer part */
    n = (u8)(128 + 32 - e);
    while (n >= 8) { mask <<= 8; n -= 8; }
    while (n) { mask <<= 1; n--; }
    if (mask == m) return;                  /* already integral */
    *(u32 *)p = (mask & 0x7FFFFFFFUL) | (MANT(p) & 0x80000000UL);
    if (p[3] & 0x80) {                      /* negative: towards -inf */
        u8 one[5];
        f_from_s16(one, 1);
        f_sub(p, one);
    }
}
