/* loco.c -- the Locomotive BASIC extensions of CrispBASIC Compact (built
   with CB_LOCO): DATA/READ/RESTORE, ON GOTO/GOSUB, WHILE/WEND, DEF FN,
   RND/RANDOMIZE, EVERY/AFTER timers, the string and maths functions
   (STRING$ SPACE$ INSTR UPPER$ LOWER$ HEX$ BIN$, ATN TAN FIX ROUND MAX MIN
   PI CINT, DEG/RAD), PRINT TAB/SPC/USING and streams (#n), and the CPC
   screen, graphics and sound keywords over the HAL_HAS_LOCO hooks
   (ORIGIN, DRAWR/PLOTR/MOVER, TEST/TESTR, XPOS/YPOS, CLG, GRAPHICS
   PEN/PAPER, WINDOW, TAG/TAGOFF, FILL, FRAME, SPEED INK, SYMBOL, INKEY,
   JOY, SQ, RELEASE). Argument forms and ranges follow the documented
   Locomotive BASIC 1.1 keywords; keywords that only concern the real
   machine (KEY, MEMORY, ZONE, CURSOR, ...) are accepted and ignored.
   Keywords are stored as K_EXT + an X_ byte (token.c). Cold code (ROM 3
   in the firmware-hosted cpc-fw build). */
#include "cbasic.h"
#include <string.h>

#ifdef CB_LOCO

u8 ev_armed, ev_depth, cur_stream, deg_mode;
u8 *str_top = DBUF;
u16 err_goto, err_line;         /* ON ERROR GOTO line; ERL */
u8 err_code, err_busy;          /* ERR; 1 = error trapped, 2 = in the handler */
u8 *err_tp, *err_cl;

/* our error numbers -> Locomotive's ERR codes */
static const u8 loco_err[] = { 0, 2, 13, 11, 6, 7, 8, 1, 3, 9, 5, 10, 16, 15, 0, 4, 30, 29, 18, 31, 24, 25, 27, 32 };
void loco_trap(u8 code)
{
    err_code = code < sizeof loco_err ? loco_err[code] : 0;
    err_line = curline ? *(u16 *)(curline + 1) : 0;
    err_tp = tp;
    err_cl = curline;
    err_busy = 1;
}

#ifndef HAL_HAS_LOCO
#define hal_gra(o, x, y)        ((void)(x), (void)(y), 0)
#define hal_gpos(w)             0
#define hal_origin(x, y)        ((void)(x), (void)(y))
#define hal_gwin(l, r, t, b)    ((void)(l), (void)(r), (void)(t), (void)(b))
#define hal_gpaper(p)           ((void)(p))
#ifndef HAL_HAS_GRAPHICS
#define hal_gpen(p)             ((void)(p))
#endif
#define hal_ginkmode(m)         ((void)(m))
#define hal_clg()
#define hal_fill(p, b, n)       ((void)(p), 1)
#define hal_window(l, r, t, b)  ((void)(l), (void)(r), (void)(t), (void)(b))
#define hal_stream(s)           ((void)(s))
#define hal_tag(on)             ((void)(on))
#define hal_frame()
#define hal_key(n)              ((void)(n), -1)
#define hal_joy(n)              ((void)(n), 0)
#define hal_flash(a, b)         ((void)(a), (void)(b))
#define hal_symbol_after(n)     ((void)(n), 1)
#define hal_symbol(c, r)        ((void)(c), 1)
#define hal_sq(c)               ((void)(c), 4)
#define hal_release(c)          ((void)(c))
#define hal_call(a, n, b)       ((void)(a), (void)(n), (void)(b))
#define hal_pos(w)              ((w) ? 1 : col + 1)
#define hal_rdchar()            (-1)
#define hal_owned(a, n)         ((void)(a), (void)(n), 0)
#endif

#ifndef HAL_HAS_TIME
#define hal_time()              0
#endif

/* ---- helpers ---------------------------------------------------------- */
static u8 in_set(const char *s, u8 c) { while (*s) if ((u8)*s++ == c) return 1; return 0; }
static u8 at_end(void) { u8 c = *tp; return c == 0 || c == ':' || c == K_ELSE; }
static u8 comma(void) { if (*tp != ',') return 0; tp++; return 1; }
static s16 arg(s16 lo, s16 hi)
{
    s16 v = eval_int();
    if (v < lo || v > hi) error(E_ARG);
    return v;
}
static void skip_stmt(void) { while (!at_end()) skip_token(); }
static val *pushn(void)
{
    if (vsp >= VSTK) error(E_COMPLEX);
    vstk[vsp].t = 0;
    return &vstk[vsp++];
}
static void push_int(s16 v) { f_from_s16(pushn()->b, v); }
static void paren(void) { expect('('); }
static void close(void) { expect(')'); }
static s16 arg1(void) { s16 v; paren(); v = eval_int(); close(); return v; }

