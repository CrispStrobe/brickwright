# Source-level debugging in the shared Code IDE: authored C on the 8051

Owner: Claude (repository owner's request). Status: IMPLEMENTED; hosted
qualification pending.
Branch: `feat/code-ide-source-debug`, built on the open shared-IDE candidate
(#2126, which includes #1984) reconciled with current main.

## Scope

- A shared debug-information layer (`code-debug-info.js`): exact source and
  image identity, source line -> stopping sites (bound / adjusted / unbound),
  address -> source span (about-to-run or mid-statement). Not an executable IR.
- A target-neutral source stepper (`code-source-stepper.js`) with granularity
  (statement, line) separate from call policy (into, over, out), bounded and
  cancellable; unmapped callees and interrupts run natively to their return.
- The first execution adapter: SDCC-compiled authored C on the emulated
  STC/8051 (`mcs51-source-machine.js`, `source-debug-controller.js`), wired
  into the existing debug runner and the shared IDE session.
- Code editor: gutter/F9 breakpoints that follow edits and show the running
  image's binding; current-line arrow from the live stop; Run to cursor;
  source Step over/out; stop reason and identity in the status line.
- A stricter SDCC relocated-listing reader: equate and label rows are not
  code, and an area change ends source attribution.

Not in scope: other routes (micro:bit MicroPython, CP1, CrispBASIC, Cowgol,
ACK/EM, Logo) beyond keeping their existing step kinds working; locals/frames
for C; supplier, firmware or dependency pins; the CI tier.

## Qualification

- Real SDCC WASM stages + real emu8051 + pinned bw-board debug target:
  breakpoint before `P1 ^= 0x01`, port latch 0 -> 1 across one line step,
  step into/out of an authored function, loop back-edge and branch stops,
  step over completing a call natively, breakpoints bound before reset.
- Scripted-machine cases: two statements on one line, one-line loops,
  recursion, interrupts with and without a breakpoint inside, step limit,
  Pause during a step.
- Session/adapter/toolbar/editor suites and real CodeMirror transactions.
- Production browser: all 19 journey checks pass in Chromium 151 on macOS
  arm64 ([receipt](../docs/receipts/code-source-debug-20261204/README.md)).
- Remaining: hosted CI; other browsers and packaged hosts.

## Local results — 2026-12-04

- New suites pass: `code-source-debug-8051` (5, real SDCC + emu8051),
  `code-source-stepper` (6), `code-ide-source-session` (5), the gutter case
  in `codemirror-ide`, the Direct C map hand-off in `code-c-execution`.
- Regression comparison: the 44 test files that failed in a broad local run
  were run on this branch and on its pre-feature commit (main already
  merged). Every failure that remains also fails on the pre-feature commit in
  this local environment. Most are tests that evaluate importer slices with
  injected names that newer imports on main do not supply. The failures
  this branch did introduce are fixed: the run-to ordering in `pause()`, the
  HDD-snapshot fixture's runner state and the Direct C fixture. So are the 13
  `microbit-code-ide` cases broken by the main merge (sensor helper injection).
  The same goes for the Cowgol route list in `code-ide-routes`, which predates
  main's EM22/EM44 routes. Final recheck: 516 pass, and every one of the 110
  remaining failures also fails on the pre-feature commit.
- Saved remotely at each checkpoint on this branch.

## Browser journey findings — 2026-12-04

Running the production journey found four defects, all fixed in this branch:

- Code's direct 8051 C run never installed the in-page SDCC routing, so it
  always used the hosted compiler, even with the local toolchain chosen.
- The panel publishes raw runner state to the IDE session. Source step kinds
  were merged only in the adapter's `read()`, so Line/Statement and source
  Step over/out came and went. The session now merges them on every publish.
- The stop-reason span reused the Stop button's test id.
- Journey script selectors and its static server (test-side only).

A Run to cursor that meets an earlier breakpoint stops there first. That is
intended, and the journey now checks it.

## Extension — compiled BASIC on the STC89C52RC and typed MicroPython

Requested by the repository owner in the same session.

- BASIC → CrispBASIC C89 → `#line` lowering → SDCC large model (local, opt-in)
  → emulated STC89C52RC, with a BASIC source map; supplier PR
  CrispStrobe/sdcc-wasm#2 adds the large-model supplement, pinned separately.
- Typed MicroPython on the micro:bit simulator runs under the settrace tracer
  via `exec()`, with the editor's own line numbers.
- Found and fixed on the way: SDCC preprocessor/compiler errors were
  swallowed (a missing header produced an empty "successful" image); single
  instruction steps on 12T parts lost the step; the STC89's default BASIC
  profile is preserved.
- Production browser, one build: C 20/20, BASIC 9/9, MicroPython 7/7. The
  journeys found and fixed four more defects: the compiled-BASIC Run button
  was gated on AVR only; the typed-MicroPython debug action read its JSON
  helper from a module that does not export it; typed Python on the micro:bit
  had no gutter or debug action (it is the Python tab, not the generated
  MicroPython view); and the journey server lacked the `.mjs` MIME type.
- Serial output: the console was mirrored to the Controller, which stays in
  edit mode unless a route asks for focus. Compiled-BASIC images now ask for
  it (as console routes do), so PRINT output is visible beside the arrow.
- 12T steps: after a breakpoint stop on the STC89, 1 us settle slices never
  complete an instruction; the step stayed pending and the next run went
  free. A shared settleStep helper now serves the Debugger's instruction step
  and the source stepper; a real-emulator test pins it.
- CrispStrobe/sdcc-wasm#2 merged (merge commit a95300ae keeps the pinned
  revision f443340e); the origin serves runtime-large.json with the pinned
  SHA-256, and runtime.json is unchanged.
- Further: two statements on one BASIC line are two sites (line-number
  stride, decoded by the reader); MicroPython breakpoint changes apply at once
  while paused and at the next stop while running; CP1's teaching-command step
  is no longer dropped by the shared session.
- Open: hosted CI.

## 2026-12-05: EM line stepping (tranche 2)

- ACK (branch `work/em-source-stepping-20261205`): em_int stops at source line
  events (one executed LIN/LNI). `-E<k>` skips events, `-B<line>` (≤64) sets
  breakpoints, `-Si`/`-So<LB>`/`-Su<LB>` step into/over/out, comparing frames
  by Local Base (the EM stack grows down). Natively one stderr line + SIGXCPU,
  in Wasm `Module.onLineStop`. The EM runner exposes `request.lineStop` and
  returns `result.lineStop`; the compiler gains `lineNumbers` (`ack -NL`).
  `scripts/test-em-int-lines.py` (28 checks) runs in ccpp CI.
- Runs are deterministic for fixed stdin, so no paused interpreter is kept:
  Continue and every step replay the image to the next stop.
- Brickwright: `bw-lang/em-source-session.js` drives that runner with the
  instruction-level debugger's stop shape (id, reason, location). Fake-runner
  tests plus a real-runner test (`ACK_EM_PACKAGE`, `ACK_EM_LINES_IMAGE`).
- Measured: C and Pascal emit lines with `-NL`. Rechecked 2026-12-05 with
  the current native staging and the line-stop em_int, EM22 and EM44: ACK
  BASIC now builds and steps its own line numbers (FOR loop 10,20,30,20,30,
  20,30,40; `-B30` hits once per pass) but records no file, so stops say
  `<unknown>`; Algol 68S likewise. Modula-2 and Occam name their file
  (Modula-2 first runs 103 libm2 line events, under the 256-stop skip limit).
  Fortran goes through f2c: its stops carry lines of a temporary C file.
  Brickwright: `ackLineStopAuthored(lang)` treats `<unknown>` as the program
  for BASIC and Algol 68S, and `ackEmSourceDebuggable` leaves Fortran out
  (`test/ack-em-line-stops.test.mjs`). Cowgol's EM22 backend emits no `lin` (its IR has no line
  numbers): a Cowgol change, not started.
