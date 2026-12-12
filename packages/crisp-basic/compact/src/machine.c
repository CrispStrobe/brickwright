/* machine.c -- screen, graphics, sound and clock keywords: MODE, INK,
   BORDER, PEN, PAPER, LOCATE, PLOT, DRAW, MOVE, SOUND, ENV, ENT and the functions
   TIME and INKEY$. Thin wrappers over the optional HAL hooks (hal.h); the
   argument order and ranges follow the documented Locomotive BASIC forms.
   Without a hook a statement still checks its arguments and does nothing.
   Cold code (ROM 2 when banked; ROM 3 in the firmware-hosted cpc-fw build). */
#include "cbasic.h"

#ifndef HAL_HAS_GRAPHICS
#define hal_mode(m)      ((void)(m))
#define hal_ink(p, c)    ((void)(p), (void)(c))
#define hal_border(c)    ((void)(c))
#define hal_pen(p)       ((void)(p))
#define hal_paper(p)     ((void)(p))
#define hal_locate(x, y) ((void)(x), (void)(y))
#define hal_gpen(p)      ((void)(p))
#define hal_move(x, y)   ((void)(x), (void)(y))
#define hal_plot(x, y)   ((void)(x), (void)(y))
#define hal_draw(x, y)   ((void)(x), (void)(y))
#endif

/* an integer argument in lo..hi, else "Improper argument" */
static s16 arg(s16 lo, s16 hi)
{
    s16 v = eval_int();
    if (v < lo || v > hi) error(E_ARG);
    return v;
}

static u8 comma(void)
{
    if (*tp != ',') return 0;
    tp++;
    return 1;
}

/* an optional ",value" in lo..hi: def when the comma is missing or the
   value is left out (",,") */
static s16 optarg(s16 lo, s16 hi, s16 def)
{
    u8 c;
    if (!comma()) return def;
    c = *tp;
    if (c == ',' || c == 0 || c == ':' || c == K_ELSE) return def;
    return arg(lo, hi);
}

void do_machine(u8 tok)
{
    s16 a, b, d, v, e, t, n;
    u8 k, *p, env[16];
    switch (tok) {
    case K_MODE:                                /* MODE n */
        a = arg(0, 2);
        hal_mode((u8)a);
        col = 0;
        return;
    case K_INK:                                 /* INK pen,colour[,flash colour] */
        a = arg(0, 15);
        expect(',');
        b = arg(0, 26);
#ifdef HAL_HAS_LOCO
        hal_ink2((u8)a, (u8)b, (u8)(comma() ? arg(0, 26) : b));
#else
        if (comma()) arg(0, 26);                /* flashing: not supported, ignored */
        hal_ink((u8)a, (u8)b);
#endif
        return;
    case K_BORDER:                              /* BORDER colour[,flash colour] */
        a = arg(0, 26);
#ifdef HAL_HAS_LOCO
        hal_ink2(16, (u8)a, (u8)(comma() ? arg(0, 26) : a));
#else
        if (comma()) arg(0, 26);
        hal_border((u8)a);
#endif
        return;
    case K_PEN:                                 /* PEN pen */
        hal_pen((u8)arg(0, 15));
        return;
    case K_PAPER:                               /* PAPER pen */
        hal_paper((u8)arg(0, 15));
        return;
    case K_LOCATE:                              /* LOCATE column,row (from 1) */
        a = arg(1, 255);
        expect(',');
        b = arg(1, 255);
        hal_locate((u8)a, (u8)b);
        col = (u8)(a - 1);
        return;
    case K_SOUND:   /* SOUND channels,period[,duration[,volume[,envelope[,tone envelope[,noise]]]]] */
        a = arg(0, 255);                        /* 0: no channel, no sound */
        expect(',');
        b = arg(0, 4095);
        d = optarg(-32767 - 1, 32767, 20);
        v = optarg(0, 15, 12);
        e = optarg(0, 15, 0);
        t = optarg(0, 15, 0);
        n = optarg(0, 31, 0);
#ifdef HAL_HAS_ENVELOPES
        hal_sound_env((u8)a, (u16)b, d, (u8)v, (u8)e, (u8)t, (u8)n);
#else
        if (d < 0) error(E_ARG);                /* envelope repeats: no envelopes */
        (void)e; (void)t; (void)n;
#ifdef HAL_HAS_SOUND
        hal_sound((u8)a, (u16)b, (u16)d, (u8)v);
#else
        (void)v;
#endif
#endif
        return;
    case K_ENV:     /* ENV n,{steps,size,pause | =shape,period} (up to 5) */
    case K_ENT:     /* ENT [-]n,{steps,size,pause | =period,pause} (up to 5); -n repeats */
        a = tok == K_ENT ? arg(-15, 15) : arg(1, 15);
        if (!a) error(E_ARG);
        for (k = 0; k < 16; k++) env[k] = 0;
        k = 0;
        while (comma()) {
            if (k == 5) error(E_ARG);
            p = env + 1 + 3 * k++;
            if (*tp == '=') {                   /* absolute section */
                tp++;
                if (tok == K_ENV) {             /* hardware envelope shape, period */
                    p[0] = (u8)(0x80 | arg(0, 15));
                    expect(',');
                    b = eval_int();
                    p[1] = (u8)b;
                    p[2] = (u8)((u16)b >> 8);
                } else {                        /* tone period, pause */
                    b = arg(0, 4095);
                    p[0] = (u8)(0xF0 | (b >> 8));
                    p[1] = (u8)b;
                    expect(',');
                    p[2] = (u8)arg(0, 255);
                }
                continue;
            }
            p[0] = (u8)arg(0, tok == K_ENT ? 239 : 127);
            expect(',');
            p[1] = (u8)arg(-128, 127);
            expect(',');
            p[2] = (u8)arg(0, 255);
        }
        env[0] = (u8)(k | (a < 0 ? 0x80 : 0));
#ifdef HAL_HAS_ENVELOPES
        hal_envelope((u8)(tok == K_ENT), (u8)(a < 0 ? -a : a), env);
#endif
        return;
    }
    /* PLOT / DRAW / MOVE x,y[,pen] */
#ifdef CB_LOCO
    loco_gra(tok == K_MOVE ? 0 : tok == K_PLOT ? 1 : 2);   /* x,y[,[pen][,ink mode]] */
#else
    a = eval_int();
    expect(',');
    b = eval_int();
    if (comma()) hal_gpen((u8)arg(0, 15));
    if (tok == K_PLOT) hal_plot(a, b);
    else if (tok == K_DRAW) hal_draw(a, b);
    else hal_move(a, b);
#endif
}

void fn_machine(u8 tok)
{
    val *v;
    u8 ch;
    int k = -1;
    if (tok == K_TIME) {
        if (vsp >= VSTK) error(E_COMPLEX);
        v = &vstk[vsp++];
        v->t = 0;
#ifdef HAL_HAS_TIME
        f_from_u32(v->b, hal_time(), 0);
#else
        f_zero(v->b);
#endif
        return;
    }
#ifdef HAL_HAS_INKEY                            /* INKEY$: one key or "" */
    k = hal_inkey();
#endif
    if (k < 0) { str_push(arena, 0); return; }
    ch = (u8)k;
    push_str_copy(&ch, 1);
}
