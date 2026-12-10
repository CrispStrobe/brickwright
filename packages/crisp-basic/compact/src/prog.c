/* prog.c -- program-text helpers used while a program runs: token
   skipping, line lookup, clearing variables. Hot code (ROM 1 when banked). */
#include "cbasic.h"

/* length of the token at p */
u8 toklen(const u8 *p)
{
    u8 c = *p;
    if (c == T_NUM) return 6;
    if (c == T_LINE) return 3;
#ifdef CB_LOCO
    if (c == T_BYTE) return 2;
#endif
    if (c >= T_NVAR && c <= T_SARR) return 2;
#ifdef CB_LOCO
    if (c == K_EXT) return 2;
#endif
    return 1;
}

/* advance tp over one token (strings as a whole) */
void skip_token(void)
{
    if (*tp == '"') { tp++; while (*tp && *tp != '"') tp++; if (*tp) tp++; return; }
    tp += toklen(tp);
}

u8 *find_line(u16 n)
{
    u8 *p = arena;
    if (curline && *(u16 *)(curline + 1) <= n) p = curline;
    while (p[0] && *(u16 *)(p + 1) < n) p += p[0];
    if (!p[0] || *(u16 *)(p + 1) != n) error(E_LINE);
    return p;
}

void clear_vars(void)
{
    u8 i;
    for (i = 0; i < nvars; i++) f_zero(vars[i]);
    arr_top = prog_end + 1;
    str_bot = STR_TOP;
    vsp = 0;
}
