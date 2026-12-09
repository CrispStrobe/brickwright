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

   Optional hooks, enabled by a compile-time feature macro. The core does
   not call them yet; they fix the interface the next dialect steps
   (TIME, graphics and sound keywords) will be written against.
     HAL_HAS_TIME   u32 hal_time(void): a free-running counter in 1/300 s,
                    wrapping (the CPC convention for TIME).
     HAL_HAS_GFX    hal_cls(), hal_plot(x, y, ink), hal_draw(x, y, ink):
                    graphics origin bottom left, 640x400 logical units.
                    Without it CLS prints '\f'.
     HAL_HAS_SOUND  hal_sound(channel, period, duration_cs, volume). */
#ifndef CBASIC_HAL_H
#define CBASIC_HAL_H

void hal_putc(char c);
int  hal_getc(void);
void hal_mark(void);

void basic_main(void);   /* the REPL; provided by the core (stmt.c) */

#ifdef HAL_HAS_TIME
u32  hal_time(void);
#endif
#ifdef HAL_HAS_GFX
void hal_cls(void);
void hal_plot(s16 x, s16 y, u8 ink);
void hal_draw(s16 x, s16 y, u8 ink);
#endif
#ifdef HAL_HAS_SOUND
void hal_sound(u8 channel, u16 period, u16 duration_cs, u8 volume);
#endif

#endif
