/* out.c -- console output helpers.
   In the banked CPC build this module is common code (RAM, visible from
   both ROM banks), so out_s() can print string literals of either bank. */
#include "cbasic.h"

u8 col;

void out_c(char c)
{
#ifdef CB_LOCO
    if (cur_stream == 9) { file_putc(c); return; }
#endif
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
