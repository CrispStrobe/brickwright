# Run-time EVAL, display variables and RESTORE LOCAL with RETURN (P20-C4)

Branch `work/ide-eval-20261204`, from `work/ide-escape-20261204` (`ae54452`,
array aliasing). Reference: pinned BBCSDL `6c302988`. It is checked in three
ways:

- the native console host `.build/crispbasic-native`, driven by
  `createNativeSession`;
- the WASM reference for the `binary64` profile, driven by
  `createWasmSession`;
- the real native BBCSDL renderer `.build/sdl/native/macos-arm64`, for the
  display variables.

The runtime is original C99 in `src/compiler/eval.mjs`. No interpreter code is
incorporated. The comments name the reference functions each part follows:

- bbeval.c: `TEVAL`, `item`, `expr`..`expr5`, `relop`, `con`, `cons`;
- bbmain.c: `lexan`, `tokit`, `encode`, `getvar`, `locate`, `scanll`, `nxt`.

## The IDE uses

| Use | Form |
|---|---|
| SDLIDE 137 | `IF ASC(Cmd$) = &22 Cmd$ = EVAL(Cmd$)`. Unquotes a command-line path. |
| SDLIDE 3173 | `IF ASC(a$) = &40 a$ = EVAL(a$)`. Evaluates an `@lib$`-style name. |
| SDLIDE 4201 | `IF EVAL("1RECTANGLERECTANGLE:"+a$) a$ = $(Accs%%+4)`. The tokeniser idiom. |
| SDLIDE 4839, TouchIDE 2307 | `d$ = EVAL(d$)`. Unquotes a string. |
| TouchIDE 337 | `dir$ = EVAL(file$)`. A variable name built at run time, e.g. `SDcard$`. |
| TouchIDE 1920, 1922 | `IF EVAL("1RECTANGLERECTANGLE:"+a$) a$ = $(]332+4)` (or `$(!332+4)`). The tokeniser idiom. |

None of them needs FN, arrays, functions or indirection inside the evaluated
text, so those forms are refused (see below). They are not implemented.

## Contract

### Routes

EVAL compiles for the native target in both numeric profiles (`native-bbcsdl`
and `binary64`), and for `wasm32-wasi` and `wasm32-brickwright` with the
browser graphics host. The two WASM targets resolve `@lib$`, `@dir$`,
`@usr$`, `@tmp$`, `@cmd$` and `@platform%` through host operation 41.
[Browser parity evidence](../ide-rest-20261204/README.md#wasm-directory-sort-and-eval)

When a program uses EVAL, the compiler emits:

- `#define CB_HAS_EVAL 1`;
- the evaluator;
- a name table `cb_eval_names[]` with these entries:
  - every global scalar variable;
  - `A%`..`Z%`;
  - `@%` (mapped to `cb_format_control`);
  - array and structure names, as `name(` and `name{`, so that they are
    refused rather than reported as error 26.

Programs without EVAL contain none of this.

LOCAL variables and formals are found too: they share the global storage, as
in the reference's dynamic scoping.

### Evaluation

1. **Operand.** EVAL's operand is an item, as `items()` reads it. So
   `EVAL a$ + "x"` is `(EVAL a$) + "x"`.
   - A number gives error 6.
   - A string of 65,536 bytes or more gives error 19.
2. **Tokenising.**
   - The text is copied to the accumulator with a CR terminator.
   - It is tokenised in place, as `lexan(accs, accs, 0)` does. This uses the
     reference's keyword table and search order, and its rules for the
     left-mode `PTR`..`HIMEM` (and `OFFSIT`) tokens.
   - The other modes follow the reference: hex/binary constants (BIT3), line
     numbers after `GOTO`/`GOSUB`/`RESTORE`/`THEN`/`ELSE` encoded as `TLINO`
     (BIT4, with `sscanf(" %u%n")`), names (BIT5), REM/DATA (BIT6) and quotes
     (BIT7).
   - `liston` is the compiled `&30`. `*LOWERCASE ON` and `*HEX 64` are
     refused at compile time.
3. **Evaluation.** The tokenised bytes are evaluated with the reference's
   levels:

   | Level | Operators |
   |---|---|
   | `expr` | `OR` `EOR` |
   | `expr1` | `AND` |
   | `expr2` | relational, not chaining: `=` `<>` `<` `>` `<=` `>=`, the swapped forms `=<` `=>` `><`, and `<<` `<<<` `>>` `>>>` |
   | `expr3` | `+` `-` `SUM` (strings concatenate with `+` only) |
   | `expr4` | `*` `/` `MOD` `DIV` |
   | `expr5` | `^` |

   - Spaces are skipped where `nxt()` skips them.
   - Trailing text after the expression is ignored, as in the reference:
     `EVAL("4 5")` is 4 and `EVAL("1:2")` is 1.
   - Binary operators use the compiled program's own operator semantics.
     `SUM` (a wrapping integer add, `math()` `TSUM`) and `<<<` are
     implemented in the evaluator.
4. **Supported items:**
   - decimal, `&` and `%` constants;
   - quoted strings, with `""` escapes;
   - `( )`;
   - unary `+` `-` `NOT`;
   - `TRUE`, `FALSE`, `PI`;
   - pure builtin calls `ABS`, `INT`, `SGN`, `SIN`, `COS`, `TAN`, `SQR`,
     `CHR$`, `ASC` and `LEN`;
   - single elements of named numeric and string arrays, including expressions
     in subscripts and multidimensional arrays;
   - scalar variables by name (`%` `%%` `#` `&` `$` suffixes);
   - `A%`..`Z%`, `@%`;
   - `@lib$` `@dir$` `@usr$` `@tmp$` `@cmd$` `@platform%`, read through the
     same host calls the compiled program uses.
5. **Reference errors**, with the reference's numbers and texts:
   - 6 Type mismatch;
   - 9 Missing ";
   - 16 Syntax error: a non-item token, an unknown `@` name, or empty text;
   - 18 Division by zero;
   - 20 Number too big;
   - 26 No such variable;
   - 27 Missing );
   - 28 Bad hex or binary.

   `ON ERROR` traps them like any other error.

