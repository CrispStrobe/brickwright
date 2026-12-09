/* repl.c -- the cold half of the interpreter: REPL and line editor, LIST,
   INPUT and DIM. In the banked CPC build this module lives in ROM 2 (upper
   slot 1); everything it calls in the hot core goes through a RAM trampoline. */
#include "cbasic.h"
#include <string.h>

jmp_buf errjb;
u8 ibuf[LINEMAX + 1];

void do_input(void)
{
    u8 kind, *slot, n;
    const char *p;
    if (*tp == '"') {
        tp++;
        while (*tp && *tp != '"') out_c((char)*tp++);
        if (*tp) tp++;
        if (*tp == ';' || *tp == ',') tp++;
    }
    out_s("? ");
    n = 0;
    for (;;) {
        int c = hal_getc();
        if (c < 0 || c == '\r' || c == '\n') break;
        if (n < LINEMAX) ibuf[n++] = (u8)c;
    }
    ibuf[n] = 0;
    col = 0;
    out_s((char *)ibuf); out_c('\n');
    p = (const char *)ibuf;
    for (;;) {
        slot = lvalue(&kind);
        while (*p == ' ') p++;
        if (kind == T_NVAR || kind == T_NARR) {
            u8 neg = *p == '-';
            if (neg) p++;
            p = f_parse(p, slot);
            if (neg) f_neg(slot);
        } else {
            const char *s = p;
            u8 *d;
            while (*p && *p != ',') p++;
            d = str_alloc((u8)(p - s));       /* arrays/vars don't move */
            memcpy(d, s, (u8)(p - s));
            slot[0] = (u8)(p - s); SETP(slot + 1, d);
        }
        while (*p == ' ') p++;
        if (*p == ',') p++;
        if (*tp != ',') break;
        tp++;
    }
}

void do_dim(void)
{
    u8 t, idx, esz;
    s16 n;
    u16 bytes;
    u8 *a;
    for (;;) {
        t = *tp++;
        if (t != T_NARR && t != T_SARR) error(E_SYNTAX);
        idx = *tp++;
        if (ARRP(idx)) error(E_DIM);
        expect('(');
        n = eval_int();
        expect(')');
        if (n < 0) error(E_ARG);
        esz = t == T_SARR ? 3 : 5;
        bytes = (u16)(n + 1) * esz + 2;
        if ((u16)(str_bot - arr_top) < bytes) error(E_MEM);
        a = arr_top;
        memset(a, 0, bytes);
        *(u16 *)a = (u16)(n + 1);
        arr_top += bytes;
        SETP(vars[idx], a);
        if (*tp != ',') return;
        tp++;
    }
}

void list_prog(void)
{
    u8 *p = arena;
    while (p[0]) { list_line(p); p += p[0]; }
}

/* ---- REPL ---- */
static u8 read_line(void)
{
    u8 n = 0;
    int c;
    for (;;) {
        c = hal_getc();
        if (c < 0) { if (!n) return 0; break; }
        if (c == '\r' || c == '\n') break;
        if (n < LINEMAX - 1) ibuf[n++] = (u8)c;
    }
    ibuf[n] = 0;
    return 1;
}

void basic_main(void)
{
    new_prog();
    out_s("CrispBASIC Compact\n");
    out_s("Ready\n");
    setjmp(errjb);
    for (;;) {
        u8 *s;
        running = 0;
        vsp = 0;
        curline = 0;
        if (!read_line()) return;
        s = ibuf;
        while (*s == ' ') s++;
        if (!*s) continue;
        if ((u8)(*s - '0') < 10) {
            u16 n = 0;
            while ((u8)(*s - '0') < 10) n = n * 10 + (u16)(*s++ - '0');
            store_line(n, (char *)s);
            continue;
        }
        tokenize((char *)s, DBUF);
        tp = DBUF;
        run_loop();
        if (col) out_c('\n');
        out_s("Ready\n");
    }
}
