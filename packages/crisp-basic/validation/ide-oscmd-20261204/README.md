# IDE OS commands and host values (W1a, W5), 2026-12-04

The reference is BBCSDL 6c302988. The branch is `work/ide-oscmd-20261204`,
based on `work/ide-escape-20261204`. The contracts are written out in
[docs/compiled-graphics-abi.md](../../docs/compiled-graphics-abi.md), in the
section "OS commands and host values".

## Graphics ABI

The new host operations are **40, 41 and 42**. They belong to **revision 5**,
which is shared: operation 22 is `SYS` and operations 23 and up are event
handlers, both owned by other work items. `graphicsOperationRevision(op)`
returns 5 for every op ≥ 40. The SDL web receipt advertises
`hostOSOperations: [40, 41, 42]`, and both the native dispatcher and the web
host report revision 5.

| Op | Purpose | Host |
| --- | --- | --- |
| 40 | runs the reference `oscli()` on the command bytes; returns the BASIC error code | web: `sdl/web-host.c` (setjmp around `oscli`); native: dispatcher `PROCoscli` |
| 41 | host text: 0 last error, 1–5 `@lib$ @dir$ @usr$ @tmp$ @cmd$`, 6 `@platform%`, 7 getcwd; 8-byte chunks | both |
| 42 | native only: `chdir` of the host before its next command, after the compiled program ran `*CD` | dispatcher |

## What compiles

- **W1a, host values.** `@lib$ @dir$ @usr$ @tmp$ @cmd$ @platform%` are read
  per target, as the ABI document's table sets out. Native console values
  follow `bbccon.c`'s bundled start-up. Graphics programs read the SDL host's
  values. `@dir$` and `@cmd$` stay local on native SDL, where `@cmd$` follows
  `bbcsdl.c`'s argv rule. `@fn%()` is refused, as are Windows native hosts,
  values longer than 255 bytes, and `-load`/`-help` (console) or a first
  argument without `-` (SDL) when `@cmd$` is read.
- **W5, star commands and OSCLI.**
  - Literal and computed commands go through one run-time dispatcher over the
    reference table: 51 names with the graphics host, or the console's 42
    names without it.
  - Settings: the defaults are no-ops; HEX 64, FLOAT 32/64/80 and LOWERCASE ON
    are refused; other values raise 254.
  - Host family (TEMPO, TIMER, FX, SPOOL, REFRESH, FONT, GSAVE, DISPLAY, OSK,
    VOICE, STEREO, …) uses op 40.
  - Filesystem family (CD, DEL/DELETE, MKDIR, RMDIR, RENAME, LOCK, UNLOCK and
    their aliases): a native port of `bbccli.c`, or op 40 in the WASM host.
  - RUN, CHAIN, BYE/QUIT and the remaining commands are refused, both at
    compile time and at run time, by resolved name.
- **GET$#ch BY/TO** follows the reference read loop. The default form now also
  stops at NUL, which fixes an existing divergence.

## Evidence

| Check | Result |
| --- | --- |
| `tests/compiler-os-dispatch-core.test.mjs` (`test:compiler`) | 10 pass. Covers families, a 906-prefix brute force of the decisiveness rule, op shapes, target routes, host values, and the C lookup against the model for both tables. |
| `tests/compiler-os-command-native.test.mjs` (`test:compiler:parity:guest`) | 25 pass. Compiled native programs against the native console interpreter in temporary directories: output and directory tree (names, bytes, permission bits) for MKDIR/CD/DEL/RENAME/RMDIR/LOCK/UNLOCK, errors 196/204/206/253/254/19, settings, computed commands, console abbreviations, and 12 `GET$#` BY/TO forms. Also run-time refusals and native host values. |
| [oracles/host-values-harness.mjs](oracles/host-values-harness.mjs) | 58/58 against verbatim `bbccon.c` start-up lines on macOS arm64 ([receipt](oracles/host-values-macos-arm64.json)). |
| `tests/compiled-native-sdl-oscmd.test.mjs` (`test:compiler:sdl-native`) | The compiled program through native BBCSDL, compared with BBCSDL running the same source: host errors 246/214/251/206/254, `@flags%` after TEMPO/REFRESH, `*SPOOL` into a `*CD` directory (op 42), and identical file trees. |
| `scripts/test-sdl-interaction-browser.mjs` (Chromium) | 24/24 ([receipt](browser/sdl-interaction-chromium.json)). The new `os-commands` fixture matches the full SDL source byte for byte on `wasm32-wasi` and `wasm32-brickwright`. |

## Inventory, `--primary-only` (refusal counts, base → this branch)

| Source | native/native-bbcsdl | wasm32-wasi/binary64 |
| --- | ---: | ---: |
| SDLIDE | 834 → 698 | 1046 → 927 |
| TouchIDE | 406 → 294 | 513 → 416 |
| dlglib | 471 → 445 | 437 → 412 |
| sortlib | 25 → 20 | 33 → 28 |
| script | 73 → 69 | 84 → 80 |

SDLIDE: star commands 32 → 4, OSCLI 62 → 0, system variable reads 155 → 113.
TouchIDE: star commands 28 → 0, OSCLI 43 → 0, system variable reads 91 → 59.

Some refusals appear only now, because the statements that used to stop
recovery earlier now compile:

- `FNgetcwd` (a refused `SYS`) at 3 call sites;
- `*lowercase` (LOWERCASE ON) at SDLIDE 4179, grouped as star command `*LOWERCASE`;
- `@fn%()` at sortlib 3 and 11, grouped as system variable read;
- one indirection each in dlglib and sortlib.

The four remaining SDLIDE star refusals are `OSCLI "RUN …"` (1567, 3450,
3456) and `*lowercase` (4179). The tables are in
[inventory/](inventory/): `tables-primary.md` for this branch and
`tables-primary-base.md` for fb763c3. The audit is in
[ide-audit.json](ide-audit.json).

## Remaining boundary

- RUN, CHAIN and the RUN fallback: process launch is the open part of P20-C5.
- `*LOWERCASE ON` is refused. It changes how program literals, VAL, INPUT and
  READ parse a lowercase `e` at run time, and also keyword case.
- `*HEX 64` and `*FLOAT 32/64/80` are refused.
- COPY, DIR, DUMP, EXEC, HELP, INPUT, LIST, LOAD, MDISPLAY, OUTPUT, SAVE,
  TYPE, BYE and QUIT are refused.
- Host-family commands on a console-only native program are refused: there is
  no graphics host.
- Literal commands are resolved at compile time with the BBCSDL table. Where
  the console table would pick a different command, the compiled program
  refuses it; it never runs a different command.
- `SetErrorBBC()` on filesystem failure (`@lasterror`-style state) is not
  reproduced.
- Host values on Windows are refused.
- File I/O on WASM targets, including `GET$#`, is still refused.
