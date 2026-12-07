# Integration of the IDE work items (2026-12-04)

Branch `work/ide-integrate-20261204`, based on `work/ide-escape-20261204` at
3e9f4cd (SYS, graphics ABI revision 5 operation 22, already merged). Four
branches were merged with `git merge --no-ff`, one at a time, with focused
tests after each:

| Merge | Branch | Work items | Record |
|---|---|---|---|
| 1e7e6b3 | `work/ide-control-20261204` | W7/W9 control and record forms | [ide-control](../ide-control-20261204/README.md) |
| 8c9452e | `work/ide-memory-20261204` | W3 raw memory, hosted memory profile 1 | [ide-memory](../ide-memory-20261204/README.md) |
| 8276408 | `work/ide-oscmd-20261204` | W1a host values, W5 OS commands (ops 40–42) | [ide-oscmd](../ide-oscmd-20261204/README.md) |
| 396f64c | `work/ide-events-20261204` | W6 event handlers, RESTORE LOCAL (ops 23–24) | [ide-events](../ide-events-20261204/README.md) |

## Revision 5 after the merge

| Op | Owner | Arguments → results | Native pipe | Native dispatcher | Web pack |
|---|---|---|---|---|---|
| 22 | SYS | bytes (≤ 65,536) → 2 | bytes | `PROCsysread`/`PROCsys` | refused at submission; `supportsOperation(22)` false |
| 23 | events | 2 → 0 | ints | `PROCtrap` | trap slot store |
| 24 | events | 0 → 4 | ints | 32-slot ring | `getevt()` steps |
| 40 | OS | bytes (≤ 65,536) → 1 | bytes | `PROCoscli` | `oscli()` under setjmp |
| 41 | OS | 2 → 3 | ints | `PROChosttext` | host strings |
| 42 | OS | bytes (≤ 4,096) → 1 | bytes | `FNenter` | `chdir` |

`graphicsOperationRevision` returns 5 for 22–24 and 40–42; 25–39 and 43+
are unknown operations. One ABI is shared by every host: at most four
results; the SDL mailbox status is word 20 (`crisp_request_buffer[21]`), and
the worker reply channel holds 5 ints. That covers `sdl/web-host.c`,
`src/sdl-stream.mjs`, `src/compiled-wasm-session.mjs`,
`src/compiled-wasm-worker.mjs`, the native pipe in
`src/compiler/platform.mjs` (byte payloads for 16, 20, 22, 40 and 42;
`rbuf[16]`), `src/compiled-native-graphics-host.mjs` (table-driven through
`graphicsOperation`) and the BASIC dispatcher in
`src/native-sdl-graphics.mjs` (`r%(3)`, `getcsr` skipped for 22–24, a
pending Escape not reported on 23). The web build receipt advertises
`{revision: 5, operations: 24, hostOSOperations: [40, 41, 42], maxResults: 4}`.

## Conflicts and resolutions

- **package.json** (all four merges): token-level three-way union of each
  script; every branch's new test file is listed exactly once.
  `tests/native-sdl-events.test.mjs` was in no script on its branch and was
  added to `test:compiler:sdl-native`.
- **Control × memory** (`src/compiler/index.mjs`): constructor fields, the
  FN-call node (control's `paren` flag plus memory's infix indirection after
  a variable), expression cases, `#define`s (`CB_HAS_RAW_MEMORY` beside
  `CB_HAS_SYS`) and metadata were combined. `mayTouchMemory` now also returns
  true for `raw-store` (indirection, `$`/`$$` and `op=` stores), `raw-local`
  (LOCAL of an indirection, restored by byte copy) and `raw-dim` (DIM blocks,
  including DIM LOCAL). A new raw-memory test covers nine memory-writing RHS
  bodies against three slice targets, and checks that a raw read stays
  admitted.
- **SYS × OS commands**: imports, parser options (`sysRefusal` and
  `nativeHost`), `@`-variable dispatch (renderer handles first, then host
  values, `@fn%`), the `@hwo% =` and `OSCLI` statements, the
  `parseCompilerSource`/`compileSource` plumbing, the prelude and `#define`s,
  op 22 + 40/42 byte payloads in the native pipe, the op table
  (`SYS: 22` beside `OS_COMMAND/HOST_TEXT/HOST_DIRECTORY`, revision `> 21`),
  the dispatcher's DIM line and request reader, and the ABI table.
  The inventory-core probe now uses `@hwnd%` (oscmd), `EVAL` (memory) and
  `*RUN` (oscmd), all still refused.
