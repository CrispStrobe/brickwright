## Where the size goes

* **The interpreter logic is the bulk.** `token`, `stmt`, `expr`, `strs`, `fpio` and
  `fmath` together take about 15 KB and are plain C. SDCC averages roughly 3-4
  bytes of Z80 code per C token: every access to a pointer argument or a
  struct goes through IX-relative loads, and `u32` arithmetic expands inline.
* **Float core:** the C versions of add/sub/mul/div/cmp take about 2.75 KB
  (`fp` default 4078 minus the 1323 bytes left in `asm`). Hand-written Z80
  does the same job in **951 bytes**: 2.9x smaller and 2-2.6x faster. They are
  the only routines converted so far.
* **SDCC runtime helpers** add only **666 bytes**. `_modulong`/`_divulong` come
  from number printing, `divsigned`/`divunsigned` from `%` and `/` on
  ints, `__mulsint2slong` provides `___muluint2ulong`, and the rest are `setjmp`
  (errors), `memmove`, `memcmp`, `memset` and `mul`. SDCC inlines `memcpy` as
  LDIR. The runtime is not where the size goes.
* **Compiler switches hardly change the size:** `--opt-code-size` saves 0.8%
  (157 bytes); `--opt-code-speed` costs +2.8%. The one switch that helps is
  `--max-allocs-per-node 100000` (a more thorough register allocator): **-6.2%**
  (18,812 bytes), with mixed speed (BM1 12% faster, BM3 6% slower, SIN/SQR 9%
  slower) and much longer compile times. Together with the asm core see
  `asm-alloc`. `--sdcccall 0` (the old
  stack-based convention) makes our modules **+3.1%** larger. It could not be
  benchmarked: the SDCC 4.5 Z80 runtime library ships only in the
  sdcccall(1) ABI, and the linker warns that the modules conflict, so a
  sdcccall(0) image would call `_divulong` and friends with the wrong
  registers. **Keep the default `__sdcccall(1)`.** It passes the first
  pointer in HL and the second in DE and returns 8/16 bits in A/DE, which is
  also the natural interface for hand-written assembly. That is why `fp_z80.s`
  needed no glue at all.
* **Result: 17.2-20.7 KB for this subset (17,243 B at best), so it does NOT fit a 16 KiB ROM.**
  It fits in two 16 KiB banks with room to spare. *Estimate* for a feature
  set comparable to Locomotive BASIC: about 40 KB in C, or 30-35 KB with an
  assembly float core and firmware calls for screen, graphics, sound and
  cassette/disc. The extra features would be: integer type and DEFINT,
  multi-dimensional arrays, DATA/READ, ON GOTO/GOSUB, ON ERROR/RESUME, PRINT
  USING, INSTR/STRING$/UPPER$/HEX$, RND/ATN/TAN/ROUND, AUTO/RENUM/DELETE/EDIT,
  AFTER/EVERY events, and graphics/sound/file keywords as thin wrappers. That
  needs three 16 KiB ROMs. For comparison, Locomotive BASIC fits in one 16 KiB
  ROM, and so does BBC BASIC (Z80), which "(just!) fits in 16 Kbytes" [3]. A
  C implementation is roughly **2-2.5x larger** than hand-written assembly.

## Where the time goes (PC-sampling profiles, `results/profile-*.md`)

| benchmark | pure C (`prof`) | with asm float core (`prof-asm`) |
|---|---|---|
| a `X=X+I*2` loop | f_add 27%, f_mul 19%, f_cmp 5%, `___muluint2ulong` 4%; evaluator (binop/expr/primary/push/prec) 28% | f_add 17%, f_mul 10%; **evaluator 49%**, NEXT + run loop 10% |
| c SIN/SQR | f_div 43%, f_mul 19%, f_add 13%, mul helper 12% | f_div 34%, f_mul 27%, f_add 14% |
| d GOSUB | f_add 40% (FOR/NEXT), run loop 22%, find_line 8% | run loop 39%, f_add 23%, find_line 15% |
| BM7 | f_div 14%, f_add 13%, f_to_s16 8% (array index), evaluator ~25% | f_to_s16 10%, evaluator ~35% |

* **In C, float arithmetic was the bottleneck.** A single `I+1` in NEXT cost
  about 3,500 ticks (an empty `FOR ... NEXT` iteration took 6,528 ticks). With the
  asm core the empty iteration drops to **2,653 ticks**. Locomotive BASIC
  needs about 4,400 (BM1: 1.1 s for 1,000).
