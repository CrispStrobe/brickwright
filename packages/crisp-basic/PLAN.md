# CrispBASIC Open Work Plan

This document specifies the remaining compiler, runtime, target-qualification,
packaging, and consumer-integration work items for CrispBASIC. Each item is
self-contained so an agent or contributor can pick it up directly from a clean
checkout of this repository without prior session context.

## Current Status — 2026-12-02

Reconciled against public `main` at
[`ae996ea`](https://github.com/CrispStrobe/crispbasic/commit/ae996ea436a5882d36578718f61e5b86c68e9c1c):
Priorities 2–8 are implemented. The later compiler graphics emitter
([#34](https://github.com/CrispStrobe/crispbasic/pull/34)), matrix dot product
([#36](https://github.com/CrispStrobe/crispbasic/pull/36)), and opt-in hosted
file I/O ([#37](https://github.com/CrispStrobe/crispbasic/pull/37)) are also
merged. Windows ARM64 SDL/macOS distribution
([#31](https://github.com/CrispStrobe/crispbasic/pull/31)) and the consumer
reconciliation ([#38](https://github.com/CrispStrobe/crispbasic/pull/38)) have
also merged. [#41](https://github.com/CrispStrobe/crispbasic/pull/41) repairs the
opt-in native byte-stream contract with local differential and repository
baseline qualification; its hosted gates remain pending. `PRINT#` and `INPUT#`
remain refused, and the standard compiled WASI/Brickwright hosts expose no
filesystem ABI. This file-I/O opt-in is therefore limited to `native`.

The external corpus already has **34 required artifact-build routes and 68
unchanged-original builds**, including Pico flash and all seven SDK boards.
Priority 10.1 is complete at compiler `38117d7`; the exact successful run and
the boundary for subsequent compiler-pin refreshes are recorded below.

The active integration candidate is
[#49](https://github.com/CrispStrobe/crispbasic/pull/49), branch
`work/combined-qualification-20261202`. It preserves the histories of all ten
open component PRs (#32, #40–#48), including their latest qualification records.
Continue this combined branch instead of independently merging the component
PRs or recreating their implementation. All component branches remain available.

| Work still open | Integration point / next action |
| --- | --- |
| Combined compiler, native graphics and file-I/O qualification | #49 composes #32/#40/#41/#42/#43/#44/#45/#46/#47/#48, preserves every package test suite, and includes the corrections below. Require all 26 `ci:compiler` acceptance jobs on its final head against current `main`. |
| Automatic integration gate repair | #45 at `e2f21d0b` is an ancestor of #49. Integrating #49 includes the file-I/O prerequisite and policy together; no separate merge into #45's temporary base is needed. The old policy remains active until the combined candidate merges. |
| External corpus supplier-pin refresh | After the combined supplier is qualified and integrated, advance the external compiler lock and repeat its existing 14-job gate. Do not recreate the 34-target/68-build matrix. |
| Consumer supplier-pin refresh | Merged #38 preserves the qualified downstream revisions. Select the newly qualified supplier before restaging and rerunning editor/circuit/CAD/browser integration gates. |

The language composition preserves #42's structure-array ownership and query
repairs, #44's question-state semantics, and #46's continued-DIM adjacency
boundary. Review found whole structure-array references reaching scalar
destinations and expressions, causing internal JavaScript errors. The combined
candidate now rejects those contexts with source-mapped `CompileError`s while
preserving parameter, `LOCAL` and `DIM` query support. Its regressions cover all
34 registered targets and a single program combining continued `DIM`, a whole
structure-array parameter and multi-segment `INPUT`, compared byte-for-byte
with both native and WASM BBCSDL. `COMPILER.md` now documents these contracts.

The native graphics continuation at `46771532` adds `maxGraphicsBytes`: a
16 MiB default cumulative request-header/payload budget, configurable up to
64 MiB. It prevents retained WIDTH argument histories from growing to multiple
GiB under the request-count limit and rejects an over-budget operation before
calling the renderer. The existing count, output, timeout and queue limits
remain independent. Evidence head `fef3ddb9` retains 57 passing focused/real-SDL
tests and one explicit Windows-only skip.

PR #48 supplies the native transport and pinned real Linux x64 SDL renderer:
44 text/readback anchors, independent BASIC-versus-compiled output, binary
payloads, request/output ordering, cancellation, limits and process cleanup.
Windows native pipe execution remains explicitly refused; successful injected
keyboard input and physical display/input/audio devices are not qualified.
The compiled native SDL route is a local Node runner, not a standalone bundle.
See `validation/native-sdl-compiled-20261201` for the tested source identities,
receipts, baseline suites and remaining hosted gates.
Its `continuation/` record qualifies process-group cleanup and the composed
file-I/O test repair at `c1a60396`. The separate #41 ARM64 investigation
reproduces the former sanitizer startup failure with a two-line C program;
ordinary and UBSan-only guest builds pass, whereas ASan variants fail before
the first output marker. No sanitizer failure is suppressed: the full
ASan/UBSan fixture executes in native host compiler tests, and all guest
behavioral comparisons continue to execute without skips.
Developer ID signing/notarization hooks are present, but ad-hoc CI signatures
do not establish a signed and notarized public distribution.

Recheck remote heads and CI before continuing these lanes. Historical
evidence/qualification/validation branches preserve receipts and are not
additional implementation branches to merge.

PR #49 preserves #48's resolution of the #43/#41 compiler-option overlap and
the duplicate #47/#41 file-I/O CLI flag, and resolves #44's package test-list
overlap without dropping native file, sanitizer, graphics or prompt tests.
Both native opt-ins still require actual booleans. `PRINT#`/`INPUT#`, Windows
native graphics pipes, and unqualified INPUT prompt forms remain refused.

At historical #48 head `666f45a0`, SDL run `46761085238` passed native compiled
graphics execution on Linux x64/ARM64 and macOS x64/ARM64, and the ARM CPU and
Windows WASM workflows passed. These results establish those platform routes
at that revision; they do not qualify #49's new combined tree.

Keep #49 and its component implementation PRs held until complete current-head
hosted checks and the integration base are reviewed. Missing, skipped,
cancelled or historical jobs do not qualify the combined candidate. Merge
using the expected head and verify the resulting tree, then close any
superseded component PRs that GitHub has not closed automatically. No default
branch or downstream supplier pin is advanced by local qualification records.

---

## Global Invariants (Apply to Every Item)

1. **Clean-room compiler boundary (`BSD-3-Clause`)**:
   - Everything under `src/compiler/` and `src/source.mjs` must remain original
     `BSD-3-Clause` code. Never import `src/detokenize.mjs` or incorporate
     parser, tokenizer, or evaluator code from third-party BASIC compilers or
     the interpreter tree.
   - Permitted BBCSDL C sources (fetched during `npm run build:native`) and live
     executions of `createNativeSession()` / `createWasmSession()` may be used
     as behavioral specifications and differential oracles.
2. **No silent no-ops or approximations**:
   - Every accepted BASIC construct must match BBCSDL observable behavior
     (evaluation order, type/range checks, byte-for-byte output, and exit/error
     codes). Any construct or target combination outside the implemented
     contract must fail closed with a source-mapped `CompileError` (or a
     source-line runtime diagnostic where dynamic values determine validity).
3. **Multi-profile & multi-target discipline**:
   - Keep `native-bbcsdl`, `binary64` (WASM, `pico`, AVR `double64`),
     `extended`, and `portable-integer` (compact C89 in `src/compiler/compact.mjs`)
     explicit. Any feature added to C99 (`src/compiler/index.mjs` and
     `src/compiler/runtime.mjs`) must either be implemented with matching
     checked-integer semantics in `src/compiler/compact.mjs` or explicitly
     refused there with a clear `CompileError`.
   - Preserve existing word-boundary rules (`delimitedKeywords` and
     `parenthesizedKeywords` in `src/compiler/index.mjs`) so valid variable
     names such as `CLSx`, `TAB`, `POINT`, and `INSTR` (when unparenthesized)
     continue to work.
4. **Build provenance & lockfiles**:
   - Do not modify `upstream.lock.json`, `wasm/toolchain.lock.json`, or
     `wasm/build-inputs.mjs` unless intentionally changing the interpreter
     build and regenerating verified WASM/SDL artifacts and `SHA256SUMS`.
5. **Baseline verification before any merge**:
   - `npm test`
   - `npm run test:compiler`
   - `npm run test:compiler:parity` (when native interpreter binary is present)
   - `npm run test:compiler:wasm-parity` (when WASM interpreter module is present)
   - `npm run audit:corpus` (or `node scripts/audit-corpus.mjs --static` when
     runtime binaries are absent): every registered repository program and
     fixture must produce 0 unexpected failures, and any intentional change to
     `compilerRefusals` in `scripts/audit-corpus.mjs` must be reviewed and
     justified.

---

## Priority 1: External Corpus Qualification Lock Refresh

### Scope
Advance the pinned CrispBASIC supplier commit in the external corpus
qualification checkout so its automated census, host C99 builds, differential
executions, 34-target emission/build gates, and MCU simulator cold-boot gates
reflect the current `main` compiler surface (which added `COLOUR`/`COLOR`,
shared SDL replay/live streaming, compiled WASM interactive graphics, and
cross-platform artifact validation).

### Relevant Files in This Repository
- `scripts/audit-external-corpus.mjs`
- `scripts/verify-compiler-boards.mjs`
- `COMPILER.md`, `PLATFORM-SUPPORT.md`

### Requirements
1. Update the external qualification checkout's `qualification/compiler.lock.json`
   to the current `main` commit SHA of this repository.
2. Run `scripts/audit-external-corpus.mjs` with `--build-native`,
   `--native-executable`, and `--wasm-module` against the external corpus
   manifest (`qualification/corpus.json`) to verify:
   - Zero regressions across all previously accepted programs and all existing
     fixed `expectedText` execution anchors.
   - Clean GCC C99 compilation of all newly accepted text programs (such as
     programs using `COLOUR`/`COLOR`).
3. Add deterministic, terminating, self-contained newly accepted originals to
   the external manifest's `execution` list with verified `expectedText` byte
   anchors after confirming identical completion within existing budgets on
   both native and WASM references (leaving interactive, infinite-loop, or
   unseeded-`RND` originals build-only).
4. Optionally extend `scripts/audit-external-corpus.mjs` (and its unit tests in
   `tests/external-corpus-audit.test.mjs`) to report `wasm32-wasi` /
   `wasm32-brickwright` acceptance alongside `native`, `binary64`, `pico`, and
   `arduino-uno` so interactive-graphics corpus coverage is tracked explicitly.

### Definition of Done (DoD)
- [x] External `compiler.lock.json` points to the verified compiler revision
      recorded below.
- [x] All existing and newly added `expectedText` comparisons pass with 0
      failures across both native and WASM references.
- [x] External target-corpus emission (34 targets), multi-route artifact builds,
      and Pico/Uno cold-boot verifications pass in CI without relaxing flash,
      SRAM, or timeout budgets.

### Qualified Revision and Next Refresh

The current external checkout is `81a9aa7443e10ab0d8ab162e0675c30ac8197e71`,
pinning CrispBASIC
[`38117d7cfda90e2b782a88719858b7973ed9f134`](https://github.com/CrispStrobe/crispbasic/commit/38117d7cfda90e2b782a88719858b7973ed9f134).
[Qualification run 46700477170](https://github.com/CrispStrobe/bbcbasic/actions/runs/46700477170)
passed all **14 jobs** on 2026-12-01, including the full corpus audit,
34-target gate, seven SDK jobs, and Pico/Uno firmware qualification.

These completed checkboxes refer to that pinned revision. The subsequently
merged graphics emitter, matrix dot product and opt-in hosted file I/O are
outside this run's source identity. A follow-up lock refresh must select a
qualified public compiler commit and rerun the existing full gate, preserving
every original source, previous output anchor, resource limit and timeout.
New filesystem or graphics execution claims need their own applicable host
qualification; corpus C emission and firmware builds do not supply it.

---

## Priority 2: `PRINT` Tabulation & Spacing (`SPC`, `TAB`)

### Scope
Support `SPC(n)` (and unparenthesized `SPC primary` if accepted by BBCSDL),
`TAB(x)`, and `TAB(x, y)` inside `PRINT` (and verify whether BBCSDL permits them
in `INPUT` prompts), matching BBCSDL's column tracking, wrapping, and raw VDU
cursor-positioning bytes.

### Relevant Files
- `src/compiler/index.mjs`
- `src/compiler/runtime.mjs`
- `src/compiler/compact.mjs`
- `tests/compiler-output.test.mjs`, `tests/compiler-output-wasm.test.mjs`,
  `tests/compiler-corpus.mjs`
- `COMPILER.md`

### Requirements
1. **Lexical preservation**:
   - Keep `TAB` in `parenthesizedKeywords` (`TAB(` is the keyword; bare `TAB`
     without `(` remains a valid scalar variable name as asserted in
     `tests/compiler-corpus.mjs`!).
   - Verify BBCSDL's exact lexical rule for `SPC` (`TSPC,'S','P','C'` is
     non-delimited in BBCSDL: check how `SPC(n)` and `SPC n` parse inside
     `PRINT`, while keeping `SPC` outside `PRINT` rejected as an invalid
     expression/statement).
2. **`PRINT` item grammar & separator interaction**:
   - In BBCSDL `TPRINT`, `SPC` and `TAB(` are print-format items (handled by
     `format(al)` in `bbexec.c`), not general numeric/string expressions:
     - Check whether `SPC(...)` or `TAB(...)` at the end of a `PRINT` statement
       suppresses the trailing CRLF (`mode |= BIT0` in BBCSDL!) even without a
       trailing `;`! Verify `PRINT TAB(5)` and `PRINT SPC(3)` with no trailing
       item against `createNativeSession()` and `createWasmSession()`.
     - Check how `SPC` and `TAB` interact with active `~` hex mode and `@%`
       field width (`cb_print_width`) for subsequent numeric items!
   - `SPC`: evaluates one integer expression (`cb_as_int32`), and if `count > 0`
     emits `count` spaces (`0x20`) through `cb_put(' ')` (advancing `cb_column`
     and triggering `cb_width` wrapping identically to BBCSDL; counts `<= 0`
     emit 0 spaces).
   - `TAB(x)` (1 argument): evaluates `x` via `cb_as_int32` (verify narrowing /
     modulo / negative behavior in BBCSDL `bbexec.c`!). Compares target column
     against current horizontal position (`cb_column` / `vcount`): if current
     column is already past `x`, emits CRLF first (`cb_newline()`), then emits
     spaces until `cb_column == x`.
   - `TAB(x, y)` (2 arguments): evaluates `x` and `y` in left-to-right order
     via checked integer conversion before emitting `VDU 31, x, y`
     (`cb_raw(31); cb_raw((unsigned char)x); cb_raw((unsigned char)y)`), and
     verify how BBCSDL updates `vcount` (`cb_column`) on `TAB(x, y)`.
3. **Compact profile (`src/compiler/compact.mjs`)**:
   - Support `SPC` and 1-arg `TAB(x)` if compact runtime tracks column position,
     or explicitly refuse `SPC`/`TAB` in `compact.mjs` with a source-mapped
     `CompileError` if column state is outside the compact runtime contract.

### Definition of Done (DoD)
- [x] `PRINT SPC(...)`, `PRINT TAB(x)`, and `PRINT TAB(x, y)` match native and
      WASM BBCSDL byte-for-byte across positive, zero, negative, and
      out-of-range arguments, trailing `PRINT TAB(x)` / `PRINT SPC(n)` newline
      behavior, `WIDTH` wrapping, `COUNT` reads, and `~` hex mode.
- [x] Bare `TAB = 17 : PRINT TAB` continues to compile and pass as an ordinary
      variable.
- [x] `SPC` and `TAB(...)` outside `PRINT` fail closed with `CompileError` at
      their exact source line and column.
- [x] Shared differential tests added to both native and WASM output suites;
      `COMPILER.md` updated; all repository suites and `audit:corpus` pass.

---

## Priority 3: `PRIVATE` Static-Local Variables in `PROC` and `FN`

### Scope
Implement BBC BASIC `PRIVATE` declarations inside `DEF PROC` and `DEF FN` for
scalars and arrays in the C99 compiler.

### Relevant Files
- `src/compiler/index.mjs`
- `src/compiler/runtime.mjs`
- `src/compiler/compact.mjs`
- `COMPILER.md`

### Requirements
1. **Placement & syntax**:
   - `PRIVATE` is valid only inside a `DEF PROC` or `DEF FN` body (outside a
     definition, diagnose `CompileError` with `code: 'syntax'`, matching
     `LOCAL`).
   - Parse comma-separated scalar names and whole-array declarations `arr()`
     (and verify in BBCSDL `bbexec.c` `case TPRIVATE:` whether `PRIVATE arr(10)`
     dimensions inline or requires `PRIVATE arr()` followed by `DIM`, or both!).
2. **Exact BBCSDL dynamic-scope + persistent-slot semantics**:
   - Consult BBCSDL `case TPRIVATE:` in `bbexec.c` and probe recursive calls
     with `createNativeSession()` / `createWasmSession()`:
     - Across separate top-level calls to `PROCfoo`, a `PRIVATE` variable
       retains the value left by the previous call to `PROCfoo`, while any
       caller/global variable of the same spelling is preserved untouched and
       restored when `PROCfoo` exits.
     - Verify recursive `PROCfoo` behavior in BBCSDL (in BBCSDL, `PRIVATE`
       copies between the named variable and a per-callsite/per-`PRIVATE`-token
       hidden variable on entry and exit — verify exact recursive behavior and
       multiple `PRIVATE` statements on different branches inside the same
       `PROC`/`FN`!).
     - Ensure `SWAP` and slice-assignment lifetime safety checks (`localizedArrays`,
       `mayWriteString`) treat `PRIVATE` arrays and strings conservatively on
       par with `LOCAL` bindings so no dangling descriptor or double-free can
       occur.
3. **Compact profile**:
   - Retain existing `PROC`/`FN` refusal in `compact.mjs`.

### Definition of Done (DoD)
- [x] Scalar and array `PRIVATE` bindings match native and WASM BBCSDL across
      repeated calls, global variable shadowing, nested/recursive calls, early
      `ENDPROC` / `= expr` returns, and string/array memory ownership.
- [x] `PRIVATE` outside `DEF` and invalid `PRIVATE` operand forms produce
      source-mapped `CompileError`s.
- [x] Shared native + WASM differential tests (including ASan/UBSan or leak-safe
      string/array churn) and `COMPILER.md` documentation landed.

---

## Priority 4: Single-Line `DEF` Pass-Through & Definition Placement

### Scope
Reduce unnecessary `definition-fallthrough` refusals for programs that place
single-line `DEF FNname(...) = expr` definitions before executable statements,
or place `DEF` blocks after unconditional `ERROR` / `STOP` (where supported),
without ever silently miscompiling multiline fallthrough.

### Relevant Files
- `src/compiler/index.mjs`
- `src/compiler/compact.mjs`
- `tests/compiler.test.mjs`
- `COMPILER.md`

### Requirements
1. **Verify BBCSDL `case TDEF:` execution rule**:
   - In BBCSDL, executing `TDEF` skips to `0x0D` (the end of that physical
     line). Consequently:
     - A single-line function definition `DEF FNsq(x) = x * x` (with nothing
       else on subsequent lines belonging to the definition) is skipped in its
       entirety when execution reaches its line, and execution continues on the
       following line!
     - By contrast, a multiline `DEF PROCfoo` or multiline `DEF FNfoo` placed
       before top-level statements skips only the `DEF` header line and then
       falls into the body on the next physical line, hitting `ENDPROC` (`ERR 13
       Not in a procedure`) or `= expr` (`ERR 7 Not in a function`)!
2. **Safe compiler rule**:
   - Preserve the refusal (`code: 'definition-fallthrough'`) for any multiline
     `DEF` reachable by fallthrough (preserving `tests/compiler.test.mjs`
     `'PRINT "start"\nDEF PROCfoo\nENDPROC\n'` and
     `'IF FALSE THEN END\nDEF PROCfoo\nENDPROC\n'`!).
   - Verify whether single-line `DEF FNname(...) = expr` (ending at EOL on the
     same physical line) can be safely accepted anywhere at top level because
     its runtime execution is a true no-op (`noop` skipping to EOL), and verify
     forward-call resolution when `DEF FN` appears before or after callers.
   - Also check whether top-level unconditional `ERROR code, msg` terminates
     top-level execution (`this.mainTerminated = true`) just like `END` and
     `QUIT`.

### Definition of Done (DoD)
- [x] Single-line `DEF FN(...) = expr` placement and unconditional `ERROR`
      termination behavior verified against native and WASM BBCSDL with
      differential tests.
- [x] Multiline `DEF` fallthrough remains strictly refused with
      `definition-fallthrough` (existing refusal tests in `tests/compiler.test.mjs`
      remain intact and green).
- [x] `COMPILER.md` updated to state the exact rule.

---

## Priority 5: Structured Line Control Flow (`GOTO`, `GOSUB`/`RETURN`, `ON ... GOTO/GOSUB/PROC`)

### Scope
Support intra-frame numbered-line jumps (`GOTO`, `GOSUB ... RETURN`) and
computed dispatch (`ON expr GOTO ...`, `ON expr GOSUB ...`, `ON expr PROC...`)
within the C99 (and where applicable, compact C89) compiler when targets are
statically resolvable within the same execution frame.

### Relevant Files
- `src/compiler/index.mjs`
- `src/compiler/runtime.mjs`
- `src/compiler/compact.mjs`
- `scripts/audit-corpus.mjs`
- `COMPILER.md`

### Requirements
1. **Static vs computed targets**:
   - In BBCSDL, `GOTO` and `GOSUB` accept constant line numbers or parenthesized
     integer expressions. Support literal integer line targets (and optionally a
     generated `switch (target_line)` dispatch table for computed `GOTO`/`GOSUB`
     within the current frame, reporting runtime `"no such line"` matching `ERR
     41` when a target line does not exist — while keeping non-existent static
     targets or jumps across `DEF` boundaries diagnosed cleanly! Note: check
     `tests/compiler.test.mjs` `'GOTO 10\n'` — a missing target line `10` in a
     1-line program must still fail or diagnose as expected by existing tests!).
2. **Frame, loop, and `CASE` stack safety**:
   - Never jump from main program code into a `DEF PROC`/`DEF FN` body or vice
     versa.
   - Properly maintain `CASE` selector temporaries (`caseValues`), `FOR` active
     frames, and `GOSUB` return-address stack (bounded or heap-backed, reporting
     `"Not in a subroutine"` (`ERR 38`) if `RETURN` executes with an empty
     `GOSUB` stack).
   - Distinguish `RETURN` statement (subroutine return) from `RETURN` parameter
     modifier inside `DEF PROC/FN(...)`.
3. **`ON expr GOTO / GOSUB / PROC ... [ELSE ...]`**:
   - Match BBCSDL `case TON:` index evaluation (`expri()`): 1-based index
     `1..N` selects the `k`-th target; for `ON ... PROC`, evaluate ONLY the
     selected procedure's argument expressions while skipping unselected calls;
     when index `< 1` or `> N`, execute the `ELSE` clause if present, otherwise
     for `ON ... PROC` raise `"ON range"` (`ERR 40`) and for `ON ... GOTO/GOSUB`
     continue to the next statement (verify exact out-of-range difference
     between `ON ... GOTO` and `ON ... PROC` in `bbexec.c`!).

### Definition of Done (DoD)
- [x] Differential parity tests against native and WASM BBCSDL covering `GOTO`,
      nested `GOSUB`/`RETURN`, `ON ... GOTO`, `ON ... GOSUB`, and `ON ... PROC`
      (including argument side-effect skipping, `ELSE` fallback, and out-of-range
      errors).
- [x] Invalid cross-frame jumps and missing static target lines are diagnosed;
      existing refusal tests in `tests/compiler.test.mjs` remain consistent.
- [x] `COMPILER.md` updated with exact supported grammar and boundaries.

---

## Priority 6: User-Defined Structures (`DIM s{...}`, `s.member`, Structure Arrays)

### Scope
Implement BBC BASIC structures in the C99 compiler, closing the single largest
remaining pure-language gap across real-world BBC BASIC programs.

### Relevant Files
- `src/compiler/index.mjs`
- `src/compiler/runtime.mjs`
- `src/compiler/compact.mjs`
- `COMPILER.md`

### Requirements
1. **Declarations (`DIM`)**:
   - `DIM s{field1%, field2, field3$, sub{x%, y%}, arr%(3)}`: structure
     instance allocation with zero/empty initialization of all scalar, array,
     and nested sub-structure members.
   - Prototype structures `DIM Proto{...}` followed by `DIM inst{} = Proto{}`
     and structure arrays `DIM items{(n%) field1%, field2$}` /
     `DIM items{(n%)} = Proto{}` (verify exact BBCSDL syntax and storage layout
     for string descriptors vs inline fixed numeric fields in `bbexec.c` — do
     NOT expose raw interpreter memory addresses; refuse `s{}` address-of or
     indirection `?`/`!`/`$`!).
2. **Member access & operations**:
   - Read and write `s.field`, nested `s.sub.x%`, array-of-structures
     `items{(i%)}.field`, and array-member `s.arr%(j%)` across assignments
     (`=`, `+=`, `-=`, etc.), `READ`, `INPUT`, `SWAP`, and `LEFT$/MID$/RIGHT$`
     slice assignments.
   - Whole-structure copy `dst{} = src{}` (deep-copying owned string fields and
     verifying compatible layout) and `SWAP s1{}, s2{}`.
   - `LOCAL s{}` and structure reference parameters `DEF PROCp(s{})` with
     dynamic-scope save/restore matching BBCSDL.
3. **Compact profile**:
   - Explicitly refuse `{` / structure declarations in `compact.mjs` with a
     clear `CompileError`.

### Definition of Done (DoD)
- [x] Scalar, string, array, and nested sub-structure members, structure arrays,
      whole-structure copy/`SWAP`, and structure `PROC`/`FN` parameters match
      native and WASM BBCSDL in differential parity suites.
- [x] String members inside structures are reference-counted/freed cleanly
      across `LOCAL`, copy, and scope exit with zero leaks or double-frees.
- [x] Raw memory layout / pointer indirection on structures fails closed with
      `forbidden-feature`.
- [x] `COMPILER.md` updated with full structure specification and boundaries.

---

## Priority 7: Whole-Array Copies, Array Arithmetic & Whole-Array `RETURN` Parameters

### Scope
Extend compiled C99 array support to cover whole-array copies (`a%() = b%()`),
element-wise whole-array expressions (`a%() = b%() + c%()`, `a%() += 1`,
`MOD(a%())`), unparenthesized scalar array arithmetic (`a%() = 2.5 * 2.5`), and
`DEF PROCp(RETURN a%())` whole-array `RETURN` parameters.

### Relevant Files
- `src/compiler/index.mjs`
- `src/compiler/runtime.mjs`
- `COMPILER.md`

### Requirements
1. **Whole-array expressions (`expra` in `bbexec.c` / `bbeval.c`)**:
   - Verify BBCSDL's exact staging rule (`bbexec.c` `nestedLET` allocates a
     temporary element buffer on the stack, evaluates `expra` into that staging
     buffer, and then commits all elements to the destination array so
     aliasing such as `a%() = a%() + a%()` or `a$() = a$() + "!"` never reads
     partially overwritten elements!).
   - Preserve BBCSDL's conversion distinction between `values%() = 2.5 * 2.5`
     (where `expra` converts each operand to target element type before `*`,
     yielding `2 * 2 = 4`) vs `values%() = (2.5 * 2.5)` (scalar parenthesized
     primary yielding `6`)!
   - Support `MOD(array())` (Euclidean norm `SQR(SUM(x_i^2))` in BBCSDL — verify
     exact `TMOD` prefix behavior in `bbeval.c`!) and dot-product `.` if
     scoped, or keep matrix `.` explicitly refused until matrix multiplication
     is qualified.
2. **Whole-array `RETURN` parameters**:
   - Allow `DEF PROCp(RETURN arr%())` so dimensioning or mutating `arr%()`
     inside `PROCp` transfers/updates the caller's array descriptor on return,
     preserving reference-counted ownership for `LOCAL` vs global arrays.

### Definition of Done (DoD)
- [x] Whole-array copies, aliased self-updates, compound whole-array operators,
      `values%() = 2.5 * 2.5` vs `(2.5 * 2.5)`, mismatching array lengths/types,
      and `RETURN arr%()` match native and WASM BBCSDL in differential tests.
- [x] `COMPILER.md` updated; no regressions in existing array initializer,
      reduction, or parameter tests.

---

## Priority 8: Scoped Error Trapping (`ON ERROR`, `ON ERROR LOCAL`, `ERR`, `ERL`, `REPORT$`)

### Scope
Support structured/scoped error trapping in C99 generated programs via
`setjmp`/`longjmp` frames without leaking dynamic `LOCAL` scopes or strings.

### Relevant Files
- `src/compiler/index.mjs`
- `src/compiler/runtime.mjs`
- `scripts/audit-corpus.mjs`
- `COMPILER.md`, `AUDITING.md`

### Requirements
1. **Runtime error state & unwinding**:
   - Map runtime failures (`cb_fail` / `cb_basic_error`) to exact BBCSDL error
     numbers (`ERR`), BASIC line numbers (`ERL` via `sourceMap` / stored BASIC
     line), and standard/custom message strings (`REPORT$` and `REPORT`
     statement).
   - `ON ERROR stmt...` (global handler, unwinding active `PROC`/`FN`
     `cb_scope` chains, `CASE` values, and `GOSUB` frames back to top-level
     before executing handler statements) and `ON ERROR LOCAL stmt...` (unwinding
     `cb_scope` back to the declaring `PROC`/`FN` frame depth and restoring the
     previous error handler on `ENDPROC` / `= expr` or `RESTORE ERROR`).
   - `ON ERROR OFF` clears the active trap so unhandled errors revert to exit
     code `1` with stderr diagnostic.
   - Fatal/host limit errors (`ERR 0` / code `256` / simulation limits) must
     remain untrappable where BBCSDL treats them as non-catchable.
2. **Corpus audit coordination**:
   - Note that `interpreter:handled BASIC errors` in `scripts/audit-corpus.mjs`
     is currently a reviewed `compilerRefusals` entry (`ON`). Only remove that
     refusal entry once `ON ERROR` passes byte-exact differential comparison on
     that fixture across both native and WASM profiles, and update `AUDITING.md`
     accordingly.

### Definition of Done (DoD)
- [x] `ON ERROR`, `ON ERROR LOCAL`, `ON ERROR OFF`, `ERR`, `ERL`, `REPORT`, and
      `REPORT$` match native and WASM BBCSDL across user `ERROR`, division by
      zero, overflow, type mismatch, and nested `PROC`/`FN` unwinding.
- [x] Zero memory leaks when unwinding across `LOCAL` strings and `LOCAL`
      arrays.
- [x] `scripts/audit-corpus.mjs` and `AUDITING.md` updated and passing 100%.

---

## Priority 9: Extended Compiled Graphics Queries & Native Desktop Compiled Graphics

### Scope
Complete the compiled graphics query surface (`POS`, `VPOS`, `GET(x, y)`,
`WIDTH(string$)`) on WASM graphics targets and optionally provide a native SDL
host runner for compiled desktop applications.

### Relevant Files
- `src/graphics-protocol.mjs`, `docs/compiled-graphics-abi.md`
- `src/compiler/index.mjs`, `src/compiler/runtime.mjs`
- `src/sdl-stream.mjs`, `src/compiled-wasm-session.mjs`
- `GRAPHICS.md`, `PLATFORM-SUPPORT.md`, `COMPILER.md`

### Requirements
1. **WASM graphics ABI extensions**:
   - Add typed request opcodes in `src/graphics-protocol.mjs` and
     `docs/compiled-graphics-abi.md` for text cursor column `POS`, text cursor
     row `VPOS`, screen-character readback `GET(x, y)` / `GET$(x, y)`, and
     font-metrics pixel width `WIDTH(string$)`.
   - Ensure each request flushes preceding VDU bytes so cursor/character/font
     state reflects all prior `PRINT`, `VDU`, `MODE`, and `TAB` commands.
   - Keep non-graphics targets diagnosing `unsupported-graphics-target` (never
     returning dummy `0` values).
2. **Optional native compiled SDL host**:
   - Allow `native` compiled programs opting into graphics to run against the
     pinned local SDL host process (via a clean pipe/mailbox bridge matching
     `docs/compiled-graphics-abi.md`) without embedding interpreter parser/eval
     code in the compiled binary.

### Definition of Done (DoD)
- [x] `POS`, `VPOS`, `GET(x, y)`, `GET$(x, y)`, and `WIDTH(string$)` pass
      browser differential tests across Chromium, Firefox, and WebKit against
      full SDL BASIC at the PR #32 revision recorded below.
- [x] Non-graphics targets continue to fail closed with
      `unsupported-graphics-target`.
- [x] `docs/compiled-graphics-abi.md`, `GRAPHICS.md`, and `COMPILER.md` updated
      in the existing emitter/host changes.
- [ ] Integrate PR #32 through the combined #49 candidate after its current-head
      general WASM and dependent platform checks pass, and verify the resulting
      main tree.
- [x] Implement the native C99 pipe transport and pinned SDL provider; verify
      real Linux x64 rendering, readback and controlled cleanup locally in #48.
- [ ] Qualify the combined #49 revision through all selected hosted gates,
      including Linux ARM64 and both macOS native compiled-SDL executions.

### Qualified Browser Revision

[Full SDL run 46718354853](https://github.com/CrispStrobe/crispbasic/actions/runs/46718354853)
passed all seven jobs at PR #32 head
`b8458b77f98d3f033d7e4c0129416323c2a45b36`. Each of Chromium, Firefox and WebKit
passed 14 interaction tests. Each browser verified both `wasm32-wasi` and
`wasm32-brickwright`, with 44 host-query and 44 compiled-query assertions per
target and identical reference/generated output hashes. The run's synthetic
merge `c80ea7e9` has the same tree as the PR head (`96fa4e0d`).

Artifact `15539137800` was downloaded and verified: 2,673,927 bytes, ZIP CRC
valid, SHA-256
`4861e0e227680e916e5c0f5c30264281cfe0c3d360b4ee6a657060e210f62c05`.
Every receipt's source fingerprint matches that head. The existing ARM CPU
and Windows WASM runs also succeeded. A temporary combination with main
`ae996ea` passed 380 source/package tests and 28 workflow tests, with no
skips. The general CI run was subsequently cancelled, including its WASM
job, and its dependent compiler jobs did not execute. These historical checks
do not establish complete current-base qualification or a merged host change.

[Preserved audit, browser receipts and integration-test logs](https://github.com/CrispStrobe/crispbasic/tree/4501aaa1d15a5dd997003df7fd77dee69f2573c8/validation/graphics-query-audit-20261201)
record the original artifact hashes and historical tested base. The successful
hosted runs identify base `3eafeb8e`; they do not qualify a later integration
base automatically.

---

## Priority 10: SDK Target Corpus Gate, Desktop Distribution & Consumer Adoption

### Scope
Close the remaining platform-qualification, desktop-packaging, and downstream
consumer integration items documented in `PLATFORM-SUPPORT.md`,
`ACK-INTEGRATION.md`, and `BRICKWRIGHT.md`.

### Relevant Files
- `src/compiler-sdk-targets.mjs`, `src/compiler/sdk-boards.json`,
  `scripts/build-sdk-target.py`
- `src/sdl-native-targets.mjs`, `scripts/build-sdl-desktop.mjs`,
  `src/bundle-sdl.mjs`
- `ACK-INTEGRATION.md`, `BRICKWRIGHT.md`, `PLATFORM-SUPPORT.md`

### Requirements
1. **SDK board target-corpus verification — completed**:
   - [External corpus PR #8](https://github.com/CrispStrobe/bbcbasic/pull/8)
     added the `pico` flash route and all 7 SDK board targets (`microbit-v2`,
     `esp8266`, `stm32`, `pybadge`, `esp32`, `esp32-c3`, `esp32-s3`) to the
     previous 26 routes. The gate now requires 68 actual builds from two
     unchanged originals across all 34 registered targets.
   - Complete firmware/ELF/project/board companions, artifact sizes and
     SHA-256 digests, exact SDK flash/RAM budgets, and Pico ELF/BIN memory
     layout are checked before a successful build is recorded. Preserve
     these checks when refreshing the compiler lock.
   - The latest qualified compiler and successful 14-job run are recorded
     under Priority 1. Artifact builds, selected host execution, MCU
     simulation and physical-board execution remain separate evidence;
     this gate does not claim physical-board qualification.
2. **Native Windows ARM64 SDL & macOS signing**:
   - Add a `windows-arm64` full SDL runtime build/bundle path (built from
     pinned SDL2/SDL2_ttf/SDL2_net sources with LLVM-MinGW `aarch64-w64-mingw32`)
     alongside a dedicated Windows ARM64 execution gate.
   - Add optional Developer ID signing and notarization configuration hooks in
     `scripts/build-sdl-desktop.mjs` / release workflows while keeping ad-hoc
     signing as the deterministic CI default.
3. **Downstream consumer adoption & ACK dialect boundary**:
   - Advance the pinned CrispBASIC supplier revision in the downstream editor
     checkout, re-stage `static/crispbasic/` with `package:crispbasic:check`,
     and verify all editor/circuit/CAD integration gates.
   - Complete the unchecked items in `ACK-INTEGRATION.md`: keep BBC BASIC and
     ACK BASIC profile choices explicit, preserve authored source across
     profile switches, diagnose BBC-only constructs (`PROC`, `FN`, VDU, portable
     pins) cleanly when ACK BASIC is selected, and never route CrispBASIC C99 /
     binary64 builds through ACK's C89 frontend unless an explicit C89/ACK
     target profile is selected and qualified.

### Definition of Done (DoD)
- [x] All 34 registered targets have automated artifact-build coverage in CI,
      with build vs emulator vs hardware evidence reported separately
      (compiler `38117d7`, external run `46700477170`).
- [x] `windows-arm64` SDL bundle passes PE validation and native execution on
      Windows ARM64 CI; PR #31 is merged. Optional macOS signing/notarization
      configuration is implemented, without claiming a public notarized release.
- [ ] Downstream consumer pin updated with passing integration/browser suites,
      and `ACK-INTEGRATION.md` checklist items verified and checked off.
