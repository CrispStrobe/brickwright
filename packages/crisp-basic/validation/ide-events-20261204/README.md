# Compiled event handlers — 2026-12-04

Branch `work/ide-events-20261204`, rebased onto `origin/work/ide-escape-20261204`
(`fb763c3`, the inventory head). Reference: BBCSDL `6c302988`. This record
covers inventory items W6 (event handlers), W1d (`@msg%`, `@wparam%`,
`@lparam%`) and `RESTORE LOCAL`.

## Language contract

`ON CLOSE`, `ON TIME`, `ON MOVE`, `ON MOUSE` and `ON SYS` compile with an
inline handler, with `LOCAL` and with `OFF`, for graphics targets
(wasm32-wasi, wasm32-brickwright, and native C99 with opt-in graphics). Other
targets refuse with `unsupported-graphics-target`, as before.

- Registration stores the handler without running it and skips the rest of
  the record, as `bbexec.c` does. `OFF` clears the trap and continues the record.
- `LOCAL` saves the trap in the routine's scope, and `ENDPROC`, `=` or an
  error unwind restores it. Outside a PROC/FN it is a syntax error, as in the
  reference. If a loop or GOSUB frame is on top, error 12 is raised
  (`Not in a FN or PROC`), as the reference's `isloc()` does.
- Delivery is one event per statement boundary. An event point is emitted
  where the reference's statement loop reaches `xtrap`, and not where it
  goes through `xeq1`: the first statement of an inline clause, the
  statement after a true IF guard, and a handler's first statement have no
  event point. A handler's own statement boundaries therefore deliver the next
  queued event, so queued events nest exactly as in the reference.
- `@msg%`, `@wparam%` and `@lparam%` hold the values of the event being
  delivered, and keep them after the handler returns.
- `RESTORE LOCAL` inside a PROC/FN restores LOCALs and LOCAL traps, discards
  the routine's local error frames, and must be followed (after simple
  statements) by `ERROR`. That is the IDEs' only pattern, and the reference
  then unwinds anyway.

What is refused, and named in the refusal:

| Refusal | Form |
|---|---|
| `unsupported-event-handler` | a handler with control flow outside the allow-list (loops, block IF, GOSUB, GOTO, nested registration), a handler inside an inline IF, or a handler path that does not end in RETURN, QUIT, END or ERROR |
| `unsupported-restore-local` | RESTORE LOCAL in a routine with RETURN parameters, or not followed by ERROR |
| `syntax` | `ON … LOCAL` or `RESTORE LOCAL` outside a PROC/FN |

## ABI (revision 5)

