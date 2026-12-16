# Compiled SDL keyboard and wait qualification — 13 December 2026

The direct C host can run a compiled graphical BASIC program that reads the
keyboard and waits while SDL continues to process window events. This record
covers **CBAPP-01b.2a** on Linux x64, SDL dummy video, software rendering and
synthetic SDL events. It does not qualify a physical keyboard, desktop driver,
layout/IME composition, line INPUT, full MOUSE coordinates/cursor control,
sound, package distribution or reusable BASIC instances.

## Reproduction and evidence

Implementation: [`a0e80df4`](https://github.com/CrispStrobe/crispbasic/commit/a0e80df44f5cf69a497b8a89c49ae71cb4055d4c),
based on [`29b83c49`](https://github.com/CrispStrobe/crispbasic/commit/29b83c49a8d8708bbcfbec9a62d731da80b6e5d4).
The reference uses the pinned BBCSDL `6c302988ee2a08c5f9a65fa3eb8e76bcacc6079f`
and the repository's renderer patches. This run used GCC 14.2.0, SDL 2.32.4
and SDL_ttf 2.24.0, with system libraries and local SDK path overrides.

After installing the [development dependencies](../../docs/compiled-app-sdl.md#build-and-run)
and the reference builder's NASM, SDL2_net and zlib dependencies:

```sh
npm run build:sdl:native
CRISPBASIC_REQUIRE_APP_SDL=1 CRISPBASIC_REQUIRE_APP_SDL_REFERENCE=1 \
  SDL_VIDEODRIVER=dummy SDL_RENDER_DRIVER=software SDL_AUDIODRIVER=dummy \
  npm run test:compiled-app:sdl
```

All **28 SDL tests passed without skips**, including five comparisons with the
actual pinned interpreter. The [test log](native-tests.log) and [compact
execution receipt](qualification-summary.json) record the results.
Full build and execution receipts are regenerated under
`.build/native-sdl-qualification/{compiled-app-sdl,compiled-app-sdl-input,compiled-app-sdl-input-map}`.
They include compiler/linker commands, executable identities, source and
license hashes, request traces, references, sanitizer runs and dependencies.
The compact receipt samples long request lists after hashing their complete
JSON representation. The Linux x64 SDL qualification workflow collects the
full directory and runs the suite under Xvfb; these local results are from
dummy video and do not substitute for that hosted run.

## Native application and input results

The [interactive example](../../examples/compiler/compiled-app-input.json)
builds through the normal development linker. The test moves its unmodified
144,344-byte ELF alone to a fresh directory and runs it with an empty command search path.
It draws, checks four held arrow keys, polls the text queue, enters `WAIT 2`
and closes through SDL_QUIT. Its controlled entry returns `-3` and the process
returns 130 after worker join. Required system SDL libraries remain installed.
The separate [build guide](../../docs/compiled-app-sdl.md) describes using
the arrow keys and Q in a desktop window.

For deterministic input, the [test launcher](../../tests/fixtures/compiled-app-sdl-input-driver.c)
relinks only the host and launcher with a compile-time test hook. It pushes
real SDL events on the display thread. Ordinary builds contain no such hook;
the receipt identifies production and executed binaries separately. The
generated BASIC, keyboard mapping and renderer objects are the same in both.

- Printable A, UTF-8 text, Left, Shift-F1, Ctrl-C, Shift-Tab, Return and
  Backspace produce bytes `65,195,169,136,161,3,155,13,8`. The actual
  pinned interpreter receives the same event payloads via its own SDL queue
  and produces identical VDU/output bytes. Its `SYS` calls belong only to
  the reference harness, not to the admitted application.
- The independent mapping harness extracts the original key switch and
  negative `oskey` handler from hash-checked upstream bytes. It compares
  **5,632** scancode/modifier combinations and **130,584** held-state/query
  combinations, including all three mouse-button queries. Synthetic key-up,
  modifier state, focus loss and another window's events are also exercised.
  This compares mapping algorithms and injected state; pushing a synthetic
  key event does not prove physical SDL keyboard-state updates.
- Queue tests cover 255 usable entries, drop-newest overflow, partial drain,
  wraparound, bounded malformed text, and ordered retrieval. Delayed text
  reaches both a pending GET and a timed INKEY. An empty zero-timeout poll
  returns `-1` or an empty string, as appropriate.
- An active `ON ERROR` handler receives keyboard Escape as error 17. It sees
  an empty queue after the flush and reads a fresh `N` (78). Without a handler
  the existing compiled entry returns status 1. Escape is observed at typed
  request boundaries; compute-only programs still use window close or a
  signal for cooperative cancellation.
- AddressSanitizer checks the queue and cancellation after at least 40 ms
  inside each active GET, long INKEY and WAIT. Each close bypasses the BASIC
  error handler, records status `-3` without results and joins the worker.
  Leak detection is disabled because BASIC storage and graphics scratch
  state still have process lifetime.

## Timer behavior and the independent reference

The [reference-only timing listing](reference-wait-source.txt) calls the
pinned interpreter's SDL tick function. The [observed durations](reference-wait-results.json)
include the executable and receipt identities. These are measurements of
the reference, not scheduling guarantees for a native application.

| BASIC operation | Observed reference milliseconds |
| --- | --- |
| Bare WAIT / WAIT -1 | 0, 0, 0 each |
| WAIT -2147483648 | 0, 0, 1 |
| WAIT 0 | 1, 1, 168 |
| WAIT 1 / WAIT 5 | 10, 10, 11 / 50, 50, 50 |
| WAIT 429496730 | 4, 4, 4 |
| WAIT 858993460 | 8, 8, 8 |
| WAIT 1717986920 | 16, 17, 16 |

The provider uses defined unsigned 32-bit millisecond multiplication to
preserve the observed wraparound. Negative waits yield, zero waits require
at least one timer tick, and scheduled work may delay completion. The
compiled timing fixture and the interpreter match on output and timeout
values, including the wrapped duration. The tests do not require identical
wall-clock timings.

## Regression scope

All 52 native direct-app tests and 122 workflow tests passed. The four-profile
static audit prepared 165 programs (114 tracked BASIC files plus 51 reusable
fixtures): 344 C emissions and 316 reviewed refusals, with no failures.
The example has an explicit `INKEY` refusal at line 8, column 6 on the four
console/board census profiles. Its actual execution belongs to the direct
SDL suite. This census is emission evidence, not general runtime parity.

The source suite passed **876 tests across two runs**, with four external or
platform skips. The serial run passed 823 tests before accounting for one
interrupted Electron workshop test process. Its isolated replay passed all
53 tests with a 192 MiB V8 heap limit. Earlier attempts also saw SIGKILL in
the workshop process and a killed compiler during a concurrent sanitizer
build. The final qualification ran the groups sequentially. No workshop
source, timeout or expected output was changed for these results.
