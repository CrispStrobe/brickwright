/* stmt.c -- statement execution: the run loop and the hot statements */
#include "cbasic.h"
#include <string.h>

u8 *tp;
u8 *curline;
u8 running;

typedef struct {
    u8 var; u8 lim[5]; u8 step[5]; u8 *tp; u8 *line;
#ifdef __CC65__
    u8 pad;   /* 16-byte frames: cc65 indexes them with shifts, not a multiply */
#endif
} forf;
typedef struct { u8 *tp; u8 *line; } gosf;
static forf fors[FORSTK];
static u8 nfor;
static gosf goss[GOSTK];
static u8 ngos;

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
#if defined(HAL_HAS_BREAK) || defined(CB_LOCO)
    , "Break"
#endif
#ifdef CB_LOCO
    , "DATA exhausted", "Unexpected WEND", "WEND missing", "Unknown user function",
    "File not open", "EOF met", "File type error", "File already open", "File not found"
#endif
};

#ifdef HAL_HAS_BREAK
#define BREAK_CHECK() if (hal_break()) error(E_BREAK)
#else
#define BREAK_CHECK()
#endif

void error(u8 code)
{
#ifdef CB_LOCO
    if (cur_stream) loco_stream0();
    if (running && err_goto && !err_busy && code != E_BREAK) {
        loco_trap(code);                    /* ON ERROR GOTO: basic_main jumps */
        CB_LONGJMP(errjb);
    }
#endif
    if (col) out_c('\n');
    out_s(errmsg[code]);
    if (curline) { out_s(" in "); out_u(*(u16 *)(curline + 1)); }
    out_c('\n');
    if (running) { running = 0; hal_mark(); }
    CB_LONGJMP(errjb);
}

/* ---- helpers ---- */
static u8 at_end(void) { u8 c = *tp; return c == 0 || c == ':' || c == K_ELSE; }

#ifdef CB_LOCO
#define EVENT_CHECK() if (ev_armed) loco_events()
void
#else
#define EVENT_CHECK()
static void
#endif
goto_line(u16 n)
{
    BREAK_CHECK();
    curline = find_line(n);
    tp = curline + 3;
    EVENT_CHECK();
}

static void skip_rest_of_line(void) { while (*tp) skip_token(); }

/* assignment target: returns pointer to slot and kind */
u8 *lvalue(u8 *kind)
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
#ifdef CB_LOCO
    u8 vi = tp[1];
#endif
    u8 kind, *slot = lvalue(&kind), d[3], *p;
    expect('=');
    if (kind == T_NVAR || kind == T_NARR) {
        eval_num(slot);
#ifdef CB_LOCO
        if (vint[vi]) f_from_s16(slot, f_to_s16(slot));   /* rounds; Overflow past 16 bits */
#endif
        return;
    }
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
#ifdef CB_LOCO
        if (c == K_EXT && (tp[1] == X_TAB || tp[1] == X_SPC || tp[1] == X_USING)) { loco_print(); nl = 1; continue; }
#endif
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
            BREAK_CHECK();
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




#ifdef CB_LOCO
u8 gosub_push(u8 *ret)
{
    if (ngos >= GOSTK) error(E_COMPLEX);
    goss[ngos].tp = ret; goss[ngos].line = curline;
    return ++ngos;
}
#endif

void run_prog(void)
{
    clear_vars();
#ifdef CB_LOCO
    loco_reset();
#endif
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

#ifdef CB_LOCO
/* RUN "file", CHAIN: the program just loaded, from line n (0: its start),
   in the run loop that is already going; n < 0: stop (LOAD, MERGE) */
void run_restart(u16 n)
{
    nfor = ngos = 0;
    if (n == 0xFFFF || !arena[0]) { stop_run(); return; }
    if (!running) { running = 1; hal_mark(); }
    curline = 0;
    if (n) goto_line(n);
    else { curline = arena; tp = arena + 3; }
}
#endif

void run_loop(void)
{
    u8 c;
    for (;;) {
        c = *tp;
#ifdef CB_LOCO
        if (cur_stream && (c == ':' || !c)) loco_stream0();
#endif
        if (c == ':') { tp++; continue; }
        if (!c) {
            if (!curline) return;
            curline += curline[0];
            if (!curline[0]) { stop_run(); return; }
            BREAK_CHECK();
            tp = curline + 3;
            EVENT_CHECK();
            continue;
        }
        tp++;
#ifdef CB_LOCO
        if (*tp == '#' && c >= 0x80) loco_stream();
#endif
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
            ngos--; tp = goss[ngos].tp; curline = goss[ngos].line;
#ifdef CB_LOCO
            if (ngos < ev_depth) ev_depth = 0;   /* an event handler ended */
#endif
            break;
        case K_END: case K_STOP:
            stop_run(); return;
        case K_INPUT: do_input(); break;
        case K_DIM: do_dim(); break;
        case K_LIST: list_prog(); break;
        case K_RUN:
#ifdef CB_LOCO
            if (*tp == '"' || *tp == T_SVAR || *tp == T_SARR) { loco_file(K_RUN); break; }   /* RUN "file" */
            if (!at_end()) {                                            /* RUN line */
                u16 n = (u16)eval_int();
                clear_vars();
                loco_reset();
                run_restart(n);
                break;
            }
#endif
            run_prog(); return;
#ifdef HAL_HAS_PEEKPOKE
        case K_POKE: {
            u16 a = eval_u16();
            s16 v;
            expect(',');
            v = eval_int();
            if ((u16)v > 255) error(E_ARG);
            hal_poke(a, (u8)v);
            break;
        }
#endif
        case K_NEW: new_prog(); stop_run(); return;
        case K_CLS:
#ifdef HAL_HAS_GRAPHICS
            hal_cls();
#else
            out_c('\f');
#endif
            col = 0; break;
#ifdef CB_LOCO
        case K_EXT: loco_stmt(); break;
        case K_MID: loco_mid(); break;
#endif
        default:
            if (c >= K_MODE && c <= K_ENT) { do_machine(c); break; }
            error(E_SYNTAX);
        }
    }
}


