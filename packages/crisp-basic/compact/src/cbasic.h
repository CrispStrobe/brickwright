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
#elif defined(CB_BANK_COMMON)
#include "bank_common.h"
#endif

typedef unsigned char u8;
typedef signed char s8;
typedef unsigned short u16;
typedef short s16;
#ifdef __SDCC
typedef unsigned long u32;
typedef long s32;
#else
typedef unsigned int u32;
typedef int s32;
#endif

#ifndef ARENA_SIZE
#define ARENA_SIZE 9216
#endif
#define MAXVARS 128
#define NAMESZ 640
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

/* ---- errors ---- */
enum { E_SYNTAX = 1, E_TYPE, E_DIV0, E_OVERFLOW, E_MEM, E_LINE, E_NEXT,
       E_RETURN, E_RANGE, E_ARG, E_DIM, E_COMPLEX, E_STRLEN };
void error(u8 code);

/* ---- tokens ---- */
#define T_NUM   0x01   /* + 5 byte float */
#define T_LINE  0x02   /* + u16 line number */
#define T_NVAR  0x10   /* + var index */
#define T_SVAR  0x11
#define T_NARR  0x12
#define T_SARR  0x13
enum {
  K_PRINT = 0x80, K_LET, K_IF, K_THEN, K_ELSE, K_FOR, K_TO, K_STEP, K_NEXT,
  K_GOTO, K_GOSUB, K_RETURN, K_END, K_STOP, K_INPUT, K_DIM, K_REM, K_LIST,
  K_RUN, K_NEW, K_CLS,
  K_AND, K_OR, K_NOT, K_MOD,
  K_SIN, K_COS, K_SQR, K_INT, K_ABS, K_SGN, K_EXP, K_LOG,
  K_LEN, K_LEFT, K_RIGHT, K_MID, K_CHR, K_STR, K_VAL, K_ASC,
  K_LE, K_GE, K_NE, K_LAST
};
#define K_FIRSTFN K_SIN

/* ---- values ---- */
typedef struct { u8 t; u8 b[5]; } val;   /* t: 0 number, 1 string(b[0]=len,b[1..2]=ptr) */
extern val vstk[VSTK];
extern u8 vsp;
#define TOP (&vstk[vsp - 1])
/* 16-bit pointers: native on the Z80, arena offsets on 32/64-bit hosts */
#ifdef __SDCC
#define GETP(d) (*(u8 **)(d))
#define SETP(d, p) (*(u8 **)(d) = (p))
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
#define STR_TOP (arena + ARENA_SIZE - (LINEMAX + 1))
#define DBUF STR_TOP   /* direct-mode line lives at the top of the arena */

extern u8 vars[MAXVARS][5];
extern u8 vkind[MAXVARS];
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
