# Validate machine boot configurations and media before attachment

- Owner: Codex
- Status: Done
- Base: 6969fbcc4ec144b410d021c5ac618922a22a17e0
- Worktree: /Users/christianstrobele/code/local/bw-machine-preflight.O34gVP/app
- Scope: machine config normalization and shared launch preflight and hosted manifest firmware references, byte-identical tracked mirrors, and relevant tests. Local file readers from #2732 are outside this lane.

- Evidence: 14 regression cases pass in `test/machine-media-preflight.test.mjs`.
  The first 13 failed on the original code. The Node suite passed 201 tests on
  the VPS with the pinned bw-board version, including 8086 and 386 DOS, free 386
  BIOS POST, and the xv6 filesystem save/reopen round-trip. A separate probe
  booted the 386 to VGA POST using the BIOS and option ROM declared by a hosted
  manifest.
