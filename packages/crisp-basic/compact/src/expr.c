/* expr.c -- expression evaluator (precedence climbing over a value stack) */
#include "cbasic.h"
#include <string.h>
#ifdef CB_LOCO
const u8 c_pi180[5] = { 0x13, 0x35, 0xFA, 0x0E, 0x7B };   /* pi / 180 */
#endif

val vstk[VSTK];
u8 vsp;

void expect(u8 c) { if (*tp != c) error(E_SYNTAX); tp++; }

/* hot path: table lookup instead of a switch */
static const u8 prec_ascii[] = {   /* '*' .. '^' */
    6, 5, 0, 5, 0, 6,                                  /* * + , - . / */
    0,0,0,0,0,0,0,0,0,0, 0, 0,                         /* 0-9 : ; */
    4, 4, 4,                                           /* < = > */
#ifdef CB_LOCO
    0,0, 0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0, 0,6,0, /* ? @ A-Z [ \ ] */
#else
    0,0, 0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0, 0,0,0, /* ? @ A-Z [ \ ] */
#endif
    8                                                  /* ^ */
};
static u8 prec(u8 t)
{
    if (t >= '*' && t <= '^') return prec_ascii[t - '*'];
    if (t == K_OR) return 1;
    if (t == K_AND) return 2;
    if (t == K_MOD) return 6;
    if (t >= K_LE && t <= K_NE) return 4;
    return 0;
}

static val *push(u8 t)
{
    if (vsp >= VSTK) error(E_COMPLEX);
    vstk[vsp].t = t;
    return &vstk[vsp++];
}

static const u8 f_true[5] = { 0, 0, 0, 0x80, 0x81 };   /* -1 */

static void set_bool(u8 *f, u8 b) { if (b) f_copy(f, f_true); else f_zero(f); }

#ifdef CB_LOCO
/* Arrays of up to 3 dimensions: u16 element count, the elements, then the
   dimension count and each extent (u8 each: a dimension of up to 255 when
   there are several; one dimension is bounded by the element count).
   Element (i, j, k) is number (i * n1 + j) * n2 + k. */
u8 *arr_elem(u8 idx, u8 isstr)
{
    u8 *a, *d, esz = isstr ? 3 : 5, nd = 0, k;
    s16 ix[3];
    u16 n, i;
    expect('(');
    for (;;) {
        if (nd == 3) error(E_SYNTAX);
        ix[nd++] = eval_int();
        if (*tp != ',') break;
        tp++;
    }
    if (*tp != ')' && *tp != ']') error(E_SYNTAX);
    tp++;
    a = ARRP(idx);
    if (!a) {                                   /* auto DIM (10[,10..]) */
        n = 11;
        for (k = 1; k < nd; k++) n *= 11;
        if ((u16)(str_bot - arr_top) < n * esz + 6) error(E_MEM);
        a = arr_top;
        memset(a + 2, 0, n * esz);
        *(u16 *)a = n;
        d = a + 2 + n * esz;
        d[0] = nd; d[1] = d[2] = d[3] = 11;
        arr_top = d + 4;
        SETP(vars[idx], a);
    }
    d = a + 2 + *(u16 *)a * esz;
    if (d[0] != nd) error(E_RANGE);
    i = 0;
    for (k = 0; k < nd; k++) {
        if (ix[k] < 0 || (u16)ix[k] >= (nd == 1 ? *(u16 *)a : d[k + 1])) error(E_RANGE);
        i = i * d[k + 1] + (u16)ix[k];
    }
    return a + 2 + i * esz;
}
#else
/* element address of array idx; tp at '(' */
u8 *arr_elem(u8 idx, u8 isstr)
{
    u8 *a, esz = isstr ? 3 : 5;
    s16 i;
    u16 n;
    expect('(');
    i = eval_int();
    expect(')');
    a = ARRP(idx);
    if (!a) {                                   /* auto DIM (10) */
        n = 11;
        if ((u16)(str_bot - arr_top) < n * esz + 2) error(E_MEM);
        a = arr_top;
        memset(a + 2, 0, n * esz);
        *(u16 *)a = n;
        arr_top += n * esz + 2;
        SETP(vars[idx], a);
    }
    if (i < 0 || (u16)i >= *(u16 *)a) error(E_RANGE);
    return a + 2 + (u16)i * esz;
}
#endif