/* MID$(a$,start[,n])=b$: replace characters of a$ in place */
void loco_mid(void)
{
    u8 kind, *slot, p, n = 255, len, *s, *d;
    val *v;
    expect('(');
    slot = lvalue(&kind);
    if (kind != T_SVAR && kind != T_SARR) error(E_TYPE);
    expect(',');
    p = (u8)arg(1, 255);
    if (comma()) n = (u8)arg(0, 255);
    expect(')');
    expect('=');
    eval();
    v = TOP;
    if (!v->t) error(E_TYPE);
    len = slot[0];
    d = str_alloc(len);                         /* a copy: a$ may be program text */
    memcpy(d, GETP(slot + 1), len);
    SETP(slot + 1, d);
    if (--p < len) {
        if (n > len - p) n = len - p;
        if (n > v->b[0]) n = v->b[0];
        s = SPTR(v);
        memcpy(d + p, s, n);
    }
    vsp--;
}

/* ---- streams: "#n," before a statement's arguments --------------------- */
static u8 col_save;
void loco_stream(void)
{
    u8 s;
    tp++;
    s = (u8)arg(0, 9);
    if (*tp == ',') tp++;
    if (s == 8) s = 0;          /* #8 printer: to the screen */
    if (s == cur_stream) return;
    if (!cur_stream) col_save = col;
    cur_stream = s;
    col = 0;
    if (s == 9) return;         /* #9 the file: out_c, get_line */
    hal_stream(s);
    col = (u8)(hal_pos(0) - 1);
}
void loco_stream0(void)
{
    hal_stream(0);
    cur_stream = 0;
    col = col_save;
}


/* ---- RND ---------------------------------------------------------------- */
static u32 seed = 0x2545F491UL;
static u8 rnd_last[5];
static void rnd_step(void)
{
    seed = seed * 1664525UL + 1013904223UL;     /* LCG mod 2^32 */
    f_from_u32(rnd_last, seed | 1, 0);
    rnd_last[4] -= 32;          /* / 2^32: 0 < RND < 1 */
}
static void randomize(const u8 *f)
{
    memcpy(&seed, f, 4);
    seed ^= (u32)f[4] << 24;
}

/* a number as 16 bits: 0..65535 or -32768..-1 */
static u16 val_u16(const u8 *f)
{
    u32 u;
    if (f_isint(f, &u)) { if (u > 65535UL) error(E_OVERFLOW); return (u16)u; }
    return (u16)f_to_s16(f);
}
u16 eval_u16n(void) { u8 f[5]; eval_num(f); return val_u16(f); }

/* ---- numbers: &hex, &Hhex, &Xbinary (16 bits) or decimal ---------------- */
const char *loco_num(const char *s, u8 *out)
{
    u16 v = 0;
    u8 c, base = 16;
    if (*s != '&') return f_parse(s, out);
    s++;
    c = (u8)(*s | 0x20);
    if (c == 'x') { base = 2; s++; } else if (c == 'h') s++;
    for (;;) {
        c = (u8)(*s | 0x20);
        if (c >= '0' && c <= '9') c -= '0';
        else if (c >= 'a' && c <= 'f') c -= 'a' - 10;
        else break;
        if (c >= base) break;
        v = v * base + c;
        s++;
    }
    f_from_s16(out, (s16)v);
    return s;
}

/* ---- DATA / READ -------------------------------------------------------- */
static u8 *dline, *dptr;        /* line holding dptr; next DATA text, 0 = find */

/* the next K_EXT x token at or after p, crossing lines (from line *lp);
   0 at the end of the program */
static u8 *find_x(u8 **lp, u8 *p, u8 x)
{
    u8 *save = tp, *l = *lp;
    for (;;) {
        if (!*p) {
            l += l[0];
            if (!l[0]) { tp = save; return 0; }
            p = l + 3;
            continue;
        }
        if (p[0] == K_EXT && p[1] == x) break;
        if (p[0] == K_REM) { while (*p) p++; continue; }
        tp = p; skip_token(); p = tp;
    }
    tp = save;
    *lp = l;
    return p;
}

