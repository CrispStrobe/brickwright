/* CrispBASIC Compact -- portable C89 BASIC interpreter core. */
#ifndef CBASIC_H
#define CBASIC_H

#include <setjmp.h>

/* Banked builds (hal/cpc/build.sh banked): generated headers rename every
   call that crosses a ROM bank to its RAM trampoline (tools/bank.mjs). */
#if defined(CB_BANK_HOT)
#include "bank_hot.h"
#elif defined(CB_BANK_COLD)
#include "bank_cold.h"
#elif defined(CB_BANK_ROM3)
#include "bank_rom3.h"
#elif defined(CB_BANK_COMMON)
#include "bank_common.h"
#endif

typedef unsigned char u8;
typedef signed char s8;
typedef unsigned short u16;
typedef short s16;
/* 16-bit targets (SDCC Z80/6502, cc65, llvm-mos): native pointers, 32-bit long */
#if defined(__SDCC) || defined(__CC65__) || defined(__mos__)
#define CB_NATIVE16 1
#endif
#ifdef CB_NATIVE16
typedef unsigned long u32;
typedef long s32;
#else
typedef unsigned int u32;
typedef int s32;
#endif

#ifndef ARENA_SIZE
#define ARENA_SIZE 9216
#endif
#ifndef MAXVARS
#define MAXVARS 128
#endif
#ifndef NAMESZ
#define NAMESZ 640
#endif
#define VSTK 16
#define FORSTK 8
#define GOSTK 24
#define LINEMAX 255

/* ---- HAL: see hal.h ---- */
#include "hal.h"

/* ---- floating point: 5 bytes, little-endian 32-bit mantissa with the
   sign in bit 31 (implicit leading 1), byte 4 = exponent biased by 128,
   value = 0.1mmm..(bin) * 2^(e-128); e==0 means zero. ---- */
#define FSZ 5
extern u32 fa_m, fb_m;
extern s16 fa_e, fb_e;
extern u8  fa_s, fb_s;
void f_unpa(const u8 *p);
void f_unpb(const u8 *p);
void f_packa(u8 *p);
void f_norma(void);
void f_zero(u8 *p);
void f_copy(u8 *d, const u8 *s);
void f_add(u8 *a, const u8 *b);
void f_sub(u8 *a, const u8 *b);
void f_mul(u8 *a, const u8 *b);
void f_div(u8 *a, const u8 *b);
s8   f_cmp(const u8 *a, const u8 *b);
void f_neg(u8 *a);
void f_from_s16(u8 *p, s16 v);
void f_from_u32(u8 *p, u32 v, u8 neg);
s16  f_to_s16(const u8 *p);      /* rounds, error if out of range */
void f_floor(u8 *p);
u8   f_isint(const u8 *p, u32 *out); /* exact non-negative integer < 2^32? */
void f_scale10(u8 *p, s16 n);
const char *f_parse(const char *s, u8 *out);
u8   f_tostr(const u8 *p, char *out); /* no leading blank; returns length */
void f_sqr(u8 *p);
void f_sin(u8 *p);
void f_cos(u8 *p);
void f_exp(u8 *p);
void f_log(u8 *p);
void f_pow(u8 *a, const u8 *b);
#ifdef CB_LOCO
void f_atn(u8 *p);                        /* fmath.c */
void f_fixround(u8 *p, s16 n, u8 round);  /* FIX; ROUND to n decimals */
#endif

/* ---- errors ---- */
enum { E_SYNTAX = 1, E_TYPE, E_DIV0, E_OVERFLOW, E_MEM, E_LINE, E_NEXT,
       E_RETURN, E_RANGE, E_ARG, E_DIM, E_COMPLEX, E_STRLEN, E_BREAK };
void error(u8 code);

/* ---- tokens ---- */
#define T_NUM   0x01   /* + 5 byte float */
#define T_LINE  0x02   /* + u16 line number */
#define T_BYTE  0x03   /* CB_LOCO: + u8, an integer constant 0..255 */
#define T_NVAR  0x10   /* + var index */
#define T_SVAR  0x11
#define T_NARR  0x12
#define T_SARR  0x13
enum {
  K_PRINT = 0x80, K_LET, K_IF, K_THEN, K_ELSE, K_FOR, K_TO, K_STEP, K_NEXT,
  K_GOTO, K_GOSUB, K_RETURN, K_END, K_STOP, K_INPUT, K_DIM, K_REM, K_LIST,
  K_RUN, K_NEW, K_CLS,
  K_MODE, K_INK, K_BORDER, K_PEN, K_PAPER, K_PLOT, K_DRAW, K_MOVE, K_LOCATE,
  K_SOUND, K_ENV, K_ENT,
  K_AND, K_OR, K_NOT, K_MOD,
  K_SIN, K_COS, K_SQR, K_INT, K_ABS, K_SGN, K_EXP, K_LOG,
  K_LEN, K_LEFT, K_RIGHT, K_MID, K_CHR, K_STR, K_VAL, K_ASC,
  K_TIME, K_INKEY,
  K_LE, K_GE, K_NE,
  K_POKE, K_PEEK,      /* only tokenized with HAL_HAS_PEEKPOKE */
  K_EXT,               /* CB_LOCO: + one byte, an X_ keyword (loco.c) */
  K_LAST
};
#define K_FIRSTFN K_SIN

