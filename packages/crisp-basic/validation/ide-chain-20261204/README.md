# P20-C5: CHAIN, `*RUN`, `SYS "system"` and `@dir$` through the native renderer

Route: `native` target, `native-bbcsdl` numbers (hosted memory profile 1),
native graphics pipe, file I/O enabled. Reference: BBCSDL 6c302988.

These IDE statements were refused and now compile, unchanged:

| Source | Statement | Contract |
| --- | --- | --- |
| SDLIDE 1567, 3450, 3456 | `OSCLI "RUN ..."` (`*RUN`) | runs the reference `oscli()` in the renderer (op 40), in the program's directory |
| SDLIDE 3470, 3472 | `SYS "system", ...` | `system()` in the renderer, in the program's directory |
| TouchIDE 355 | `$PTR(@dir$) = dir$ : !(^@dir$+4) = LEN(dir$)` | the reference's host-string slots below PAGE |
| TouchIDE 358, 928 | `CHAIN ...` | the renderer, which is BBCSDL, runs the chained program (op 80) |

`RUN` with an argument does not occur in either IDE or in any locked library;
only `CHAIN` does (TouchIDE). `RUN name$` is the same statement as `CHAIN`
in `bbexec.c` and shares its contract. Bare `RUN` (restart with variables
cleared) stays refused at compile time.

The byte layouts are in [the graphics ABI](../../docs/compiled-graphics-abi.md)
("CHAIN through the native SDL renderer", the `run` family row, the `SYS`
`system` entry).

## Contracts

**CHAIN / RUN name$ (graphics ABI revision 5, operation 80).** A compiled
program contains no BASIC interpreter. On this route, though, the renderer is
the pinned BBCSDL, so CHAIN hands the run to it. The compiled program sends:

- HIMEM (if it was changed);
- `@%` and `A%`–`Z%`, read from the static block when raw memory is
  active, so TouchIDE's `FOR p%% = ^A% TO ^Z%` clearing counts;
- `ERR` and `REPORT$`;
- the host-string slots;
- the name.

The renderer then does what `bbexec.c` does:

- it enters the program's directory and runs `osload` through `CHAIN`
  itself;
- errors before the hand-over (214, 204, 253, 189) are returned and are
  trappable BASIC errors in the compiled program;
- it applies HIMEM and the slots, writes the statics, restores
  `ERR`/`REPORT$`, and chains.

The compiled program then exits 0. The run's exit status is the chained
program's, reported as `chained: {exitCode, signal}`.

As in the reference, CHAIN keeps:

- `@%` and `A%`–`Z%`;
- HIMEM;
- `ERR` and `REPORT$`;
- the host strings;
- VDU state (the window, cursor, colours and graphics state live in the
  renderer).

`ON` traps are not kept, also as in the reference.

**`*RUN` (and the RUN fallback for unmatched names).** This needs the native
target with file I/O.

- Console programs use a port of `bbccos.c`: the text up to NUL or CR, a
  final `;` becomes `&`, stdout is flushed, then `system()` runs in the
  program's directory and stream. A nonzero status raises 254, Bad command.
- Graphics programs use op 40, so the reference `oscli()` runs in the
  renderer after the op-42 directory hand-over.
- WASM and Windows refuse it at compile time.
- `*BYE` and `*QUIT` stay refused.

**`SYS "system"`.** This is a table entry of kind `shell`. The renderer
enters the program's directory (op 42), calls `system()` under a local
handler, and returns to its mailbox directory. The result is the C status
word, so `exit 3` gives 768.

**`PTR(@dir$)` / `^@dir$` (and `@lib$`, `@usr$`, `@tmp$`, `@cmd$`).** These
are hosted memory profile 1 only. The layout is the reference's:

- a 256-byte slot per string at PAGE−&500, −&400, −&300, −&200 and −&100;
- `{offset, length}` descriptors;
- slots filled from the host values on first use;
- reads of the host strings come from the slots from then on.

The pinned console reference prints `PTR(@dir$)-PAGE = -1280`.

## Refused at run time (precise, not trappable)

