/* fpio.c -- float <-> decimal string */
#include "cbasic.h"
#include "fconsts.h"

/* p *= 10^n */
void f_scale10(u8 *p, s16 n)
{
    u8 k = 0, neg = 0;
    if (n < 0) { neg = 1; n = -n; }
    if (n > 63) { if (neg) { f_zero(p); return; } error(E_OVERFLOW); }
    while (n) {
        if (n & 1) {
            if (neg) f_div(p, c_pow10[k]); else f_mul(p, c_pow10[k]);
        }
        n >>= 1; k++;
    }
}

static u8 isdig(char c) { return (u8)(c - '0') < 10; }

/* parse unsigned decimal number; returns pointer after it */
const char *f_parse(const char *s, u8 *out)
{
    u32 m = 0;
    s16 dexp = 0, e = 0;
    u8 d, seen = 0, eneg = 0;
    while (*s == ' ') s++;
    for (;;) {
        if (isdig(*s)) {
            d = (u8)(*s - '0');
            if (m < 429496729UL) { m = (m << 3) + (m << 1) + d; if (seen) dexp--; }
            else if (!seen) dexp++;
        } else if (*s == '.' && !seen) seen = 1;
        else break;
        s++;
    }
    if ((*s == 'E' || *s == 'e') && (isdig(s[1]) || ((s[1] == '-' || s[1] == '+') && isdig(s[2])))) {
        s++;
        if (*s == '-') { eneg = 1; s++; } else if (*s == '+') s++;
        while (isdig(*s)) { if (e < 1000) e = e * 10 + (*s - '0'); s++; }
        dexp += eneg ? -e : e;
    }
    f_from_u32(out, m, 0);
    if (m && dexp) f_scale10(out, dexp);
    return s;
}

static char *put_u32(char *o, u32 v)
{
    char tmp[10];
    u8 n = 0;
    do { tmp[n++] = (char)('0' + (u8)(v % 10)); v /= 10; } while (v);
    while (n) *o++ = tmp[--n];
    return o;
}

/* number -> string, 9 significant digits, no leading blank */
u8 f_tostr(const u8 *p, char *out)
{
    char *o = out;
    char dig[10];
    u8 t[5], nd, i;
    s16 d, e2;
    u32 v;
    if (!p[4]) { out[0] = '0'; out[1] = 0; return 1; }
    f_copy(t, p);
    if (t[3] & 0x80) { *o++ = '-'; t[3] &= 0x7F; }
    if (f_isint(t, &v) && v < 1000000000UL) {   /* fast exact path */
        o = put_u32(o, v);
        *o = 0;
        return (u8)(o - out);
    }
    e2 = (s16)t[4] - 129;                 /* value in [2^e2, 2^(e2+1)) */
    d = (s16)(((s32)e2 * 77) >> 8);        /* ~floor(e2*log10(2)) */
    f_scale10(t, 8 - d);
    for (;;) {
        f_unpa(t);
        if (fa_e > 128 + 32) { f_scale10(t, -1); d++; continue; }
        if (fa_e < 128 + 27) { f_scale10(t, 1); d--; continue; }
        i = (u8)(128 + 32 - fa_e);
        v = fa_m;
        if (i) { v >>= (i - 1); v = (v >> 1) + (v & 1); }
        if (v < 100000000UL) { f_scale10(t, 1); d--; continue; }
        if (v >= 1000000000UL) { v = v / 10 + (v % 10 >= 5); d++; }
        break;
    }
    /* v has 9 digits, value = v * 10^(d-8) */
    for (i = 9; i;) { dig[--i] = (char)('0' + (u8)(v % 10)); v /= 10; }
    nd = 9;
    while (nd > 1 && dig[nd - 1] == '0') nd--;
    if (d >= 0 && d < 9) {
        for (i = 0; i < nd || i <= (u8)d; i++) {
            if (i == (u8)d + 1) *o++ = '.';
            *o++ = i < nd ? dig[i] : '0';
        }
    } else if (d < 0 && d >= -4) {
        *o++ = '0'; *o++ = '.';
        for (i = 1; i < (u8)(-d); i++) *o++ = '0';
        for (i = 0; i < nd; i++) *o++ = dig[i];
    } else {
        *o++ = dig[0];
        if (nd > 1) { *o++ = '.'; for (i = 1; i < nd; i++) *o++ = dig[i]; }
        *o++ = 'E';
        if (d < 0) { *o++ = '-'; d = -d; } else *o++ = '+';
        *o++ = (char)('0' + d / 10);
        *o++ = (char)('0' + d % 10);
    }
    *o = 0;
    return (u8)(o - out);
}