/* ---- values ---- */
typedef struct { u8 t; u8 b[5]; } val;   /* t: 0 number, 1 string(b[0]=len,b[1..2]=ptr) */
extern val vstk[VSTK];
extern u8 vsp;
#define TOP (&vstk[vsp - 1])
/* 16-bit pointers: native on the Z80 and 6502, arena offsets on 32/64-bit hosts */
#ifdef CB_NATIVE16
#define GETP(d) (*(u8 **)(d))
#define SETP(d, p) (*(u8 **)(d) = (u8 *)(p))
#define ARRP(i) (*(u8 **)vars[i])
#else
#define GETP(d) (arena + *(u16 *)(d))
#define SETP(d, p) (*(u16 *)(d) = (u16)((u8 *)(p) - arena))
#define ARRP(i) (*(u16 *)vars[i] ? arena + *(u16 *)vars[i] : (u8 *)0)
#endif
#define SPTR(v) GETP(&(v)->b[1])
#define SSET(v, p) SETP(&(v)->b[1], p)

/* ---- memory ---- */
extern u8 arena[ARENA_SIZE];
extern u8 *prog_end;   /* first byte after program (terminating 0 line) */
extern u8 *arr_top;
extern u8 *str_bot;
#define DBUF (arena + ARENA_SIZE - (LINEMAX + 1))  /* the direct-mode line: top of the arena */
#ifdef CB_LOCO
extern u8 *str_top;    /* top of the string heap: DBUF, or lower after MEMORY */
#define STR_TOP str_top
#else
#define STR_TOP DBUF
#endif

extern u8 vars[MAXVARS][5];
extern u8 vkind[MAXVARS];
#ifdef CB_LOCO
extern u8 vint[MAXVARS];
#endif
extern u8 nvars;
extern char names[NAMESZ];

/* ---- interpreter state ---- */
extern u8 *tp;        /* text pointer */
extern u8 *curline;   /* current line, 0 = direct */

/* tokenizer / lines */
u8   tokenize(const char *src, u8 *dst);
void list_line(u8 *line);
void store_line(u16 num, const char *rest);
u8  *find_line(u16 n);
void clear_vars(void);
void new_prog(void);
const char *var_name(u8 idx);
void skip_token(void);

/* expressions */
void eval(void);          /* pushes one value */
void eval_num(u8 *out);   /* evaluates numeric expression into out */
s16  eval_int(void);
u16  eval_u16(void);      /* HAL_HAS_PEEKPOKE: address 0..65535 or -32768..-1 */
void expect(u8 c);
void pop_str(u8 *desc);   /* pops string into 3-byte desc */

/* strings */
u8  *str_alloc(u8 len);
void str_push(const u8 *p, u8 len);
void push_str_copy(const u8 *p, u8 len); /* allocates + copies */
void fn_string(u8 tok);

/* variables */
u8 *arr_elem(u8 idx, u8 isstr);  /* parses (index) at tp */

/* output */
extern u8 col;
void out_c(char c);
void out_s(const char *s);
void out_n(const u8 *f);
void out_u(u16 v);

/* statements (stmt.c) */
void run_loop(void);
void run_prog(void);
void do_let(void);
u8  *lvalue(u8 *kind);
extern u8 running;
u8   toklen(const u8 *p);

/* screen, graphics, sound and clock keywords (machine.c) */
void do_machine(u8 tok);   /* MODE .. ENT; tp after the token */
void fn_machine(u8 tok);   /* TIME, INKEY$: pushes the value */

#ifdef CB_LOCO
/* Locomotive BASIC extensions (loco.c, cold): keywords stored as K_EXT
   followed by X_FIRST + their index in the extension table */
