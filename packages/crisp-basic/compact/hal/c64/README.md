# CrispBASIC Compact on the Commodore 64

`hal/c64/` builds Compact as an ordinary C64 program, `build/c64/cbasic.prg`,
that runs on top of any KERNAL implementing the documented jump table. It is
compiled with llvm-mos (cc65 remains available as a fallback, see
"Compilers"). The
reference machine is Brickwright's open ROM set: Pascual's BASIC and KERNAL
(MIT, [Pascuals-BASIC](https://github.com/Pascual-Candel-Palazon/Pascuals-BASIC)
commit `84f96d0`) and Brickwright's character ROM.

```sh
sh compact/hal/c64/build.sh                 # llvm-mos (the default) -> build/c64
sh compact/hal/c64/build.sh cc65            # cc65 2.18+ (the fallback) -> build/c64-cc65
BW_CHIPS=/path/to/chips/dist/web C64_ROMS=/dir/with/kernal.bin,basic.bin,chargen.bin \
  npm run test:compact-c64                  # host + C64 build, the programs + C64 checks,
                                            # tests/c64-keywords.mjs (screen, graphics, sound)
BW_CHIPS=... C64_ROMS=... npm run test:compact-c64-cc65   # the same on the cc65 build
BW_CHIPS=... C64_ROMS=... npm run bench:compact-c64
```

The llvm-mos SDK (Apache-2.0 WITH LLVM-exception) is taken from `$LLVM_MOS`,
else from `~/.cache/llvm-mos-sdk*/llvm-mos` (the release archive for the host,
e.g. `llvm-mos-macos.tar.xz`, unpacked there; built and tested with v23.4.0).
cc65 is taken from the PATH or `/opt/homebrew/bin`. See "Compilers" below.

`C64_ROMS` may also point at Pascual's `bin/` (`kernal_c64.bin`, `basic_c64.bin`).

## Using it

`LOAD "CBASIC",8` (or drop the PRG on Brickwright's C64 / quickload it) and
`RUN`: the file starts with the one-line BASIC program `SYS 2061`, so Pascual's
BASIC starts Compact. Compact clears the screen, switches to the upper/lower
case character set and prints `CrispBASIC Compact` / `Ready`.

- Lines are entered with the KERNAL screen editor (CHRIN), so the usual C64
  editing works: move the cursor onto a `LIST`ed line, change it, press
  RETURN. A logical line is at most 80 characters (two screen rows).
- Keywords and variable names may be typed in either case (unshifted letters
  are lower case in this character set); `LIST` shows them in capitals.
  Strings keep their case.
- RUN/STOP stops a running program (`Break in <line>`). RESTORE does nothing.
- `PEEK(addr)` and `POKE addr,value` (addresses 0-65535, or -32768..-1) give
  access to the hardware, e.g. `POKE 53280,0` (border black), `POKE 53281,6`
  (background), `POKE 54296,15` (SID volume). The BASIC ROM area
  $A000-$BFFF reads as RAM while Compact runs.
- There is no command to return to Pascual's BASIC; reset the machine.

## Screen, graphics, sound, clock

The CPC keywords work with the same arguments, on the VIC-II, the SID and
the KERNAL (`gfx_c64.c`, `bitmap.s`, `sound_c64.c`, `sound.s`, `kernal.s`):

| keyword | on the C64 |
|---|---|
| `MODE 0`, `MODE 1` | text screen (40x25 in both), cleared |
| `MODE 2` | hires bitmap, 320x200, cleared (the first `PLOT`/`DRAW` in text mode also switches to a cleared bitmap) |
| `PLOT`, `DRAW`, `MOVE` x,y[,pen] | on the bitmap; the CPC's 640x400 logical coordinates (origin bottom left) are halved, points off the screen are skipped |
| `CLS` | clears the text screen and, while it is shown, the bitmap |
| `LOCATE col,row` | KERNAL PLOT ($FFF0); columns above 40 and rows above 25 are clamped |
| `PEN n` | text colour ($0286): what PRINT writes into colour RAM |
| `PAPER n` | background colour ($D021) of the whole screen |
| `BORDER c` | border colour ($D020) |
| `INK pen,c` | sets the pen's colour and recolours what shows it (see below) |
| `SOUND ch,period[,duration[,volume[,env[,ent[,noise]]]]]` | SID voices 1/2/3 for channel bits 1/2/4; envelopes and noise below |
| `ENV n,...`, `ENT [-]n,...` | amplitude and tone envelopes 1-15, stepped in the 60 Hz interrupt |
| `TIME` | RDTIM ($FFDE) jiffies x 5: 1/300 s, as on the CPC |
| `INKEY$` | GETIN ($FFE4): a key from the keyboard buffer or `""`, never waits |

**Colours.** `INK` and `BORDER` take the CPC's colour numbers 0-26 and show
the nearest of the C64's 16 colours (`cpc2c64` in `gfx_c64.c`: 0 black,
1 blue, 2 light blue, 3/6 red, 4/5/7/8 purple, 9 green, 10/20/23 cyan,
11/14 light blue, 12/15 orange, 13 grey, 16/17 light red, 18/19/22 light
green, 21/24/25 yellow, 26 white). Pens 0-15 start with the CPC's default
inks (pen 0 blue, 1 yellow, 2 cyan, 3 red, 4 white, 5 black, ...); the
screen keeps the KERNAL's colours until a program changes them. The VIC-II
stores colours, not pens, so `INK pen,c` changes the background if `pen` is
the paper pen, the text colour if it is the text pen, and every colour-RAM
and bitmap cell holding the pen's old colour: pens that share a colour
change together. Flashing inks are not supported.

**Bitmap.** Standard hires mode: each 8x8 cell has one foreground and one
background colour. A point in another pen makes that pen the foreground of
its whole cell (colour clash, as on the hardware); a point in the cell's
background colour (normally pen 0, the paper) clears the pixel. The bitmap
lives in VIC bank 3, entirely in RAM the program cannot otherwise use:

| range | use |
|---|---|
| $D000-$D3E7 | colour matrix (RAM under the I/O area) |
| $E000-$FF3F | bitmap (RAM under the KERNAL ROM) |

`bitmap.s` reaches both with `$01 = $34` (all RAM) and interrupts off, a
point at a time; the hardware NMI vector at $FFFA (RAM under the ROM) points
at an `rti` for that window. Text keeps going to the text screen at $0400
while the bitmap is shown, and the display returns to text whenever input
is read by `INPUT`. When a program ends normally the picture stays at
`Ready` until a key is typed (or RUN/STOP pressed): then the text screen
comes back, with the key in it. After an error or a Break the text screen
shows at once, with the message. `CLS` clears the bitmap and keeps it
shown, `MODE 0`/`MODE 1` return to text. A line draws about 2,500 points
per second.

**Sound.** Each voice plays a pulse wave at 50% duty (the square wave of the
CPC's AY chip). The CPC's tone period gives f = 1 MHz / (16 x period) =
62500 / period Hz; the SID's frequency register for that on a PAL machine
(985,248 Hz) is 1064276 / period (an NTSC C64 plays 3.8% sharp). Period 0
is silence for the duration; periods below 17 play the highest SID
frequency. A noise period 1-31 plays the SID's noise waveform instead (the
SID cannot mix tone and noise on one voice): its generator shifts 16 times
per oscillator cycle, so the register is 66517 / noise period, the CPC's
62500 / n shifts per second. The volume is the voice's sustain level
(attack 2 ms, decay 6 ms, the master volume 15), so the three voices keep
their own volumes; the SID's envelope only decays towards a lower level, so
a volume step upwards gates the voice again (2 ms up to full, 6 ms down to
the new level).

`sound.s` runs durations and envelopes in front of the KERNAL's 60 Hz
interrupt (`$0314`), in 1/300 s, with the CPC firmware's rules:

- duration > 0: in 1/100 s, the envelopes run and then hold; 0: as long as
  the amplitude envelope (envelope 0 = constant volume for 2 s); < 0: the
  amplitude envelope repeated -duration times.
- `ENV`: sections of steps, step size (volume modulo 16), pause (1/100 s,
  0 = 256); a step count of 0 sets the volume. A hardware section
  `=shape,period` becomes the SID's own envelope over one cycle of the
  CPC's (period x 256 us), at the nearest SID rate: shapes 0-3 and 8-11
  decay, 4-7 and 12-15 attack; 11 and 13 end at full volume, the others
  at 0. Repeating shapes play once.
- `ENT`: sections of steps, step size (period, 12 bits), pause; `=period,pause`
  sets the period; `ENT -n` repeats for as long as the sound lasts.
- Like the CPC firmware's queue, `SOUND` waits while a voice it names is
  still playing; channel bit 128 (flush) starts at once. The rendezvous and
  hold bits are ignored.

While no voice plays the interrupt costs a few cycles; the 480 bytes of
`ENV`/`ENT` tables and the voice state are in BSS.

## Memory map

| range | use |
|---|---|
| $0002-$0085 | llvm-mos: its 32 imaginary registers ($02-$21), the assembly's scratch (35 bytes: float core, bitmap, sound) and the variables its whole-program optimisation puts in zero page; cc65: runtime and float-core zero page $02-$32. BASIC's zero page ($02-$8F) is unused while Compact runs |
| $0090-$00FF, $0200-$03FF | KERNAL (unchanged); $033C-$03BF is used only by the test harness (see below) |
| $0400-$07FF | screen |
| $0801-$8041 | program (llvm-mos PRG 30,787 bytes): BASIC stub, start-up, code (29.0 KB), constants, data. cc65: 30,685 bytes, $0801-$7FDB |
| $8042-$CBFF | variables, value/FOR/GOSUB stacks, the envelope tables and the **program arena: 16,510 bytes** for program text, arrays and strings (cc65: 16,211; the CPC build has 9,216) |
| $CC00-$CFFF | C stack (1 KiB): llvm-mos's soft stack (it grows down from $D000; only recursive functions use it, the others get static frames) or cc65's C stack |
| $D000-$DFFF | I/O; underneath, $D000-$D3E7 is the bitmap's colour matrix |
| $E000-$FFFF | KERNAL ROM; underneath, $E000-$FF3F is the bitmap, $FFFA the NMI vector used while it is drawn |

Both start-up codes bank the BASIC ROM out (`$01 = $36`; llvm-mos's
`unmap-basic`), which is how the arena reaches $CBFF. `build.sh` links twice, the
second time with `ARENA_SIZE` set so that the arena fills the gap exactly.

## HAL

`hal_c64.c` with the jump-table wrappers in `kernal.s`:

| hook | implementation |
|---|---|
| `hal_putc` | CHROUT ($FFD2). ASCII to PETSCII for the upper/lower set: `a-z` to $41-$5A, `A-Z` to $C1-$DA, `\n` to RETURN, `\f` (CLS) to $93 |
| `hal_getc` | CHRIN ($FFCF), one screen-editor line at a time, mapped back to ASCII. For `INPUT` the cursor is put back (PLOT, $FFF0) where the typed text began, so the core's echo overwrites it instead of printing it twice |
| `hal_mark` | `nop` + `rts`; the harness sets its breakpoint there |
| `hal_time` (`HAL_HAS_TIME`) | RDTIM ($FFDE) jiffies x 5 (1/300 s) |
| `hal_inkey` (`HAL_HAS_INKEY`) | GETIN ($FFE4), mapped to ASCII like `hal_getc` |
| `hal_cls` ... `hal_draw` (`HAL_HAS_GRAPHICS`) | `gfx_c64.c` + `bitmap.s`, see above |
| `hal_sound_env`, `hal_envelope` (`HAL_HAS_SOUND`, `HAL_HAS_ENVELOPES`) | `sound_c64.c` + `sound.s` (voices, envelopes, the interrupt), see above |
| `hal_break` (`HAL_HAS_BREAK`) | RUN/STOP read from the keyboard matrix (CIA 1). Not the KERNAL's STOP ($FFE1): Pascual's KERNAL jumps from there into BASIC's break handler, and that ROM is banked out |
| `hal_peek`, `hal_poke` (`HAL_HAS_PEEKPOKE`) | direct memory access |

The NMI vector is pointed at an `rti` (RESTORE would otherwise warm-start the
banked-out BASIC). `POKE` still reaches the VIC-II and SID directly.

## Compilers: llvm-mos (default), cc65 (fallback)

`build.sh` compiles with the llvm-mos SDK's `mos-c64-clang` at `-Oz -flto`
(whole-program optimisation; Apache-2.0 WITH LLVM-exception), or with cc65
2.18+ at `-Oirs` (`build.sh cc65`, `npm run test:compact-c64-cc65`).
`toolchains/TOOLCHAINS.md` has the comparison that led to the switch; for
the full build (graphics, sound, the assembly float core) on Pascual's
KERNAL:

| | cc65 2.18 `-Oirs` | llvm-mos SDK 23.4.0 `-Oz -flto` |
|---|---:|---:|
| PRG | 30,685 B | 30,787 B |
| program arena | 16,211 B | 16,510 B |
| `run-c64.mjs` / `c64-keywords.mjs` | 29/29, 45/45 | 29/29, 45/45 |
| BM1-BM7, geo-mean | 1.00 | **0.77** |
| BM8 | 12.18 s | 10.37 s |

`-Os` is 4.1 KB larger and `-O1` 6.3 KB larger; the arena loses that much.
`-O2` with LTO does not fit.

**One assembly source for both.** `kernal.s`, `bitmap.s`, `sound.s` and
`src/m6502/fp_6502.s` stay ca65 source. For llvm-mos, `build.sh` translates
them with `tools/ca65-gnu.mjs` into the GNU-style syntax of llvm-mos's
assembler. The translation covers sections, `.res`/`.lobytes`/`.hibytes`,
cheap local labels, and C names without cc65's leading underscore. The
translated code is instruction for instruction the same as ca65's (same
opcodes and addressing modes), except where the calling conventions differ.
Those parts are under `.ifdef LLVM_MOS`:

