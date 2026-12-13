# Paste source and reopen the saved CP/M workspace in Controller

- Owner: Codex
- Status: Done
- Base: aec08d67924e6cf60edf5aeea2a489c39ba696e1
- Worktree: /Users/christianstrobele/code/local/bw-cpm-controller.SENtCZ/app
- Scope: ASCII paste on mirrored serial screens and CP/M Controller disk import ownership in MachineConsole, cpm-drive-image.js, and the CP/M call sites in debug-panel and debug-runner, their tracked mirrors, focused tests and roadmap. Other guest routes, shared file readers, and machine launch are outside this scope.

- Evidence: Ten focused regressions failed on the previous code. All 83 VPS tests passed without skips. The exact
  production pacing helper is exercised by a real multiline BBC BASIC listing
  in the CP/M lesson suite. A VPS Chromium probe tested the trusted paste
  shortcut through the actual React component and ran its output with the
  paced CP/M VDP guest. The rendered result was 42. A separate CP/M test
  saved and reopened a disk and executed an on-disk program.
