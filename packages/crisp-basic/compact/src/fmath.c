/* fmath.c -- SQR, SIN, COS, EXP, LOG, ^ on the 5-byte float */
#include "cbasic.h"
#include "fconsts.h"

/* y = c[0]; y = y*x + c[i] ... ; result in y */
static void horner(u8 *y, const u8 *x, const u8 (*c)[5], u8 n)
{
    u8 i;
    f_copy(y, c[0]);
    for (i = 1; i < n; i++) { f_mul(y, x); f_add(y, c[i]); }
}

void f_sqr(u8 *p)
{
    u8 x[5], y[5], q[5], i;
    if (!p[4]) return;
    if (p[3] & 0x80) error(E_ARG);
    f_copy(x, p);
    f_copy(y, p);
    /* initial guess: halve the binary exponent */
    y[4] = (u8)(((s16)p[4] - 128) / 2 + 128);
    for (i = 0; i < 5; i++) {
        f_copy(q, x);
        f_div(q, y);
        f_add(y, q);
        y[4]--;                       /* /2 */
    }
    f_copy(p, y);
}

/* reduce p by n*(pi/2): returns quadrant, p = remainder in [-pi/4, pi/4] */
static u8 reduce(u8 *p, const u8 *inv, const u8 *hi, const u8 *lo, s16 *nout)
{
    u8 n[5], t[5];
    s16 k;
    f_copy(n, p);
    f_mul(n, inv);
    k = f_to_s16(n);                  /* rounds to nearest */
    f_from_s16(n, k);
    f_copy(t, n); f_mul(t, hi); f_sub(p, t);
    f_copy(t, n); f_mul(t, lo); f_sub(p, t);
    *nout = k;
    return (u8)k & 3;
}

static void sincos(u8 *p, u8 addq)
{
    u8 r2[5], y[5];
    s16 k;
    u8 q;
    if (p[4] > 128 + 15) error(E_RANGE);
    q = (u8)(reduce(p, c_2opi[0], c_pio2hi[0], c_pio2lo[0], &k) + addq) & 3;
    f_copy(r2, p); f_mul(r2, p);
    if (q & 1) {                      /* cos(r) */
        horner(y, r2, c_cos, 6);
        f_mul(y, r2);
        f_add(y, c_one[0]);
    } else {                          /* sin(r) */
        horner(y, r2, c_sin, 5);
        f_mul(y, r2);
        f_mul(y, p);
        f_add(y, p);
    }
    if (q & 2) f_neg(y);
    f_copy(p, y);
}

void f_sin(u8 *p) { sincos(p, 0); }
void f_cos(u8 *p) { sincos(p, 1); }

void f_exp(u8 *p)
{
    u8 y[5];
    s16 k;
    if (p[4] > 128 + 8) {             /* |x| >= 128 */
        if (p[3] & 0x80) { f_zero(p); return; }
        error(E_OVERFLOW);
    }
    reduce(p, c_1oln2[0], c_ln2hi[0], c_ln2lo[0], &k);
    horner(y, p, c_exp, 9);           /* 1/10!..1/2! */
    f_mul(y, p);
    f_add(y, c_one[0]);
    f_mul(y, p);
    f_add(y, c_one[0]);
    k += y[4];
    if (k > 255) error(E_OVERFLOW);
    if (k <= 0) { f_zero(p); return; }
    y[4] = (u8)k;
    f_copy(p, y);
}

void f_log(u8 *p)
{
    u8 z[5], z2[5], t[5], y[5];
    s16 e;
    if (!p[4] || (p[3] & 0x80)) error(E_ARG);
    e = (s16)p[4] - 128;
    p[4] = 128;                       /* mantissa in [0.5,1) */
    if (f_cmp(p, c_sqrt2h[0]) < 0) { p[4]++; e--; }
    /* z = (m-1)/(m+1) */
    f_copy(z, p); f_sub(z, c_one[0]);
    f_copy(t, p); f_add(t, c_one[0]);
    f_div(z, t);
    f_copy(z2, z); f_mul(z2, z);
    horner(y, z2, c_log, 6);          /* 2/13 .. 2/3 */
    f_mul(y, z2);
    f_add(y, c_one[0]);
    f_add(y, c_one[0]);               /* + 2 */
    f_mul(y, z);
    f_from_s16(t, e);
    f_mul(t, c_ln2[0]);
    f_add(y, t);
    f_copy(p, y);
}

void f_pow(u8 *a, const u8 *b)
{
    u8 r[5], x[5], t[5];
    s16 n;
    u8 neg;
    f_copy(t, b);
    f_floor(t);
    if (!f_cmp(t, b) && b[4] <= 128 + 15) {   /* integer exponent */
        n = f_to_s16(b);
        neg = n < 0;
        if (neg) n = -n;
        f_copy(x, a);
        f_copy(r, c_one[0]);
        while (n) {
            if (n & 1) f_mul(r, x);
            n >>= 1;
            if (n) f_mul(x, x);
        }
        if (neg) { f_copy(x, c_one[0]); f_div(x, r); f_copy(r, x); }
        f_copy(a, r);
        return;
    }
    if (!a[4]) return;
    f_log(a);
    f_mul(a, b);
    f_exp(a);
}

#ifdef CB_LOCO
/* Locomotive extras, hot because ROM 1 has the room and the constants.
   ATN: |x| > 1 -> pi/2 - atn(1/x); two halvings atn(x) = 2 atn(x / (1 +
   sqr(1 + x^2))) bring |x| below tan(pi/16); then the odd series to x^13 */
void f_atn(u8 *p)
{
    u8 x[5], t[5], s[5], k[5], d[5], neg = p[3] & 0x80, inv = 0, i;
    f_copy(x, p);
    x[3] &= 0x7F;
    if (f_cmp(x, c_one[0]) > 0) { f_copy(t, c_one[0]); f_div(t, x); f_copy(x, t); inv = 1; }
    for (i = 0; i < 2; i++) {
        f_copy(t, x); f_mul(t, x); f_add(t, c_one[0]); f_sqr(t); f_add(t, c_one[0]);
        f_div(x, t);
    }
    f_copy(s, x);                               /* x^2 in t, the power in k */
    f_copy(t, x); f_mul(t, x);
    f_copy(k, x);
    for (i = 3; i <= 13; i += 2) {
        f_mul(k, t);
        f_neg(k);
        f_copy(x, k); f_from_s16(d, i); f_div(x, d);
        f_add(s, x);
    }
    if (s[4]) s[4] += 2;                        /* * 4 */
    if (inv) { f_copy(t, c_pio2hi[0]); f_sub(t, s); f_add(t, c_pio2lo[0]); f_copy(s, t); }
    if (neg) f_neg(s);
    f_copy(p, s);
}

/* FIX (truncate), and ROUND(x,n)/CINT: n decimals, halves away from zero */
void f_fixround(u8 *p, s16 n, u8 round)
{
    u8 neg = p[3] & 0x80;
    p[3] &= 0x7F;
    if (round) { f_scale10(p, n); f_add(p, c_half[0]); }
    f_floor(p);
    if (round) f_scale10(p, -n);
    if (neg) f_neg(p);
}
#endif
