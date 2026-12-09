# CrispBASIC Compact

A small, portable, embeddable BASIC interpreter written in C89. One core
(`src/`) talks to the machine only through a thin HAL (`src/hal.h`), so the
same interpreter can serve as the ROM BASIC of an Amstrad CPC and run on CP/M,
DOS, a Raspberry Pi Pico, an ESP32 or in WebAssembly. Today two ports exist:
a host CLI (macOS, Linux, any hosted C89 compiler) and the Z80/SDCC build for
the CPC, as one flat image or as two 16 KiB ROMs.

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
- **Operators:** `+ - * / ^ MOD`, `= < > <= >= <>`, `AND OR NOT`
  (true is -1).
- **Functions:** `SIN COS SQR EXP LOG INT ABS SGN`, `LEN LEFT$ RIGHT$ MID$
  CHR$ STR$ VAL ASC`.
- **Values:** one numeric type, a CPC-style 5-byte float (32-bit mantissa,
  about 9.6 significant digits, 9 printed; integers below 2^32 exact);
  strings up to 255 bytes on a compacting garbage-collected heap;
  one-dimensional arrays, auto-dimensioned to 10 on first use.
- **Semantics:** numbers print with a sign position and a trailing blank;
  a `FOR` whose start is already past the limit skips to the matching `NEXT`
  (Locomotive style).
- **Not yet:** integer variables and `DEFINT`, multi-dimensional arrays,
  `DATA`/`READ`, `ON GOTO/GOSUB`, `ON ERROR`, `PRINT USING`, `INSTR` and the
  other string extras, `RND`/`ATN`/`TAN`, `AUTO`/`RENUM`/`EDIT`, events,
  graphics, sound and files.

## Layout

| path | contents |
|---|---|
| `src/hal.h` | the HAL: `hal_putc`, `hal_getc`, `hal_mark` (required); `hal_time`, `hal_cls/plot/draw`, `hal_sound` (optional, behind `HAL_HAS_TIME`, `HAL_HAS_GFX`, `HAL_HAS_SOUND`; not called by the core yet) |
| `src/*.c` | the portable core. Hot: `fp` `fpio` `fmath` `fconsts` (float), `strs` (strings + GC), `expr` (evaluator), `stmt` (run loop and hot statements), `prog` (token skipping, line lookup). Cold: `token` (keywords, tokenizer, LIST, line store), `repl` (REPL, `INPUT`, `DIM`, `LIST`). Common: `out` (console output) |
| `src/z80/fp_z80.s` | hand-written Z80 add/sub/mul/div/compare (`-DFP_ASM`), 951 bytes, `__sdcccall(1)` ABI |
| `hal/host/` | `hal_host.c` (stdio CLI) and `build.sh` |
| `hal/cpc/` | `hal_cpc.c`, start-up code (`crt0.s` flat, `crt0_banked.s` + `bank.s` two-ROM) and `build.sh` |
| `tests/` | `cases.mjs` (the 23 regression programs), `run-tests.mjs`, `run-z80.sh`, `accuracy.mjs` |
| `harness/cpc.mjs` | runs an image on the floooh/chips CPC 6128 core (bw-chips Wasm) with RAM-ring console I/O and tick-exact timing |
| `bench/` | the brief's four micro-benchmarks, Rugg/Feldman BM1-7 and PCW BM8 |
| `tools/` | `gen_consts.py` (float constants), `sizes.mjs`, `bench-table.mjs`, `bank.mjs` (banked build), SDCC 4.5 miscompile repros |

Host builds keep 16-bit "pointers" inside the program arena as offsets, so the
core is the same code on 16-, 32- and 64-bit machines. The host build assumes
a 32-bit `int` and a little-endian CPU (as do all current targets).

## Build and test

```sh
npm run test:compact            # host: build compact/build/host/cbasic, run the 23 programs
compact/build/host/cbasic       # interactive REPL; or: cbasic prog.bas (then stdin)
node compact/tests/accuracy.mjs # SIN/COS/SQR/EXP/LOG against IEEE doubles

# Z80 (SDCC 4.5 on PATH or in /opt/homebrew/bin; BW_CHIPS = dir with bw-chips.mjs,
# from CrispStrobe/chips branch bw-web, dist/web; needs bw_cpc_set_upper_rom)
BW_CHIPS=/path/to/chips/dist/web npm run test:compact-z80      # release + banked images
BW_CHIPS=... COMPACT_Z80_VARIANTS="asm banked-asm" npm run test:compact-z80   # fast compile
sh compact/hal/cpc/build.sh banked && BW_CHIPS=... npm run bench:compact-z80
```

`compact/hal/cpc/build.sh VARIANT` builds:

| variant | output | what |
|---|---|---|
| `release` (default) | `build/cpc` | flat image, asm float core, `--max-allocs-per-node 100000` |
| `banked` | `build/cpc-banked` | the same code as two 16 KiB ROMs + common RAM code |
| `asm`, `banked-asm` | `build/cpc-asm`, `build/cpc-banked-asm` | as above with SDCC's default allocator: much faster to compile, about 6% larger |
| `c` | `build/cpc-c` | pure C float core: the portability baseline |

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
  firmware (for example Open CPC firmware, as in `rom/cpc`) the common block
  has to be linked into free RAM instead and copied there from ROM 1 by its
  ROM initialisation routine; not done yet.

Planned third ROM: graphics, sound and file keywords as thin wrappers over the
HAL hooks (firmware calls on the CPC).

## Measurements

CPC 6128 time on the floooh/chips core (4 MHz including gate-array wait
states, tick-exact, deterministic); Locomotive BASIC figures are the
published CPCWiki times. See the experiment report for the method.

Sizes (bytes of ROM: code, constants, initialisers and SDCC runtime):

| build | size | notes |
|---|---:|---|
| experiment best (`asm-alloc`, before this pass) | 17,243 | one image, 859 B over 16 KiB |
| `release` (flat) | 17,375 | +132 B for the three hot-path fixes |
| `banked`: ROM 1 (slot 0, hot) | 12,780 | 3.6 KB free |
| `banked`: ROM 2 (slot 1, cold) | 3,703 | 12.7 KB free |
| `banked`: common (RAM `&0000`) | 1,238 | start-up, HAL, output, SDCC runtime (666), 17 stubs + trampolines |
| `asm` (flat, default allocator) | 18,452 | |
| `c` (flat, pure C float core) | 20,256 | links only SDCC's 16x16->32 multiply helper, no `__mullong` |

Speed (seconds; `before` = the experiment's `asm-alloc` column; `flat` =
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