These refusals print `BASIC line N: CHAIN ...` on stderr and exit with
status 1. Each is a state the renderer cannot reproduce faithfully:

- **A file is open.** The channels belong to the compiled program, not to
  the renderer. TouchIDE runs `CLOSE #0` before CHAIN.
- **Libraries are still INSTALLed.** HIMEM was not raised above `libase`, so
  the reference would keep them for the chained program, but here they exist
  only as compiled code. TouchIDE's `HIMEM = HIMEM + 4` discards them first,
  and so does the compiled program (`cb_library_himem`).
- **`REPORT$` is longer than 255 bytes.**
- **A host-string descriptor points outside its slot.**
- **A host `@dir$` or `@cmd$` is longer than 255 bytes.**
- **The name does not fit in the 65,536-byte request.**

Writing past the end of the `@cmd$` slot is the existing raw-memory refusal
("crosses the end of its memory region").

## Declared differences and trade-offs

- **`@cmd$`** is the renderer's argv: the reference launcher passes the
  program path, while a compiled program passes none. This is the same
  difference as for op 41.
- **`ERL` in the chained program** is 0. The reference keeps the address of
  the last error and looks it up in the *new* program's text. In a measured
  run, an error at line 4 of the parent showed `ERL` 20 in the child, which
  is a line of the child unrelated to the error. A compiled program has no
  tokenised text, so it has no such address.
- **`REPORT$`** is restored by an `ERROR` in the renderer, so it is the
  renderer's copy in its error buffer. The text is identical.
- **Output from `system()` and `*RUN` in a graphics program** goes to the
  renderer's streams. Node keeps it as diagnostics, capped at 64 KB. It is
  not the compiled program's stdout. Console programs share the stdout
  stream, as in the reference.
- **Environment:** `system()` and the chained program run with the renderer's
  environment (for example `TMPDIR`), not the compiled program's.
- **File-check race:** the renderer checks the file before answering. If the
  file is removed or emptied between the check and the load, the error can
  no longer be returned to the compiled program, which has already exited.
  The renderer then ends with `QUIT 70`.

## Evidence

- **Console `*RUN`.** Compared byte for byte with the pinned native console
  interpreter in `tests/compiler-os-command-native.test.mjs`. Cases:
  - shared stream and directory;
  - `*CD` then `*RUN pwd`;
  - `RUN false` gives 254;
  - the RUN fallback for an unmatched name;
  - a final `;` runs the command in the background.

  Result: 28/28 pass.
- **The real renderer.** `tests/compiled-native-sdl-chain.test.mjs` runs one
  program under the pinned BBCSDL, and again compiled through the native SDL
  renderer:
  - CHAIN errors 214, 214, 204, 214 and 189;
  - `RUN false`, which gives 254;
  - `*RUN` and two `SYS "system"` calls;
  - `*CD`;
  - the `$PTR(@dir$)`/`^@dir$` write;
  - HIMEM, `@%`, `A%`, `Z%` and a trapped error;
  - a final CHAIN to a tokenised child that writes what it sees and runs
    `QUIT 3`.

  Both runs exit 3, and both file trees are identical:
  `sub/out.txt = 5 -7 20209 2000000 [/some/where/] [] 206 Bad directory 4`
  (`@cmd$` is normalised). It also passes with the compiled program built
  with `-fsanitize=address,undefined`.
- **Fake renderer.** `tests/compiler-chain-core.test.mjs` has an independent
  decoder for op 80. It covers:
  - the payload fields;
  - the directory hand-over coming immediately before op 80;
  - nothing being sent after an accepted CHAIN;
  - trappable renderer errors;
  - every run-time refusal, including libraries kept versus discarded by
    `HIMEM = HIMEM + 4`;
  - route refusals.

  It is part of `test:compiler`, and it also passes with
  `CRISP_BASIC_SANITIZE=1` (ASan and UBSan).
- **ASan/UBSan console run.** A separate console `*RUN` program built with
  `-fsanitize=address,undefined -fno-sanitize-recover=all` ran clean.
