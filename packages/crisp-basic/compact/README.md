# CrispBASIC Compact

A small, portable, embeddable BASIC interpreter written in C89. One core
(`src/`) talks to the machine only through a thin HAL (`src/hal.h`), so the
same interpreter can serve as the ROM BASIC of an Amstrad CPC and run on CP/M,
DOS, a Raspberry Pi Pico, an ESP32 or in WebAssembly. Today two ports exist:
a host CLI (macOS, Linux, any hosted C89 compiler), the Z80/SDCC build for
the CPC, as one flat image, as two 16 KiB ROMs, or as three 16 KiB ROMs on a
CPC firmware ([Open CPC firmware](https://github.com/CrispStrobe/open-cpc-firmware)),
with screen, graphics and sound keywords, and a Commodore 64 program built
with llvm-mos (or cc65), also with screen, graphics and sound keywords
([`hal/c64/README.md`](hal/c64/README.md)).

It grew out of the feasibility experiment in
[`experiments/compact-c89/REPORT.md`](../experiments/compact-c89/REPORT.md),
which has the full method, profiles and the reasoning behind the build
choices below. CrispBASIC Compact is unrelated to the compiler's "compact
C89" output target (`tests/compiler-compact*.test.mjs`): this is an
interpreter, not generated code.

## Dialect today

A deliberately minimal, Locomotive/Microsoft-style subset:

- **Statements:** `PRINT` (`;`, `,` = 13-column zones), `LET`,
  `IF..THEN..ELSE` (line number or statements), `FOR..TO..STEP`/`NEXT`,
  `GOTO`, `GOSUB`/`RETURN`, `END`, `STOP`, `INPUT`, `DIM`, `REM`, `LIST`,
  `RUN`, `NEW`, `CLS`.
- **Machine statements** (Locomotive argument order, documented ranges;
  they do something where the port's HAL has the hook, see below, and
  elsewhere only check their arguments): `MODE n`, `INK pen,colour[,c2]`,
  `BORDER colour[,c2]`, `PEN n`, `PAPER n`, `LOCATE column,row`,
  `PLOT x,y[,pen]`, `DRAW x,y[,pen]`, `MOVE x,y[,pen]` (640x400 user
  coordinates, origin bottom left; the pen argument sets the graphics pen),
  `SOUND channels,period[,duration[,volume[,envelope[,tone envelope[,noise]]]]]`
  (duration in 1/100 s, default 20; volume 0-15, default 12; envelopes
  0-15, noise period 0-31; an argument may be left out, as in `SOUND
  1,200,,,1`), `ENV n,{steps,size,pause|=shape,period}` and `ENT
  [-]n,{steps,size,pause|=period,pause}` (up to 5 sections; `ENT -n`
  repeats). Envelopes, noise and a negative duration (envelope repeats)
  need `HAL_HAS_ENVELOPES`; without it they are checked and ignored, and
  a negative duration is refused.
- **Operators:** `+ - * / ^ MOD`, `= < > <= >= <>`, `AND OR NOT`
  (true is -1).
- **Functions:** `SIN COS SQR EXP LOG INT ABS SGN`, `LEN LEFT$ RIGHT$ MID$
  CHR$ STR$ VAL ASC`, `TIME` (1/300 s), `INKEY$` (a key or `""`, never
  waits).
- **Values:** one numeric type, a CPC-style 5-byte float (32-bit mantissa,
  about 9.6 significant digits, 9 printed; integers below 2^32 exact);
  strings up to 255 bytes on a compacting garbage-collected heap;
  one-dimensional arrays, auto-dimensioned to 10 on first use.
- **Semantics:** numbers print with a sign position and a trailing blank;
  a `FOR` whose start is already past the limit skips to the matching `NEXT`
  (Locomotive style).
- **Not yet** (in the core): integer variables and `DEFINT`, multi-dimensional
  arrays, `DATA`/`READ`, `ON GOTO/GOSUB`, `ON ERROR`, `PRINT USING`,
  `INSTR` and the other string extras, `RND`/`ATN`/`TAN`,
  `AUTO`/`RENUM`/`EDIT`, events, windows, streams (`#n`) and files: the
  Locomotive extensions below add most of them where they are built in.
- **Locomotive extensions** (`src/loco.c`, built with `CB_LOCO`: the host
  CLI and the `cpc-fw` build). Keywords are stored as `K_EXT` plus one
  byte, so the core's token numbers are unchanged:
  - language: `'` comments, keywords without a space after them as in
    Locomotive listings (`FORn=0TO15`, `DIMvA(0,15)`, `PRINTA`,
    `THENPRINT`, `IFA=LOTHEN`, `A=1ORB=2`, `READLO$(R)`: `THEN`/`ELSE`;
    a keyword in capitals before a lower-case letter; in a word in
    capitals, a keyword before another or a name before `THEN`/`ELSE`;
    an operator after a value; a statement keyword at the start of a
    statement before a name that is not assigned to; lower-case words
    otherwise stay names), names with dots (`cursor.left`), `[ ]` as
    brackets, `@var` (the address of a variable), `WIDTH` (ignored), `?` for `PRINT`, `&hex`, `&Hhex`, `&Xbinary`,
    `\` (integer division), `name%` integer variables and `DEFINT`/`DEFREAL`
    (assignment rounds to a 16-bit integer), `DEFSTR` (for the lines typed
    after it), `name!` = `name`, arrays of up to 3 dimensions (one dimension
    up to the memory, several up to 255 each), `ERASE`, integer constants
    0-255 stored in two bytes so long Locomotive lines fit, `DATA`/`READ`/`RESTORE [line]`, `ON n GOTO/GOSUB`,
    `WHILE`/`WEND`, `DEF FNname[(params)]=expr`, `ON ERROR GOTO` with
    `RESUME [NEXT|line]`, `ERR`, `ERL`, `MID$(a$,p[,n])=`,
    `EVERY`/`AFTER t[,timer] GOSUB` with `REMAIN` and `DI`/`EI` (checked
    between lines), `CLEAR`, `MEMORY` (moves the top of the string space,
    so machine code can live above it; variables and strings stay, and only
    an address in the arena below the program and its arrays is "Memory
    full"; on `cpc-fw` real CPC addresses, HIMEM `&AB7F` at most, and an
    address below the arena (`MEMORY &3FFF`) is accepted and leaves HIMEM as
    it is: `POKE`, `CALL` and a binary `LOAD` into Compact's own RAM, `&4000`
    up to HIMEM and `&AB80-&B0FF`, are "Memory full", RAM below `&4000` is
    the program's), `HIMEM`,
    `FRE`, `CLEAR INPUT`, `RUN line`;
  - functions: `RND[(x)]` and `RANDOMIZE [n]` (without n: seeded from
    `TIME`, no prompt), `ATN TAN FIX ROUND(x[,n]) CINT UNT MAX MIN PI`,
    `DEG`/`RAD`, `STRING$ SPACE$ INSTR UPPER$ LOWER$ HEX$ BIN$`;
  - `PRINT` with `TAB(n)`, `SPC(n)`, `USING` (`#` and `.` number fields,
    `!`/`&` string fields, `%` on overflow) and streams `#0-#7` (also on
    `INPUT`, `LOCATE`, `PEN`, `PAPER`, `CLS`, `WINDOW`, `TAG`);
  - screen, graphics and sound, through the `HAL_HAS_LOCO` hooks (`hal.h`):
    `ORIGIN x,y[,l,r,t,b]`, `DRAWR`/`PLOTR`/`MOVER`, the ink mode as the
    4th argument of `PLOT`/`DRAW`/`MOVE`, `TEST`/`TESTR`, `XPOS`/`YPOS`,
    `CLG [pen]`, `GRAPHICS PEN/PAPER`, `WINDOW [#s,]l,r,t,b`, `TAG`/`TAGOFF`,
    `FILL pen`, `FRAME`, `INK pen,c1,c2` and `BORDER c1,c2` flashing with
    `SPEED INK`, `SYMBOL`/`SYMBOL AFTER`, `INKEY(n)`, `JOY(n)`, `SQ(ch)`,
    `RELEASE`, `COPYCHR$(#s)`, `CALL addr[,args]` (A = count, IX -> the arguments, last
    first; `@var` passes an address), `POS`/`VPOS`;
  - accepted and ignored: `KEY`, `SPEED KEY/WRITE`, `ZONE`, `CURSOR`,
    `TRON`/`TROFF`, `WAIT`, `OUT`, `MASK`, `ON BREAK`, `ON SQ`,
    `ERROR`. Not there: `AUTO`/`RENUM`/`EDIT`, `XOR`, `LIST` ranges,
    Locomotive's exact `INPUT` prompt rules;
  - files (`src/files.c`, through the `HAL_HAS_FILES` hooks): `OPENIN`,
    `OPENOUT`, `CLOSEIN`, `CLOSEOUT`, stream `#9` on `PRINT`, `WRITE`,
    `INPUT` and `LINE INPUT`, `EOF`, `WRITE` (also to the screen), `LOAD
    "file"` (a program as ASCII text) and `LOAD "file"[,addr]` (a binary
    file), `SAVE "file"[,A|P]` (as text) and `SAVE "file",B,start,length[,entry]`,
    `RUN "file"`, `CHAIN [MERGE] "file"[,line]`, `MERGE "file"`, `CAT`.
    `INPUT` strips the quotes of a quoted item. Tokenized (non-ASCII)
    Locomotive program files are a "File type error"; `CHAIN` does not keep
    the variables. The host reads and writes the current directory; the
    `cpc-fw` build calls the cassette entries (CAS IN/OUT OPEN, CHAR, DIRECT,
    CLOSE, TEST EOF, CATALOG), which AMSDOS redirects to the disc, with 2 KB
    buffers taken below `HIMEM` when first needed. Open CPC firmware has them
    (from CrispStrobe/open-cpc-firmware#9) and keeps the files on the
    emulator host through its file doorbell; with no host every file is
    "File not found".

## Layout

| path | contents |
|---|---|
| `src/hal.h` | the HAL: `hal_putc`, `hal_getc`, `hal_mark` (required); optional hooks behind `HAL_HAS_TIME` (`TIME`), `HAL_HAS_INKEY` (`INKEY$`), `HAL_HAS_GRAPHICS` (`CLS MODE INK BORDER PEN PAPER LOCATE PLOT DRAW MOVE`), `HAL_HAS_SOUND` (`SOUND`), `HAL_HAS_ENVELOPES` (`SOUND` envelopes and noise, `ENV`, `ENT`), `HAL_HAS_BREAK` (stop a program: "Break in N"), `HAL_HAS_PEEKPOKE`, `HAL_HAS_LOCO` and `HAL_HAS_FILES` (the Locomotive extras and files), and `HAL_ECHO` (the core echoes and edits typed lines) |
| `src/*.c` | the portable core. Hot: `fp` `fpio` `fmath` `fconsts` (float), `strs` (strings + GC), `expr` (evaluator), `stmt` (run loop and hot statements), `prog` (token skipping, line lookup). Cold: `token` (keywords, tokenizer, LIST, line store), `repl` (REPL, `INPUT`, `DIM`, `LIST`), `machine` (screen, graphics, sound and clock keywords over the HAL hooks), `loco` and `files` (the Locomotive extensions and file keywords, `CB_LOCO`). Common: `out` (console output) |
| `src/z80/fp_z80.s` | hand-written Z80 add/sub/mul/div/compare (`-DFP_ASM`), 951 bytes, `__sdcccall(1)` ABI |
| `hal/host/` | `hal_host.c` (stdio CLI) and `build.sh` |
| `hal/cpc/` | `hal_cpc.c` (RAM-ring console for the test harness), start-up code (`crt0.s` flat, `crt0_banked.s` + `bank.s` two-ROM), the firmware-hosted port (`hal_fw.c`, `fw.s` jumpblock calls, `crt0_fw.s`/`crt0_fw_cold.s` ROM headers and start-up) and `build.sh` |
| `hal/c64/` | `hal_c64.c` + `kernal.s` (KERNAL jump table), `gfx_c64.c` + `bitmap.s` (VIC-II text and hires bitmap), `sound_c64.c` + `sound.s` (SID: `SOUND`, `ENV`, `ENT`), `c64.cfg` (cc65), `build.sh` (llvm-mos, or `build.sh cc65`): `build/c64/cbasic.prg`; see its README |
| `src/m6502/fp_6502.s` | hand-written 6502 add/sub/mul/div/compare/copy (`-DFP_ASM -DFP_ASM_COPY`), ca65 source, cc65 ABI; for llvm-mos translated by `tools/ca65-gnu.mjs`, its ABI under `.ifdef LLVM_MOS` |
| `harness/c64.mjs`, `tests/run-c64.mjs`, `tests/c64-keywords.mjs`, `bench/run-bench-c64.mjs` | C64 build on the floooh/chips C64 core with Pascual's open ROMs |
| `tests/` | `cases.mjs` (the 24 regression programs), `run-tests.mjs`, `run-z80.sh`, `fw-keywords.mjs` (keywords on the firmware), `accuracy.mjs` |
| `harness/cpc.mjs` | runs an image on the floooh/chips CPC 6128 core (bw-chips Wasm) with RAM-ring console I/O and tick-exact timing |
| `harness/cpc-fw.mjs` | boots a CPC firmware with the `cpc-fw` ROMs on the same core: input typed on the emulated keyboard, output collected at `hal_putc`, screen read back from RAM bank 3 (pixels, or text with the firmware font), audio samples |
| `bench/` | the brief's four micro-benchmarks, Rugg/Feldman BM1-7 and PCW BM8; `run-bench.mjs` (flat and `banked`), `run-bench-fw.mjs` (`cpc-fw`, on the firmware), `run-bench-c64.mjs` |
| `tools/` | `gen_consts.py` (float constants), `sizes.mjs`, `bench-table.mjs`, `bank.mjs` (banked build), SDCC 4.5 miscompile repros |

Host builds keep 16-bit "pointers" inside the program arena as offsets, so the
core is the same code on 16-, 32- and 64-bit machines. The host build assumes
a 32-bit `int` and a little-endian CPU (as do all current targets).

## Build and test

```sh
npm run test:compact            # host: build compact/build/host/cbasic, run the 24 programs
compact/build/host/cbasic       # interactive REPL; or: cbasic prog.bas (then stdin)
node compact/tests/accuracy.mjs # SIN/COS/SQR/EXP/LOG against IEEE doubles

# Z80 (SDCC 4.5 on PATH or in /opt/homebrew/bin; BW_CHIPS = dir with bw-chips.mjs,
# from CrispStrobe/chips branch bw-web, dist/web; needs bw_cpc_set_upper_rom)
BW_CHIPS=/path/to/chips/dist/web npm run test:compact-z80      # release + banked images
BW_CHIPS=... COMPACT_Z80_VARIANTS="asm banked-asm" npm run test:compact-z80   # fast compile
sh compact/hal/cpc/build.sh banked && BW_CHIPS=... npm run bench:compact-z80
sh compact/hal/cpc/build.sh cpc-fw && BW_CHIPS=... CPC_FIRMWARE=... npm run bench:compact-cpc-fw   # on the firmware

# on Open CPC firmware (CrispStrobe/open-cpc-firmware: ./build.sh): adds the
# cpc-fw build to the default variants and runs tests/fw-keywords.mjs on it
# (the extension ROM, cpc-ext.rom beside the firmware or CPC_EXT, goes in
# slot 7; the cpc-fw build starts it with KL ROM WALK)
BW_CHIPS=... CPC_FIRMWARE=.../build/cpc-firmware.rom CPC_FONT=.../font/charset.bin \
  npm run test:compact-z80
# Commodore 64 (llvm-mos SDK in $LLVM_MOS or ~/.cache/llvm-mos-sdk*/llvm-mos;
# C64_ROMS = dir with kernal.bin, basic.bin, chargen.bin)
BW_CHIPS=... C64_ROMS=... npm run test:compact-c64
BW_CHIPS=... C64_ROMS=... npm run test:compact-c64-cc65   # the cc65 fallback
```

`compact/hal/cpc/build.sh VARIANT` builds:

| variant | output | what |
|---|---|---|
| `release` (default) | `build/cpc` | flat image, asm float core, `--max-allocs-per-node 100000` |
| `banked` | `build/cpc-banked` | the same code as two 16 KiB ROMs + common RAM code |
| `asm`, `banked-asm` | `build/cpc-asm`, `build/cpc-banked-asm` | as above with SDCC's default allocator: much faster to compile, about 6% larger |
| `c` | `build/cpc-c` | pure C float core: the portability baseline |
| `cpc-fw`, `cpc-fw-asm` | `build/cpc-fw`, `build/cpc-fw-asm` | three upper ROMs on a CPC firmware's jumpblock, with the machine keywords and the Locomotive extensions (release flags / default allocator) |

SDCC rules (measured in the experiment): keep the default `__sdcccall(1)`
ABI (smaller, the only ABI the shipped runtime supports, and it makes the
asm interface trivial); use `--max-allocs-per-node 100000` for releases
(-6% size); skip `--opt-code-size` (<1%); **never use `--opt-code-speed`**:
it is larger, not faster, and SDCC 4.5 miscompiled `VAL()` with it (the
build script refuses it). SDCC 4.5 also constant-folded a shift loop away at
default flags (`tools/sdcc45-shift-loop-miscompile.c`). This is why the
regression suite runs on every Z80 image, not only on the host.

## Two-ROM build (`banked`)

| region | contents |
|---|---|
| ROM 1, upper slot 0 (`&C000`) | hot core: float (C + asm), `fpio`, `fmath`, strings, evaluator, run loop and hot statements, `prog` |
| ROM 2, upper slot 1 (`&C000`) | cold code: tokenizer, `LIST`, line store, REPL/editor, `INPUT`, `DIM`, `NEW` |
| common, `&0000` in RAM | start-up, HAL, `out_c`/`out_s`, the SDCC runtime (`memmove`, `setjmp`, divide helpers ...), the bank trampolines |
| RAM `&8000-&BCFF` | variables, program arena, strings, stack; console rings at `&BD00-&BFFF` |

- Each module is compiled into code area `_HOT`, `_COLD` or the common
  `_CODE` (`--codeseg`/`--constseg`), and linked at `&C000` and `&1C000`
  (the linker truncates to 16 bits; `tools/bank.mjs split` cuts the ROMs).
- A call that crosses banks goes through a generated stub in common RAM
  (`bB_name: ld bc,#name / jp farB`). `far0`/`far1` in `hal/cpc/bank.s`
  push the caller's return address and bank on a small bank stack, select the
  callee's ROM with `OUT (&DFxx)`, call it with arguments and results in
  A/HL/DE untouched, and switch back. Code that switches ROMs only ever runs
  from RAM. `tools/bank.mjs` finds the crossings from the `.rel` symbol
  tables in a first compile pass, generates `bank_{hot,cold,common}.h` that
  rename those calls, and after the second pass checks that no direct
  cross-bank reference is left and that no constant is read across banks.
- `error()` unwinds through `bank_longjmp`, which selects the REPL's ROM and
  resets the bank stack before `longjmp` lands in `basic_main()`.
- Console output (`out_s`) is common code, so it can print string literals of
  whichever ROM calls it.
- The test machine is the ROM-free CPC of `harness/cpc.mjs`: the common code
  sits in a synthetic lower ROM and `crt0_banked.s` copies it byte for byte
  into the RAM underneath, then switches the lower ROM off. Alongside a
  firmware the common block lives in free RAM instead (`cpc-fw`, below).

## On a CPC firmware (`cpc-fw`)

The `banked` build's two ROMs plus a third, run by a CPC firmware in the lower ROM. Developed and
tested on [Open CPC firmware](https://github.com/CrispStrobe/open-cpc-firmware)
(BSD-3, clean-room); only documented jumpblock entries are called.

| region | contents |
|---|---|
| lower ROM | the firmware: every jumpblock target; switched in by the jumpblock's LOW JUMPs while a firmware routine runs, off otherwise (the firmware enters ROM 1 so, as on a 6128). RAM `&0000-&3FFF` is not used: data passed to the firmware must lie in the central 32K |
| ROM 1, upper slot 0 | foreground ROM header (type 0, entry `JP` at `&C006`), the hot core |
| ROM 2, upper slot 1 | background ROM header (claims no memory), then the cold code: `token.c`, `repl.c`, `--opt-code-size` |
| ROM 3, upper slot 2 | background ROM header (`crt0_fw_rom3.s`, claims no memory), the machine keywords (`machine.c`), the Locomotive extensions (`loco.c`) and file keywords (`files.c`), the Locomotive extensions' firmware hooks (`hal_fwx.c`, `fwx.s`), and at its end a copy of the common code |
| RAM `&4000-&47FF` | common code (start-up, HAL, output, SDCC runtime, bank trampolines and stubs), copied from ROM 3 at start (`crt0_fw.s` copies a 15-byte loader to `&4800` and runs it, as ROM 3 replaces ROM 1 while it reads; `tools/bank.mjs split-fw` stores the block and patches its address and length into ROM 1's header at `&C009`) |
| RAM `&4800-` | variables, the 2 KB user character table and the other data |
| RAM `&6180-&AC7F` | the program arena (programs, arrays, strings; 19,200 bytes), at a fixed address: its top 256 bytes, from `&AB80`, are the direct-mode line, so `HIMEM` is `&AB7F` after boot, as on a CPC 6128 without a disc ROM, and `MEMORY` takes real addresses |
| RAM `&AC80-&B0FF` | the stack, in the static area `&AC00-&B0FF` the firmware leaves to the foreground program |
| RAM `&B100-&BFFF` | the firmware's variables, jumpblocks and machine stack (the 6128 memory map) |

- HAL (`hal/cpc/hal_fw.c`, `fw.s`): console through TXT OUTPUT and KM WAIT
  CHAR, `INKEY$` through KM READ CHAR, `TIME` through KL TIME PLEASE,
  `CLS` TXT CLEAR WINDOW, `LOCATE` TXT SET CURSOR, `PEN`/`PAPER` TXT SET
  PEN/PAPER, `MODE` SCR SET MODE (modes 0, 1, 2), `INK`/`BORDER` SCR SET
  INK/BORDER, `PLOT`/`DRAW`/`MOVE` GRA PLOT/LINE/MOVE ABSOLUTE with GRA SET
  PEN, `SOUND` SOUND QUEUE (retried while the channel's queue is full: the
  firmware keeps four sounds waiting behind the one playing), `ENV`/`ENT`
  SOUND AMPL/TONE ENVELOPE, and the break: `hal_break` polls KM TEST KEY
  on ESC (key 66), which reads the firmware's interrupt-time keyboard scan,
  so `ESC` stops a running program with "Break in N"; KM READ CHAR's `&FC`
  for ESC is passed over by `hal_getc` and `INKEY$`. While BASIC waits for
  a line, the cursor blob is shown (TXT CUR ON / TXT CUR OFF). The firmware
  does not echo keys, so the core is built with `HAL_ECHO`: it echoes typed
  lines and handles DEL.
- Screen memory `&C000` lies under the upper ROM; only firmware routines
  read it, and they switch the upper ROM out while they do. Bank switching
  (`OUT &DFxx`) stays in common RAM code as in the `banked` build; the
  firmware's ROM-enable state is not touched.
- The build has the Locomotive extensions (`CB_LOCO`, `HAL_HAS_LOCO`,
  `HAL_HAS_PEEKPOKE`): their firmware hooks are in `hal/cpc/hal_fwx.c`,
  which calls each documented entry through `fw_call` (`fwx.s`) with a
  register block, from ROM 3. `PEEK` reads RAM under the ROMs (switched
  out for the read, through the firmware's RAM LAM restart); `POKE` writes RAM. `CALL`
  passes A, IX and DE as Locomotive BASIC does. The program arena is 19,200
  bytes (`ARENA_SIZE=19200`, ending at `&AC80`), with 200 variables. ESC pauses a running program;
  a second ESC breaks, any other key carries on.
- Firmware entries used beyond milestone 2 (Open CPC firmware has them
  from its Locomotive-gaps milestone): GRA SET ORIGIN, GRA WIN
  WIDTH/HEIGHT, GRA CLEAR WINDOW, GRA SET PAPER, GRA ASK CURSOR, GRA FILL,
  SCR ACCESS, SCR SET FLASHING, TXT STR SELECT, TXT SET GRAPHIC, TXT SET M
  TABLE, TXT SET MATRIX, TXT WIN ENABLE, TXT GET CURSOR, TXT RD CHAR, KM GET JOYSTICK, KM FLUSH,
  MC WAIT FLYBACK, SOUND CHECK, SOUND RELEASE. On a firmware without one,
  the entry returns at once and the keyword does nothing. `fw_call` enters
  every entry with carry and zero clear, so a missing entry that reports
  success in the carry (TXT RD CHAR, GRA FILL, the cassette entries) fails.
- Files: CAS IN OPEN, CAS IN CHAR, CAS TEST EOF, CAS IN DIRECT, CAS IN
  CLOSE/ABANDON, CAS OUT OPEN, CAS OUT CHAR, CAS OUT DIRECT, CAS OUT
  CLOSE/ABANDON and CAS CATALOG, as SOFT 968 documents them. Open CPC
  firmware has them (CrispStrobe/open-cpc-firmware#9): it keeps files on the
  emulator host through a request block at `&B580` (its README, "Files"),
  as AMSDOS-style files (a 128-byte header record before anything but ASCII).
  `harness/cpc-fw.mjs` is such a host (`mountFiles`: names to strings for
  text files or `{ type, addr, data }` for binary ones; written files appear
  in it), and `tests/fw-keywords.mjs` runs the file keywords on the
  firmware's own entries.
- Three ROMs: until December 2026 the build had two, and both were full
  (103 and 82 bytes free), which blocked new keywords. ROM 3 takes the
  machine keywords and their firmware hooks out of ROM 2 and the stored
  common code out of ROM 1, so each ROM now has room (sizes below). A call
  into ROM 3 goes through `far2` like the others (`hal/cpc/bank.s`,
  `tools/bank.mjs`: 74 stubs instead of 52); only the machine keywords and
  graphics/sound hooks live there, never the run loop, so the hot path is
  unchanged (`bench/run-bench-fw.mjs`, below). The common block grew to
  1,936 bytes (`&4000-&478F`), 112 bytes below the data at `&4800` (`DATA`
  in `build.sh`). Until December 2026 it ran at `&B000-&B78F`, below the
  firmware's old RAM at `&B800`, with a 20,480-byte arena wherever the linker
  put it; the 6128 memory map moved the firmware down to `&B100` and the
  arena to a fixed `&6180-&AC7F` (19,200 bytes, 1,280 fewer).
- The Locomotive extensions (`loco.c`) moved from ROM 2 to ROM 3 with the
  file keywords (`files.c`), when the `cpc-fw-asm` variant's ROM 2 ran out
  of room. They were cross-bank calls from the run loop in ROM 2 too, so a
  `READ` or `WHILE` costs the same bank switch as before.
- The fast `cpc-fw-asm` variant (SDCC's default allocator) fits again
  (ROM 1 993, ROM 2 8,432, ROM 3 991 bytes free, with the file keywords)
  and runs the same tests;
  with two ROMs its ROM 2 came out about 600 bytes too large.
- Loaders need all three ROMs: `slot0.rom`, `slot1.rom` and `slot2.rom` in
  upper slots 0, 1 and 2 (`harness/cpc-fw.mjs`).
- Tests: `harness/cpc-fw.mjs` boots the firmware and the three ROMs on the
  floooh/chips core. `tests/run-tests.mjs` types each regression program on
  the emulated keyboard and compares the output collected at `hal_putc`
  (minus the echo of the typed command lines); `tests/fw-keywords.mjs`
  checks `MODE`/`PLOT`/`DRAW` pixels in screen RAM (modes 0, 1 and 2),
  `LOCATE` and `PEN`/`PAPER` on the screen, `INK`/`BORDER` on the rendered
  frame, `INKEY$`, `SOUND` in the audio samples (the queue, `ENV` volume
  steps, `ENT` pitch, noise), `ENV`/`ENT` in `LIST`, ESC breaking a running
  program, the cursor blob, `TIME` against emulated time, DEL, `MEMORY`,
  and the file keywords on the harness's stand-in cassette entries.

## Measurements

CPC 6128 time on the floooh/chips core (4 MHz including gate-array wait
states, tick-exact, deterministic); Locomotive BASIC figures are the
published CPCWiki times. See the experiment report for the method.

Sizes (bytes of ROM: code, constants, initialisers and SDCC runtime):

| build | size | notes |
|---|---:|---|
| experiment best (`asm-alloc`, before this pass) | 17,243 | one image, 859 B over 16 KiB |
| `release` (flat) | 17,814 | +132 B for the three hot-path fixes, +439 B for the machine keywords (no HAL hooks) |
| `banked`: ROM 1 (slot 0, hot) | 12,818 | 3.5 KB free |
| `banked`: ROM 2 (slot 1, cold) | 4,590 | 11.8 KB free (incl. `machine.c`) |
| `banked`: common (RAM `&0000`) | 1,256 | start-up, HAL, output, SDCC runtime (666), 20 stubs + trampolines |
| `cpc-fw`: ROM 1 (slot 0) | 14,772 | hot core (with ATN/FIX/ROUND); **1,612 B free** |
| `cpc-fw`: ROM 2 (slot 1) | 7,169 | cold code (`token.c`, `repl.c`), `--opt-code-size`; **9,215 B free** |
| `cpc-fw`: ROM 3 (slot 2) | 14,686 | `machine.c`, `loco.c`, `files.c`, `hal_fwx.c`, `fwx.s` 12,825 + common copy 1,861; **1,698 B free** |
| `cpc-fw`: common (RAM `&4000-&4744`) | 1,861 | firmware HAL, output, SDCC runtime, 59 stubs + trampolines; data from `&4800`, arena `&6180-&AC7F` (19,200 B) |
| `cpc-fw` with two ROMs (before ROM 3) | 16,281 + 16,302 | ROM 1 (hot core + common copy 1,796) 103 B free, ROM 2 (cold code, `machine.c`, `loco.c`, hooks) 82 B free |
| `asm` (flat, default allocator) | 18,452 | |
| `c` (flat, pure C float core) | 20,256 | links only SDCC's 16x16->32 multiply helper, no `__mullong` |

Speed (measured before the machine keywords, which only add a `default:`
branch to the run loop; not re-measured) (seconds; `before` = the experiment's `asm-alloc` column; `flat` =
`release`; `banked` = `banked`). The two-ROM build costs nothing measurable:
no cross-bank call happens inside a running program except `INPUT`, `DIM`,
`LIST` and `NEW`.

| benchmark | before (s) | flat (s) | banked (s) | Locomotive (s) | before / Loco | flat / Loco | banked / Loco |
|---|---:|---:|---:|---:|---:|---:|---:|
| a FOR+arith (1000) | 3.69 | 3.61 | 3.61 |  |  |  |  |
| b string concat (1000) | 7.35 | 5.93 | 5.93 |  |  |  |  |
| c SIN+SQR (100) | 3.45 | 3.27 | 3.27 |  |  |  |  |
| d GOSUB (1000) | 1.28 | 1.28 | 1.28 |  |  |  |  |
| BM1 | 0.80 | 0.80 | 0.80 | 1.1 | 0.72 | 0.72 | 0.72 |
| BM2 | 3.84 | 3.75 | 3.75 | 3.4 | 1.13 | 1.10 | 1.10 |
| BM3 | 11.01 | 10.95 | 10.95 | 9.2 | 1.20 | 1.19 | 1.19 |
| BM4 | 10.83 | 10.76 | 10.76 | 9.7 | 1.12 | 1.11 | 1.11 |
| BM5 | 11.67 | 11.61 | 11.60 | 10.3 | 1.13 | 1.13 | 1.13 |
| BM6 | 19.13 | 17.54 | 17.54 | 19.2 | 1.00 | 0.91 | 0.91 |
| BM7 | 32.08 | 28.16 | 28.16 | 29 | 1.11 | 0.97 | 0.97 |
| BM8 | 4.36 | 4.00 | 4.00 | 34 | 0.13 | 0.12 | 0.12 |
| geo-mean BM1-7 vs Locomotive |  |  |  | | **1.05** | **1.01** | **1.01** |

On the firmware (`cpc-fw`, `bench/run-bench-fw.mjs`: the program typed on
the emulated keyboard of a CPC 6128 with Open CPC firmware, time between the
two `hal_mark()` calls around `RUN`, to 20 us, including the firmware's
interrupts), before and after the third ROM. The hot path is the same code
(ROM 1 only gained 27 bytes of start-up: the loader that copies the
common code from ROM 3), and no benchmark calls into
ROM 3; the times agree within 0.2 ms (the 20 us measuring step and where
the interrupts fall). The firmware's 300 Hz interrupt (keyboard scan, sound,
timers) and its TXT OUTPUT make these slower than the RAM-console `banked`
column above.

| benchmark | two ROMs (s) | three ROMs (s) | Locomotive (s) | three ROMs / Loco |
|---|---:|---:|---:|---:|
| a FOR+arith (1000) | 4.258 | 4.258 |  |  |
| b string concat (1000) | 6.807 | 6.807 |  |  |
| c SIN+SQR (100) | 3.495 | 3.495 |  |  |
| d GOSUB (1000) | 1.680 | 1.680 |  |  |
| BM1 | 1.110 | 1.110 | 1.1 | 1.01 |
| BM2 | 4.580 | 4.580 | 3.4 | 1.35 |
| BM3 | 12.380 | 12.380 | 9.2 | 1.35 |
| BM4 | 13.066 | 13.066 | 9.7 | 1.35 |
| BM5 | 14.268 | 14.268 | 10.3 | 1.39 |
| BM6 | 22.413 | 22.413 | 19.2 | 1.17 |
| BM7 | 37.957 | 37.957 | 29.0 | 1.31 |
| BM8 | 4.385 | 4.385 | 34 | 0.13 |
| geo-mean BM1-7 vs Locomotive | | | | **1.27** |

Since the experiment: the three hot-path fixes (a 16-bit `f_to_s16`, a 16-bit
int-to-float path, a table-driven operator precedence) take 12% off BM7, 8%
off BM6 and 19% off the string benchmark; the 16x16->32 multiply stays in its
own small function (`mul16` in `fp.c`), which is what makes SDCC call
`___muluint2ulong` instead of the 32x32 `__mullong` in the pure-C build.
Accuracy is unchanged (SIN/COS 8.0, SQR 8.4, EXP 8.1, LOG 8.7 digits;
`tests/accuracy.mjs`).

Next speed levers, in order (from the profiles in the report): the evaluator's
push/pop/`binop` glue and the run loop (about half of the time), number
printing (`_divulong`/`_modulong` per digit), then `f_to_s16`/`f_from_s16`
and `f_copy` in assembly.

## Clean-room rules

CrispBASIC Compact is written from general knowledge of how BASIC
interpreters work, from documented behaviour (manuals, published listings and
benchmark tables) and from black-box tests of observable output. **No
Locomotive BASIC, Microsoft BASIC, BBC BASIC (including BBCZ80/BBCSDL code
elsewhere in this repository, e.g. `rom/cpc`) or BASIC5 code, ROM image or
disassembly is consulted or copied.** Keep it that way:

- Do not read or paste ROM dumps, disassemblies or interpreter sources of
  those BASICs while working on `compact/`, and do not borrow code from other
  directories of this repository that derive from them.
- Behaviour may be matched only from documentation or by running programs
  and comparing their output (as `tests/cases.mjs` does).
- The test harness runs only our own images: the CPC "ROMs" are built from
  this directory; no real ROM bytes are loaded.
- New float constants come from `tools/gen_consts.py` (exact rational
  arithmetic), not from tables in other implementations.
