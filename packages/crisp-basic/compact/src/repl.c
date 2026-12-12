/* repl.c -- the cold half of the interpreter: REPL and line editor, LIST,
   INPUT and DIM. In the banked CPC build this module lives in ROM 2 (upper
   slot 1); everything it calls in the hot core goes through a RAM trampoline. */
#include "cbasic.h"
#include <string.h>

jmp_buf errjb;
u8 ibuf[LINEMAX + 1];
#ifdef CB_LOCO
u8 line_in;
#endif

/* Read one line of at most `max` characters into ibuf. Returns 0 at end of
   input before any character. With HAL_ECHO the console does not echo, so
   accepted characters are echoed here, DEL/backspace edit the line and the
   line is ended with a new line on screen. */
static u8 get_line(u8 max)
{
    u8 n = 0;
    int c;
#ifdef CB_LOCO
    if (cur_stream == 9) return file_line(ibuf, max);   /* INPUT #9: a line of the file */
#endif
    for (;;) {
        c = hal_getc();
        if (c < 0) { if (!n) { ibuf[0] = 0; return 0; } break; }
        if (c == '\r' || c == '\n') break;
#ifdef HAL_ECHO
        if (c == 127 || c == 8) {
            if (n) { n--; col--; hal_putc(8); hal_putc(' '); hal_putc(8); }
            continue;
        }
        if (c < ' ' || n >= max) continue;
        out_c((char)c);
#else
        if (n >= max) continue;
#endif
        ibuf[n++] = (u8)c;
    }
    ibuf[n] = 0;
#ifdef HAL_ECHO
    out_c('\n');
#endif
    return 1;
}

void do_input(void)
{
    u8 kind, *slot;
    const char *p;
#ifdef CB_LOCO
    u8 li = line_in, f = cur_stream == 9;
    line_in = 0;
    if (*tp == ';') tp++;                   /* INPUT ;a: no new line (ignored) */
    if (f) goto read;
#endif
    if (*tp == '"') {
        tp++;
        while (*tp && *tp != '"') out_c((char)*tp++);
        if (*tp) tp++;
        if (*tp == ';' || *tp == ',') tp++;
    }
    out_s("? ");
#ifdef CB_LOCO
read:
#endif
    get_line(LINEMAX);
#ifndef HAL_ECHO
#ifdef CB_LOCO
    if (!f)
#endif
    { col = 0; out_s((char *)ibuf); out_c('\n'); }
#endif
    p = (const char *)ibuf;
    for (;;) {
        slot = lvalue(&kind);
        while (*p == ' ') p++;
#ifdef CB_LOCO
        if (!*p && f && p != (const char *)ibuf) { get_line(LINEMAX); p = (const char *)ibuf; }   /* the next line of the file */
#endif
        if (kind == T_NVAR || kind == T_NARR) {
            u8 neg = *p == '-';
            if (neg) p++;
            p = f_parse(p, slot);
            if (neg) f_neg(slot);
        } else {
            const char *s = p, *e;
            u8 *d;
#ifdef CB_LOCO
            if (li) { while (*p) p++; e = p; }
            else if (*p == '"') {             /* "quoted, with commas" */
                s = ++p;
                while (*p && *p != '"') p++;
                e = p;
                if (*p) p++;
                while (*p && *p != ',') p++;
            } else
#endif
            { while (*p && *p != ',') p++; e = p; }
            d = str_alloc((u8)(e - s));       /* arrays/vars don't move */
            memcpy(d, s, (u8)(e - s));
            slot[0] = (u8)(e - s); SETP(slot + 1, d);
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
#ifdef CB_LOCO
        {   /* up to 3 dimensions, layout in expr.c arr_elem */
            u8 ext[4], k, big = 0;
            u32 tot = 1;
            ext[0] = 0;
            for (;;) {
                n = eval_int();
                if (n < 0 || ext[0] == 3 || (n > 254 && ++big && ext[0])) error(E_ARG);
                if (big && ext[0]) error(E_ARG);
                ext[++ext[0]] = (u8)(n + 1);
                tot *= (u16)(n + 1);
                if (*tp != ',') break;
                tp++;
            }
            if (*tp != ')' && *tp != ']') error(E_SYNTAX);
            tp++;
            esz = t == T_SARR ? 3 : 5;
            if (tot * esz > 32000) error(E_MEM);
            bytes = (u16)tot * esz + 2 + 1 + ext[0];
            if ((u16)(str_bot - arr_top) < bytes) error(E_MEM);
            a = arr_top;
            memset(a, 0, bytes);
            *(u16 *)a = (u16)tot;
            for (k = 0; k <= ext[0]; k++) a[2 + (u16)tot * esz + k] = ext[k];
            arr_top += bytes;
            SETP(vars[idx], a);
        }
#else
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
#endif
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

void basic_main(void)
{
    new_prog();
    out_s("CrispBASIC Compact\n");
    out_s("Ready\n");
    setjmp(errjb);
#ifdef CB_LOCO
    if (err_busy == 1) {                /* a trapped error: ON ERROR GOTO */
        err_busy = 2;
        vsp = 0;
        goto_line(err_goto);
        run_loop();
        if (col) out_c('\n');
        out_s("Ready\n");
    }
#endif
    for (;;) {
        u8 *s;
        running = 0;
        vsp = 0;
        curline = 0;
        if (!get_line(LINEMAX - 1)) return;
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
