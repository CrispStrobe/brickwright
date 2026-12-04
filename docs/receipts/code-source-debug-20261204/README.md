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

- `basic/`: `scripts/verify-basic-source-debug-browser.mjs`, 9/9 checks.
  The compiled C89 profile is selectable, and the interpreter stays the
  default. A gutter breakpoint on `PRINT T%` binds in the image and stops
  before it runs. Source steps follow the FOR loop on BASIC lines (5, 3, 4,
  5), and the Debugger reports `editor.bas` lines at the matching PCs. The
  local SDCC and the large-model supplement came through the opt-in download
  path, with zero hosted requests.
- `micropython/`: `scripts/verify-micropython-source-debug-browser.mjs`, 7/7
  checks on the bundled settrace simulator firmware. It stops on the typed
  breakpoint line, a line step moves to the next typed line, Continue stops at
  the breakpoint again, and Stop clears the location.

Not covered here: where the Debugger shows an 8051 image's serial output.
With an image that can receive, the console is routed to a Controller mirror
that this journey does not see, so PRINT output is verified on the real
emulator in `test/basic-stc89-source-debug.test.mjs` instead.