static void read_item(u8 kind, u8 *slot)
{
    u8 *p, *s, *e, neg;
    if (!dline) dline = arena;
    if (dptr && *dptr == ',') dptr++;
    else {
        p = find_x(&dline, dptr ? dptr : dline + 3, X_DATA);
        if (!p) error(E_DATA);
        dptr = p + 2;
    }
    p = dptr;
    while (*p == ' ') p++;
    if (*p == '"') {
        s = ++p;
        while (*p && *p != '"') p++;
        e = p;
        if (*p) p++;
        while (*p == ' ') p++;
    } else {
        s = p;
        while (*p && *p != ',' && *p != ':') p++;
        e = p;
        while (e > s && e[-1] == ' ') e--;
    }
    dptr = p;
    if (kind == T_SVAR || kind == T_SARR) {
        slot[0] = (u8)(e - s);  /* points into the program text, which stays */
        SETP(slot + 1, s);
        return;
    }
    neg = *s == '-';
    if (neg || *s == '+') s++;
    if (s < e) loco_num((const char *)s, slot);
    else f_zero(slot);
    if (neg) f_neg(slot);
}

/* ---- WHILE / WEND ------------------------------------------------------- */
#define WSTK 8
static struct { u8 *tp; u8 *line; } wst[WSTK];
static u8 nwh;

/* ---- DEF FN --------------------------------------------------------------- */
#define NFN 12
static struct { u8 idx, kind; u8 *p; } fns[NFN];
static u8 nfn;

/* ---- EVERY / AFTER -------------------------------------------------------- */
static u32 ev_due[4], ev_per[4];
static u16 ev_line[4];
static u8 ev_di;

void loco_events(void)
{
    u32 now;
    u8 i;
    if (ev_depth || ev_di || !curline) return;
    now = hal_time();
    for (i = 4; i--; ) {                        /* timer 3 first */
        if (!(ev_armed & (1 << i)) || (s32)(now - ev_due[i]) < 0) continue;
        if (ev_per[i]) {
            ev_due[i] += ev_per[i];
            if ((s32)(now - ev_due[i]) >= 0) ev_due[i] = now + ev_per[i];
        } else ev_armed &= (u8)~(1 << i);
        {
            u8 d = gosub_push(tp);
            ev_depth = 255;                     /* no events inside goto_line */
            goto_line(ev_line[i]);
            ev_depth = d;
        }
        return;
    }
}

void loco_reset(void)
{
    dline = dptr = 0;
    nwh = nfn = 0;
    err_goto = err_busy = 0;
    ev_armed = ev_depth = ev_di = 0;
    deg_mode = 0;
    if (cur_stream) loco_stream0();
}

/* ---- maths ------------------------------------------------------------------- */
/* Constants in RAM (initialised data), not const: the float routines run
   in ROM 1, where ROM 2's constants cannot be read. */
static u8 c_pi[5] = { 0xA2, 0xDA, 0x0F, 0x49, 0x82 };
static u8 c_180pi[5] = { 0xD3, 0xE0, 0x2E, 0x65, 0x86 };
static u8 c_pi180_[5] = { 0x13, 0x35, 0xFA, 0x0E, 0x7B };
static u8 c_half_[5] = { 0, 0, 0, 0, 0x80 };
static void deg2rad(u8 *p) { if (deg_mode) f_mul(p, c_pi180_); }
static void rad2deg(u8 *p) { if (deg_mode) f_mul(p, c_180pi); }

/* ---- strings ------------------------------------------------------------------ */
static u8 *str_arg(u8 *len)    /* a string expression: pointer, length (value stays on the stack) */
{
    eval();
    if (!TOP->t) error(E_TYPE);
    *len = TOP->b[0];
    return SPTR(TOP);
}

/* number -> digits in base 2 or 16, at least w of them */
static void push_based(u16 v, u8 shift, u8 w)
{
    char b[17];
    u8 n = 0, m = (u8)((1 << shift) - 1), d;
    do { d = (u8)(v & m); b[16 - n++] = (char)(d < 10 ? '0' + d : 'A' - 10 + d); v >>= shift; } while (v || n < w);
    push_str_copy((u8 *)b + 17 - n, n);
}

/* ---- PRINT TAB / SPC / USING ----------------------------------------------------------- */
/* PRINT USING number fields: '#' (and '+' ',') are digit places, '.' the
   point; too wide a number gets a '%' in front */