* **With the asm float core, the C evaluator glue is the bottleneck.** The
  expression evaluator calls `expr()` recursively, makes one `push()` per
  operand, does a `prec()` lookup and a `binop()` switch per operator, and
  copies each 5-byte value twice. That costs about **3,000 ticks for a
  trivial `X=I`** (micro-benchmark: 5,845 ticks per iteration, against 2,653 for
  the empty loop). A hand-coded evaluator would need a few hundred.
* Three small C changes (`results/opt-eval.patch`: a 16-bit `f_to_s16`, a 16-bit
  fast path for int->float, a table-driven `prec()`) took **7-18% off** BM6, BM7
  and the string benchmark (asm-opt column) for +202 bytes. The C glue still
  has room to improve.
* **SDCC code-generation lessons learned during the experiment:**
  1. A `u32` in a *global* is shifted in memory through IY (`srl 3(iy)` ...),
     at about 110 ticks per bit, and `g >>= 8` on a global became an 8-step bit
     loop. On a *local* it compiles to byte moves or register shifts. Even so,
     rewriting `f_add`/`f_mul`/`f_div` to use locals bought **nothing
     measurable** (empty FOR loop 6,433 -> 6,528 ticks): two or three live
     32-bit values do not fit the Z80 register file, so SDCC spills them to
     IX-relative stack slots, and the cost just moves. C cannot express the
     carry-chained byte arithmetic a float core needs. That is the main
     argument for assembly here.
  2. SDCC uses its cheap `___muluint2ulong` (16x16->32) helper only when the
     multiply sits in its own small function. Inline in `f_mul`, the same
     expression `(u32)a*b` called the full `__mullong` (32x32). That one change cut
     `X=X+I*2` by about 20%.
  3. Any non-trivial function pays for an IX frame prologue and epilogue and
     IX-indexed (19-tick) accesses. Many small helpers such as `push` and `prec`
     add up.
  4. **Two miscompiles in SDCC 4.5.0 #15242** (repros in `tools/`):
     (a) at default flags, a `u32` mask initialised to the constant
     `0xFFFFFFFF` and shifted in a loop was constant-folded, so the loop vanished
     and `INT()` returned its argument unchanged
     (`tools/sdcc45-shift-loop-miscompile.c`). (b) with `--opt-code-speed`,
     register A was clobbered between two uses of the same `?:` condition around
     an inlined `memcpy`, which broke `VAL()` (`tools/sdcc45-opt-code-speed-miscompile.txt`).
     Both were caught by the test suite, which is why a strong regression suite
     run *on the Z80 image* is not optional. Avoid `--opt-code-speed`: it is also
     not faster (BM1 and the GOSUB loop got slower).

## Comparison with hand-written assembly interpreters

* **Pure C** (all variants without the asm core): BM1-7 run **1.4-2.0x slower
  than Locomotive BASIC (geo-mean 1.69x)**, still faster than the ZX Spectrum and
  close to the C64. BM8 (`^`, LOG, SIN) is 3.3x *faster*, because Locomotive's
  transcendental functions are slow (34 s published). Our series use fewer terms
  (accuracy is about 8 digits, see below).
* **C + 951-byte asm float core:** BM1-7 geo-mean **1.06x of Locomotive**
  (asm-opt: **1.02x**), between 0.72x (BM1) and 1.22x (BM3). The interpreter
  is effectively *as fast as Locomotive BASIC* on this suite, at about 1.15x
  the ROM size of all of Locomotive for a much smaller feature set.
* *Estimate* of the slowdown against a hand-written assembly interpreter *of the
  same design*: the profile shows about 50-60% of the time in C glue (evaluator,
  statement loop, NEXT) once the float core is asm. That glue runs at roughly 3-5x
  the cost of equivalent asm. This is judged from the listings (e.g. `f_cmp`
  compiles to about 170 lines of Z80 against about 60 hand-written) and from the
  measured 2.5x for the float primitives. So a fully
  hand-written version would be **about 1.6-2.2x faster** than `asm`. Against
  pure C, the factor is **about 3-4x**.
* Caveat: Locomotive figures come from a published table. Ours are emulated
  CPC 6128 ticks including wait states, so they are like for like on hardware
  speed, but the published times may have been taken with a stopwatch.

## Accuracy (`tests/accuracy.mjs`, against IEEE double)

| function | worst error | ~digits |
|---|---|---|
| SIN (-11..11) | 9.4e-9 abs | 8.0 |
| COS (-11..11) | 1.0e-8 abs | 8.0 |
| SQR | 3.9e-9 rel | 8.4 |
| EXP | 7.4e-9 rel | 8.1 |
| LOG | 2.1e-9 rel | 8.7 |

