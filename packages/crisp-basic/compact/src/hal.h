/* hal.h -- the hardware abstraction layer of CrispBASIC Compact.

   The interpreter core (compact/src) is portable C89 and talks to the
   machine only through the functions below. A port supplies one HAL file
   (compact/hal/<port>/hal_<port>.c) that implements them and calls
   basic_main() once the machine is set up.

   Required by every port:
     hal_putc   write one character to the console. The core sends "\r\n"
                for a new line and '\f' for CLS; a HAL may drop the '\r'.
     hal_getc   read one character from the console, blocking. Returns -1
                at end of input (host builds reading a pipe or a file);
                the REPL then returns from basic_main().
     hal_mark   called when RUN starts and when the program stops. A no-op
                on real ports; the CPC test harness sets a breakpoint on it
                to time benchmarks to the CPU tick.

   Optional hooks, each enabled by a compile-time feature macro. Without
   one, the keywords that use it still parse and check their arguments and
   then do nothing (TIME reads 0, INKEY$ reads ""), so programs written for
   a richer port still run.
     HAL_HAS_TIME      u32 hal_time(void): a free-running counter in 1/300 s,
                       wrapping (the CPC convention). TIME.
     HAL_HAS_INKEY     int hal_inkey(void): the next key typed, or -1 at
                       once if there is none (never waits). INKEY$.
     HAL_HAS_GRAPHICS  screen and graphics (CLS, MODE, INK, BORDER, PEN,
                       PAPER, LOCATE, PLOT, DRAW, MOVE):
                         hal_cls()             clear the text screen, cursor home
                         hal_mode(m)           screen mode 0..2 (clears)
                         hal_ink(pen, colour)  pen 0..15 to colour 0..26
                         hal_border(colour)    border colour 0..26
                         hal_pen(pen)          text pen
                         hal_paper(pen)        text paper (background)
                         hal_locate(x, y)      text cursor, 1-based column/row
                         hal_gpen(pen)         graphics pen
                         hal_move(x, y)        graphics position
                         hal_plot(x, y)        point at x, y (becomes position)
                         hal_draw(x, y)        line from the position to x, y
                       Graphics coordinates: origin bottom left, 640x400
                       logical units whatever the screen resolution.
                       Without it CLS prints '\f'.
     HAL_HAS_SOUND     hal_sound(channel, period, duration_cs, volume):
                       channel bits 1/2/4 = A/B/C, tone period 0..4095 as
                       the sound chip takes it, duration in 1/100 s,
                       volume 0..15. May wait while the channel is busy.
                       SOUND. Without HAL_HAS_ENVELOPES, SOUND's envelope
                       and noise arguments are checked and ignored, and
                       ENV and ENT do nothing.
     HAL_HAS_ENVELOPES (with HAL_HAS_SOUND) envelopes and noise; the core
                       then calls hal_sound_env instead of hal_sound:
                         hal_sound_env(channel, period, duration, volume,
                                       envelope, tone envelope, noise)
                           as hal_sound, but duration 0 = as long as the
                           volume envelope, < 0 = that envelope repeated
                           -duration times; envelopes 0..15 (0 = none),
                           noise period 0..31 (0 = none), tone period 0 =
                           no tone; channel bits 8..128 (rendezvous, hold,
                           flush) passed on.
                         hal_envelope(tone, n, data)
                           define volume (tone 0, ENV) or tone (tone 1,
                           ENT) envelope n 1..15. data: 16 bytes, section
                           count (bit 7: a tone envelope repeats), then up
                           to 5 sections of 3 bytes: step count, step size,
                           pause (1/100 s); ENV "=shape,period" sections as
                           &80+shape, period (2); ENT "=period,pause" as
                           &F0+period high, period low, pause. The layout
                           the CPC firmware takes.
     HAL_ECHO          the console does not echo typed keys: the core echoes
                       each accepted character of an input line with
                       hal_putc and handles DEL/backspace (127 or 8) itself.
                       Ports reading a terminal or a pipe leave it off.
     HAL_HAS_BREAK     u8 hal_break(void): nonzero when the user wants to stop
                       the running program (ESC, RUN/STOP). Polled when the
                       run loop moves to another line and when NEXT loops, so
                       it should be cheap; prints "Break in <line>".
     HAL_HAS_PEEKPOKE  u8 hal_peek(u16 addr), void hal_poke(u16 addr, u8 v):
                       enable the PEEK(addr) function and the POKE addr,value
                       statement (addresses 0..65535, also -32768..-1).
     HAL_HAS_LOCO      (with CB_LOCO and HAL_HAS_GRAPHICS) the Locomotive
                       screen, graphics and sound extras of src/loco.c:
                         hal_gra(op, x, y)     op 0 move, 1 plot, 2 line, 3 test,
                                               +4 relative; returns the pen (test)
                         hal_gpos(w)           graphics cursor x (0) / y (1)
                         hal_origin(x, y)      ORIGIN; hal_gwin(l, r, t, b) its window
                         hal_gpaper(p), hal_ginkmode(m) (0 normal 1 XOR 2 AND 3 OR),
                         hal_clg()             clear the graphics window
                         hal_fill(pen, buf, n) FILL from the graphics cursor, with
                                               n bytes of scratch at buf
                         hal_window(l, r, t, b) text window, columns/rows from 1
                         hal_stream(s)         select text stream 0..7
                         hal_tag(on)           text at the graphics cursor
                         hal_frame()           wait for the frame flyback
                         hal_key(n)            INKEY(n): -1 up, else 0, +32 Shift, +128 Ctrl
                         hal_joy(n)            JOY(n)
                         hal_ink2(pen, c1, c2) INK with its flash colour, pen 16 = border
                         hal_flash(a, b)       SPEED INK periods (1/50 s)
                         hal_symbol_after(n), hal_symbol(ch, rows) user characters;
                                               0 if refused
                         hal_sq(ch), hal_release(chs) SQ and RELEASE
                         hal_call(addr, n, args) CALL: n arguments, args[0] the last
                         hal_pos(w)            text column (0) / row (1), from 1
                         hal_rdchar()          the character at the text cursor, -1 if unknown
                         hal_owned(a, n)       nonzero if a..a+n-1 touches the interpreter's own
                                               RAM (code, data, arena below HIMEM, stack): POKE,
                                               CALL and LOAD there are "Memory full"
     HAL_HAS_FILES     (with CB_LOCO) files for OPENIN/OPENOUT, stream #9, EOF,
                       LOAD, SAVE, RUN "file", CHAIN, MERGE and CAT (src/files.c).
                       One input and one output file at a time; names are
                       passed as bytes and a length. Each hook returns 0 or an
                       error code (E_NOTFOUND, E_FTYPE, E_BREAK, ...):
                         hal_fopen(out, name, len, buf)  open the input (out 0,
                                               ASCII text only: else E_FTYPE) or
                                               output (1) text file; buf is
                                               HAL_FILE_BUF bytes of RAM for the
                                               HAL (HAL_FILE_BUF 0: buf is 0)
                         hal_fgetc()           next byte of the input file, -1 at its end
                         hal_feof()            nonzero at the end of the input file
                         hal_fputc(c)          write a byte to the output file
                         hal_fclose(out)       close the input (0) / output (1) file
                         hal_fload(name, len, addr, buf)   binary file into memory at
                                               addr (0: the file's own address)
                         hal_fsave(name, len, addr, n, entry, buf)  n bytes from addr
                         hal_fcat(buf)         list the files (CAT) */
