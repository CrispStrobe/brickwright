# IDE library linkage (W2, roadmap P20-C4) — 2026-12-04

SDLIDE.bbc and touchide.bbc load six libraries from the pinned BBCSDL `lib/`
folder (commit 6c302988ee2a08c5f9a65fa3eb8e76bcacc6079f): dlglib, fnusing,
script, sortlib, stringlib and utf8lib. Before this branch every call into
them was refused as an undefined PROC/FN. The compiler now links INSTALLed
libraries statically, following the reference's INSTALL contract.

Branch `work/ide-libs-20261204`, rebased onto `work/ide-escape-20261204` at
d17ea00 (control, memory, oscmd, events, W8 `%%` on binary64 and W1b structs
merged).

## Reference behaviour (BBCSDL bbexec.c `TINSTALL`, `procfn`, `defscan`; bbmain.c `setup`, `report`)

- INSTALL places each library at the top of memory (`libase`, just below
  HIMEM). Each library's header records the path string it was loaded with.
- If the exact same string was already INSTALLed, INSTALL does nothing. A
  different spelling of the same file loads a second copy.
- After loading, INSTALL rescans the library chain and then the program for
  DEFs (`defscan(libase)`, then `defscan(vpage)`). Each scan overwrites
  earlier entries. As a result:
  - the program's DEF wins;
  - otherwise the most recently installed library wins;
  - within one file, the last DEF of a name wins.
- Until a routine has been found, calling it raises error 29, "No such
  FN/PROC". The error is raised before the arguments are evaluated.
- A missing file raises error 214, and a file that is not a valid library
  raises error 52.
- Setting HIMEM above `libase` sets `libase = 0` and clears the PROC/FN
  caches, which discards every library.
- Records in a library have line number 0. An error raised in library code
  therefore has ERL 0, and the uncaught message has no " at line". REPORT$
  and REPORT append " in module " followed by the INSTALL string (`report()`).
- `setup()` file-name rule: if the name has no '.', ".bbc" is appended. A
  single trailing '.' is removed.
- `@` is a name character (`range1`), so `FN_listbox@dlg` is a single
  routine name. The "private" names are ordinary names that are unlikely to
  collide.

## The compiled contract

**Compile time.**

- `compileSource(source, {libraries})` takes a table keyed by INSTALL path:
  `'@lib$/<file>'` for `INSTALL @lib$ + "lit"`, or `'<file>'` for
  `INSTALL "lit"`. Each entry has the shape `{filename, source, sha256}`.
- `src/library-lock.mjs` builds that table from `ide/libraries.lock.json`.
  The lock gives each file's path, size and SHA-256 at the commit
  `ide/upstream.lock.json` names. The table is read from the BBCSDL Git
  checkout (`git show <commit>:lib/x.bbc`) or from a lib folder
  (`--library-dir`), and every byte is checked against the lock.
- `scripts/audit-ide.mjs`, `scripts/inventory-ide.mjs` and the CLI use this
  table.
- **Reachable definitions only.** The compiler links only the DEFs the
  program can reach by name, closed over library-to-library calls and over a
  PROC body that runs into the next DEF. Top-level library records never run
  in the reference and are not compiled. The metadata lists, for each library,
  its install keys, filename, sha256 and linked definitions.
- **Precedence** is resolved statically, the same way as in the reference:
  - the program's DEF shadows a library DEF;
  - the last DEF in a file wins;
  - two different libraries defining the same reachable name is refused
    (`library-collision`). None of the six pinned libraries collide with each
    other or with the IDEs.

**Run time.**

- An INSTALL statement never reads a file, so errors 214 and 52 cannot occur
  in a compiled program.
- `cb_library_install(unit, path)` records the path string. Repeating the
  exact same string does nothing, and a later different string becomes the
  module name. It is also the point where the unit becomes callable.
- Calling a routine in a unit that has not been installed raises trappable
  error 29 before the arguments are evaluated. Uncaught, it prints
  `error 29: No such FN/PROC` and exits 1.
- INSTALL on a path that is never executed links the code but never enables
  it.
- The library base is HIMEM at the first INSTALL. Raising HIMEM above it
  discards every library (memory profile 1).
- Errors in library code have ERL 0. REPORT$ and REPORT carry
  " in module <INSTALL string>". `cb_line` is 0 in library code.
  Compile-time diagnostics name the library file and its physical line.

**Refusals, each with an exact diagnostic.**

