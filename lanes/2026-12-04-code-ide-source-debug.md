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
- Remaining: rendered production-browser journey (type C, click gutter, run,
  inspect, step, open Debugger at the same PC) and hosted CI.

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