- ACK PR: CrispStrobe/ack#174 (CI queued behind the org's runner backlog);
  a two-line conflict with #172 is expected for whichever merges second.
- Wired (needs the re-vendored package to take effect; older packages run
  as before): ACK source languages on in-app EM22/EM44 routes and CrispBASIC
  EM22/EM44 console profiles compile with `lineNumbers` when breakpoints are
  set and run under `em-ide-adapter.js` (gutter, line steps, run to cursor,
  Stop through the Code IDE session).
- CrispBASIC: `#line` lowering with stride 0 and C lines from 1,000,000
  (ACK records FIL only at function starts). Line steps skip further events
  of their own line in the same frame (forward PC), as the instruction
  stepper does. Native ACK + pinned Wasm em_int: a two-line FOR loop steps
  1,2,3,2,3,2,3,4; a breakpoint on its body hits once per iteration.
- Cowgol: CrispStrobe/cowgol#112 adds `cowfe -g` / `build-em.py -g` (EM
  `lin` per statement line of the main file; EM22 and EM44 step correctly on
  em_int, other backends ignore the new LINE midcode). Brickwright wired:
  the pipeline passes `-g` for `lines` on em22/em44, an old cowfe's usage
  line becomes UNSUPPORTED_OPTION (checked against the vendored Wasm cowfe)
  and the run falls back to the plain console; every stop maps to the
  editor (`isAuthored: () => true`). Done 2026-12-05: #112 merged; both EM
  payloads re-vendored from Cowgol master db9e57d7 (native stages and
  cowwrap built locally, `stage-cowgol-em-wasm.py --replace`, emcc 6.0.2;
  the wrapped runtimes are byte-identical to the old ones, `malloc.coh`
  changed and EM22 gains `em22-heap.coh` from upstream). The offline stages
  emit lin 3,4,5,7,8 for a five-statement program; linked by the bundled
  ACK and run on the line-stop em_int (native), step-into gives
  3,4,5,(4,5)x2,4,7,8 on EM22 and EM44. `test/cowgol-wasm.test.mjs` 156/156.
  Probe (2026-12-05): Wasm cowfe/cowbe/cowlink built from #112 (f4011526,
  emcc 6.0.2, the stage script's flags) emit lin 4,7,8,9,10,11,13,14 like
  the native build. Linked and run under the EM source session on the
  line-stop Wasm em_int, line steps visit 7,8,9,(10,4,11,9)x3,13,14, a
  breakpoint on line 10 hits once per iteration, and step over from 10
  lands on 11. Re-vendor: bump COWGOL_REVISIONS in
  scripts/stage-cowgol-em-wasm.py (both models: the LINE midcode is new in
  the shared midcode table) and rerun it with --replace.