static void using_num(const u8 *f, u8 fl, u8 *v)
{
    u8 ib = 0, db = 0, dot = 0, i, nd = 0, neg = (v[3] & 0x80) && v[4];
    char d[12];
    u32 u;
    for (i = 0; i < fl; i++) {
        if (f[i] == '.') dot = 1;
        else if (dot) db++;
        else ib++;
    }
    v[3] &= 0x7F;
    f_scale10(v, db);
    f_add(v, c_half_);
    f_floor(v);
    if (!f_isint(v, &u)) u = 0;
    do { d[nd++] = (char)('0' + u % 10); u /= 10; } while ((u || nd <= db) && nd < 12);
    i = (u8)(nd - db + neg);
    if (i > ib) out_c('%');
    while (i++ < ib) out_c(' ');
    if (neg) out_c('-');
    while (nd > db) out_c(d[--nd]);
    if (dot) { out_c('.'); while (nd) out_c(d[--nd]); }
}

void loco_print(void)
{
    u8 x = tp[1], fmt[40], fl, i, j, len, *p;
    s16 n;
    val *v;
    tp += 2;
    if (x != X_USING) {
        n = arg1();
        if (x == X_SPC) { while (n-- > 0) out_c(' '); return; }
        if (n < 1) n = 1;
        if (col > n - 1) out_c('\n');
        while (col < n - 1) out_c(' ');
        return;
    }
    p = str_arg(&fl);                           /* the format */
    if (fl > 39) fl = 39;
    memcpy(fmt, p, fl);
    vsp--;
    expect(';');
    for (;;) {
        eval();
        v = TOP;
        /* literal characters, the field, literal characters */
        for (i = 0; i < fl && !in_set("#.!&", fmt[i]); i++) out_c((char)fmt[i]);
        j = (u8)(i + 1);
        if (v->t) {                             /* "!" first character, "&" all */
            len = v->b[0]; p = SPTR(v);
            if (i < fl && fmt[i] == '!' && len) len = 1;
            while (len--) out_c((char)*p++);
        } else {
            for (j = i; j < fl && in_set("#.,+", fmt[j]); j++) ;
            using_num(fmt + i, (u8)(j - i), v->b);
        }
        while (j < fl) out_c((char)fmt[j++]);
        vsp--;
        if ((*tp != ';' && *tp != ',') || !tp[1] || tp[1] == ':' || tp[1] == K_ELSE) return;
        tp++;                                   /* a separator at the end stays for PRINT */
    }
}

/* ---- graphics helpers ----------------------------------------------------------------- */
/* x,y[,[pen][,ink mode]] then op 0 move, 1 plot, 2 line, +4 relative */
void loco_gra(u8 op)
{
    s16 x, y;
    x = eval_int();
    expect(',');
    y = eval_int();
    if (comma()) {
        if (*tp != ',' && !at_end()) hal_gpen((u8)arg(0, 15));
        if (comma()) hal_ginkmode((u8)arg(0, 3));
    }
    hal_gra(op, x, y);
}