#ifndef CBASIC_HAL_H
#define CBASIC_HAL_H

void hal_putc(char c);
int  hal_getc(void);
void hal_mark(void);

void basic_main(void);   /* the REPL; provided by the core (stmt.c) */

#ifdef HAL_HAS_TIME
u32  hal_time(void);
#endif
#ifdef HAL_HAS_INKEY
int  hal_inkey(void);
#endif
#ifdef HAL_HAS_GRAPHICS
void hal_cls(void);
void hal_mode(u8 mode);
void hal_ink(u8 pen, u8 colour);
void hal_border(u8 colour);
void hal_pen(u8 pen);
void hal_paper(u8 pen);
void hal_locate(u8 x, u8 y);
void hal_gpen(u8 pen);
void hal_move(s16 x, s16 y);
void hal_plot(s16 x, s16 y);
void hal_draw(s16 x, s16 y);
#endif
#ifdef HAL_HAS_SOUND
void hal_sound(u8 channel, u16 period, u16 duration_cs, u8 volume);
#endif
#ifdef HAL_HAS_ENVELOPES
void hal_sound_env(u8 channel, u16 period, s16 duration, u8 volume, u8 env, u8 ent, u8 noise);
void hal_envelope(u8 tone, u8 n, const u8 *data);
#endif
#ifdef HAL_HAS_BREAK
u8   hal_break(void);
#endif
#ifdef HAL_HAS_PEEKPOKE
u8   hal_peek(u16 addr);
void hal_poke(u16 addr, u8 v);
#endif
#ifdef HAL_HAS_LOCO
u8   hal_gra(u8 op, s16 x, s16 y);
s16  hal_gpos(u8 w);
void hal_origin(s16 x, s16 y);
void hal_gwin(s16 l, s16 r, s16 t, s16 b);
void hal_gpaper(u8 pen);
void hal_ginkmode(u8 mode);
void hal_clg(void);
u8   hal_fill(u8 pen, u8 *buf, u16 n);
void hal_window(u8 l, u8 r, u8 t, u8 b);
void hal_stream(u8 s);
void hal_tag(u8 on);
void hal_frame(void);
s16  hal_key(u8 n);
u8   hal_joy(u8 n);
void hal_ink2(u8 pen, u8 c1, u8 c2);
void hal_flash(u8 a, u8 b);
u8   hal_symbol_after(u16 n);
u8   hal_symbol(u8 ch, const u8 *rows);
u8   hal_sq(u8 ch);
void hal_release(u8 chs);
void hal_call(u16 addr, u8 n, u16 *args);
u8   hal_pos(u8 w);
s16  hal_rdchar(void);
u8   hal_owned(u16 a, u16 n);
#endif
#ifdef HAL_HAS_FILES
#ifndef HAL_FILE_BUF
#define HAL_FILE_BUF 0
#endif
u8   hal_fopen(u8 out, const u8 *name, u8 len, u8 *buf);
int  hal_fgetc(void);
u8   hal_feof(void);
void hal_fputc(u8 c);
void hal_fclose(u8 out);
u8   hal_fload(const u8 *name, u8 len, u16 addr, u8 *buf);
u8   hal_fsave(const u8 *name, u8 len, u16 addr, u16 n, u16 entry, u8 *buf);
u8   hal_fcat(u8 *buf);
#endif

#endif
