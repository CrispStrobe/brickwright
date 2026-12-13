# Keep Controller machine input with its active screen

- Owner: Codex
- Status: Done
- Base: 41a263042a7e578f1b76f5252f5e0c532f1efe5e
- Worktree: /Users/christianstrobele/code/local/bw-machine-console.MWv9kl/app
- Scope: MachineConsole input, focus, pointer capture and malformed frame recovery, related tests and roadmap. Excludes debug-runner, other Controller faces, guest drivers, Code editor and TFT firmware.

- Evidence: All 12 new regression cases failed with the previous component.
  All 54 focused checks passed on the VPS with no skips, including production
  React pointer and keyboard tests, the AT keyboard FIFO and the verified
  OpenSE BASIC ROM. Chromium tested keyboard release ownership after mouse
  route replacement, pagehide with real pointer/keyboard gestures, and canvas
  recovery after an incomplete frame.
