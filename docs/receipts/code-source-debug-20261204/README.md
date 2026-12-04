# Code IDE source debugging — production browser receipt, 2026-12-04

Journey: `scripts/verify-code-source-debug-browser.mjs` against a local
`npm run build:gui` production build. The source was branch
`feat/code-ide-source-debug` at `cf5d5b1af85050cb5f693135b2fb085440def3fb` plus the uncommitted fixes recorded
in the commit that adds this receipt. All 19 checks passed (`report.json`).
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