- ACK release: the package run on main failed at 317e6812 (42/43; the
  line-stops C trace is 8,8,3,3 without -O, as in native em_int), so no
  release since #174. ack#180 fixes the expectation; #178 rewrites the same
  block (take #178's on conflict).
- Pre-release check (2026-12-05): ACK 3f7b1845 (main + #180) built locally
  as the release workflow does (emsdk 4.0.23): external-em 43/43. Staged
  with `--stage-release` (SHA256SUMS over ack-wasm.zip, manifest.json,
  build-receipt.json) and then reverted. With `ACK_EM_PACKAGE` and an
  `ack -mem44 -NL` image of the test's program, em-source-session +
  ack-em-line-stops pass 19/19 on the real runner. In Chromium (staged
  em.mjs + em-source-session.js + ack.js on a static page), main.c steps
  11,12,12,(13,5,6,12,12)x3,15,16 and prints 14; main.bas steps
  10,20,30,(20,30)x2,40; breakpoints 6 and 30 hit. The image's file must be
  the entry name (main.c); a prog.c image is correctly ignored as foreign.
- DONE 2026-12-06: `brickwright-wasm-4f435862` (ack#180 merged) imported with
  `--stage-release`. The release now also lists ACK #172's
  `pascal-em44.json` and `pascal-provider.json`; the importer requires its
  three files exactly once and tolerates further plain-named assets. Real
  runner from the release: em-source-session + ack-em-line-stops 19/19.
  The 42 ACK test files fail the same 11 locally as with `734ac299`
  (environment: integrated scratch-gui packages). P5's own ACK pin
  (pascal-p5.yml, build.py) stays: it builds the P5 images.
- Next: GUI journey for the EM routes on a built app.
- Build note: the native ACK archive step (`ar cqs`) appends, so an
  incremental `util/int` rebuild links stale objects; delete
  `.obj/util/int/+interpreter_lib/interpreter.a` first. The pinned
  Emscripten 4.0.23 lives in `~/.cache/emsdk-4.0.23`; `build-wasm.py` needs
  GNU Make 4 (`/opt/homebrew/opt/make/libexec/gnubin` first in PATH).