- **SYS/OS × events**: the op table holds 22 (`[null, 2]`), 23 and 24 in
  `counts` and 40–42 in `hostOSCounts`; `GRAPHICS_EVENT_KINDS` kept. The
  web host keeps oscmd's op-41 fast path and 40/42 cases beside events'
  23/24 cases; submission accepts 1–24 except 22, plus 40–42. The browser
  suite expects both `operations: 24` and `hostOSOperations` and runs both
  fixture sets. In the compiler: event values before renderer handles and
  host values, `RESTORE LOCAL` plus control's `RESTORE +n` (events had
  refused `+n`), control's `IF a IF b THEN` chain label with events' inline
  block flag, and `CB_HAS_EVENTS` with the others.
- **Events × the rest (semantic)**: handlers now also admit the
  straight-line `sys-call`, `sys-variable-set`, `os-command`, `oscli` and
  `raw-store` statements. A string slice whose RHS calls a user routine is
  checked against every handler body as well, because the routine's
  statement boundaries can run them.
- **Tests adjusted**: the C request scans in `compiler-os-dispatch-core`
  now start at `cb_program` (the shared runtime contains the op-24 poll);
  `compiler-os-command-core` asserts revision 5 for 22–24 and 40–42 and
  refuses 25, 39 and 43; its `!x=1` case is a memory-profile refusal at
  1:16 since W3; `scripts/audit-corpus.mjs` reviews the
  `interactive-os-commands.bas` fixture (native refuses at 24 `*MKDIR`
  without file I/O, boards at 2 for the graphics host). The last two
  follow from a single branch's change (memory and oscmd respectively),
  not from the combination.
- **docs/compiled-graphics-abi.md**: one operation table (1–24, 40–42), one
  revision paragraph, the pipe header updated for byte payloads and four
  results, the SYS section's web-pack sentence corrected, and the event,
  SYS and OS sections kept in that order.

## Verification (macOS arm64, load average 150–370 throughout)

| Suite | Result |
|---|---|
| `npm test` | 456 pass, 6 skipped, 0 fail (the first run failed 1: the corpus audit on `interactive-os-commands.bas`, fixed in 37b0113) |
| `npm run test:compiler` | 3,096 pass, 31 skipped, 2 fail: both RP2040 builds (`toolchain-incompatible`, no `arm-none-eabi` libc/libm). The debug-CLI timing and `ld --wrap` "string CASE returns" tests did not fail in this run. |
| Native SDL (`test:compiler:sdl-native` files, which include `native-sdl-escape-key`, `native-sdl-sys` and `native-sdl-events`) | 26/26 with `--test-concurrency=1`. The parallel `npm run test:compiler:sdl-native` at load ~330 failed 3 of 26: two `native-sdl-graphics` temp-directory checks that see another file's renderer directory, and a 30 s timeout. The ON TIME count case also failed under that load, and failed the same way on the unmerged events branch. |
| Parity (new fixtures): `compiler-control-forms` (native), `-wasm`, `compiler-os-command-native`, `compiler-record-join` and `-wasm` | 168/168 |
| Browser, Chromium (`scripts/test-sdl-interaction-browser.mjs` after `build:sdl:web`) | 26/26, both targets, including escape-trapped, system-flags, function-key, os-commands and the event fixtures ([receipt](browser/sdl-interaction-chromium.json)) |
| `scripts/audit-ide.mjs` | [ide-audit.json](ide-audit.json): 74 attempts, 0 C emitted. New first refusals: SDLIDE native/native-bbcsdl **137:27 `EVAL`** (was 52:17 `@lib$`); TouchIDE native/native-bbcsdl **13:22 `SYS "SDL_PushEvent", ev{}`** (was 10:18 `@platform%`). The other 36 routes are unchanged: SDLIDE 17:1 PAGE/HIMEM, TouchIDE 9:4 SYS. |
| `scripts/inventory-ide.mjs` (full, 37 routes) | [refreshed receipt](../ide-inventory-20261204/README.md#refresh-on-the-integrated-head-2026-12-04): native-bbcsdl SDLIDE 834 → 466, TouchIDE 406 → 118, dlglib 471 → 359 |

## Not done

- **SYS pointer arguments** (`ev{}`, `pal{}`, `rc{}`). TouchIDE now stops
  first at 13:22 on exactly this. It does not fit cleanly: structures are not
  raw-backed under W3 (`^s{}` and `PTR(s{})` are refused), so there are no
  structure bytes to copy, and copy-back needs a result channel wider than
  op 22's two words. It needs a structure image contract and a SYS
  sub-operation that streams bytes back, like op 41.