| Code | What is refused |
|---|---|
| `unsupported-install` | A computed path: "INSTALL with a computed path loads whatever that path names at run time; compiled programs link only libraries named by a string literal or @lib$ + a string literal". |
| `unsupported-install` | A path outside `[A-Za-z0-9_][A-Za-z0-9_.-]*`, or one containing `..`. |
| `unsupported-install` | A library missing from the locked set ("… is not in the locked library set supplied to the compiler"). |
| `unsupported-install` | INSTALL inside a library. |
| `unsupported-install` | A library with line numbers. |
| `unsupported-install` | INSTALL when no `libraries` table was supplied. Linkage is opt-in. |
| `unsupported-library-form` | GOTO/GOSUB/ON-jump/READ/RESTORE/DATA inside linked code, because the reference's line-0 records make line targets meaningless. |
| (separate refusal) | `debug` together with libraries. |

## EVAL (8 uses): kept refused

None of the eight uses evaluates a constant expression. Each one needs
run-time parsing or a run-time name lookup:

- SDLIDE 137, SDLIDE 4839 and touchide 2307 unquote data strings
  (`EVAL(a$)` on text read from a file or a menu).
- SDLIDE 3173 and touchide 337 look up a variable by a name built at run
  time.
- SDLIDE 4201 and touchide 1920/1922 tokenise a line and read the result
  back through the interpreter's accumulator.

A faithful EVAL needs an original expression evaluator with symbol-table
access. That is a separate P20-C4 service and was not implemented here.
The narrowest possible contract would cover the two unquoting uses
(137 `Cmd$ = EVAL(Cmd$)` and 4839 `d$ = EVAL(d$)`, both guarded by a leading
`"`). It would accept exactly one BASIC string literal. Any other text,
such as `"a"+"b"` from a command line, would still need the full
evaluator. A partial EVAL would therefore change behaviour on inputs the
reference accepts, so it is not admitted.
SDLIDE's native route now stops at 137:27 (EVAL), past all six INSTALLs.

## Verification

- `tests/compiler-library-linkage-core.test.mjs` (in `test:compiler`), with
  synthetic libraries, covers:
  - file-name rule, reachability closure and precedence;
  - calls from library code into the program, and `@` names;
  - error 29 before INSTALL, repeated INSTALL, ERL 0 and the module name;
  - the HIMEM drop;
  - exact refusals, collisions, and diagnostic file and line;
  - that the lock matches the checkout.
- `tests/compiler-library-linkage.test.mjs` (in
  `test:compiler:parity:guest`) compares byte for byte against the native
  BBCSDL console reference (`.build/crispbasic-native`, whose @lib$ is
  `.build/lib`, byte-identical to the lock). It covers:
  - stringlib, utf8lib and fnusing routines;
  - INSTALL-once, error 29, ERL 0 and the module name in REPORT$;
  - a second INSTALL spelling;
  - program-DEF precedence, also for calls made from library code;
  - the HIMEM drop;
  - uncaught errors.

  Boundary refusals are checked at their exact library line: FN_title
  (reentrant slice, stringlib:23), FN_split (`!^a$()`, stringlib:104) and
  FN_sortinit (`@fn%` and the assembler, sortlib:3).
- `tests/compiler-library-linkage-wasm.test.mjs` (in
  `test:compiler:wasm-parity`) compares binary64 output against
  `createWasmSession`. The WASM reference has no filesystem: INSTALL fails
  there with error 255 and `@lib$` is refused. So the reference side runs a
  textual link: the program without its INSTALL record, then `END`, then the
  library text.
  With W8, `%%` variables are admitted on binary64, so stringlib FN_tobase
  (64-bit `n%%`) moved from the refusal list into this byte-for-byte case.
- Suite results on d17ea00 plus this branch:
  - `npm run test:compiler`: 3176 passed, 2 failed, 0 cancelled. Both
    failures are RP2040 cross builds that stop with "rp2040-sram requires
    target libc and binary64 libm". This machine has no picolibc/newlib for
    arm-none-eabi-gcc, and neither test touches linkage.
  - The native and binary64 library parity files: 15 of 15 passed.
- `node scripts/audit-ide.mjs` → `ide-audit.json`: 74/74 routes are still
  refused. SDLIDE native stops at 137:27 (EVAL) and TouchIDE native at 13:22
  (SYS structure argument).

## Inventory before and after (`--primary-only`)

`inventory-before/` is escape head d17ea00, which includes W1b's VDU structs,
struct views and PTR/RETURN of structures, without linkage. `inventory/` is
this branch on top of it. The "own" column counts the IDE's own
diagnostics. Linked diagnostics are diagnostics inside library code the IDE
reaches, attributed to that library.

| Program | native-bbcsdl before | after: own + linked | wasm32-wasi/binary64 before | after: own + linked |
|---|---:|---:|---:|---:|
| SDLIDE | 320 | 31 + 116 (dlglib 74, script 29, sortlib 13) | 764 | 477 + 344 (dlglib 248, script 62, sortlib 22, stringlib 8, utf8lib 4) |
| TouchIDE | 39 | 20 + 13 (sortlib) | 328 | 309 + 26 (sortlib 22, stringlib 4) |