static void primary(void)
{
    u8 t = *tp++, *p;
    val *v;
    switch (t) {
    case T_NUM:
        v = push(0); f_copy(v->b, tp); tp += 5; return;
#ifdef CB_LOCO
    case T_BYTE:
        v = push(0); f_from_s16(v->b, *tp++); return;
#endif
    case T_NVAR:
        v = push(0); f_copy(v->b, vars[*tp++]); return;
    case T_SVAR:
        v = push(1); memcpy(v->b, vars[*tp++], 3); return;
    case T_NARR: case T_SARR:
        p = arr_elem(*tp++, t == T_SARR);
        v = push(t == T_SARR);
        memcpy(v->b, p, t == T_SARR ? 3 : 5);
        return;
    case '"':
        p = tp;
        while (*tp && *tp != '"') tp++;
        str_push(p, (u8)(tp - p));
        if (*tp) tp++;
        return;
    case '(':
        eval(); expect(')'); return;
#ifdef CB_LOCO
    case K_EXT:
        loco_fn(); return;
    case '@': {                                 /* @var: the address of its value */
        u8 k;
        p = lvalue(&k);
        v = push(0);
        f_from_u32(v->b, (u16)(unsigned long)p, 0);
        return;
    }
#endif
    }
    if (t >= K_LEN && t <= K_ASC) { fn_string(t); return; }
    if (t == K_TIME || t == K_INKEY) { fn_machine(t); return; }
#ifdef HAL_HAS_PEEKPOKE
    if (t == K_PEEK) {
        u16 a;
        expect('(');
        a = eval_u16();
        expect(')');
        v = push(0);
        f_from_s16(v->b, hal_peek(a));
        return;
    }
#endif
    if (t >= K_SIN && t <= K_LOG) {
        expect('(');
        eval();
        expect(')');
        v = TOP;
        if (v->t) error(E_TYPE);
        p = v->b;
#ifdef CB_LOCO
        if (deg_mode && t <= K_COS) f_mul(p, c_pi180);
#endif
        switch (t) {
        case K_SIN: f_sin(p); break;
        case K_COS: f_cos(p); break;
        case K_SQR: f_sqr(p); break;
        case K_INT: f_floor(p); break;
        case K_ABS: p[3] &= 0x7F; break;
        case K_SGN: if (p[4]) f_from_s16(p, (p[3] & 0x80) ? -1 : 1); break;
        case K_EXP: f_exp(p); break;
        case K_LOG: f_log(p); break;
        }
        return;
    }
    error(E_SYNTAX);
}

#ifdef __CC65__
#pragma static-locals(push, on)
#endif
static void binop(u8 op)
{
    val *b = TOP, *a = b - 1;
    s8 c;
    u8 la, lb, *pa, *pb, *d;
    if (a->t != b->t) error(E_TYPE);
    if (a->t) {                                     /* strings */
        la = a->b[0]; lb = b->b[0];
        if (op == '+') {
            if ((u16)la + lb > 255) error(E_STRLEN);
            d = str_alloc((u8)(la + lb));           /* may move a and b */
            memcpy(d, SPTR(a), la);
            memcpy(d + la, SPTR(b), lb);
            a->b[0] = (u8)(la + lb); SSET(a, d);
            vsp--;
            return;
        }
        pa = SPTR(a); pb = SPTR(b);
        c = 0;
        while (la && lb) {
            if (*pa != *pb) { c = *pa < *pb ? -1 : 1; break; }
            pa++; pb++; la--; lb--;
        }
        if (!c) c = la ? 1 : (lb ? -1 : 0);
        a->t = 0;
    } else {
        pa = a->b; pb = b->b;
        switch (op) {
        case '+': f_add(pa, pb); vsp--; return;
        case '-': f_sub(pa, pb); vsp--; return;
        case '*': f_mul(pa, pb); vsp--; return;
        case '/': f_div(pa, pb); vsp--; return;
        case '^': f_pow(pa, pb); vsp--; return;
        case K_MOD:
#ifdef CB_LOCO
        case '\\':
#endif
        {
            s16 x = f_to_s16(pa), y = f_to_s16(pb);
            if (!y) error(E_DIV0);
            f_from_s16(pa, op == K_MOD ? x % y : x / y); vsp--; return;
        }
        case K_AND: case K_OR: {
            s16 x = f_to_s16(pa), y = f_to_s16(pb);
            f_from_s16(pa, op == K_AND ? (x & y) : (x | y)); vsp--; return;
        }
        }
        c = f_cmp(pa, pb);
    }
    vsp--;
    switch (op) {
    case '=': c = c == 0; break;
    case '<': c = c < 0; break;
    case '>': c = c > 0; break;
    case K_LE: c = c <= 0; break;
    case K_GE: c = c >= 0; break;
    case K_NE: c = c != 0; break;
    default: error(E_TYPE);
    }
    set_bool(a->b, (u8)c);
}

#ifdef __CC65__
#pragma static-locals(pop)
#endif
static void expr(u8 minp)
{
    u8 t = *tp, p;
    if (t == '-') {
        tp++; expr(7);
        if (TOP->t) error(E_TYPE);
        f_neg(TOP->b);
    } else if (t == K_NOT) {
        tp++; expr(4);
        if (TOP->t) error(E_TYPE);
        f_from_s16(TOP->b, ~f_to_s16(TOP->b));
    } else {
        if (t == '+') tp++;
        primary();
    }
    while ((p = prec(*tp)) != 0 && p >= minp) {
        t = *tp++;
        expr(p + 1);
        binop(t);
    }
}

void eval(void) { expr(1); }

void eval_num(u8 *out)
{
    expr(1);
    if (TOP->t) error(E_TYPE);
    vsp--;
    f_copy(out, vstk[vsp].b);
}

s16 eval_int(void)
{
    u8 f[5];
    eval_num(f);
    return f_to_s16(f);
}

#ifdef HAL_HAS_PEEKPOKE
u16 eval_u16(void)
{
    u8 f[5];
    u32 u;
    eval_num(f);
    if (f_isint(f, &u)) { if (u > 65535UL) error(E_OVERFLOW); return (u16)u; }
    return (u16)f_to_s16(f);
}
#endif

void pop_str(u8 *desc)
{
    expr(1);
    if (!TOP->t) error(E_TYPE);
    vsp--;
    memcpy(desc, vstk[vsp].b, 3);
}