- `fp_6502.s`: llvm-mos passes the two pointer arguments in the zero-page
  registers `__rc2/__rc3` and `__rc4/__rc5` (cc65: A/X plus the C stack,
  popped with `popax`), so the entries skip the pops and use those
  registers as `ptr1`/`ptr2`. `f_sub` passes its negated copy in `__rc4/5`.
- `kernal.s`: `k_rdtim` returns bits 16-31 in `__rc2/__rc3` (cc65:
  `sreg`).

The other routines take no arguments or one byte in A, return in A/X, and
keep their state in their own variables, which is the same in both
conventions. They touch no callee-saved llvm-mos register (`__rc20` and up).
The assembly's zero page is kept out of llvm-mos's zero-page allocation
with `-mreserve-zp`, which `build.sh` computes from the objects. The KERNAL
IRQ pointer that `sound.s` chains to lives in zero page, so the `JMP (ind)`
through it can never straddle a page. `hal_waiting` is `volatile`: only the
test harness reads it, and the whole-program optimisation would drop it
otherwise. `build.sh` writes `cbasic.lbl` (VICE labels, cc65-style names)
for both compilers, so the harness and tools read either build.

### cc65

Compared on the unchanged core (11 modules):

| | SDCC 4.5 `-mmos6502` | cc65 2.19 `-O -Or` |
|---|---|---|
| compiles the core | no: internal error (SIGSEGV) in `gc`, `str_alloc` (strs.c) and `store_line` (token.c), with every flag combination tried | yes |
| code + constants of the 9 modules SDCC compiles | 17,828 B (default) / 28,757 B (`--stack-auto`) | 17,635 B |
| locals and parameters | static, in 224 bytes of zero page: not re-entrant, but the evaluator is recursive, and the KERNAL leaves only $02-$8F | C stack, re-entrant |
| C64 support | none (own start-up code needed) | `c64` target, start-up code, BASIC stub, `setjmp` |

