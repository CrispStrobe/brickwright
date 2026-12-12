/* files.c -- the Locomotive BASIC file keywords of CrispBASIC Compact
   (CB_LOCO): OPENIN/OPENOUT, CLOSEIN/CLOSEOUT, stream #9 for PRINT, WRITE,
   INPUT and LINE INPUT, EOF, LOAD, SAVE, RUN "file", CHAIN [MERGE], MERGE
   and CAT, over the HAL_HAS_FILES hooks (hal.h). Programs are loaded and
   saved as ASCII text, one numbered line per line; LOAD "file",addr and SAVE
   "file",B,start,length[,entry] move binary files. Without the hooks every
   file keyword reports "File not found". Cold code (ROM 3 in the
   firmware-hosted cpc-fw build). */
#include "cbasic.h"
#include <string.h>

#ifdef CB_LOCO

#ifndef HAL_HAS_FILES
#define HAL_FILE_BUF 0
#define hal_fopen(o, n, l, b)           ((void)(n), (void)(b), E_NOTFOUND)
#define hal_fgetc()                     (-1)
#define hal_feof()                      1
#define hal_fputc(c)                    ((void)(c))
#define hal_fclose(o)                   ((void)(o))
#define hal_fload(n, l, a, b)           ((void)(n), (void)(a), (void)(b), E_NOTFOUND)
#define hal_fsave(n, l, a, k, e, b)     ((void)(n), (void)(a), (void)(k), (void)(e), (void)(b), E_NOTFOUND)
#define hal_fcat(b)                     ((void)(b), E_NOTFOUND)
#endif

u8 f_open;                      /* bit 0: an input file is open, bit 1: an output file */
u8 *f_buf[2];                   /* the HAL's buffers, below HIMEM once used */
static u8 fname[16], flen;

/* ---- HIMEM: the top of the string space (MEMORY, the file buffers) ---- */
static void str_move(u8 *d)     /* a string above the new top: copy it below */
{
    u8 *p, *n;
    if (!d[0]) return;
    p = GETP(d + 1);
    if (p < str_top || p >= DBUF) return;
    n = str_alloc(d[0]);
    memcpy(n, p, d[0]);
    SETP(d + 1, n);
}
/* MEMORY, file buffers: the string space ends at top (0: n bytes below the
   current top); "Memory full" below the program and its arrays. Strings
   above the new top move below it; variables stay. */
u8 *loco_reserve(u16 n, u8 *top)
{
    u8 i, *a;
    u16 k;
    if (!top) top = str_top - n;
#ifdef CB_NATIVE16
    if (top > DBUF) top = DBUF;
#else
    if (top > DBUF || top < arena) top = DBUF;  /* hosts: no such address */
#endif
    if (top < arr_top + 1 || (u16)(top - arr_top) < 64) error(E_MEM);
    str_top = top;
    if (str_bot > top) str_bot = top;
    for (i = 0; i < nvars; i++) {
        if (vkind[i] == T_SVAR) str_move(vars[i]);
        else if (vkind[i] == T_SARR && (a = ARRP(i)) != 0)
            for (k = *(u16 *)a, a += 2; k--; a += 3) str_move(a);
    }
    return top;
}

static u8 at_end(void) { u8 c = *tp; return c == 0 || c == ':' || c == K_ELSE; }
static void check(u8 e) { if (e) error(e); }

/* the file name: a string expression */
static void get_name(void)
{
    eval();
    if (!TOP->t) error(E_TYPE);
    flen = TOP->b[0] > sizeof fname ? sizeof fname : TOP->b[0];
    memcpy(fname, SPTR(TOP), flen);
    vsp--;
}

/* the HAL's buffer for input (0) or output (1): HAL_FILE_BUF bytes taken
   from the top of the string space the first time */
static u8 *fbuf(u8 out)
{
#if HAL_FILE_BUF
    if (!f_buf[out]) f_buf[out] = loco_reserve(HAL_FILE_BUF, 0);
    return f_buf[out];
#else
    (void)out;
    return 0;
#endif
}

static void fclose_(u8 out)
{
    if (f_open & (1 << out)) { hal_fclose(out); f_open &= (u8)~(1 << out); }
}

static void fopen_(u8 out)
{
    if (f_open & (1 << out)) error(E_FOPEN);
    check(hal_fopen(out, fname, flen, fbuf(out)));
    f_open |= (u8)(1 << out);
}

