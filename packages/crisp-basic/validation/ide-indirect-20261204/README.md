# Routine addresses and indirect PROC/FN calls (P20-C3) — 2026-12-04

Branch `work/ide-indirect-20261204`, on `work/ide-escape-20261204` at ae54452
(W2 linkage, W1b structs and array aliasing merged).

SDLIDE and the dlglib code it links take routine addresses (`^FN_textbox@dlg()`),
store them in `%%` structure members, compare them, call through them
(`FN(ctl.handler%%)(...)`, `PROC(^h%%)(...)`, `FN(^dlg.backcall%%)(...)`) and pass
callbacks (`FNdlgcb()`, `PROClistclick()`) to RETURN parameters. Before this
branch these were the largest refused group: 42 indirect calls and 10 `^FN`
addresses in linked dlglib code, plus the 9 callbacks SDLIDE passes itself.

## What an FN/PROC address is in the reference

Read from the pinned sources (BBCSDL 6c302988: bbmain.c `getdef`, `locate`,
`getvar`, `scanll`, `putdef`; bbexec.c `procfn`, `argue`, `unret`, `defscan`,
`TINSTALL`, `THIMEML`; bbeval.c `^`, `loadn`) and confirmed with the native
console reference:

- `^PROCname` / `^FNname(` is `getput()` on the name: the address of the
  routine's entry in the interpreter's PROC/FN list, the word holding its DEF
  pointer (a pointer into the program text, just after the name). The list
  is in the heap, so the address is a heap address (above 4 GB on macOS:
  storing it in a `%` variable is error 20, as for any heap address).
- The name is matched with its opening parenthesis: `^FNx()` names
  `DEF FNx(...)`, `^FNx` names `DEF FNx`. `^PROCa()` for a parameterless
  `DEF PROCa` is *not* found (error 29), contrary to a reading of `scanll`
  that ignores `range0`; probed.
- The list is filled only by the DEF scan, which runs at the first call of
  any PROC/FN (the lists start empty, so the first call always misses), at
  each INSTALL that loads a file, and in `procfn` when an indirect call
  finds a zero entry. Before any scan, `^PROCa` is error 29.
- `HIMEM` raised above the library base clears both lists. The next scan
  creates new entries at new heap addresses: `^PROCa` changes, while an old
  entry still holds a valid DEF pointer for program routines.
- `FNname()` or `PROCname()` given to a RETURN formal: `argue()` does
  `getput` on the actual, which yields the list entry with type 36|BIT6,
  turned into ATYPE (40 on 64-bit), so `loadn` reads the DEF pointer into the
  formal. On return `unret()` stores the formal back into the entry. The
  callee sees the DEF pointer; the caller's variables are unchanged.
- `PROC(p)` / `FN(p)`: `getdef()` evaluates the item `p`; below `&10000` it is
  error 8 "Address out of range". `procfn()` then reads the 32-bit word at
  `p`: zero runs the DEF scan and raises error 29 (before any argument is
  evaluated). Otherwise the pointer-sized word at `p` is the DEF pointer, and
  control goes to whatever it names. So `FN(^h%%)` with `h%%` holding a DEF
  pointer works, and so does `FN(slot)`.
- Argument binding (`argue()`) alternates formal and actual: each formal is
  created, then its actual evaluated (error 6 for a string/number mismatch).
  Arguments to a routine without parameters are error 16 before any
  evaluation. A count mismatch is error 31 after the common prefix was
  evaluated. A call without arguments to a routine with parameters executes
  its parameter list as a statement. A structure given to a numeric formal
  passes its data address (`lb{}` at dlglib 1257).
- A pointer that is not a DEF pointer executes arbitrary bytes (`PROC(-1)` is
  SIGSEGV in the reference). `FN(p)` reaching a PROC runs its body until
  ENDPROC fails (error 13); `PROC(p)` reaching an FN fails at `=` (error 7).
- Errors raised by the dispatch have the call site's ERL (0 in library code).

## The compiled contract

Hosted memory profile 1 only (native target, `native-bbcsdl` numbers). Every
other route refuses each form with `unsupported-memory-profile`; the WASM
reference itself raises error 255 for all three forms ("Address-of",
"Indirect FN/PROC", "Function pointer variables ... not available").

