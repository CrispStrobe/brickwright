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

#ifdef HAL_HAS_FILES
/* files in the current directory: one input and one output file; a leading
   '!' (Locomotive: no cassette messages) is dropped */
static FILE *fin, *fout;
static int fpeek = EOF;

static FILE *fopen_name(const u8 *name, u8 len, const char *mode)
{
    char n[20];
    u8 i = 0;
    if (len && name[0] == '!') { name++; len--; }
    while (i < len && i < sizeof n - 1) { n[i] = (char)name[i]; i++; }
    n[i] = 0;
    return i ? fopen(n, mode) : 0;
}
u8 hal_fopen(u8 out, const u8 *name, u8 len, u8 *buf)
{
    FILE *f = fopen_name(name, len, out ? "w" : "r");
    (void)buf;
    if (!f) return out ? E_NOFILE : E_NOTFOUND;
    if (out) fout = f;
    else { fin = f; fpeek = getc(fin); }
    return 0;
}
int hal_fgetc(void)
{
    int c = fpeek;
    if (c == EOF) return -1;
    fpeek = getc(fin);
    return c;
}
u8 hal_feof(void) { return fpeek == EOF; }
void hal_fputc(u8 c) { if (c != '\r') putc(c, fout); }
void hal_fclose(u8 out)
{
    if (out) { fclose(fout); fout = 0; }
    else { fclose(fin); fin = 0; fpeek = EOF; }
}
/* binary files need the machine's memory: a host only checks that LOAD's file
   is there, and SAVE ...,B writes an empty file */
u8 hal_fload(const u8 *name, u8 len, u16 addr, u8 *buf)
{
    FILE *f = fopen_name(name, len, "rb");
    (void)addr; (void)buf;
    if (!f) return E_NOTFOUND;
    fclose(f);
    return 0;
}
u8 hal_fsave(const u8 *name, u8 len, u16 addr, u16 n, u16 entry, u8 *buf)
{
    FILE *f = fopen_name(name, len, "wb");      /* an empty file: no memory to save */
    (void)addr; (void)n; (void)entry; (void)buf;
    if (!f) return E_NOFILE;
    fclose(f);
    return 0;
}
u8 hal_fcat(u8 *buf) { (void)buf; return 0; }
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