/* ---- statements ------------------------------------------------------------------------ */
void loco_stmt(void)
{
    u8 x = *tp++, kind, *slot, i, *p, *s, rows[8];
    s16 a, b, c, d;
    val *v;
    u8 f[5];
    if (*tp == '#') loco_stream();
    switch (x) {
    case X_DATA:
        { u8 q = 0; while (*tp && (q || *tp != ':')) { if (*tp == '"') q ^= 1; tp++; } }
        return;
    case X_READ:
        for (;;) {
            slot = lvalue(&kind);
            read_item(kind, slot);
            if (!comma()) return;
        }
    case X_RESTORE:
        dptr = 0;
        dline = arena;
        if (!at_end()) dline = find_line(eval_u16n());
        return;
    case X_ON:
        if (*tp == K_EXT && tp[1] == X_ERROR && tp[2] == K_GOTO && tp[3] == T_LINE) {
            err_goto = *(u16 *)(tp + 4);                /* ON ERROR GOTO n (0: off) */
            tp += 6;
            return;
        }
        if (*tp == K_EXT) { skip_stmt(); return; }    /* ON SQ / ON BREAK: not supported */
        a = eval_int();
        x = *tp++;
        if (x != K_GOTO && x != K_GOSUB) { skip_stmt(); return; }
        for (i = 1;; i++) {
            if (*tp != T_LINE) error(E_SYNTAX);
            if ((s16)i == a) break;
            tp += 3;
            if (*tp != ',') return;                 /* out of range: carry on */
            tp++;
        }
        b = (s16)*(u16 *)(tp + 1);
        p = tp;
        while (*p == T_LINE || *p == ',') p += *p == ',' ? 1 : 3;
        if (x == K_GOSUB) gosub_push(p);
        goto_line((u16)b);
        return;
    case X_WHILE:
        p = tp - 2;                                 /* the WHILE token */
        eval_num(f);
        if (f[4]) {
            if (nwh && wst[nwh - 1].tp == p) return;
            if (nwh >= WSTK) error(E_COMPLEX);
            wst[nwh].tp = p; wst[nwh].line = curline; nwh++;
            return;
        }
        if (nwh && wst[nwh - 1].tp == p) nwh--;
        {   /* skip to the matching WEND */
            u8 depth = 0, t;
            for (;;) {
                t = *tp;
                if (!t) {
                    if (!curline || !curline[curline[0]]) error(E_WHILE);
                    curline += curline[0]; tp = curline + 3;
                    continue;
                }
                if (t == K_EXT && tp[1] == X_WHILE) depth++;
                else if (t == K_EXT && tp[1] == X_WEND) { if (!depth) { tp += 2; return; } depth--; }
                else if (t == K_REM) { while (*tp) tp++; continue; }
                skip_token();
            }
        }
    case X_WEND:
        if (!nwh) error(E_WEND);
        tp = wst[nwh - 1].tp; curline = wst[nwh - 1].line;   /* WHILE again */
        return;
    case X_DEF:
        if (*tp != K_EXT || tp[1] != X_FN) error(E_SYNTAX);
        tp += 2;
        kind = *tp;
        if (kind < T_NVAR || kind > T_SARR) error(E_SYNTAX);
        for (i = 0; i < nfn && fns[i].idx != tp[1]; i++) ;
        if (i == nfn) { if (nfn == NFN) error(E_MEM); nfn++; }
        fns[i].idx = tp[1]; fns[i].kind = kind; fns[i].p = tp + 2;
        skip_stmt();
        return;
    case X_RANDOMIZE:
        if (at_end()) f_from_u32(f, hal_time(), 0);
        else eval_num(f);
        randomize(f);
        return;
    case X_DEFINT: case X_DEFREAL:              /* DEFINT a-z,...: letters' default type */
        for (;;) {
            u8 lo, hi;
            if (*tp < T_NVAR || *tp > T_SARR) error(E_SYNTAX);
            lo = hi = (u8)var_name(tp[1])[1];
            tp += 2;
            if (*tp == '-') {
                if (tp[1] < T_NVAR || tp[1] > T_SARR) error(E_SYNTAX);
                hi = (u8)var_name(tp[2])[1];
                tp += 3;
            }
            for (i = 0, s = (u8 *)names; i < nvars; i++, s += *s + 1) {
                const char *nm = (const char *)s;
                if ((vkind[i] == T_NVAR || vkind[i] == T_NARR) && (u8)nm[1] >= lo && (u8)nm[1] <= hi && nm[(u8)nm[0]] != '%')
                    vint[i] = x == X_DEFINT;
            }
            if (!comma()) return;
        }
    case X_ERASE:                                   /* ERASE a,b$: forget the arrays */
        for (;;) {
            const char *nm;
            u8 k;
            if (*tp < T_NVAR || *tp > T_SARR) error(E_SYNTAX);
            nm = var_name(tp[1]);
            k = (u8)((*tp & 1) | T_NARR);           /* the array of that name */
            tp += 2;
            for (i = 0, s = (u8 *)names; i < nvars; i++, s += *s + 1)
                if (vkind[i] == k && *s == (u8)nm[0] && !memcmp(s + 1, nm + 1, *s)) vars[i][0] = vars[i][1] = 0;
            if (!comma()) return;
        }
    case X_CLEAR:
        if (*tp == K_INPUT) { tp++; hal_call(0xBD3D, 0, 0); return; }   /* CLEAR INPUT: KM FLUSH */
        clear_vars();
        return;
    case X_SYMBOL:
        if (*tp == K_EXT && tp[1] == X_AFTER) {
            tp += 2;
            if (!hal_symbol_after((u16)arg(0, 256))) error(E_ARG);
            return;
        }
        a = arg(0, 255);
        memset(rows, 0, 8);
        for (i = 0; i < 8 && comma(); i++) rows[i] = (u8)eval_int();
        if (!hal_symbol((u8)a, rows)) error(E_ARG);
        return;
    case X_EVERY:
    case X_AFTER:
        a = arg(0, 32767);
        b = 0;
        if (comma()) b = arg(0, 3);
        if (*tp++ != K_GOSUB || *tp != T_LINE) error(E_SYNTAX);
        ev_line[b] = *(u16 *)(tp + 1);
        tp += 3;
        ev_per[b] = x == X_EVERY ? (u32)a * 6 : 0;
        ev_due[b] = hal_time() + (u32)a * 6;
        ev_armed |= (u8)(1 << b);
        return;
    case X_RESUME:                                  /* RESUME [NEXT | line] */
        if (!err_busy) error(E_SYNTAX);
        err_busy = 0;
        if (*tp == K_NEXT) { tp = err_tp; curline = err_cl; skip_stmt(); return; }
        if (*tp == T_LINE) { goto_line(*(u16 *)(tp + 1)); return; }
        if (!at_end()) { goto_line((u16)eval_int()); return; }
        goto_line(err_line);
        return;
    case X_DI: ev_di = 1; return;
    case X_EI: ev_di = 0; return;
    case X_WINDOW:
        a = arg(1, 80); expect(','); b = arg(1, 80); expect(',');
        c = arg(1, 25); expect(','); d = arg(1, 25);
        hal_window((u8)a, (u8)b, (u8)c, (u8)d);
        if (!cur_stream) col = 0;
        return;
    case X_ORIGIN:
        a = eval_int(); expect(','); b = eval_int();
        hal_origin(a, b);
        if (comma()) {
            a = eval_int(); expect(','); b = eval_int(); expect(',');
            c = eval_int(); expect(','); d = eval_int();
            hal_gwin(a, b, c, d);
        }
        return;
    case X_MOVER: loco_gra(4); return;
    case X_PLOTR: loco_gra(5); return;
    case X_DRAWR: loco_gra(6); return;
    case X_CLG:
        if (!at_end()) hal_gpaper((u8)arg(0, 15));
        hal_clg();
        return;
    case X_GRAPHICS:
        x = *tp++;
        a = *tp == ',' ? -1 : arg(0, 15);           /* GRAPHICS PEN [pen][,mode] */
        if (x == K_PEN) { if (a >= 0) hal_gpen((u8)a); if (comma()) arg(0, 1); }
        else if (x == K_PAPER) hal_gpaper((u8)a);
        else error(E_SYNTAX);
        return;
    case X_TAG: case X_TAGOFF:
        hal_tag(x == X_TAG);
        return;
    case X_FILL:
        a = arg(0, 15);
        hal_fill((u8)a, arr_top, (u16)(str_bot - arr_top));
        return;
    case X_FRAME:
        hal_frame();
        return;
    case X_SPEED:
        x = *tp++;
        if (x == K_INK) { a = arg(1, 255); expect(','); b = arg(1, 255); hal_flash((u8)a, (u8)b); return; }
        skip_stmt();                                /* SPEED KEY / WRITE */
        return;
    case X_CALL:            /* CALL addr[,args]: A = count, IX -> args, last first */
        {
            static u16 blk[32];                 /* filled from the end: blk[32-n] is the last */
            static u8 sd[8][3];
            u16 addr = eval_u16n(), *w = blk + 32;
            u8 n = 0, ns = 0;
            while (comma()) {
                if (++n > 32) error(E_ARG);
                if (*tp == '@') {               /* @var: the address of its value */
                    tp++;
                    *--w = (u16)(unsigned long)lvalue(&kind);
                    continue;
                }
                eval();
                v = TOP;
                if (v->t) {                     /* a string: its descriptor */
                    if (ns == 8) error(E_ARG);
                    memcpy(sd[ns], v->b, 3);
                    *--w = (u16)(unsigned long)sd[ns++];
                } else *--w = val_u16(v->b);
                vsp--;
            }
            if (hal_owned(addr, 1)) error(E_MEM);   /* into Compact's own code or data */
            hal_call(addr, n, w);
        }
        return;
    case X_MEMORY:                                  /* MEMORY n: HIMEM = n */
        {
            u16 v = eval_u16n();
            p = v == 0xFFFF ? DBUF : (u8 *)(unsigned long)(v + 1UL);
        }
#ifdef CB_NATIVE16
        if (p < arena) return;                      /* below BASIC's RAM: accepted, HIMEM stays;
                                                       POKE, CALL and LOAD into Compact's RAM fail */
#endif
        if (!f_open) f_buf[0] = f_buf[1] = 0;       /* taken again below the new HIMEM */
        else for (i = 0; i < 2; i++) if (f_buf[i] && p > f_buf[i]) p = f_buf[i];   /* open files keep theirs */
        loco_reserve(0, p);
        return;
    case X_DEG: deg_mode = 1; return;
    case X_RAD: deg_mode = 0; return;
    case X_RELEASE:
        hal_release((u8)arg(0, 7));
        return;
    case X_LINE:                                    /* LINE INPUT: one string, the whole line */
        if (*tp == K_INPUT) { tp++; if (*tp == '#') loco_stream(); line_in = 1; do_input(); line_in = 0; return; }
        error(E_SYNTAX);
    }
    if (x >= X_OPENIN && x <= X_CAT) { loco_file(x); return; }
    if (x < X_FIRSTFN) { skip_stmt(); return; }     /* KEY, MEMORY, ZONE, ... */
    error(E_SYNTAX);
}