**Routine table.** Before generation the compiler collects every routine
named by `^PROCname`/`^FNname(` or passed as `FNname()`/`PROCname()`, program
and linked library routines alike, keyed exactly as `src/compiler/linkage.mjs`
and direct calls key them (name plus `(`; the program DEF wins, the last DEF
in a file wins). `#define CB_ROUTINE_COUNT`, the unit of each routine (-1 for
the program) and its key are emitted; programs without these forms carry no
routine runtime.

**Addresses (slots).** `^name` gives the address of the routine's slot in a
block of `CB_ROUTINE_COUNT` pointer-sized slots allocated in the profile-1
heap at the first `^` of a DEF-scan generation. Same routine and generation,
same address; different routines, different addresses; heap addresses, so
`%` storage is error 20 on 64-bit hosts as in the reference. Error 29 when no
DEF scan has run (`cb_routine_scanned`, set by every direct PROC/FN call
before its arguments, by INSTALL loads and by the zero-entry path) or when
the routine's library is not installed.

**DEF pointers (tokens).** `FNname()` given to a RETURN scalar formal loads a
token: an 8-byte heap block standing for the DEF pointer, one per program
routine and one per load of a library (a second INSTALL spelling loads a
second copy, which has its own DEF pointers). Its low 32 bits are never
zero. On return the formal is compared with the token; a changed value is a
run-time refusal (the reference would redirect every later call). A string
formal is error 6.

**Dispatch.** `PROC(p)[(args)]` and `FN(p)[(args)]` evaluate `p` with the
`itemi()` conversion and:

