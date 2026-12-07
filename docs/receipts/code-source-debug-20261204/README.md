# Code IDE source debugging — production browser receipt, 2026-12-04

Journey: `scripts/verify-code-source-debug-browser.mjs` against a local
`npm run build:gui` production build. The source was branch
`feat/code-ide-source-debug` at `a96496648bd7d5bd8d4e4d3610566fdc39233c76` plus the receipt commit. All 20 checks passed (`report.json`).
The SDCC toolchain came through the app's opt-in download path, answered from
a local copy of the pinned files; the app verified their SHA-256. There were
zero hosted compiler requests and no page errors.

- `01-breakpoint.png`: F9 breakpoint on line 12, stopped before
  `P1 ^= 0x01`; the Debugger reports PC 0x00b0, the line's first site in
  the SDCC listing.
- `02-run-to-cursor.png`: Run to cursor reached line 16; the Debugger
  reports PC 0x00c0.

This is one Chromium on macOS arm64. Other browsers, packaged hosts and
hosted CI are not covered by it.

## Compiled BASIC on the STC89C52RC and typed MicroPython — same build

- `basic/`: `scripts/verify-basic-source-debug-browser.mjs`, 10/10 checks.
  The compiled C89 profile is selectable, and the interpreter stays the
  default. A gutter breakpoint on `PRINT T%` binds in the image and stops
  before it runs. Source steps follow the FOR loop on BASIC lines (5, 3, 4,
  5), and the Debugger reports `editor.bas` lines at the matching PCs. The
  local SDCC and the large-model supplement came through the opt-in download
  path, with zero hosted requests.
- `micropython/`: `scripts/verify-micropython-source-debug-browser.mjs`, 8/8
  checks on the bundled settrace simulator firmware (latest build, including
  a breakpoint moved while paused). It stops on the typed
  breakpoint line, a line step moves to the next typed line, Continue stops at
  the breakpoint again, and Stop clears the location.

The BASIC run brings the Controller's serial terminal forward. After two loop
passes it shows exactly `1 3`, the PRINT output so far.

Rerun on a later build that includes the console focus and the 12T step
settle: C 20/20, BASIC 10/10, MicroPython 7/7.

A breakpoint moved while paused (line 4 off, line 5 on) takes effect on
Continue. The first attempt showed the simulator does not deliver the `\x1e`
command marker to `input()`; the halted tracer now reads the command letter
without it.

## Latest build — `0627b4ce0`

All three journeys rerun on one build: C 22/22, BASIC 10/10, MicroPython 8/8.
The C journey now also checks that Inspect lists the global `count` from the
compiler listing: 0 at the first breakpoint, 1 after stepping out of `tick()`.