- **Other updated tests:** `compiler-sys-core`, `compiler-os-dispatch-core`
  and `compiler-os-command-native` (`*RUN`/`*ES OFF` now run), and
  `compiler.test.mjs` (CHAIN on the default route is still a refusal at the
  source line).
- At this native checkpoint, other routes refused CHAIN with
  `unsupported-chain`. Browser support is recorded below.

## Counts (`node scripts/inventory-ide.mjs --primary-only`)

[Before](tables-before.md) is at 4363bdc, the rebased base;
[after](tables.md) is this branch.

| Program | native-bbcsdl before | after | wasm32-wasi before | after |
| --- | ---: | ---: | ---: | ---: |
| SDLIDE | 6 | 1 | 801 | 801 |
| TouchIDE | 4 | 0 | 327 | 327 |
| libraries | stringlib 1 | stringlib 1 | unchanged | unchanged |

The SDLIDE native refusals removed are three `*RUN` and two `SYS "system"`.
The TouchIDE ones removed are two `@dir$` descriptor writes and two `CHAIN`.
On wasm32-wasi the count is unchanged, because CHAIN there is a statement
refusal (`unsupported-chain`) that replaces the former `forbidden-feature`
refusal one for one.

## First refusals (`node scripts/audit-ide.mjs`, [ide-audit.json](ide-audit.json))

| Program | native-bbcsdl before | after |
| --- | --- | --- |
| SDLIDE | 1567:1 `*RUN` (OS command outside the subset) | 4179:20 `*LOWERCASE ON`, refused by design (another item) |
| TouchIDE | 355:6 `PTR(@dir$)` | none: **C emitted** (4,086,846 bytes) |

The other 36 routes per IDE are unchanged: SDLIDE 17:1 (PAGE/HIMEM) and
TouchIDE 9:4 (SYS).

The emitted TouchIDE C (measured at 1d54715, 4,083,779 bytes) builds with
`cc -std=c99 -pedantic-errors`. A smoke launch through the native SDL
renderer ran its start-up: 154 requests, including SYS, events, OS commands
and renderer memory. TouchIDE's own `ON ERROR` handler then reported `*FONT`
error 246 "No such font", because the runtime pack does not ship the font
TouchIDE asks for. That is a BASIC error raised by the reference `oscli()`,
not a compiler refusal.

## Still open

- **SDLIDE native:** only `*LOWERCASE ON` at 4179:20 remains. It is refused
  because it changes numeric parsing and keyword case at run time, and
  another agent owns it.
- **TouchIDE native:** no compile-time refusals. Running the full IDE
  interactively, including its font resources, is outside this item.
- **`ERL` after CHAIN** is a declared difference (see above).

## Browser handoff reference

The December 13 headless Chromium 151 probe ran on macOS ARM64 using the
pinned SDL web interpreter. The parent caught error 214 from an absent
file, then successfully chained a tokenized `.bbc` in the virtual
filesystem using an extensionless path. The statement following `CHAIN`
did not execute. The child printed the following inherited values.

| State | Child value |
| --- | --- |
| `A%`, `Z%`, `@%` | `123`, `-7`, `2314` |
| `ERR` | `214` |
| `@dir$` | `/tmp/touchide-probe/` |
| `HIMEM - PAGE` | `33554432` |

## Browser handoff

The headless Chromium interaction test compares the pinned interpreter
with independent C compiled for `wasm32-wasi` and `wasm32-brickwright`.
The parent handles a missing file and retries with a relative,
extensionless path. The child inherits the static integers, error and
report, directory, command line and a changed HIMEM. It reads keyboard
input from the browser on the same SDL canvas. The test holds EOF to check that the
child starts after the compiled producer exits, then checks disposal
while a second child is blocked on input.

The unchanged-source audit with browser file I/O enabled advances
TouchIDE from `CHAIN` at 358:24 to `^file$(carety%)` at 492:7 on both
targets. SDLIDE reaches `SDL_SetWindowTitle` at 49:1. The two native C
outputs have the same hashes as before the browser handoff.