On binary64 the after totals are higher, but these are not new failures:
library bodies were invisible before linkage and are now compiled and counted.

Library calls refused as undefined (both routes):

| Library | SDLIDE before | SDLIDE after | TouchIDE before | TouchIDE after |
|---|---:|---:|---:|---:|
| dlglib | 265 | 0 | — | — |
| stringlib | 25 | 0 | 16 | 0 |
| utf8lib | 5 | 0 | — | — |
| script | 4 | 0 | — | — |
| sortlib (`FN_sortinit`) | 1 | 0 | 1 | 0 |
| INSTALL statements | 6 | 0 | 2 | 0 |

`FN_sortinit` links, but its body is refused at sortlib:3 (`@fn%`, the inline
assembler, DATA); these refusals are counted in the 13 linked sortlib
diagnostics. On the earlier bases, `PROC_setptr`
(`DEF PROC_setptr(RETURN d{},p%%) : PTR(d{}) = p%%`, dlglib:1571) was refused
and its 104 calls in dlglib (7 in SDLIDE) were counted as secondary. With
W1b it compiles.

The IDE audit (`ide-audit.json`) refuses 74 of 74 routes, so no route yet
compiles a whole IDE. The first refusal on each native route:

- SDLIDE at 137:27 (EVAL).
- TouchIDE at 37:24 (assignment to `@ox%`). This is past the INSTALL at 34,
  which had been its first refusal without linkage.

Each library compiled standalone (native-bbcsdl / binary64; the counts
include their own top-level code):

| Library | Before | After |
|---|---|---|
| fnusing | 0 / 8 | 0 / 8 |
| utf8lib | 0 / 7 | 0 / 7 |
| stringlib | 3 / 11 | 3 / 11 |
| sortlib | 8 / 17 | 8 / 17 |
| script | 35 / 68 | 29 / 62 (`@` names: 2 → 0) |
| dlglib | 128 / 328 | 93 / 293 (`@` names: 23 → 0) |

The stringlib, utf8lib and fnusing code the IDEs reach compiles with zero
refusals on the native route.

## Still open

- **Indirect calls and routine addresses.** This is now the largest
  remaining linked blocker: 42 of the 74 linked dlglib diagnostics for
  SDLIDE, plus the 9 callback values SDLIDE passes itself. The uses are:
  - dlglib stores `^FN_textbox@dlg()` and similar (18 sites) in the
    `handler%%` structure members, then compares them (`lb.handler%% <>
    ^FN_listbox@dlg()`) and calls them through `FN(ctl.handler%%)(x, y,
    p%%, msg, a, b)`. One call passes a structure argument (`lb{}`, 1257).
  - `PROC(^h%%)` calls the routine whose pointer is held in a variable
    (`FN_getproc(R%)`).
  - `FN(^dlg.backcall%%)` calls a user callback.

  A faithful design needs three parts:
  - `^FNx()` must yield a stable profile-1 address of a slot that holds a
    distinct routine token. Equality and storage in a `%%` member then
    behave as in the reference.
  - `FN(p)` and `PROC(p)` must read the token at `p` and dispatch through a
    table of every routine whose address is taken, checking parameter count
    and kinds the way the reference's `procfn` does for each argument.
  - `^h%%` must give the address of a raw-backed variable.

  Each part needs parity anchors against the native reference. This is not
  implemented in W2. TouchIDE 919 `$(PTR(PROCinit)+1)` reads PROCinit's
  tokenised program bytes. A compiled program has no tokenised source, so
  that use stays refused.
- **Callbacks passed to RETURN parameters.** `FNfrcb()` is passed at SDLIDE
  1852, 1952, 2015, 2259, 2320, 2548, 3065 and 4932, nine in all.
- **A whole array passed to a RETURN integer** (`PROC_setlistboxarray`): 5
  uses.
- **dlglib.** 74 diagnostics remain in the code SDLIDE links (natively):
  42 indirect calls, raw memory and RETURN arguments.
- **script.** 29 SYS calls remain.
- **sortlib.** `@fn%`, the inline assembler and the DATA tables are refused.
- **stringlib.** FN_title (reentrant slice) and FN_split (`!^a$()`).
- **EVAL** (8 uses; see above).
- **REPORT path spelling.** The statement `REPORT` prints the module path
  exactly as written in the INSTALL string. A literal `@lib$+"x"` prints the
  reference's `@lib$` directory, which depends on the host. Programs that
  print it are not byte-portable between hosts; the parity tests compare only
  the suffix.
