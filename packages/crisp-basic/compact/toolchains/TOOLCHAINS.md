# C compilers for CrispBASIC Compact on the Z80 and the 6502

Measured 2026-12-09 on crispbasic `origin/main` @ e52a586 (the same C
sources for every compiler), so that the toolchain choice per CPU rests on
complete numbers. Nothing here changes the default builds
(`hal/cpc/build.sh`, `hal/c64/build.sh`); every build of this comparison
goes to `compact/build/tc/<name>/`.

## Recommendation

**Z80 (CPC): keep SDCC 4.5** (`--max-allocs-per-node 100000`, the asm
float core for releases, as today).

- Smallest of all: 19,869 B pure C (z88dk zsdcc 20,125-20,465, z88dk
  sccz80 25,450-26,335, ACK 48,567), 18,300 B with the asm float core.
- Fastest: zsdcc `-SO3` is 6% slower, ACK 4.7x slower; with the asm float
  core (which only SDCC's ABI and assembler can use) SDCC takes 0.61x the
  time of its own pure C build.
- The only Z80 compiler with no wrong result in this test: z88dk's zsdcc
  miscompiles `INT()` of a negative number with `--opt-code-size`, sccz80
  miscompiles FOR loops and number parsing (13/24), ACK miscompiles signed
  comparisons whose difference overflows (23/24; SIN/COS/EXP of negative
  values print "Overflow").
- ACK cannot hold the CPC layout at all: 47.5 KB of code does not fit the
  32 KB of the two-ROM build, nor below &8000 in the flat image.
- The earlier ACK figures hold: 2.3-2.4x larger (47.5-48.6 KB vs 19.9 KB)
  and 4.7x slower than SDCC (the C89 experiment said 1.3-2.2x and 4.7x).
  The open ACK PRs change nothing for the Z80 (byte-identical output).

**6502 (C64): llvm-mos is the better compiler. Since December 2026 the C64
build uses it (`hal/c64/build.sh`, `-Oz -flto`), and cc65 is the fallback
(`build.sh cc65`).** On the full build (graphics, sound, the assembly float
core) llvm-mos takes 0.77x cc65's time (BM1-BM7 geo-mean), and its PRG is
102 bytes larger with a 299-byte larger program arena
([`hal/c64/README.md`](../hal/c64/README.md#compilers-llvm-mos-default-cc65-fallback)).
The measurements below (pure C core, console-only HAL) are the ones the
decision was made on.

- Pure C, llvm-mos `-Oz -flto` is as small as cc65's smallest setting
  (27,457 vs 27,329 B) and takes **0.48x** cc65's time (-Oirs); `-O1 -flto`
  (32,761 B) takes 0.40x. llvm-mos's pure C build is as fast as cc65 with
  our hand-written float core (0.47x) at -Oz and faster at -O1 (BM2-BM7
  15-24% faster than cc65 + asm core); only BM8 (SIN/LOG/^ dominated)
  still favours the asm core (12.1 s vs 18.0-19.3 s).
- Both pass all 24 programs and print the 300 accuracy lines identically
  to the host build (8 digits).
- The cost of switching: the C64 port's assembly is ca65 syntax with
  cc65's calling convention: `hal/c64/kernal.s` (97 lines),
  `bitmap.s` (255), `sound.s` (702) and the float core
  `src/m6502/fp_6502.s` (642). Done: the files stay ca65 source,
  `tools/ca65-gnu.mjs` translates them for llvm-mos's assembler, and the
  few lines that depend on the calling convention sit under
  `.ifdef LLVM_MOS`. The float core is kept. The full build with it is 18-26%
  faster on BM2-BM7 than the pure C `-Oz` build measured below (BM7 62.6 s
  vs 77.2 s), and takes about half the time on BM8 (10.4 s vs 19.3 s).
  Those two builds also differ in their HAL, but the graphics and sound
  hooks cost next to nothing in these loops.
- The earlier decision's numbers (cc65 17,635 B vs SDCC 17,828 B on 9
  modules) are superseded: SDCC 4.5's mos6502 port crashes on "pointer
  minus integer" (still in 4.5), is not reentrant by default, and with the
  needed `--stack-auto` it is 44 KB (no room for the arena), still
  miscompiles and takes 2.1x cc65's time. ACK's 6502 image (80 KB) does
  not fit the C64.

**Licences**: nothing copyleft ends up in a binary except SDCC's runtime,
which carries the GPL linking exception; cc65 (zlib), llvm-mos
(Apache-2.0 WITH LLVM-exception), z88dk (Clarified Artistic) and ACK
(BSD-3) are permissive.

## Method

- **Same interpreter, same machine.** Every compiler builds the same 12
  core modules (`src/*.c`) with the **pure C float core** (no `FP_ASM`),
  `ARENA_SIZE` at its default (9216) and the same console-only HAL:
  - Z80: `toolchains/hal/hal_cpc.c`, the RAM-ring console of
    `hal/cpc/hal_cpc.c` in portable C, on the CPC 6128 machine of
    `harness/cpc.mjs` (floooh/chips core, 4 MHz with the CPC's wait states).
    SDCC uses the regular `hal/cpc/build.sh c` build.
  - 6502: `toolchains/hal/hal_c64.c`, the console of `hal/c64/hal_c64.c`
    without the optional features (no graphics, sound, TIME, INKEY$, break),
    on the C64 of `harness/c64.mjs` (PAL, Pascual's open BASIC + KERNAL,
    KERNAL CHRIN/CHROUT, IRQs on). Each toolchain supplies its own two
    KERNAL calls and start-up (BASIC stub, BASIC ROM out, RAM to $CFFF).
- **Glue** per compiler in `toolchains/<compiler>/` (see "Files").
- **Size** = code + read-only data + initialised data. Per module from each
  compiler's object files (before linking), total = the linked image
  (start-up, runtime library and HAL included; for a C64 PRG without its
  2-byte load address).
- **Correctness**: the 24-program regression suite (`tests/cases.mjs`) and
  the accuracy check of `tests/accuracy.mjs` (300 SIN/COS/SQR/EXP/LOG
  values vs IEEE double, in decimal digits) run **on the emulated machine**,
  plus how many of the 300 printed lines are identical to the host build.
- **Speed**: BM1-BM8 (`bench/programs.mjs`), emulated CPU time between the
  two `hal_mark()` calls that bracket `RUN`, in seconds (Z80 4 MHz, C64
  985248 Hz). Machine load does not affect these numbers; wall-clock
  compile times were not measured (the build host was heavily loaded).
- Runner: `node compact/toolchains/run.mjs compact/build/tc/<name>`
  (`--suite`, `--accuracy`, `--bench`, `--json`); tables:
  `node compact/toolchains/table.mjs z80|6502` from `toolchains/results/`.

### Toolchains

| CPU | compiler | version | source |
|---|---|---|---|
| Z80 | SDCC | 4.5.0 #15242 | Homebrew `/opt/homebrew/bin/sdcc` |
| Z80 | z88dk (zsdcc, sccz80), classic library | 2.5 (v26997-37960a1a59-20261111) | prebuilt `z88dk-osx-2.5.zip` |
| Z80 | ACK (mach/z80 cg, plat/z80native runtime) | CrispStrobe/ack `main` b0cee8403 and the local integration build (below) | built from source |
| 6502 | cc65 | **2.18** (Homebrew has 2.18, not 2.19) | Homebrew |
| 6502 | llvm-mos SDK, c64 target | v23.4.0 | prebuilt `llvm-mos-macos.tar.xz` |
| 6502 | SDCC mos6502 | 4.5.0 | Homebrew |
| 6502 | ACK (mach/6500 cg, plat/eater65c02 libraries) | as for the Z80 | built from source |

## Results: Z80 (CPC 6128, 4 MHz)

Sizes in bytes (code + rodata + initialised data; per module from the
objects, "image total" linked, with start-up, runtime and HAL):

| build | fp | fpio | fmath | fconsts | strs | expr | stmt | prog | token | repl | out | machine | HAL | core sum | image total | builds? |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| SDCC 4.5, --max-allocs-per-node 100000 (size = speed) | 3817 | 2505 | 1472 | 210 | 1594 | 2424 | 2125 | 240 | 2900 | 843 | 98 | 847 | 69 | 19075 | 19869 | yes |
| SDCC 4.5, default allocator | 4244 | 2067 | 1498 | 210 | 2019 | 2647 | 2183 | 242 | 3235 | 1111 | 98 | 933 | 69 | 20487 | 21281 | yes |
| SDCC 4.5 + asm float core (shipped release) | 1297 | 2505 | 1472 | 210 | 1594 | 2424 | 2125 | 240 | 2900 | 843 | 98 | 847 | 69 | 16555 | 18300 | yes |
| z88dk 2.5 zsdcc, -SO3 --opt-code-size | 3681 | 1978 | 1639 | 210 | 1757 | 2485 | 2262 | 260 | 2793 | 854 | 136 | 1036 | 77 | 19091 | 20125 | yes |
| z88dk 2.5 zsdcc, -SO3 | 3842 | 2092 | 1690 | 210 | 1786 | 2525 | 2291 | 265 | 2828 | 883 | 141 | 1046 | 77 | 19599 | 20465 | yes |
| z88dk 2.5 sccz80, -O3 | 4783 | 2355 | 1868 | 210 | 2302 | 2980 | 2709 | 336 | 3580 | 1159 | 157 | 1458 | 168 | 23897 | 25450 | yes |
| z88dk 2.5 sccz80, -O3 --opt-code-speed | 4991 | 2472 | 1980 | 210 | 2406 | 3088 | 2769 | 335 | 3707 | 1191 | 167 | 1570 | 168 | 24886 | 26335 | yes |
| z88dk 2.5 sccz80, -O2 (workaround try; not run: the FOR bug remains) | 4824 | 2399 | 1899 | 210 | 2347 | 2999 | 2721 | 339 | 3621 | 1168 | 160 | 1498 | 171 | 24185 | 25688 | yes |
| ACK main b0cee84, -O4 (main = integration, byte-identical) | 9775 | 4410 | 2793 | 222 | 4623 | 6037 | 4731 | 694 | 7225 | 2412 | 393 | 2175 | 428 | 45490 | 48567 | yes |
| ACK main, -O6 | 9775 | 4410 | 2798 | 222 | 4628 | 6037 | 4731 | 694 | 7230 | 2412 | 393 | 2175 | 428 | 45505 | 48582 | yes |

Correctness and speed (BM times in emulated seconds; `*` = the build fails
part of the suite, so its times are those of a wrong interpreter; last
column: sum of BM1-BM8 relative to SDCC 4.5 with the release flags, pure C):

| build | suite | accuracy SIN/COS/SQR/EXP/LOG (digits) | = host | BM1 | BM2 | BM3 | BM4 | BM5 | BM6 | BM7 | BM8 | BM1-8 vs SDCC 4.5, --max-allocs-per-node 100000 (size = speed) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| SDCC 4.5, --max-allocs-per-node 100000 (size = speed) | 24/24 | 8 / 8 / 8.4 / 8.1 / 8.7 | 300/300 | 1.56 | 4.52 | 18.93 | 19.60 | 20.44 | 29.04 | 39.66 | 9.61 | 1.00x |
| SDCC 4.5, default allocator | 24/24 | 8 / 8 / 8.4 / 8.1 / 8.7 | 300/300 | 1.76 | 4.81 | 17.83 | 18.56 | 19.39 | 29.18 | 40.43 | 9.97 | 0.99x |
| SDCC 4.5 + asm float core (shipped release) | 24/24 | 8 / 8 / 8.4 / 8.1 / 8.7 | 278/300 | 0.80 | 3.75 | 10.95 | 10.76 | 11.60 | 17.54 | 28.16 | 4.01 | 0.61x |
| z88dk 2.5 zsdcc, -SO3 --opt-code-size | 23/24 | 8 / 8 / 8.4 / 8.1 / 8.7 | 300/300 | 1.80* | 6.23* | 20.89* | 22.13* | 23.02* | 33.30* | 47.63* | 10.31* | 1.15x* |
| z88dk 2.5 zsdcc, -SO3 | 24/24 | 8 / 8 / 8.4 / 8.1 / 8.7 | 300/300 | 1.54 | 5.59 | 19.48 | 20.10 | 20.97 | 30.48 | 43.76 | 9.42 | 1.06x |
| z88dk 2.5 sccz80, -O3 | 13/24 | 1.8 / 8 / 0.8 / 0.8 / 8.7 | 292/300 | 0.01* | 7.67* | 32.56* | 33.90* | 35.42* | 42.70* | 46.29* | 14.83* | 1.49x* |
| z88dk 2.5 sccz80, -O3 --opt-code-speed | 13/24 | 1.8 / 8 / 0.8 / 0.8 / 8.7 | 292/300 | 0.01* | 7.07* | 30.68* | 31.97* | 33.40* | 40.04* | 43.45* | 13.70* | 1.40x* |
| z88dk 2.5 sccz80, -O2 (workaround try; not run: the FOR bug remains) | - | - | - | - | - | - | - | - | - | - | - | - |
| ACK main b0cee84, -O4 (main = integration, byte-identical) | 23/24 | fail / fail / 8.4 / fail / 8.7 | 218/300 | 5.34* | 22.68* | 92.24* | 93.63* | 96.12* | 132.94* | 192.99* | 36.56* | 4.69x* |
| ACK main, -O6 | 23/24 | fail / fail / 8.4 / fail / 8.7 | 218/300 | 5.34* | 22.68* | 92.24* | 93.63* | 96.12* | 132.94* | 192.99* | 36.57* | 4.69x* |

- SDCC's `--max-allocs-per-node 100000` is the best size *and* speed
  setting (default allocator: +7% size, same speed); `--opt-code-speed` is
  refused by `hal/cpc/build.sh` (larger, not faster, miscompiled VAL()).
- "SDCC + asm float core" is the shipped `release` image: 278/300 lines are
  identical to the host's pure C floats (the asm core rounds a few last
  digits differently) at the same accuracy.
- The asm float core (`src/z80/fp_z80.s`, sdas syntax, `__sdcccall(1)`)
  cannot be used by z88dk (z80asm syntax) or ACK (EM calling convention)
  without a port; not done.
- z88dk's zsdcc is SDCC with z88dk's peephole rules: its image is 1-3%
  larger than SDCC 4.5's and 6% slower (`-SO3`); with `--opt-code-size`
  it is 15% slower and miscompiles `INT()` of negative numbers.

## Results: 6502 (C64 PAL, 985248 Hz)

| build | fp | fpio | fmath | fconsts | strs | expr | stmt | prog | token | repl | out | machine | HAL | core sum | image total | builds? |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| cc65 2.18, -Oirs | 5724 | 2641 | 1882 | 210 | 2476 | 3158 | 3130 | 479 | 3845 | 1497 | 184 | 1276 | 317 | 26502 | 29233 | yes |
| cc65 2.18, -O -Or | 5317 | 2511 | 1627 | 210 | 2188 | 2916 | 2947 | 444 | 3544 | 1456 | 176 | 1158 | 345 | 24494 | 27329 | yes |
| cc65 2.18 -Oirs + asm float core | 2204 | 2641 | 1882 | 210 | 2476 | 3158 | 3130 | 479 | 3845 | 1497 | 184 | 1276 | 317 | 22982 | 26568 | yes |
| llvm-mos SDK 23.4.0, -Oz -flto | 4807 | 3001 | 2878 | 210 | 2715 | 3584 | 3671 | 434 | 3322 | 1796 | 337 | 1158 | 225 | 27913 | 27457 | yes |
| llvm-mos, -Os -flto | 4949 | 3006 | 2891 | 210 | 3155 | 4107 | 3713 | 497 | 3914 | 1912 | 394 | 1426 | 225 | 30174 | 31246 | yes |
| llvm-mos, -O1 -flto | 5469 | 3449 | 3005 | 210 | 3558 | 4415 | 4113 | 492 | 4159 | 1790 | 447 | 1534 | 229 | 32641 | 32761 | yes |
| llvm-mos, -O2 -fno-lto | 5543 | 4328 | 3777 | 210 | 3689 | 4474 | 4173 | 497 | 4014 | 1809 | 447 | 1753 | 225 | 34714 | 36306 | yes |
| SDCC 4.5 mos6502 + crash workaround, --stack-auto, ARENA 4352 (9216 does not fit) | 7760 | 4428 | 4693 | 210 | 3541 | 4563 | 4080 | 562 | 5549 | 2113 | 296 | 1868 | 326 | 39663 | 44428 | yes |
| SDCC mos6502 as above, --opt-code-size | 7719 | 4428 | 4693 | 210 | 3541 | 4563 | 4080 | 562 | 5549 | 2113 | 296 | 1868 | 326 | 39622 | 44387 | yes |
| SDCC mos6502 as above, --opt-code-speed | 7723 | 4424 | 4695 | 210 | 3541 | 4559 | 4080 | 562 | 5539 | 2116 | 296 | 1865 | 326 | 39610 | 44375 | yes |
| SDCC mos6502 without --stack-auto (not reentrant: wrong results) | 5745 | 3237 | 2082 | 210 | 2562 | 3359 | 3301 | 488 | 4219 | 1605 | 191 | 1382 | 287 | 28381 | 29684 | yes |
| SDCC mos6502 without --stack-auto, --opt-code-size | 5704 | 3242 | 2082 | 210 | 2562 | 3355 | 3301 | 488 | 4212 | 1605 | 191 | 1382 | 287 | 28334 | 29637 | yes |
| SDCC mos6502 without --stack-auto, --opt-code-speed | 5706 | 3242 | 2082 | 210 | 2562 | 3359 | 3301 | 485 | 4219 | 1605 | 191 | 1382 | 299 | 28344 | 29659 | yes |
| ACK (main = integration), -O4: does not fit | 13050 | 6049 | 4063 | 222 | 6018 | 7804 | 6463 | 949 | 10038 | 3287 | 455 | 2994 | 1712 | 61392 | 82176 | yes, does not fit |

| build | suite | accuracy SIN/COS/SQR/EXP/LOG (digits) | = host | BM1 | BM2 | BM3 | BM4 | BM5 | BM6 | BM7 | BM8 | BM1-8 vs cc65 2.18, -Oirs |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| cc65 2.18, -Oirs | 24/24 | 8 / 8 / 8.4 / 8.1 / 8.7 | 300/300 | 5.20 | 16.48 | 69.95 | 70.52 | 72.61 | 106.85 | 147.49 | 41.65 | 1.00x |
| cc65 2.18, -O -Or | 24/24 | 8 / 8 / 8.4 / 8.1 / 8.7 | 300/300 | 5.68 | 17.58 | 72.93 | 73.41 | 75.91 | 113.67 | 157.37 | 43.03 | 1.05x |
| cc65 2.18 -Oirs + asm float core | 24/24 | 8 / 8 / 8.4 / 8.1 / 8.7 | 300/300 | 1.93 | 10.68 | 30.32 | 30.14 | 32.23 | 48.52 | 81.95 | 12.12 | 0.47x |
| llvm-mos SDK 23.4.0, -Oz -flto | 24/24 | 8 / 8 / 8.4 / 8.1 / 8.7 | 300/300 | 1.94 | 9.46 | 31.85 | 32.14 | 33.70 | 48.45 | 77.16 | 19.32 | 0.48x |
| llvm-mos, -Os -flto | 24/24 | 8 / 8 / 8.4 / 8.1 / 8.7 | 300/300 | 1.96 | 9.58 | 28.28 | 28.70 | 30.42 | 44.86 | 72.25 | 18.52 | 0.44x |
| llvm-mos, -O1 -flto | 24/24 | 8 / 8 / 8.4 / 8.1 / 8.7 | 300/300 | 2.03 | 8.13 | 24.78 | 25.24 | 26.92 | 41.23 | 65.05 | 18.04 | 0.40x |
| llvm-mos, -O2 -fno-lto | 24/24 | 8 / 8 / 8.4 / 8.1 / 8.7 | 300/300 | 2.08 | 8.08 | 24.87 | 25.39 | 27.18 | 41.73 | 65.19 | 17.91 | 0.40x |
| SDCC 4.5 mos6502 + crash workaround, --stack-auto, ARENA 4352 (9216 does not fit) | 21/24 | 8 / 8 / 8.4 / 8.1 / 8.7 | 300/300 | 11.05* | 45.25* | 123.72* | 120.89* | 123.04* | 204.92* | 352.37* | 116.19* | 2.07x* |
| SDCC mos6502 as above, --opt-code-size | 21/24 | 8 / 8 / 8.4 / 8.1 / 8.7 | 300/300 | 11.04* | 45.25* | 123.73* | 120.91* | 123.06* | 204.89* | 352.35* | 116.19* | 2.07x* |
| SDCC mos6502 as above, --opt-code-speed | 21/24 | 8 / 8 / 8.4 / 8.1 / 8.7 | 300/300 | 11.04* | 45.25* | 123.73* | 120.91* | 123.05* | 204.85* | 352.25* | 116.18* | 2.07x* |
| SDCC mos6502 without --stack-auto (not reentrant: wrong results) | 20/24 | 8 / 8 / 8.4 / 8.1 / 8.7 | 300/300 | 3.61* | 12.41* | - | - | - | - | - | 25.61* | - |
| SDCC mos6502 without --stack-auto, --opt-code-size | 20/24 | 8 / 8 / 8.4 / 8.1 / 8.7 | 300/300 | 3.56* | 12.36* | - | - | - | - | - | 25.83* | - |
| SDCC mos6502 without --stack-auto, --opt-code-speed | 18/24 | 8 / 8 / 8.4 / 8.1 / 8.7 | 300/300 | 3.55* | 12.33* | - | - | - | - | - | 25.55* | - |
| ACK (main = integration), -O4: does not fit | - | - | - | - | - | - | - | - | - | - | - | - |

- llvm-mos: `-O2`/`-O3` with LTO do not fit ($0801-$CFFF overflows by
  5800 bytes of .bss: ld.lld "section '.bss' will not fit in region
  'ram'"); `-O2 -fno-lto` fits. The per-module sizes are those of non-LTO
  objects; with LTO the linked image is smaller than their sum.
- cc65 uses static locals (`-Cl`) for the modules that are never
  re-entered, as `hal/c64/build.sh` does; "+ asm float core" is
  `src/m6502/fp_6502.s` (`-DFP_ASM -DFP_ASM_COPY`). In this comparison
  only cc65 linked it; `hal/c64/build.sh` now builds it for llvm-mos too
  (translated by `tools/ca65-gnu.mjs`).
- SDCC mos6502 rows: see "Failures". Without `--stack-auto` its code is
  29.7 KB but not reentrant (the recursive descent breaks: 18-20/24, BM3-BM7
  "Syntax error in 510"); with it (correct by construction) the code is
  44.4 KB, which leaves no room for the 9216-byte arena (BSS would end at
  $E277), so it was measured with `ARENA_SIZE=4352`, and it still
  miscompiles (`2^0.5`, `VAL("-1.5")`).
- ACK 6502: builds, but 79.6 KB of code + rodata + data do not fit the C64
  (50 KB from $0900 to $CFFF); no run results.


## Licences of what ends up in the binary

| toolchain | runtime linked into the image | licence | copyleft? |
|---|---|---|---|
| SDCC (Z80 and mos6502) | `z80.lib` / `mos6502.lib` helpers (division, multiplication, `memmove`, `setjmp`, ...) | GPL-2.0-or-later **with the SDCC linking exception** ("does not by itself cause the resulting executable to be covered by the GPL") | weak: exception covers linking; the library sources themselves are GPL. Our crt0s are our own. |
| z88dk | classic library helpers and the +z80 crt0 (`lib/target/z80/classic/z80_crt0.asm`) | Clarified Artistic License | no (Artistic: modified *library* copies must be marked; binaries are free to distribute) |
| cc65 | `c64.lib` runtime (`crt0`, `setjmp`, ...) | zlib | no |
| llvm-mos | SDK libc and crt0 (`mos-platform/`) | Apache-2.0 WITH LLVM-exception | no (the exception waives the attribution requirement for object code) |
| ACK | `libem`, `libc`, `libend` (and our boot/head, adapted from plat/z80native and plat/eater65c02) | BSD-3-Clause (Vrije Universiteit) | no |

Only the SDCC runtime is under a copyleft licence, and its linking exception
makes it harmless for the shipped image; it matters only if we modify and
redistribute the library sources themselves.

## Failures, exact errors and the workarounds tried

### SDCC 4.5 mos6502: compiler crash (re-checked: still crashes)

`strs.c` and `token.c` stop with `Caught signal 11: SIGSEGV` (no other
message). Compiled one function at a time, the crashing functions are
`gc()` and `str_alloc()` (strs.c) and `store_line()` (token.c), the three
known ones. Minimal case found here:

```c
extern unsigned char *p;
void f(unsigned char n) { p = p - n; }   /* SIGSEGV with sdcc -mmos6502 */
```

Any **pointer minus a non-constant integer** (char, int, unsigned, cast
or not, `-=` or `= p -`, global or local pointer) crashes the mos6502 back end;
pointer minus a constant (`p--`, `p -= 3`) and pointer plus anything
compile. Flags tried on the three functions, all still crash:
`--no-peep`, `--max-allocs-per-node 1` / `100`, `--nolospre`, `--nogcse`,
`--noinduction`, `--nolabelopt`, `--noloopreverse`, `--stack-auto`,
`--nooverlay`, `--opt-code-size`, `--opt-code-speed`, `--no-xinit-opt`,
`--fomit-frame-pointer`, `-mmos65c02`, all of the `--no*` together.
**Workaround** (used for the numbers below; `toolchains/sdcc/mos6502.sh`,
sources unchanged, patched copies in the build folder): the three
statements `dest -= gc_len;`, `str_bot -= len;`, `prog_end -= len;`
written as `x += -(s16)n;`. `--as-is` builds without it (and fails).
A second hurdle: by default SDCC puts the register spill locations in
the zero page (306 bytes, past the KERNAL's $90); `--no-zp-spill` brings
the zero page down to 30 bytes.

### z88dk 2.5 sccz80: wrong code

1. `((volatile u8 *)0xBD00)[0] == t` compares `t` with the *address*
   0xBD00, and `(u8)(h + 1) == ((volatile u8 *)0xBF00)[3]` is dropped with
   "warning: Due to limited range of data type, expression is always
   false". The neutral HAL therefore writes `*(volatile u8 *)(base + i)`
   (correct with every compiler).
2. A `?:` whose two arms are comparisons, used as an `if` condition, is
   always false: for
   `if ((s[3] & 0x80) ? c >= 0 : c <= 0)` sccz80 materialises the arm's
   result with `ld hl,0 / rl l` and then branches on the carry flag, which
   `rl l` has just cleared. This is `do_next()`/`do_for()` in stmt.c: every
   FOR loop runs once (BM1 "finishes" in 0.01 s). Same at -O2 and -O3.
3. At -O3 (the copt peephole level 3) number parsing/scaling goes wrong:
   `PRINT 1E-10;123.456;1E9` prints `1.1671168E-10 140.16768 1.1671168E+09`;
   at -O2 these print correctly (item 2 remains). Root cause not isolated.
   -O0 does not run at all (every line a Syntax error).
Result: 13/24 at -O3, the timings are of a broken interpreter.
Cheapest workaround: none without source changes in the core; not pursued.

### ACK mach/z80: signed compare-and-branch ignores overflow

`if (a < b)` on `int` compiles to `ld a,c / sub e / ld a,b / sbc a,d /
jp p,...` (the sign of the difference, without the V flag), so it is wrong
when `a - b` overflows. In the core: `arg(lo, hi)` with `lo = -32768`
(SOUND's duration, machine.c) rejects `1` (`1 - -32768` overflows), the
`machine-keywords` case fails (`SOUND 1,0,1,0` -> Improper argument), and
float range checks report `Overflow` for negative arguments, so SIN, COS
and EXP of negative values fail in the accuracy check (`PRINT
SIN(-10.63)` -> `Overflow`). The value form (`return a < b;`) is
generated correctly (it tests the signs first). No flag changes it (the
pattern is in mach/z80/cg's table).

### ACK mach/z80 and mach/6500: size

- Z80: `.text` is 47.5 KB at -O4/-O6 (48.8 KB at -O/-O1, which does not
  fit below the console rings at &BD00 at all). It cannot use SDCC's map
  (code below &8000); the comparison build puts .text at 0..&BCFF and
  .rom/.data/.bss at &C000 (upper ROM off). It would not fit the two 16 KiB
  ROMs of the banked build either.
- 6502: 79.6 KB of code+rodata+data (O4/O6; 82 KB at O1) for 50 KB of C64
  RAM ($0900-$CFFF): **does not fit**; `aout2prg.mjs` refuses ("section 0
  ends at 13f8e, above $CFFF"). No run results. No workaround short of
  an overlay/banking scheme.

## ACK: main vs the integration branch of the open PRs

Both ACK builds come from fresh clones in the scratch folder, built for the
platforms `z80native eater65c02 rp2040` (rp2040 only because the root
build.py names `plat/rp2040+all`, and the build graph fails without it:
"build file at 'mach/thumb/libem/build.py' doesn't contain '+lib_rp2040'")
with targets `+common plat/z80native/+all plat/eater65c02/+all`.

- **main**: CrispStrobe/ack `origin/main` b0cee8403.
- **integration** (local branch `local/integration-z80-6502`, not pushed):
  b0cee8403 with every open PR merged one by one (`git merge --no-ff`), in
  this order, at these heads:

  | PR | head | branch | merge |
  |---|---|---|---|
  | #244 | 1ec56fbba | wave13-units-oop-fpc | clean |
  | #245 | 1ed527003 | fix/brickwright-ack-qualification-dec9 | clean |
  | #249 | def263813 | perf/i51-small-printf | clean |
  | #250 | 9701dcc21 | merge/rp2040-pascal-basic-startup | clean |
  | #252 | 0fcb35f76 | perf/i51-data-gc | 5 files in conflict |
  | #253 | 6652c964c | perf/i51-occam-size | 3 files |
  | #254 | 64f119c4c | perf/i51-round-7 | 2 files |
  | #255 | 2fe75868c | perf/i51-asm-ftoa | 19 files |
  | #256 | 33fd4113f | perf/i51-regargs-2 | 1 file |
  | #257 | ff88204da | feat/em44w-w2-objects | clean |
  | #258 | 83c3d3637 | feat/em44w-optimizer-c-models | clean (contains #257) |
  | #259 | 78afad249 | perf/i51-runtime-split | 3 files |

  Conflict resolutions (hunk by hunk, never a whole file):
  - pr252 (0fcb35f) conflicts: util/led/ovl.c 14 hunks: 13 theirs (pr252 carries its own later copy of M3.26 gc plus M3.28 data items: struct fields, cmp_long moved up, DSECT dopaque, su computed earlier, gc() over nunits+nitems with groups, verbose data names, dcut in ovl_rewrite, .OG forget), 1 ours (analyse(): keep main's `refs_known_early = 1;` of M3.24 entry_cut, which pr252 lacks); main's M3.24 rs/ror/entry_cut merged without conflict. ovl.c compiles with no errors/warnings (-fsyntax-only). doc/I51-PLAN.md: hunk 1 theirs ("M3.28 does that"), hunk 2 both (main's M3.29+M3.27 text, then pr252's M3.28). mach/i51/README 1 hunk theirs (describes data gc). util/led/led.6 2 hunks theirs (data items). scripts/test-i51-gc.py 5 hunks theirs (HEAD side = pre-M3.28 subset; theirs adds hex_image, gcdata checks).
  - pr253 (6652c96) conflicts: doc/I51-PLAN.md 1 hunk: ours (main's later status updates) + pr253's Occam-split paragraph inserted before "Table and size breakdown". doc/I51-LANGUAGES.md hunk 1: ours (main's newer table) with the Occam row replaced by pr253's measured values (stc89 endbss console not measured); hunk 2: pr253's "Occam runtime" section, then main's "Console libraries on i51" (pr253's "Retained failures" heading dropped: main's text says those cells now pass). scripts/test-i51-languages.py 1 hunk: union FLOOR_LIMIT = {"pascal": 2300, "basic": 2700, "occam": 1100} with both comments.
  - pr254 (64f119c) conflicts: doc/I51-PLAN.md 1 hunk: both (main's M3.26/M3.29/M3.27/M3.28 sections, then pr254's M3.25 section). doc/I51-PARITY.md 2 hunks (generated report: summary line and 13 float/parity rows measured on different trees): ours (main's later float numbers); pr254's loophoist row merged without conflict, so the report is a mix and needs regenerating.
  - pr255 (2fe7586) = an older copy of M3.27 (b5050cd) + M3.30 (2fe7586); pr249 (def2638, merged before) is the newer M3.27. 19 files conflicted. Each conflicted (and auto-merged) file was resolved as ours (pr249's M3.27) plus the M3.30 delta (git merge-file ours / base b5050cd / theirs 2fe7586), so no older-M3.27 hunk came back; 18 files applied cleanly that way. doc/I51-PLAN.md: 1 remaining hunk, both (main + pr254 sections, then M3.30). core/printf/fltfmt.c deleted as M3.30 does (identical in pr249 and b5050cd; only i51 used it, now i51/fltfmt.s).
  - pr256 (33fd411) conflicts: doc/I51-PLAN.md 1 hunk: both (main+earlier PR sections, then pr256's section; note pr254 and pr256 both call their section M3.25).
  - pr257 (ff88204), pr258 (83c3d36, contains pr257): clean.
  - pr259 (78afad2) conflicts: lang/pc/comp/code.c 1 hunk (CodeBeginBlock of the main program): both: pr259's std_files_branch() first, then pr244's calls of the imported units' _uinit_<unit> blocks, and, new, use_std_file(StdInputDef) when units are imported, because pr259 calls _inistd only if the main body itself names INPUT/OUTPUT and a unit's code may use them (so unit programs keep the pre-pr259 set-up). CodeEndBlock (pr244's _ufini calls, pr259's std_files_setup) merged without conflict. scripts/test-i51-languages.py: union: FLOOR_LIMIT = {"pascal": 1950, "basic": 2200 (pr259's lower floors), "occam": 1100 (pr253)} plus pr259's OPEN_BAS/OPEN_TARGETS. doc/I51-LANGUAGES.md: BASIC row from pr259 (newer), Occam row from pr253 (pr259 carried the pre-split row).

  The integration tree builds for z80native and eater65c02 with no error.

**What the open PRs change for the Z80 and the 6502: nothing.** Every
object file and the linked image of CrispBASIC Compact are byte-identical
between main and the integration build, for the Z80 at -O1, -O4 and -O6
and for the 6502 at -O1, -O2, -O4 and -O6 (`cmp`), so the main row of
the tables stands for both. The PRs touch the i51 back end, led's -O
section/data gc (only for objects of the i51 back end, which emits the
`.OU`/`.OGX` markers), cemcom's `-F` (passed only by the i51 descrs), the
Pascal front end, EM44W (an EM44 model) and ego's machine-description
handling.

Opt-in options of the PRs that could apply: #258 makes an explicit
`-EGO-M<descr>` take effect after the platform default; z80native and
eater65c02 have no ego descriptor, and passing the 2-byte model's
(`-EGO-M.../ego/em22.descr`) makes fp.c + expr.c + token.c 1.3% *larger*
on the Z80 (22652 -> 22948 bytes of .text at -O6; the same with main),
so it is not used. Nothing else applies (`led -O` gc needs the i51
markers; `-F` and the register arguments are i51-only; EM44W is not a
Z80/6502 model).

## Files

| file | what |
|---|---|
| `toolchains/run.mjs` | suite + accuracy + BM1-BM8 on any image (SDCC map, cc65 labels or `image.json`) |
| `toolchains/table.mjs` | the tables above from `toolchains/results/*.json` |
| `toolchains/results/*.json` | the measurements (sizes, suite, accuracy, ticks) |
| `toolchains/hal/hal_cpc.c`, `hal_c64.c` | the compiler-neutral HALs |
| `toolchains/sdcc/z80.sh` | SDCC Z80 variants via `hal/cpc/build.sh` |
| `toolchains/sdcc/mos6502.sh`, `crt0_c64.s`, `kernal_c64.c` | SDCC mos6502 (with the crash workaround) |
| `toolchains/z88dk/build.sh`, `crt_preamble.asm` | z88dk zsdcc/sccz80 with the classic +z80 crt0 |
| `toolchains/ack/z80/build.sh`, `boot.s` | ACK Z80 |
| `toolchains/ack/6502/build.sh`, `c64head.s` | ACK 6502 |
| `toolchains/ack/aout2flat.mjs`, `aout2prg.mjs` | ack.out -> flat CPC image / C64 PRG |
| `toolchains/cc65/build.sh`, `kernal.s` | cc65 with the neutral HAL |
| `toolchains/llvm-mos/build.sh`, `kernal.c` | llvm-mos c64 target |

Reproduce (paths to the toolchains as environment variables):

```sh
sh compact/hal/host/build.sh                       # for the "= host" column
sh compact/toolchains/sdcc/z80.sh size             # default | size | asm
Z88DK=... sh compact/toolchains/z88dk/build.sh zsdcc size   # zsdcc|sccz80  size|speed
ACKDIR=.../staging sh compact/toolchains/ack/z80/build.sh O4
sh compact/toolchains/cc65/build.sh speed          # size | speed | asm
LLVM_MOS=... sh compact/toolchains/llvm-mos/build.sh Oz
sh compact/toolchains/sdcc/mos6502.sh default      # default | size | speed [--as-is]
ACKDIR=.../staging sh compact/toolchains/ack/6502/build.sh O4
BW_CHIPS=... C64_ROMS=... node compact/toolchains/run.mjs compact/build/tc/<name> --json out.json
```
