# FreeDOS supplemental files

- Owner: Codex
- Worktree: isolated sparse checkout
- Status: Done
- Base: 3c2e2c784506eeaf8925c0fd5d4014aef32c5ef5
- Scope: Optional AMB book, MicroWeb HTML, TinyASM source, GrafX2 BMP and SQLite database reads, their launch-signal forwarding, the Machines-to-Code handoff, and focused tests.

- Evidence: All 13 new failure cases reproduced on the old loader. All 106
  focused tests passed on current main. On pinned bw-board 95d102ff, the VPS
  exercised five DOS guests using real media and verified a database round trip
  between in-app SQLite and DOS. The Machines dialog mirrors match.