u8 file_line(u8 *buf, u8 max)
{
    u8 n = 0;
    int c;
    if (!(f_open & 1)) error(E_NOFILE);
    if (hal_feof()) error(E_EOF);
    while ((c = hal_fgetc()) >= 0 && c != '\n')
        if (c != '\r' && n < max) buf[n++] = (u8)c;
    buf[n] = 0;
    return 1;
}

void file_putc(char c)
{
    if (!(f_open & 2)) error(E_NOFILE);
    if (c == '\n') { hal_fputc('\r'); hal_fputc('\n'); col = 0; return; }
    hal_fputc((u8)c);
    col++;
}

s16 loco_eof(void)
{
    return !(f_open & 1) || hal_feof() ? -1 : 0;
}

/* the program in the open input file, line by line: replaces the program
   (merge 0) or is merged into it */
static void read_prog(u8 merge)
{
    u8 *p;
    u16 n;
    if (!merge) new_prog();
    while (!hal_feof()) {
        file_line(ibuf, LINEMAX - 1);
        p = ibuf;
        while (*p == ' ') p++;
        if ((u8)(*p - '0') >= 10) continue;
        n = 0;
        while ((u8)(*p - '0') < 10) n = n * 10 + (u16)(*p++ - '0');
        store_line(n, (char *)p);
    }
    fclose_(0);
}

/* WRITE [#s,]a,b$,...: strings quoted, numbers without blanks, commas between */
static void write_list(void)
{
    val *v;
    u8 n, *p;
    char b[20];
    while (!at_end()) {
        eval();
        v = TOP;
        if (v->t) {
            out_c('"');
            for (n = v->b[0], p = SPTR(v); n--; ) out_c((char)*p++);
            out_c('"');
        } else {
            f_tostr(v->b, b);
            out_s(b);
        }
        vsp--;
        if (*tp != ',' && *tp != ';') break;
        tp++;
        if (!at_end()) out_c(',');
    }
    out_c('\n');
}

/* tp after the keyword (x: X_OPENIN .. X_CAT, or K_RUN for RUN "file") */
void loco_file(u8 x)
{
    u8 out = x == X_OPENOUT || x == X_CLOSEOUT, merge = x == X_MERGE, e;
    u16 a, n, ent;
    switch (x) {
    case X_OPENIN: case X_OPENOUT:
        get_name();
        fopen_(out);
        return;
    case X_CLOSEIN: case X_CLOSEOUT:
        fclose_(out);
        return;
    case X_WRITE:
        write_list();
        return;
    case X_CAT:
        check(hal_fcat(fbuf(0)));
        return;
    case X_SAVE:                                /* SAVE "f"[,A|P|B,start,length[,entry]] */
        get_name();
        if (*tp == ',') {
            tp++;
            if (*tp != T_NVAR) error(E_SYNTAX);
            e = (u8)var_name(tp[1])[1];
            tp += 2;
            if (e == 'B') {
                expect(',');
                a = eval_u16n(); expect(',');
                n = eval_u16n();
                ent = 0;
                if (*tp == ',') { tp++; ent = eval_u16n(); }
                check(hal_fsave(fname, flen, a, n, ent, fbuf(1)));
                return;
            }
            if (e != 'A' && e != 'P') error(E_ARG);
        }
        fopen_(1);                              /* as text: LIST into the file */
        e = cur_stream;
        cur_stream = 9;
        list_prog();
        cur_stream = e;
        fclose_(1);
        return;
    case X_CHAIN:
        if (*tp == K_EXT && tp[1] == X_MERGE) { tp += 2; merge = 1; }
        /* fall through */
    case X_LOAD: case X_MERGE: case K_RUN:
        get_name();
        a = 0;
        if (*tp == ',') { tp++; if (*tp != ',') a = eval_u16n(); }   /* LOAD address, CHAIN line */
        fclose_(0);
        if (x == X_LOAD && a) { check(hal_fload(fname, flen, a, fbuf(0))); return; }
        e = hal_fopen(0, fname, flen, fbuf(0));
        if (e == E_FTYPE && x != X_MERGE && !merge) {   /* a binary file: to its own address */
            check(hal_fload(fname, flen, 0, fbuf(0)));
            if (x != X_LOAD) error(E_FTYPE);
            return;
        }
        check(e);
        f_open |= 1;
        read_prog(merge);
        if (x == X_LOAD || x == X_MERGE) { run_restart(0xFFFF); return; }
        if (!merge) { clear_vars(); loco_reset(); }
        run_restart(x == X_CHAIN ? a : 0);
        return;
    }
}

#endif