Integers below 2^32 are exact (for example `65535*65535`, `FOR` sums), and `0.1+0.2`
prints `0.3`.

## Recommendations

1. **Write the float core in Z80 assembly from day one.** It is small
   (add/sub/mul/div/cmp in 951 bytes; pack/unpack, int conversion, floor and
   int<->string add about 1 KB more) and it is the largest single speed lever:
   about 1.6x on BM1-7 and 2.3x on BM8. Next to convert: `f_to_s16`/`f_from_s16`,
   `f_isint` + `f_tostr` (number printing calls `_divulong`/`_modulong` once
   per digit), `f_copy`.
2. **Then hand-code the hot interpreter loop, not the whole interpreter.**
   That means the value stack push/pop, `primary()` for constants and
   variables, the `binop()` dispatch, `run_loop()` statement dispatch, and
   FOR/NEXT. In total that is about 2-3 KB of C that would become about 1 KB of
   asm. Keep the tokenizer, LIST, the line editor, string functions, error
   handling, DIM and INPUT in C: they are large, cold and benefit most from
   portability.
3. **Keep `__sdcccall(1)`** (the default). It is smaller, it is the only ABI the
   shipped runtime supports, and it makes C<->asm interfaces trivial. Write the
   hot C with **locals instead of globals** for `u32`, small out-of-line helpers
   for 16x16->32 multiplies, and pointer-based stacks rather than indexed ones.
4. **Compiler switches are worth single-digit percentages at most.** Use
   `--max-allocs-per-node 100000` for release builds (-6% size). Skip
   `--opt-code-size` (<1%). Avoid `--opt-code-speed`: it is larger, not faster,
   and miscompiled our code.
5. **Banking (CPC upper ROMs, 16 KiB each, selected by OUT &DFxx):**
   * ROM 1 holds the hot core and must not bank-switch inside a statement:
     `expr`+`stmt` run loop+`strs`+float core+`fpio`/`fmath` = about 12-14 KB
     with the asm float core (measured sizes: 2.6+3.4+2.0+1.5+0.95+2.1+1.5+0.2).
   * ROM 2 holds the cold code: tokenizer and LIST (3.4 KB), editor, RENUM,
     AUTO, DATA/READ, PRINT USING, errors and messages, file and graphics
     keywords. Cross-ROM calls go through a small RAM trampoline (or the
     firmware's far-call mechanism when it runs alongside the CPC OS). Only
     statement-level entry points cross banks, so the switch cost (about
     100-200 ticks per call, *estimate*) stays out of inner loops.
     SDCC's `__banked` calling support on Z80 needs a user-supplied trampoline;
     an explicit dispatch table of `(bank, address)` per keyword is simpler and
     fully under control.
   * A third ROM, if needed, takes the graphics, sound and file keywords.
6. **Use the platform:** as an upper-ROM BASIC alongside the CPC firmware,
   console, screen, graphics, sound and file I/O are firmware calls. This
   experiment's `hal_putc`/`hal_getc` (69 bytes) shows how thin that layer
   can be. A standalone ROM with its own 8x8 font and mode 1 text driver would
   add about 0.8 KB font + 0.3-0.5 KB code (*estimate*; not built, because
   output went to a RAM ring for measurement).
7. **Verdict:** a C89 + SDCC "CrispBASIC Compact" is **feasible as a 32 KiB
   (two-ROM) BASIC for the CPC with speed on par with Locomotive BASIC**,
   provided the float core and the evaluator inner loop are hand-written in
   assembly (about 2-3 KB of asm in total). A single 16 KiB ROM is out of reach
   for a C implementation with a useful feature set. Pure C works and passes
   every test, but at about 1.7x Locomotive's run time it is noticeably slow.

## Deviations and limitations

* Only one-dimensional arrays. No integer variable type, DATA/READ, ON GOTO or
  ELSE nesting rules beyond "first ELSE on the line". INPUT reads one line per
  INPUT statement, with comma-separated items.
* FOR loops follow Locomotive's semantics: when the start value is already past
  the limit, the loop body is skipped up to the matching NEXT.
* The image runs from RAM after the start-up code switches the ROMs off,
  because it is larger than one 16 KiB ROM. This does not affect timing: all CPC
  memory has the same wait states.
* No video output: `hal_putc` writes to a RAM ring that the harness reads.
* `cc0` is size-only (see above). `speed` fails 1 of 23 tests (SDCC miscompile).
* The machine was heavily loaded during the experiment. That affects wall-clock
  build and run times only. All timings are emulated CPU ticks and deterministic:
  re-runs give identical numbers.
