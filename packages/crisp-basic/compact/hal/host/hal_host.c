/* hal_host.c -- host HAL: a plain C stdio CLI for macOS, Linux and other
   hosted C89 systems. Reads the program and direct commands from stdin
   (interactively or from a pipe/file), writes to stdout, exits at EOF.

     cbasic              interactive REPL (type RUN, LIST, ...)
     cbasic FILE.bas     load FILE.bas as if typed, then continue on stdin */
#include <stdio.h>
#include <time.h>
#include "cbasic.h"

static FILE *in;

void hal_putc(char c)
{
    if (c != '\r') putchar(c);
    if (c == '\n') fflush(stdout);
}

int hal_getc(void)
{
    int c;
    while (in) {
        c = getc(in);
        if (c != EOF) return c;
        if (in == stdin) return -1;
        fclose(in);
        in = stdin;
    }
    return -1;
}

void hal_mark(void) { }

#ifdef HAL_HAS_TIME
u32 hal_time(void) { return (u32)(clock() * 300.0 / CLOCKS_PER_SEC); }
#endif

int main(int argc, char **argv)
{
    in = stdin;
    if (argc > 1) {
        in = fopen(argv[1], "r");
        if (!in) { fprintf(stderr, "cbasic: cannot open %s\n", argv[1]); return 1; }
    }
    basic_main();
    return 0;
}
