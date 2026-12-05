# `%%` on binary64 routes (inventory W8) and restored formals/LOCALs, 2026-12-04

Branch `work/ide-int64-20261204`, rebased onto `work/ide-escape-20261204` at
`58edac5`.
Reference: BBCSDL `6c302988ee2a08c5f9a65fa3eb8e76bcacc6079f`, the WASM
interpreter (`createWasmSession`, Emscripten 3.1.64) and the native console
interpreter (`createNativeSession`, macOS arm64 build). As COMPILER.md's
numeric-profile table says, the `binary64` profile is qualified against the
WASM interpreter, and `native-bbcsdl` against the native interpreter on the
same host.

## 1. `%%` on the binary64 routes

### Reference contract

The WASM build is compiled with `__EMSCRIPTEN__`, so `bin/wasm/BBC.h` gives
the same `VAR` variant as the ARM builds: a `double f` overlaid with
`{long long n; short t}`. Integer values (including all `%%` storage) are a
tagged int64, and reals are binary64. The probes below were run in both
references:

- **Storage**: `%%` scalars, arrays, structure members (named and
  digit-leading `0%%`), member arrays, structure arrays, parameters, `LOCAL`,
  `PRIVATE`, `RETURN` and `FOR` controls all hold an exact int64.
- **Arithmetic**: `+ - *` stay exact until they overflow 64 bits, then they
  promote to a binary64 real (`a%%+1` is 9223372036854775808, `a%%*2` is
  18446744073709551616). `DIV`, `MOD`, shifts, `AND/OR/EOR/NOT` use the
  int64 operands. `/`, `^`, `SQR` are real.
- **Conversions**: assigning a real truncates toward zero. Under WASM a
  value outside the int64 range raises error 20 (`Number too big`); this
  applies to assignment, compound assignment, `READ`, `VAL`, parameters,
  members, array operations and the `FOR` step past 2^63-1. The native
  AArch64 interpreter saturates instead, which is why those fixtures are
  binary64-only. Real `d=x%%` keeps the int64 exactly in an unsuffixed
  variable; `d#=x%%` rounds to binary64. Narrowing to `%` is the checked
  32-bit conversion (error 20).
- **PRINT/STR$**: formatted through `@%` like every number: with the default
  `@%` a value beyond nine digits prints as `9.22337204E18`; `@%=&1414`
  prints all 19 digits. `~` on a value outside 32 bits is error 20.

### Implementation

The compiled runtime already stored `%%` (kind 4) as a tagged int64 in every
profile, and the binary64 profile already used the WASM checked conversion
(no `CB_NATIVE_AARCH64` saturation). Every probe matched once the refusal was
lifted, so the change is a route decision:

- `src/compiler/index.mjs`: `wideIntegerRefusalFor(target, profile)` admits
  `%%` variables and numeric `%%` members on binary64 for `native`,
  `wasm32-wasi` and `wasm32-brickwright`. Other binary64 routes (Pico, Uno and
  the remaining board/SDK targets) keep a `target-precision` refusal, now
  worded `64-bit integer variables are not yet qualified on the <target>
  binary64 route`. They have not been qualified on their toolchains (notably
  the AVR binary64 formatter path).

## 2. Formals and LOCALs that did not exist before the call

### Reference contract (both references agree)

- A scalar formal parameter (numeric, `%`, `%%`, `&`, `#`, `$`) is created
  before its actual is evaluated: `PROCp(x)` with an undefined `x` passes 0,
  and `PROCq(y$+"a")` passes `"a"`. After `ENDPROC`/FN return the name
  exists and reads as 0 or `""`.
- A scalar `LOCAL` that did not exist is likewise present (0 or `""`) after
  return, including after an `ON ERROR LOCAL` unwind.
- Arrays (`LOCAL a()`, array formals) return to a present undimensioned
  name: reading an element is error 14 `Bad use of array`. This was already
  compiled correctly.
- Structures (`LOCAL s{}`, structure formals) return to an undeclared name:
  member reads are error 26 `No such variable`. This was already correct.

### Fix

`src/compiler/runtime.mjs`: `cb_capture` (formal discovery, which the
generated call already emits before evaluating actuals) and `cb_local` now
call `cb_ensure` before saving the binding. The restore therefore writes back
a defined zero or empty string. This is shared by all C99 profiles. The
compact `portable-integer` generator has no PROC/FN or LOCAL.

## Evidence

