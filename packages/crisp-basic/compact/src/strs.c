/* strs.c -- string heap with compacting garbage collector, string functions */
#include "cbasic.h"
#include <string.h>

/* Heap grows down from STR_TOP to arr_top. A string descriptor is 3 bytes:
   len, ptr lo, ptr hi. Roots: string scalars, string array elements,
   string temporaries on the value stack. Descriptors may share a pointer
   (assignment copies the descriptor), never an interior pointer. */

static u8 *gc_lim, *gc_best, *gc_from, *gc_to;
static u8 gc_mode;

static void gc_visit(u8 *d)
{
    u8 *p;
    if (!d[0]) return;
    p = GETP(d + 1);
    if (gc_mode) { if (p == gc_from) SETP(d + 1, gc_to); return; }
    if (p >= str_bot && p < gc_lim && (!gc_best || p > gc_best)) gc_best = p;
}

static void gc_walk(void)
{
    u8 i, *a;
    u16 n;
    for (i = 0; i < nvars; i++) {
        if (vkind[i] == T_SVAR) gc_visit(vars[i]);
        else if (vkind[i] == T_SARR && (a = ARRP(i)) != 0) {
            n = *(u16 *)a; a += 2;
            while (n--) { gc_visit(a); a += 3; }
        }
    }
    for (i = 0; i < vsp; i++) if (vstk[i].t) gc_visit(vstk[i].b);
}

static u8 gc_len;
static void gc_lenvisit(u8 *d)
{
    if (d[0] && GETP(d + 1) == gc_from && d[0] > gc_len) gc_len = d[0];
}

static void gc(void)
{
    u8 *dest = STR_TOP;
    u8 i, *a;
    u16 n;
    gc_lim = STR_TOP;
    for (;;) {
        gc_mode = 0; gc_best = 0;
        gc_walk();
        if (!gc_best) break;
        gc_from = gc_best;
        /* length of the block (max over sharers; all equal in practice) */
        gc_len = 0;
        for (i = 0; i < nvars; i++) {
            if (vkind[i] == T_SVAR) gc_lenvisit(vars[i]);
            else if (vkind[i] == T_SARR && (a = ARRP(i)) != 0) {
                n = *(u16 *)a; a += 2;
                while (n--) { gc_lenvisit(a); a += 3; }
            }
        }
        for (i = 0; i < vsp; i++) if (vstk[i].t) gc_lenvisit(vstk[i].b);
        dest -= gc_len;
        if (dest != gc_from) memmove(dest, gc_from, gc_len);
        gc_to = dest; gc_mode = 1;
        gc_walk();
        gc_lim = gc_from;
    }
    str_bot = dest;
}

u8 *str_alloc(u8 len)
{
    if ((u16)(str_bot - arr_top) < len) {
        gc();
        if ((u16)(str_bot - arr_top) < len) error(E_MEM);
    }
    str_bot -= len;
    return str_bot;
}

void str_push(const u8 *p, u8 len)
{
    val *v;
    if (vsp >= VSTK) error(E_COMPLEX);
    v = &vstk[vsp++];
    v->t = 1; v->b[0] = len; SSET(v, p);
}

void push_str_copy(const u8 *p, u8 len)
{
    u8 *d = str_alloc(len);
    memcpy(d, p, len);
    str_push(d, len);
}

/* string functions; tp is after the function token */
void fn_string(u8 tok)
{
    val *v;
    u8 len, *p, n, m;
    s16 k;
    char buf[16];
    expect('(');
    eval();
    v = TOP;
    switch (tok) {
    case K_LEN: case K_ASC: case K_VAL:
        if (!v->t) error(E_TYPE);
        len = v->b[0]; p = SPTR(v);
        expect(')');
        if (tok == K_LEN) f_from_s16(v->b, len);
        else if (tok == K_ASC) { if (!len) error(E_ARG); f_from_s16(v->b, *p); }
        else {
            memcpy(buf, p, len > 15 ? 15 : len);
            buf[len > 15 ? 15 : len] = 0;
            p = (u8 *)buf;
            while (*p == ' ') p++;
            n = (*p == '-');
            if (n || *p == '+') p++;
            f_parse((char *)p, v->b);
            if (n) f_neg(v->b);
        }
        v->t = 0;
        return;
    case K_CHR:
        expect(')');
        if (v->t) error(E_TYPE);
        k = f_to_s16(v->b);
        if (k < 0 || k > 255) error(E_ARG);
        vsp--;
        p = str_alloc(1); *p = (u8)k;
        str_push(p, 1);
        return;
    case K_STR:
        expect(')');
        if (v->t) error(E_TYPE);
        p = (u8 *)buf;
        if (!(v->b[3] & 0x80) || !v->b[4]) *p++ = ' ';
        len = (u8)(f_tostr(v->b, (char *)p) + (p - (u8 *)buf));
        vsp--;
        push_str_copy((u8 *)buf, len);
        return;
    }
    /* LEFT$(s,n) RIGHT$(s,n) MID$(s,start[,n]) */
    if (!v->t) error(E_TYPE);
    expect(',');
    k = eval_int();
    if (k < 0 || k > 255) error(E_ARG);
    n = (u8)k;
    len = TOP->b[0];
    m = 255;
    if (tok == K_MID) {
        if (!n) error(E_ARG);
        if (*tp == ',') { tp++; k = eval_int(); if (k < 0 || k > 255) error(E_ARG); m = (u8)k; }
        n--;                                   /* start offset */
        if (n > len) n = len;
        if (m > len - n) m = len - n;
    } else {
        if (n > len) n = len;
        m = n;
        n = tok == K_LEFT ? 0 : len - n;
    }
    expect(')');
    /* allocate first (may move the source), then copy */
    p = str_alloc(m);
    v = TOP;
    memcpy(p, SPTR(v) + n, m);
    v->b[0] = m; SSET(v, p);
}