1. below `&10000`: error 8;
2. a slot: that routine (an old generation's slot still calls a program
   routine; a library routine's old slot is refused);
3. otherwise read the 32-bit word at `p` through raw memory: zero sets the
   DEF-scan flag and raises error 29; else the pointer-sized word must be a
   token of a live library load or of the program, or the run is refused.
   `PROC(^v%%)` and `FN(^s.m%%)` read the variable's or member's value
   directly (the bytes `procfn` reads are the variable's own), so a structure
   member needs no image.

Then a C `switch` over the table binds the arguments with the same code a
direct call uses (formal capture before actuals, error 6 per actual, RETURN
copyback, structure-to-number data addresses). Per routine: arguments to a
parameterless routine are error 16 before evaluation; a count mismatch
evaluates the common prefix (creating each formal) then raises error 31;
the matching count is a direct call.

**Run-time refusals** (`BASIC line N: unsupported-indirect-call: ...`, exit 1,
not trappable), where the reference reads its own memory or executes other
bytes:

| Form | Reference |
|---|---|
| `FN(p)` reaching a PROC, `PROC(p)` reaching an FN | runs the body until ENDPROC/`=` fails (13/7) |
| A call without arguments reaching a routine with parameters | runs the parameter list as a statement |
| A pointer that is neither a slot nor a token | executes the bytes it names (SIGSEGV for `PROC(-1)`) |
| A token or old slot of a library that HIMEM discarded | executes stale library memory |
| A RETURN formal that changes the entry it was given | redirects every later call |
| An indirect FN whose result is a string | `PRINT FN(p)` prints it; numeric use is error 6. Compiled indirect FN calls are numeric items |
| A count mismatch with a RETURN/array/structure formal in the evaluated prefix | (binding of such formals) |

Raw access to slot or token bytes is refused by the raw-memory resolver
(`unsupported-memory-access`): the reference would read its list entry or
program text. `]^PROCa` prints a DEF pointer there; compiled programs have no
program text.

**Compile-time refusals.** `^FNx` for `DEF FNx(...)` and `^FNx()` for
`DEF FNx` (`undefined-procedure`, consistent with direct calls of the wrong
parenthesis form, which the reference reports as error 29);
`^FNx(1)`; `PROC (p)` with a space; `PROC(p)()`; a routine reference given
to a value parameter; `PTR(PROCname)` (TouchIDE 919
`$(PTR(PROCinit)+1)` reads tokenised program bytes: no faithful contract,
compiled programs have no tokenised source).

**FN bodies that run into the next DEF FN.** dlglib's `FN_getproc` is
`DEF FN_getproc(D%) : LOCAL p%%` followed directly by
`DEF FN_setproc(RETURN p%%) : LOCAL D%` and shared records. The reference
skips the second DEF line and runs the shared records. The compiler handled
this only for PROC bodies; an FN body ended there and failed at run time
("function reached its end without a result"). An FN body with no top-level
`=` statement that is followed by `DEF FN...` now shares the following
routine's records exactly as PROC bodies do (a hidden routine both entries
call; the FN entry returns its result). `FN_getproc(R%)` is what feeds
`PROC(^h%%)` at dlglib 191/206/273.

## Verification

- `tests/compiler-indirect-call-cases.mjs` holds every case.
- `tests/compiler-indirect-call.test.mjs` (in `test:compiler:parity:guest`):
  14 programs and 3 library programs byte for byte against the native
  console reference (`.build/crispbasic-native` from
  crispbasic-macos-native), plus the common output prefix of each run-time
  refusal: 24 tests, all pass. Compiled with UBSan; also run with
  `CRISP_BASIC_TEST_ASAN=1` (ASan+UBSan): all pass.
- `tests/compiler-indirect-call-wasm.test.mjs` (in `test:compiler:wasm-parity`):
  the WASM reference raises error 255 for each form and both binary64 routes
  refuse them at compile time.
- `tests/compiler-indirect-call-core.test.mjs` (in `test:compiler`): 7
  compile-time refusals, 7 run-time refusals (exact stderr, UBSan build),
  route boundaries and the routine table.
- Suite results: see the end of this file.
- `node scripts/audit-ide.mjs` → `ide-audit.json`: 74/74 routes still
  refused. The first native refusals are unchanged: SDLIDE 137:27 (EVAL),
  TouchIDE 37:24 (`@ox%` assignment).

## Inventory before and after (`--primary-only`)

`inventory-before/` is ae54452; `inventory/` is this branch.

| Program / route | Before | After |
|---|---:|---:|
| SDLIDE native-bbcsdl | 134 (own 26, dlglib 66, script 29, sortlib 13) | 73 (own 17, dlglib 14, script 29, sortlib 13) |
| SDLIDE wasm32-wasi/binary64 | 821 | 821 (the indirect forms are now memory-profile refusals) |
| TouchIDE native-bbcsdl | 33 | 33 |
| TouchIDE wasm32-wasi/binary64 | 335 | 335 |
| dlglib standalone, native | 83 | 14 |

Removed on SDLIDE's native route: all 42 "indirect PROC/FN call through
pointer", all 10 `^PROC`/`^FN` addresses (dlglib), all 9 callbacks passed to
RETURN parameters. No new diagnostic appeared. All 42 dispatch sites bind
every candidate (12 routines in SDLIDE's table) without a run-time
binding refusal.

## Still open

- The 14 dlglib diagnostics left on SDLIDE's route: `@ox%`/`@oy%` (4),
  `RESTORE LOCAL` (1) and 9 RETURN arguments that are structure members
  (`tb.caret%` … in FN_textbox@dlg).
- `PTR(PROCname)` (TouchIDE 919, 2 diagnostics): refused, see above.
- Indirect FN calls are numeric items; a string FN reached through a pointer
  is refused at run time.
- `^s.member` as a general expression is still refused (only the
  `PROC(^s.m%%)`/`FN(^s.m%%)` dispatch form is compiled).
- Absolute slot and token addresses differ from the reference's (the heap
  layout is not reproduced; see ide-memory-20261204). Only equality,
  ordering against `&10000` and int32/int64 width are observable.

## Suite results (this branch on ae54452)

- `npm run test:compiler`: 3262 tests, 3227 passed, 3 failed, 0 cancelled
  (the rest skipped). Two failures are RP2040 cross builds that stop with
  "rp2040-sram requires target libc and binary64 libm" (no picolibc/newlib
  for arm-none-eabi-gcc on this machine; unrelated). The third was
  `compiler-raw-memory-core`'s expectation that `^PROCa` is refused; it now
  compiles, the expectation was removed and the file passes 42/42.
- Parity files touched by this branch, run directly:
  `compiler-library-linkage`, `compiler-definition`, their WASM
  counterparts and `compiler-indirect-call-wasm`: 34/34;
  `compiler-indirect-call` (native) and `compiler-indirect-call-core` under
  ASan+UBSan (`CRISP_BASIC_TEST_ASAN=1`): 40/40.
