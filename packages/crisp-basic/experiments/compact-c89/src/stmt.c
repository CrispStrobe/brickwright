/* stmt.c -- statements, program execution, REPL, output helpers */
#include "cbasic.h"
#include <string.h>
#include <setjmp.h>

u8 *tp;
u8 *curline;
u8 col;
static jmp_buf errjb;
static u8 running;

typedef struct { u8 var; u8 lim[5]; u8 step[5]; u8 *tp; u8 *line; } forf;
typedef struct { u8 *tp; u8 *line; } gosf;
static forf fors[FORSTK];
static u8 nfor;
static gosf goss[GOSTK];
static u8 ngos;

static u8 ibuf[LINEMAX + 1];

/* ---- output ---- */
void out_c(char c)
{
    if (c == '\n') { hal_putc('\r'); hal_putc('\n'); col = 0; return; }
    hal_putc(c);
    col++;
}
void out_s(const char *s) { while (*s) out_c(*s++); }
void out_u(u16 v)
{
    char b[6], *p = b + 5;
    *p = 0;
    do { *--p = (char)('0' + v % 10); v /= 10; } while (v);
    out_s(p);
}
void out_n(const u8 *f)
{
    char b[20];
    if (!(f[3] & 0x80) || !f[4]) out_c(' ');
    f_tostr(f, b);
    out_s(b);
    out_c(' ');
}

static const char *const errmsg[] = {
    "", "Syntax error", "Type mismatch", "Division by zero", "Overflow",
    "Memory full", "Line does not exist", "Unexpected NEXT",
    "Unexpected RETURN", "Subscript out of range", "Improper argument",
    "Array already dimensioned", "Expression too complex", "String too long"
};

void error(u8 code)
{
    if (col) out_c('\n');
    out_s(errmsg[code]);
    if (curline) { out_s(" in "); out_u(*(u16 *)(curline + 1)); }
    out_c('\n');
    if (running) { running = 0; hal_mark(); }
    longjmp(errjb, 1);
}

/* ---- helpers ---- */
static u8 at_end(void) { u8 c = *tp; return c == 0 || c == ':' || c == K_ELSE; }

static void goto_line(u16 n)
{
    curline = find_line(n);
    tp = curline + 3;
}

static void skip_rest_of_line(void) { while (*tp) skip_token(); }

/* assignment target: returns pointer to slot and kind */
static u8 *lvalue(u8 *kind)
{
    u8 t = *tp++, idx = *tp++;
    *kind = t;
    if (t == T_NVAR || t == T_SVAR) return vars[idx];
    if (t == T_NARR || t == T_SARR) return arr_elem(idx, t == T_SARR);
    error(E_SYNTAX);
    return 0;
}

void do_let(void)
{
    u8 kind, *slot = lvalue(&kind), d[3], *p;
    expect('=');
    if (kind == T_NVAR || kind == T_NARR) { eval_num(slot); return; }
    pop_str(d);
    p = GETP(d + 1);
    if (d[0] && p >= DBUF) {              /* literal in the direct-mode line */
        u8 *n = str_alloc(d[0]);          /* slot is a var/array: never moves */
        memcpy(n, p, d[0]);
        SETP(d + 1, n);
    }
    memcpy(slot, d, 3);
}

static void do_print(void)
{
    u8 nl = 1, c;
    val *v;
    while (!at_end()) {
        c = *tp;
        if (c == ';') { tp++; nl = 0; continue; }
        if (c == ',') { tp++; nl = 0; do out_c(' '); while (col % 13); continue; }
        eval();
        v = TOP;
        if (v->t) { u8 n = v->b[0], *p = SPTR(v); while (n--) out_c((char)*p++); }
        else out_n(v->b);
        vsp--;
        nl = 1;
    }
    if (nl) out_c('\n');
}

/* loop not entered: skip to the matching NEXT (nesting aware) */
static void skip_to_next(void)
{
    u8 depth = 0, t;
    for (;;) {
        t = *tp;
        if (!t) {
            if (!curline || !curline[curline[0]]) error(E_NEXT);
            curline += curline[0]; tp = curline + 3;
            continue;
        }
        if (t == K_FOR) depth++;
        else if (t == K_NEXT) {
            if (!depth) { tp++; if (*tp == T_NVAR) tp += 2; return; }
            depth--;
        } else if (t == K_REM) { while (*tp) tp++; continue; }
        skip_token();
    }
}