enum {
  X_FIRST = 0x80,
  /* statements */
  X_DATA = X_FIRST, X_READ, X_RESTORE, X_ON, X_WHILE, X_WEND, X_DEF, X_RANDOMIZE,
  X_DEFINT, X_DEFREAL, X_DEFSTR, X_CLEAR, X_KEY, X_SYMBOL, X_AFTER, X_EVERY,
  X_DI, X_EI, X_WINDOW, X_ORIGIN, X_DRAWR, X_PLOTR, X_MOVER, X_CLG,
  X_GRAPHICS, X_TAG, X_TAGOFF, X_FILL, X_FRAME, X_SPEED, X_CALL, X_CURSOR,
  X_MEMORY, X_ZONE, X_TRON, X_TROFF, X_ERASE, X_LINE, X_DEG, X_RAD,
  X_RELEASE, X_ERROR, X_RESUME, X_WAIT, X_OUT, X_MASK,
  X_OPENIN, X_OPENOUT, X_CLOSEIN, X_CLOSEOUT, X_WRITE, X_LOAD, X_SAVE, X_CHAIN,
  X_MERGE, X_CAT, X_WIDTH,
  /* functions (and words used inside other statements) */
  X_RND, X_INKEY, X_JOY, X_TEST, X_TESTR, X_XPOS, X_YPOS, X_REMAIN,
  X_ATN, X_TAN, X_FIX, X_ROUND, X_MAX, X_MIN, X_PI, X_STRING,
  X_SPACE, X_INSTR, X_UPPER, X_LOWER, X_HEX, X_BIN, X_TAB, X_SPC,
  X_USING, X_POS, X_VPOS, X_SQ, X_FN, X_CINT, X_CREAL, X_HIMEM,
  X_FRE, X_ERR, X_ERL, X_XOR, X_UNT, X_COPYCHR, X_EOF,
  X_LAST
};
#define X_FIRSTFN X_RND
#define E_DATA  (E_BREAK + 1)   /* DATA exhausted */
#define E_WEND  (E_BREAK + 2)   /* Unexpected WEND */
#define E_WHILE (E_BREAK + 3)   /* WEND missing */
#define E_FN    (E_BREAK + 4)   /* Unknown user function */
#define E_NOFILE (E_BREAK + 5)  /* File not open */
#define E_EOF   (E_BREAK + 6)   /* EOF met */
#define E_FTYPE (E_BREAK + 7)   /* File type error */
#define E_FOPEN (E_BREAK + 8)   /* File already open */
#define E_NOTFOUND (E_BREAK + 9) /* File not found */
void loco_stmt(void);          /* tp after K_EXT */
void loco_fn(void);            /* tp after K_EXT: pushes the value */
void loco_print(void);         /* TAB/SPC/USING inside PRINT; tp at K_EXT */
void loco_events(void);        /* EVERY/AFTER timers due: GOSUB */
void loco_reset(void);         /* RUN, CLEAR */
void loco_stream0(void);       /* back to stream #0 after a statement */
void loco_stream(void);        /* "#n[,]" before a statement's arguments */
u8  *loco_find(u8 *p, u8 x);   /* next K_EXT x token from p, across lines */
u8   gosub_push(u8 *ret);      /* stmt.c: push a GOSUB frame returning to ret; the new depth */
void loco_gra(u8 op);
u16  eval_u16n(void);          /* loco.c: 0..65535 or -32768..-1 as 16 bits */
const char *loco_num(const char *s, u8 *out);   /* &hex/&X binary or decimal */          /* x,y[,pen[,ink mode]]: 0 move 1 plot 2 line, +4 relative */
void goto_line(u16 n);         /* stmt.c */
extern u8 ev_armed;            /* nonzero while an EVERY/AFTER timer runs */
extern u8 ev_depth;            /* GOSUB depth + 1 inside an event handler, else 0 */
extern u8 cur_stream;          /* stream a statement selected with #n */
extern u8 deg_mode;            /* DEG: SIN/COS/TAN/ATN in degrees */
extern u16 err_goto;           /* ON ERROR GOTO line, 0 = none */
extern u8 err_busy;            /* 1: an error was trapped, 2: its handler runs */
void loco_trap(u8 code);       /* record an error for ON ERROR GOTO */
void loco_mid(void);           /* MID$(...)= */
u8  *loco_reserve(u16 n, u8 *top);  /* HIMEM to top (0: lower it by n): the new top */
/* files (files.c, ROM 3 when banked): stream #9 */
void loco_file(u8 x);          /* OPENIN .. CAT, and K_RUN for RUN "file"; tp after the keyword */
s16  loco_eof(void);           /* EOF: -1 at the end of the input file or with none open */
u8   file_line(u8 *buf, u8 max);   /* the next line of the input file into buf; 1 */
void file_putc(char c);        /* out_c on stream #9 */
extern u8 line_in;             /* LINE INPUT: the whole line into one string */
extern u8 f_open;              /* files.c: bit 0 input file open, bit 1 output */
extern u8 *f_buf[2];           /* files.c: the HAL's file buffers (below HIMEM), 0 = none yet */
void run_restart(u16 line);    /* stmt.c: run the program from line (0: the start) in the current run loop */
#endif

/* cold statements and the REPL (repl.c) */
void do_input(void);
void do_dim(void);
void list_prog(void);
extern u8 ibuf[LINEMAX + 1];
extern jmp_buf errjb;
#ifdef CB_BANKED
void bank_longjmp(jmp_buf jb, int v);  /* hal/cpc/bank.s: back to the REPL bank */
#define CB_LONGJMP(jb) bank_longjmp(jb, 1)
#else
#define CB_LONGJMP(jb) longjmp(jb, 1)
#endif

#endif