- `tests/compiler-wide-integer-cases.mjs`: 12 `%%` fixtures for both
  references, 13 binary64-only overflow fixtures, and 7 restored-binding
  fixtures. Each has a fixed byte anchor observed in the WASM reference.
- `tests/compiler-wide-integer-wasm.test.mjs`: native-compiled `binary64`
  C against the WASM reference, 32/32.
- `tests/compiler-wide-integer.test.mjs`: native-compiled `native-bbcsdl` C
  against the native reference, 19/19.
- `tests/compiler-wide-integer-wasm-targets.test.mjs`: real `wasm32-wasi` and
  `wasm32-brickwright` builds (Emscripten 3.1.64), run by `runCompiledWasm`
  and compared byte for byte with the WASM reference, 64/64.
- `tests/compiler-wide-integer-core.test.mjs` (in `test:compiler`): route
  scope plus ASan/UBSan (`-fsanitize=address,undefined
  -fno-sanitize-recover=all`) builds of every fixture against its anchor:
  32 binary64 and 19 native-bbcsdl on arm64.
- Existing int64 fixtures that were native-only now run on binary64 as well
  (array expressions, array parameters, array queries, RETURN parameters).
  Tests that asserted the old binary64 refusal now assert that the code
  compiles on the three routes and stays refused on boards.
- INPUT into `%%` (exact, truncated, out of range) was spot-checked against
  WASM and matches; it is not a fixture.
- Uncaught errors still use the compiled runtime's own fatal message format
  (for example `number too big for integer conversion`), as for every other
  compiled error. Under `ON ERROR`, `ERR` and `REPORT$` match the reference
  exactly.

## Inventory (`--primary-only`, wasm32-wasi/binary64)

`node scripts/inventory-ide.mjs --upstream .build/BBCSDL --primary-only`,
before = `58edac5`, after = this branch (`inventory/before.txt`,
`inventory/after.txt`). The native route is unchanged.

| Program | before | after | `target-precision` removed | newly visible |
| --- | ---: | ---: | ---: | --- |
| SDLIDE | 829 | 764 | 66 | 1 `undefined FN_sortinit` |
| TouchIDE | 378 | 328 | 51 | 1 `undefined FN_sortinit` |
| fnusing | 12 | 8 | 4 | |
| stringlib | 15 (fatal) | 11 | 4 | fatal `%%` refusal gone |
| sortlib | 25 | 17 | 8 | |
| dlglib | 401 (fatal) | 434 | 41 | fatal gone; 74 `undefined PROC_setptr` |
| script | 79 | 68 | 11 | |
| utf8lib | 11 | 7 | 4 | |

All 117 IDE and 72 library `target-precision` diagnostics are gone. The
newly visible diagnostics were hidden behind a `%%` refusal on the same
statement or behind the library's fatal refusal. They are cross-library
linkage, and the native route reports the same ones.

## Audit

`node scripts/audit-ide.mjs` (`audit-ide.json`): 74/74 attempts refused on
both base and branch, with identical first refusals. The IDEs stop at `PAGE`,
`SYS` or `@lib$` before any `%%`.

## Suites

- `test:compiler`: 3109 pass, 13 fail, 31 skipped (run before the rebase,
  concurrently with the WASM suite). One failure was caused by this change:
  the file-error allocation balance now counts the global `s$` that a `LOCAL`
  restores as `""` (constant `[2,2]`, no accumulation), and its expectation
  was updated. Of the rest, 2 fail identically on the base (RP2040 needs an
  `arm-none-eabi` newlib/picolibc, and the direct cross API test). The others
  were gcc/debug-session timeouts under load and pass when rerun alone.
- `test:compiler:wasm-parity` (EMCC 3.1.64): 1749/1754. The 5 failures were
  WASM reference-session timeouts (`status: timeout`) under load and pass
  when rerun alone on the rebased head.
- On the rebased head: the wide-integer suites, every updated test file,
  file I/O, array lookup, consuming value and OS command (760/760), the 5
  rerun WASM tests and the debug suites all pass.

## Open

- Binary64 board/SDK routes (Pico, Uno, other AVR/ARM boards) still refuse
  `%%`. Qualifying them needs their toolchains and simulators, including the
  AVR binary64 decimal formatter on int64 values.
- `PRINT#`/`INPUT#` record encoding of `%%` on native binary64 was not
  compared, because the WASM reference has no filesystem.