/* ---- functions ------------------------------------------------------------------------- */
static void fn_call(void)
{
    u8 kind = *tp, idx = tp[1], i, di, base, n = 0, *q, *save, tmp[5];
    if (kind < T_NVAR || kind > T_SARR) error(E_SYNTAX);
    tp += 2;
    for (di = 0; di < nfn && fns[di].idx != idx; di++) ;
    if (di == nfn) error(E_FN);
    base = vsp;
    if (*tp == '(') {
        tp++;
        for (;;) { eval(); n++; if (*tp != ',') break; tp++; }
        close();
    }
    /* swap each argument with its parameter variable: the old values wait on
       the value stack, where the string collector sees them */
    q = fns[di].p;
    if (*q == '(') {
        q++;
        for (i = 0; i < n; i++) {
            if ((*q != T_NVAR && *q != T_SVAR) || (*q == T_SVAR) != vstk[base + i].t) error(E_TYPE);
            memcpy(tmp, vars[q[1]], 5);
            memcpy(vars[q[1]], vstk[base + i].b, 5);
            memcpy(vstk[base + i].b, tmp, 5);
            q += 2;
            if (*q == ',') q++;
        }
        if (*q != ')') error(E_ARG);
        q++;
    } else if (n) error(E_ARG);
    if (*q != '=') error(E_SYNTAX);
    save = tp;
    tp = q + 1;
    eval();
    tp = save;
    if ((TOP->t != 0) != (kind == T_SVAR || kind == T_SARR)) error(E_TYPE);
    q = fns[di].p + 1;
    for (i = 0; i < n; i++) { memcpy(vars[q[1]], vstk[base + i].b, 5); q += 3; }
    vstk[base] = vstk[vsp - 1];
    vsp = (u8)(base + 1);
}

