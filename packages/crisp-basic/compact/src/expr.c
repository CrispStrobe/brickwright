/* expr.c -- expression evaluator (precedence climbing over a value stack) */
#include "cbasic.h"
#include <string.h>

val vstk[VSTK];
u8 vsp;

void expect(u8 c) { if (*tp != c) error(E_SYNTAX); tp++; }

/* hot path: table lookup instead of a switch */
static const u8 prec_ascii[] = {   /* '*' .. '^' */
    6, 5, 0, 5, 0, 6,                                  /* * + , - . / */
    0,0,0,0,0,0,0,0,0,0, 0, 0,                         /* 0-9 : ; */
    4, 4, 4,                                           /* < = > */
    0,0, 0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0, 0,0,0, /* ? @ A-Z [ \ ] */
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

static void primary(void)
{
    u8 t = *tp++, *p;
    val *v;
    switch (t) {
    case T_NUM:
        v = push(0); f_copy(v->b, tp); tp += 5; return;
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
    }
    if (t >= K_LEN && t <= K_ASC) { fn_string(t); return; }
    if (t >= K_SIN && t <= K_LOG) {
        expect('(');
        eval();
        expect(')');
        v = TOP;
        if (v->t) error(E_TYPE);
        p = v->b;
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
        case K_MOD: {
            s16 x = f_to_s16(pa), y = f_to_s16(pb);
            if (!y) error(E_DIV0);
            f_from_s16(pa, x % y); vsp--; return;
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

void pop_str(u8 *desc)
{
    expr(1);
    if (!TOP->t) error(E_TYPE);
    vsp--;
    memcpy(desc, vstk[vsp].b, 3);
}