SDCC's mos6502 port cannot build Compact today, and its default memory model
does not fit the evaluator, so speed could not be compared; cc65 it was (zlib
licence; the build uses only its compiler, assembler, linker and runtime
library). The core is compiled for target `none` so that string and character
literals stay ASCII.

Build choices with cc65, measured on BM1/BM3 (seconds):

| step | BM1 | BM3 | PRG |
|---|---:|---:|---:|
| cc65 `-O -Or`, all C | 7.70 | | 25,740 |
| + `src/m6502/fp_6502.s` (add/sub/mul/div/compare in assembly) | 3.05 | 40.4 | 24,057 |
| + static locals (`-Cl`) for the modules that are never re-entered | 2.79 | 39.4 | 24,067 |
| + `-Oirs` instead of `-O -Or` (+1.75 KB) | 2.64 | 37.2 | 25,822 |
| + static locals in `binop` (cc65 pragma) | 2.64 | 35.3 | 25,754 |
| + `f_copy` in assembly (`FP_ASM_COPY`; cc65's `memcpy` is slow for 5 bytes) | 2.64 | 30.6 | 25,752 |
| + FOR frames padded to 16 bytes (index by shift, not multiply) | 2.09 | 30.0 | 25,754 |

`fp_6502.s` is bit-identical to the C float core: `tests/run-c64.mjs`
compares about 120 lines of pseudo-random `+ - * /`, comparisons and
`SIN COS SQR EXP LOG ^` against the host build.

## Measurements

PAL C64 (985,248 Hz) on the floooh/chips core, Pascual's KERNAL, ticks between
the two `hal_mark()` calls around `RUN` (so including the KERNAL's 60 Hz
interrupt, about 12% of the CPU with this KERNAL, and VIC-II bad lines, as on a
real machine). Pascual's BASIC was timed on the same emulated machine with
`TI` (black box: the benchmark programs with `T=TI` / `PRINT TI-T` added);
CBM BASIC V2 and CPC figures are the published / `compact/README.md` ones.

| benchmark | Compact C64, llvm-mos (s) | Compact C64, cc65 (s) | Pascual's BASIC (s) | CBM BASIC V2, published (s) | Compact CPC flat (s) | llvm-mos / cc65 | llvm-mos / Pascual | llvm-mos / CPC |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| a FOR+arith (1000) | 8.94 | 11.15 |  |  | 3.61 | 0.80 |  | 2.48 |
| b string concat (1000) | 13.81 | 18.27 |  |  | 5.93 | 0.76 |  | 2.33 |
| c SIN+SQR (100) | 8.37 | 9.28 |  |  | 3.27 | 0.90 |  | 2.56 |
| d GOSUB (1000) | 2.78 | 3.27 |  |  | 1.28 | 0.85 |  | 2.17 |
| BM1 | 1.78 | 2.09 | 1.5 | 1.2 | 0.80 | 0.85 | 1.19 | 2.22 |
| BM2 | 7.71 | 10.86 | 10.18 | 9.3 | 3.75 | 0.71 | 0.76 | 2.06 |
| BM3 | 23.67 | 30.61 | 19.42 | 17.6 | 10.95 | 0.77 | 1.22 | 2.16 |
| BM4 | 23.55 | 30.42 | 21.35 | 19.5 | 10.76 | 0.77 | 1.10 | 2.19 |
| BM5 | 25.32 | 32.68 | 23.05 | 21.0 | 11.61 | 0.77 | 1.10 | 2.18 |
| BM6 | 38.34 | 49.83 | 34.62 | 29.5 | 17.54 | 0.77 | 1.11 | 2.19 |
| BM7 | 62.63 | 83.72 | 54.6 | 47.5 | 28.16 | 0.75 | 1.15 | 2.22 |
| BM8 | 10.37 | 12.18 | 12.22 | 119.3 | 4.00 | 0.85 | 0.85 | 2.59 |
| geo-mean BM1-7 | | | | | | **0.77** | **1.08** | **2.17** |

The cc65 column is the fallback build of the same sources (`build.sh cc65`),
measured in the same session. The CPC runs a 4 MHz Z80 (effectively ~3.3 MHz
with wait states) against the C64's 0.985 MHz 6502, so 2.2x (llvm-mos; cc65
2.8x) is about what the clock ratio predicts. The
published CBM BASIC V2 BM8 figure (119.3 s) does not match the 12.2 s Pascual's
BASIC needs for `bench/programs.mjs`'s BM8 (100 iterations); compare BM8 with
Pascual's column only.