Operation 23, `EVENT_TRAP(kind, id)`, tells the host which handler id, or 0,
the program has for a kind. Operation 24, `EVENT_POLL()`, returns
`[id, msg, wparam, lparam]`, with id 0 meaning no event. Op 22 is reserved
for SYS. The mailbox status moved to word 20, and the worker reply channel
grew to 5 ints. See [compiled-graphics-abi.md](../../docs/compiled-graphics-abi.md#event-handlers-revision-5)
for the host design and the observable differences.

- **SDL web pack.** Stores the id in the upstream trap slot and dequeues from
  the upstream ring with `getevt()`'s steps. Timer, mouse, window and gesture
  events go through unchanged `bbcsdl.c`.
- **Native dispatcher.** Registers its own BASIC handlers and forwards each
  event to the program through a 32-slot ring.

## Receipts

| Evidence | Result | File |
|---|---|---|
| Unit tests, scripted reference host (direct and worker) plus the console reference for RESTORE LOCAL | 16/16 pass | [compiler-events.log](compiler-events.log) |
| Native BBCSDL (macOS arm64) against compiled native graphics: nested close events carrying WM_CLOSE, ON CLOSE LOCAL restored at ENDPROC, QUIT in a handler, ON TIME from the real timer then OFF | 4/4 cases byte-identical, twice before the rebase (8/8) and once on the rebased head (4/4) | [native-sdl-events.log](native-sdl-events.log), [rebased](native-sdl-events-rebased.log) |
| Browser: compiled program against the reference SDL interpreter in Chromium, fixtures `interactive-event-{time,mouse,close,move,sys}.bas`, wasm32-wasi and wasm32-brickwright | event case passes on both targets | [browser-loaded-run.log.gz](browser-loaded-run.log.gz), [receipt](browser-loaded-run-receipt.json) |
| Full browser suite on the rebased head (all 24 cases, both targets, including the event case) | 24/24 pass | [browser-full-suite.log.gz](browser-full-suite.log.gz), [receipt](browser-full-suite-receipt.json) |
| Full `test:compiler` on the rebased head | 2951 pass, 33 skipped, 2 fail (RP2040 builds need an ARM libc and binary64 libm that this machine lacks: `toolchain-incompatible`) | — |
| IDE inventory on the rebased head | see below | [inventory/](inventory/) |
| Corpus audit (first refusal per route) | unchanged: SDLIDE 17:1 memory profile, TouchIDE 9:4 forbidden feature | [ide-audit.json](ide-audit.json) |

The earlier, loaded browser run was done at a load average of about 237. Three
wasm32-wasi cases unrelated to events (readback, keyboard, system-flags) hit
startup and 20 s execution deadlines there and passed on wasm32-brickwright
in the same run, and all of them pass in the full rebased run. The ON TIME fixture prints whether the loop reached its
threshold, not the raw count. Under that load the reference interpreter
itself queued 12 and 9 timer events where the compiled program saw 5 and 12,
so a raw count is not deterministic for either side.

Escape during an event poll is error 17 at the statement boundary (unit
test). Operation 23 never reports Escape.

## Timer progress and polling

The timer fixture waits for a new tick in each of three main-loop iterations.
Each handler reads two pixels and tracks its nesting depth. The pinned
BBCSDL interpreter and compiled runs all reported `1:0:1`, `2:0:1` and
`3:0:1`. Each main-loop iteration completed outside the handler, and
the deepest observed handler was one frame.

A subsequent headless Chromium run under load completed all three
iterations with depth zero between ticks. The reference reached nesting
depth four in the WASI comparison and two in the Brickwright comparison.
Both compiled runs kept a peak depth of one. The browser check now
requires three completed iterations in both runs and verifies the
compiled depth separately. The other event cases still compare exact
output bytes with the reference. Both focused event cases passed in
headless Chromium 149 on Linux x86-64 against a fresh SDL web pack.

| Renderer and compiled target | Pixel reads | Delivered ticks | Empty polls | Observation window |
|---|---:|---:|---:|---:|
| Native SDL pipe on macOS ARM64, dummy display | 6 | 3 | 0 | — |
| SDL web mailbox in headless Chromium, `wasm32-wasi` | 6 | 3 | 50 | 797 ms |
| SDL web mailbox in headless Chromium, `wasm32-brickwright` | 6 | 3 | 24 | 791 ms |

The browser intervals cover the first trap request through the final
poll reply. All 26 Chromium cases passed. The retained Emscripten 3.1.64
runtime matched its receipt hashes. The native-only patch change since
that build produced byte-identical patched web source for the affected
file. [Retained CI artifacts](https://github.com/CrispStrobe/crispbasic/actions/runs/48785873230#artifacts)

The scripted WASM test adds a timer tick at each pixel read while the
handler is active. The direct and worker hosts both made progress through
all three iterations and issued 17 polls each in the initial run. The
idle check on both hosts allows roughly one empty poll per centisecond.
These measurements cover the fixtures. Installed-editor timing under
sustained desktop load remains open.

## Inventory delta (`scripts/inventory-ide.mjs`, all 37 routes)

| Program | Refusals before | After |
|---|---:|---:|
| SDLIDE (native-bbcsdl / wasm32-wasi) | 834 / 1046 | 798 / 1010 |
| TouchIDE (native-bbcsdl / wasm32-wasi) | 406 / 513 | 397 / 504 |
| dlglib (native-bbcsdl / wasm32-wasi) | 471 / 437 | 469 / 435 |

The compiler category "event handler (P20-C6)" goes from 35 to 0. The named
targets TouchIDE 31 (ON SYS), 32 (ON MOVE), 125 (ON TIME), 397 (ON CLOSE) and
426 (RESTORE LOCAL), and every SDLIDE handler line, compile. A unit test
also compiles each of them in isolation.

## Open

- TouchIDE 2084:52 and 2175:52: `RESTORE LOCAL` in a FN with RETURN
  parameters. The reference copies RETURN parameters back during the unwind,
  and the compiled subset refuses that by name.
- In the browser, `ON CLOSE` never runs for a real page close, in the
  reference or in compiled code: Emscripten delivers `SDL_APP_TERMINATING`.
  Close, move and gesture events are injected through
  `crisp_sdl_test_push_event`.
- An event that arrives while none is known to be pending is delivered at
  the first event point after the next centisecond tick, not at the very
  next statement. The native dispatcher's ring holds more undelivered events
  before dropping any than the reference's 31 slots.
- The IDEs still stop earlier, at their first refusals: the memory profile
  for SDLIDE and a forbidden feature for TouchIDE, which other work items own.