### Refusals

Every other form is a run-time refusal, never a different value. The program
prints `BASIC line N: unsupported-eval: <reason>` on stderr and exits with
status 1. The reasons are:

| Form | Reason |
|---|---|
| Other functions (`RND`, `FN`, `USR`, `EVAL`, …) | this function is outside the EVAL subset |
| Whole arrays and structure expressions | array values or structures are outside the EVAL subset |
| Unknown names followed by `(` `{` `.` | arrays and structures are outside the EVAL subset |
| `?` `!` `$` `|` `]` | indirection is outside the EVAL subset |
| `a%!4` | infix indirection on a variable is outside the EVAL subset |
| `^x` | address-of is outside the EVAL subset |
| Other `@` variables (`@vdu%`, `@hwnd%`, …) | this system variable is outside the EVAL subset |
| `@` names under the native `binary64` profile | @ system variables in EVAL text have no binary64 reference (error 255 in the console reference) |
| Text whose tokenised form is longer than the text, e.g. `G.1` | the tokenised text is longer than the text (the reference tokenises in place) |
| Tokenising or evaluating past the CR into the accumulator's old bytes | tokenising this text reads past its end … / the expression runs past the end of its text |
| `\` continuation, a NUL after a name, fast-variable bytes, line numbers beyond 64 bits, more than 256 nested `(` | each has its own reason |

### The accumulator

After EVAL, the reference's string accumulator (`]332`, profile-1 workspace)
holds the tokenised text. Compiled programs can read it back only in one
case, which is the tokeniser idiom:

- The read must be in the statement that `IF EVAL(...)` guards. This can be
  an inline IF, or the first statement of a block IF's THEN part.
- That statement must be `v$ = $(address)`, and the address expression must
  build no string.
- The evaluation must have written no string. A string item or result would
  have overwritten the accumulator in the reference.

In that window, a `$`, `?` or `!` read within the tokenised bytes returns
them. Every other accumulator read keeps the existing refusal: "the
interpreter's string accumulator has no compiled contents". This includes a
read in a later statement, a read after a string-producing EVAL, or a read
after an error.

On both WASM targets, `!332` reads the logical accumulator address and
literal `]332` packs that address and the adjacent line-buffer address.
The guarded `$` read uses the compiler's tokenised snapshot.
`LOCAL $$address` at the accumulator base scopes that snapshot to the
routine and restores it on normal return. Ordinary accumulator writes
remain outside the compiled memory profile.
[Browser evidence](../ide-memory-20261204/README.md#wasm-eval-accumulator)

### Display variables (op 22, sub-operations 3 and 4)

TouchIDE writes `@ox%`, `@oy%`, `@zoom%`, `@panx%` and `@pany%` (line 37 and
later). These are renderer-side host values, alongside `@hwo%`. They are
SYS-variable numbers 5–9 on the existing op 22:

- read: sub-operation 3;
- set: sub-operation 4.

The renderer's PROCsys reads and sets them in real BBCSDL. They are 32-bit,
so setting `2^31` gives error 20, as in the reference. No new host operation
or revision was needed.

### RESTORE LOCAL with RETURN parameters

TouchIDE `FNfindreplace` (2084) and its sibling at 2175 use
`ON ERROR LOCAL … RESTORE LOCAL : ERROR ERR, REPORT$` with RETURN string
formals.

The reference's RESTORE LOCAL pops the body's LOCAL and ON ERROR LOCAL
records, then the RETCHK record, then the formals' own records. Popping RETCHK
runs `unret()`, which copies the RETURN formals to the caller's actuals. A
later error does not unwind anything: it sets `esp = onersp`.

The compiled RESTORE LOCAL now does the same:

1. `cb_restore_to` the parameter scope;
2. restore the local handlers;
3. stage and copy back, using the copyback that ENDPROC and `=` use;
4. restore the formals.

The test cases are in `tests/compiler-events.test.mjs`, checked against the
native console reference:

- strings, numbers, integers and arrays;
- crossed names, e.g. `PROCs2(f$, r$)` with `DEF PROCs2(RETURN r$, RETURN f$)`;
- formals shadowed by LOCAL;
- nested RESTORE LOCAL chains;
- the normal `= value` path.

The `binary64` profile matches the WASM reference.

## Verification

- **`tests/compiler-eval-core.test.mjs`** (in `npm run test:compiler`):
  - replays the recorded fixtures (`tests/compiler-eval-cases.mjs`)
    under UBSan in both profiles;
  - runs the tokeniser and operator fixtures under ASan+UBSan;
  - covers the 12 run-time refusals and the binary64 `@` refusal;
  - covers the accumulator window and four reads outside it;
  - covers the compile-time route refusal and the compile shape.
- **`tests/compiler-eval.test.mjs`** (in `test:compiler:parity:guest`) and
  **`tests/compiler-eval-wasm.test.mjs`** (in `test:compiler:wasm-parity`):
  - check each fixture against the live reference first, then against the
    compiled program, byte for byte.
- **The fixtures:**
  - operators, constants, names and errors: 62 expressions;
  - precedence;
  - `@` names;
  - the tokeniser idiom on 45 lines of IDE-like text, including keywords,
    line numbers, REM/DATA and quotes;
  - the IDE uses (137, 4839, 337, 4201/1920, and a block IF).
- **Display variables:**
  - `tests/native-sdl-sys.test.mjs` compares against the real BBCSDL renderer
    bytes;
  - `tests/compiler-sys-core.test.mjs` covers the decoder and a fake
    renderer.
- **Inventory** (`node scripts/inventory-ide.mjs --primary-only`), route
  `native/native-bbcsdl`:

| Program | Before (`ae54452`) | After |
|---|---:|---:|
| SDLIDE | 134 (linked 108) | 125 (linked 103) |
| TouchIDE | 33 (linked 13) | 19 (linked 12) |
| dlglib | 83 | 79 |
| sortlib | 8 | 7 |
| stringlib | 1 | 1 |

`wasm32-wasi/binary64` is unchanged for SDLIDE at 821. TouchIDE goes from 335
to 333 there (the RESTORE LOCAL forms); EVAL stays a compile-time refusal on
that route. Files: `inventory-before/`, `inventory-after/`.

- **First refusals** (`node scripts/audit-ide.mjs`, `ide-audit.json`, and
  `ide-audit-before.json` for the base):

| Program | Before | After |
|---|---|---|
| SDLIDE native | 137:27 EVAL | 383:25 "a PROC call is not an expression" (a `FN_setproc` callback, P20-C3) |
| TouchIDE native | 37:24 assignment to `@ox%` | 327:1 `CALL Sort%%`, "native calls are not portable" (sortlib, P20-C3) |

### Rebased onto `269d387` (indirect calls, P20-C3)

The branch was rebased onto `269d387`, which compiles `FN(ptr)`, `PROC(ptr)`,
`^PROC`/`^FN` and `PTR(PROC)`. The conflicts were additive: imports, the
expression switch, `build()` and the prelude defines. On that base, route
`native/native-bbcsdl`:

| Program | `269d387` alone | `269d387` + this branch |
|---|---:|---:|
| SDLIDE | 73 | 64 (linked 51) |
| TouchIDE | 33 | 19 (linked 12) |
| dlglib | — | 10 |

Files: `inventory-rebased/`. `ide-audit.json` is the audit on the rebased
tree; `ide-audit-ae54452.json` and `ide-audit-before.json` are the audits on
the original base.

First refusals on the rebased tree:

- **SDLIDE native:** 1567:1, `*RUN`: "OS command \*RUN launches a host
  process; it is outside the compiled subset".
- **TouchIDE native:** 327:1, `CALL Sort%%`.

## Still open

TouchIDE's own remaining refusals on the native route:

- **327 `CALL Sort%%`.** sortlib's `FN_sortinit` returns machine code or
  `@fn%(14/15)` on arm64. This is native calls, P20-C3.
- **355 `$PTR(@dir$) = dir$ : !(^@dir$+4) = LEN(dir$)`.** This writes
  `@dir$`'s string descriptor. It is CHAIN preparation and only matters
  together with CHAIN.
- **358, 928 `CHAIN`.** P20-C5.
- **919 `PTR(PROCinit)`.** P20-C3. It still refuses on the rebased tree
  (see the inventory).
- **sortlib internals:** `@fn%()`, the assembler, LOCAL DATA and READ in
  library code.

SDLIDE's largest remaining groups on the rebased tree are:

- RETURN-argument forms (9) and argument-side string mutation in RETURN
  calls (4);
- TTF SYS calls missing from the native SDL provider table;
- `*RUN`.

The accumulator read at TouchIDE 1922 (`$(!332+4)`) is on the 32-bit branch,
which is not taken on 64-bit hosts. It compiles, but this branch has no 32-bit
reference run here.