static void do_for(void)
{
    u8 idx, i;
    s8 c;
    forf *f;
    if (*tp != T_NVAR) error(E_SYNTAX);
    idx = tp[1];
    do_let();
    for (i = 0; i < nfor; i++) if (fors[i].var == idx) { nfor = i; break; }
    if (nfor >= FORSTK) error(E_COMPLEX);
    f = &fors[nfor];
    if (*tp++ != K_TO) error(E_SYNTAX);
    eval_num(f->lim);
    if (*tp == K_STEP) { tp++; eval_num(f->step); }
    else f_from_s16(f->step, 1);
    c = f_cmp(vars[idx], f->lim);
    if ((f->step[3] & 0x80) ? c < 0 : c > 0) { skip_to_next(); return; }
    f->var = idx; f->tp = tp; f->line = curline;
    nfor++;
}

static void do_next(void)
{
    forf *f;
    u8 *v;
    s8 c;
    for (;;) {
        if (!nfor) error(E_NEXT);
        if (*tp == T_NVAR) {
            while (nfor && fors[nfor - 1].var != tp[1]) nfor--;
            if (!nfor) error(E_NEXT);
            tp += 2;
        }
        f = &fors[nfor - 1];
        v = vars[f->var];
        f_add(v, f->step);
        c = f_cmp(v, f->lim);
        if ((f->step[3] & 0x80) ? c >= 0 : c <= 0) {
            tp = f->tp; curline = f->line;
            return;
        }
        nfor--;
        if (*tp != ',') return;
        tp++;
    }
}

static void do_if(void)
{
    u8 f[5];
    eval_num(f);
    if (*tp == K_THEN) tp++;
    else if (*tp != K_GOTO) error(E_SYNTAX);
    if (f[4]) {
        if (*tp == T_LINE) goto_line(*(u16 *)(tp + 1));
        return;                              /* continue with statement */
    }
    while (*tp && *tp != K_ELSE) skip_token();
    if (*tp == K_ELSE) {
        tp++;
        if (*tp == T_LINE) goto_line(*(u16 *)(tp + 1));
    }
}

static void do_input(void)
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

static void do_dim(void)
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

static void list_prog(void)
{
    u8 *p = arena;
    while (p[0]) { list_line(p); p += p[0]; }
}

void run_prog(void)
{
    clear_vars();
    nfor = ngos = 0;
    curline = arena;
    if (!curline[0]) return;
    tp = curline + 3;
    running = 1;
    hal_mark();
    run_loop();
}

static void stop_run(void)
{
    if (running) { running = 0; hal_mark(); }
    curline = 0;
    tp = DBUF; DBUF[0] = 0;
}

void run_loop(void)
{
    u8 c;
    for (;;) {
        c = *tp;
        if (c == ':') { tp++; continue; }
        if (!c) {
            if (!curline) return;
            curline += curline[0];
            if (!curline[0]) { stop_run(); return; }
            tp = curline + 3;
            continue;
        }
        tp++;
        switch (c) {
        case T_NVAR: case T_SVAR: case T_NARR: case T_SARR:
            tp--; do_let(); break;
        case K_LET: do_let(); break;
        case K_PRINT: do_print(); break;
        case K_IF: do_if(); break;
        case K_ELSE: case K_REM: skip_rest_of_line(); break;
        case K_FOR: do_for(); break;
        case K_NEXT: do_next(); break;
        case K_GOTO:
            if (*tp != T_LINE) error(E_SYNTAX);
            goto_line(*(u16 *)(tp + 1)); break;
        case K_GOSUB:
            if (*tp != T_LINE) error(E_SYNTAX);
            if (ngos >= GOSTK) error(E_COMPLEX);
            goss[ngos].tp = tp + 3; goss[ngos].line = curline; ngos++;
            goto_line(*(u16 *)(tp + 1)); break;
        case K_RETURN:
            if (!ngos) error(E_RETURN);
            ngos--; tp = goss[ngos].tp; curline = goss[ngos].line; break;
        case K_END: case K_STOP:
            stop_run(); return;
        case K_INPUT: do_input(); break;
        case K_DIM: do_dim(); break;
        case K_LIST: list_prog(); break;
        case K_RUN: run_prog(); return;
        case K_NEW: new_prog(); stop_run(); return;
        case K_CLS: out_c('\f'); col = 0; break;
        default: error(E_SYNTAX);
        }
    }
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