void loco_fn(void)
{
    u8 x = *tp++, *p, *s, len, l2, i, f[5];
    s16 a, b;
    val *v;
    u32 u;
    switch (x) {
    case X_RND:
        a = 1;
        if (*tp == '(') {
            tp++; eval_num(f); close();
            if (!f[4]) a = 0;
            else if (f[3] & 0x80) randomize(f);
        }
        if (a) rnd_step();
        f_copy(pushn()->b, rnd_last);
        return;
    case X_INKEY:
        a = arg1();
        if (a < 0 || a > 79) error(E_ARG);
        push_int(hal_key((u8)a));
        return;
    case X_JOY: push_int(hal_joy((u8)arg1())); return;
    case X_TEST: case X_TESTR:
        paren(); a = eval_int(); expect(','); b = eval_int(); close();
        push_int(hal_gra(x == X_TEST ? 3 : 7, a, b));
        return;
    case X_XPOS: push_int(hal_gpos(0)); return;
    case X_YPOS: push_int(hal_gpos(1)); return;
    case X_REMAIN:
        a = arg1() & 3;
        b = 0;
        if (ev_armed & (1 << a)) {
            u32 d = ev_due[a] - hal_time();
            if ((s32)d > 0) b = (s16)(d / 6);
            ev_armed &= (u8)~(1 << a);
        }
        push_int(b);
        return;
    case X_PI:
        f_copy(pushn()->b, c_pi);
        return;
    case X_HIMEM:
        v = pushn(); f_from_u32(v->b, (u16)(unsigned long)(str_top - 1), 0);
        return;
    case X_FRE:
        if (*tp == '(') { paren(); eval(); vsp--; close(); }
        v = pushn(); f_from_u32(v->b, (u16)(str_bot - arr_top), 0);
        return;
    case X_ERR: push_int(err_code); return;
    case X_EOF: push_int(loco_eof()); return;
    case X_ERL: push_int((s16)err_line); return;
    case X_FN:
        fn_call();
        return;
    case X_POS: case X_VPOS:
        paren();
        if (*tp == '#') { tp++; eval_int(); }
        close();
        push_int(hal_pos(x == X_VPOS));
        return;
    case X_COPYCHR:                                 /* COPYCHR$(#s): "" if not recognised */
        paren();
        expect('#');
        a = arg(0, 7);
        close();
        hal_stream((u8)a);
        b = hal_rdchar();
        hal_stream(cur_stream);
        if (b < 0) { str_push(arena, 0); return; }
        len = (u8)b;
        push_str_copy(&len, 1);
        return;
    case X_SQ:
        a = arg1();
        push_int(hal_sq((u8)a));
        return;
    case X_MAX: case X_MIN:
        paren();
        eval();
        while (comma()) {
            eval();
            if (TOP->t || TOP[-1].t) error(E_TYPE);
            if ((f_cmp(TOP->b, TOP[-1].b) > 0) == (x == X_MAX)) TOP[-1] = *TOP;
            vsp--;
        }
        close();
        return;
    case X_STRING: case X_SPACE:
        paren();
        a = arg(0, 255);
        b = ' ';
        if (x == X_STRING) {
            expect(',');
            eval();
            if (TOP->t) { if (!TOP->b[0]) error(E_ARG); b = *SPTR(TOP); }
            else { b = f_to_s16(TOP->b); if (b < 0 || b > 255) error(E_ARG); }
            vsp--;
        }
        close();
        p = str_alloc((u8)a);
        memset(p, b, (u8)a);
        str_push(p, (u8)a);
        return;
    case X_UPPER: case X_LOWER:
        paren();
        s = str_arg(&len);
        close();
        p = str_alloc(len);                         /* may move the source */
        s = SPTR(TOP);
        for (i = 0; i < len; i++) {
            u8 c = s[i];
            if (x == X_UPPER ? (c >= 'a' && c <= 'z') : (c >= 'A' && c <= 'Z')) c ^= 0x20;
            p[i] = c;
        }
        TOP->b[0] = len; SSET(TOP, p);
        return;
    case X_HEX: case X_BIN:
        paren();
        eval_num(f);
        a = f_isint(f, &u) ? (s16)(u16)u : f_to_s16(f);
        b = 0;
        if (comma()) b = arg(0, 16);
        close();
        push_based((u16)a, x == X_HEX ? 4 : 1, (u8)b);
        return;
    case X_INSTR:
        paren();
        a = 1;
        eval();
        if (!TOP->t) { a = f_to_s16(TOP->b); vsp--; if (a < 1 || a > 255) error(E_ARG); expect(','); eval(); if (!TOP->t) error(E_TYPE); }
        expect(',');
        str_arg(&l2);
        close();
        v = TOP - 1;
        len = v->b[0];
        s = SPTR(v); p = SPTR(TOP);
        b = 0;
        for (i = (u8)(a - 1); (u16)i + l2 <= len; i++)
            if (!memcmp(s + i, p, l2)) { b = i + 1; break; }
        vsp -= 2;
        push_int(b);
        return;
    }
    /* numeric functions of one argument: ATN TAN FIX ROUND CINT CREAL UNT */
    paren();
    eval_num(f);
    v = pushn();
    p = v->b;
    f_copy(p, f);
    switch (x) {
    case X_ATN: f_atn(p); rad2deg(p); break;
    case X_TAN: {
        u8 c[5];
        deg2rad(p);
        f_copy(c, p); f_cos(c); f_sin(p);
        if (!c[4]) error(E_DIV0);
        f_div(p, c);
        break;
    }
    case X_FIX: f_fixround(p, 0, 0); break;
    case X_ROUND: f_fixround(p, comma() ? arg(-39, 39) : 0, 1); break;
    case X_CINT: f_fixround(p, 0, 1); (void)f_to_s16(p); break;
    case X_UNT: if (f_isint(p, &u)) f_from_s16(p, (s16)(u16)u); break;
    case X_CREAL: break;
    default: error(E_SYNTAX);
    }
    close();
}

#endif
