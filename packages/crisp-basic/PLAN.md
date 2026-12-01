# CrispBASIC Open Work Plan

This document specifies the remaining compiler, runtime, target-qualification,
packaging, and consumer-integration work items for CrispBASIC. Each item is
self-contained so an agent or contributor can pick it up directly from a clean
checkout of this repository without prior session context.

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
     runtime binaries are absent): all 72 repository programs/fixtures must
     produce 0 unexpected failures, and any intentional change to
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
- [ ] External `compiler.lock.json` points to the verified `main` commit.
- [ ] All existing and newly added `expectedText` comparisons pass with 0
      failures across both native and WASM references.
- [ ] External target-corpus emission (34 targets), multi-route artifact builds,
      and Pico/Uno cold-boot verifications pass in CI without relaxing flash,
      SRAM, or timeout budgets.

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
- [ ] `PRINT SPC(...)`, `PRINT TAB(x)`, and `PRINT TAB(x, y)` match native and
      WASM BBCSDL byte-for-byte across positive, zero, negative, and
      out-of-range arguments, trailing `PRINT TAB(x)` / `PRINT SPC(n)` newline
      suppression, `WIDTH` wrapping, `COUNT` reads, and `~` hex mode.
- [ ] Bare `TAB = 17 : PRINT TAB` continues to compile and pass as an ordinary
      variable.
- [ ] `SPC` and `TAB(...)` outside `PRINT` fail closed with `CompileError` at
      their exact source line and column.
- [ ] Shared differential tests added to both native and WASM output suites;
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
- [ ] Scalar and array `PRIVATE` bindings match native and WASM BBCSDL across
      repeated calls, global variable shadowing, nested/recursive calls, early
      `ENDPROC` / `= expr` returns, and string/array memory ownership.
- [ ] `PRIVATE` outside `DEF` and invalid `PRIVATE` operand forms produce
      source-mapped `CompileError`s.
- [ ] Shared native + WASM differential tests (including ASan/UBSan or leak-safe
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
- [ ] Single-line `DEF FN(...) = expr` placement and unconditional `ERROR`
      termination behavior verified against native and WASM BBCSDL with
      differential tests.
- [ ] Multiline `DEF` fallthrough remains strictly refused with
      `definition-fallthrough` (existing refusal tests in `tests/compiler.test.mjs`
      remain intact and green).
- [ ] `COMPILER.md` updated to state the exact rule.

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
- [ ] Differential parity tests against native and WASM BBCSDL covering `GOTO`,
      nested `GOSUB`/`RETURN`, `ON ... GOTO`, `ON ... GOSUB`, and `ON ... PROC`
      (including argument side-effect skipping, `ELSE` fallback, and out-of-range
      errors).
- [ ] Invalid cross-frame jumps and missing static target lines are diagnosed;
      existing refusal tests in `tests/compiler.test.mjs` remain consistent.
- [ ] `COMPILER.md` updated with exact supported grammar and boundaries.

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
- [ ] Scalar, string, array, and nested sub-structure members, structure arrays,
      whole-structure copy/`SWAP`, and structure `PROC`/`FN` parameters match
      native and WASM BBCSDL in differential parity suites.
- [ ] String members inside structures are reference-counted/freed cleanly
      across `LOCAL`, copy, and scope exit with zero leaks or double-frees.
- [ ] Raw memory layout / pointer indirection on structures fails closed with
      `forbidden-feature`.
- [ ] `COMPILER.md` updated with full structure specification and boundaries.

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
- [ ] Whole-array copies, aliased self-updates, compound whole-array operators,
      `values%() = 2.5 * 2.5` vs `(2.5 * 2.5)`, mismatching array lengths/types,
      and `RETURN arr%()` match native and WASM BBCSDL in differential tests.
- [ ] `COMPILER.md` updated; no regressions in existing array initializer,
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
- [ ] `ON ERROR`, `ON ERROR LOCAL`, `ON ERROR OFF`, `ERR`, `ERL`, `REPORT`, and
      `REPORT$` match native and WASM BBCSDL across user `ERROR`, division by
      zero, overflow, type mismatch, and nested `PROC`/`FN` unwinding.
- [ ] Zero memory leaks when unwinding across `LOCAL` strings and `LOCAL`
      arrays.
- [ ] `scripts/audit-corpus.mjs` and `AUDITING.md` updated and passing 100%.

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
- [ ] `POS`, `VPOS`, `GET(x, y)`, `GET$(x, y)`, and `WIDTH(string$)` pass
      browser differential tests across Chromium, Firefox, and WebKit against
      full SDL BASIC.
- [ ] Non-graphics targets continue to fail closed with
      `unsupported-graphics-target`.
- [ ] `docs/compiled-graphics-abi.md`, `GRAPHICS.md`, and `COMPILER.md` updated.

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
1. **SDK board target-corpus verification**:
   - Extend external target-corpus CI coverage from the current 26 build routes
     to also run actual toolchain/SDK artifact builds for `pico` and the 7 SDK
     board targets (`microbit-v2`, `esp8266`, `stm32`, `pybadge`, `esp32`,
     `esp32-c3`, `esp32-s3`), recording artifact hashes and flash/RAM checks
     without conflating build success with physical-board execution.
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
- [ ] All 34 registered targets have automated artifact-build coverage in CI,
      with build vs emulator vs hardware evidence reported separately.
- [ ] `windows-arm64` SDL bundle passes PE validation and native execution on
      Windows ARM64 CI.
- [ ] Downstream consumer pin updated with passing integration/browser suites,
      and `ACK-INTEGRATION.md` checklist items verified and checked off.