## Limits

- Speed (llvm-mos): 1.08x Pascual's BASIC's time on the Rugg/Feldman loops
  (geo-mean BM1-7, 0.76x-1.22x; cc65: 1.40x), 0.85x on BM8 (transcendentals).
  The next levers are the evaluator's glue (`expr`/`primary` are recursive,
  so their locals live on the software stack), `vars[i]`/`vstk[i]` indexing
  (5- and 6-byte elements), the linear line search of `GOTO`/`GOSUB`, and
  `f_div`.
- Size: 30.8 KB PRG with llvm-mos (cc65 30.7 KB; with cc65 29.4 KB before
  the SID envelopes, 26.4 KB without screen, graphics and sound), so the
  arena is 16.5 KB; the screen, graphics and sound
  keywords cost about 4.1 KB of it (measured with cc65: `gfx_c64.c` 0.95 KB, `bitmap.s` 0.5 KB,
  `sound.s` + `sound_c64.c` 1.6 KB code and 0.6 KB tables and voice state,
  the core's argument handling). Code under the I/O area or
  the KERNAL, or a cartridge build, would free more.
- Screen: text is always 40x25 (`MODE 0` and `MODE 1` alike); one background
  colour for the whole text screen; the bitmap is 320x200 with one
  foreground colour per 8x8 cell, and text printed while it is shown goes to
  the hidden text screen. Graphics coordinates beyond +-8000 are clamped.
- Sound: one waveform per voice (noise or pulse), no rendezvous or hold,
  no repeating hardware envelope shapes; pitch is exact on PAL only.
- Typing: lines are limited to 80 characters by the screen editor; there is
  no line-number `RUN n`, `AUTO`, `RENUM` (core dialect limits, see
  `compact/README.md`).
- The test harness types through the keyboard buffer ($0277/$C6), only
  while the HAL's `hal_waiting` flag says the screen editor waits for a new
  line (so `INKEY$` in a running program never sees typed-ahead lines), and reads
  the output from a 128-byte ring in the cassette buffer that the HAL fills
  only when the harness has written the magic byte $C6 to $033C. Programs may
  use the cassette buffer freely otherwise.
