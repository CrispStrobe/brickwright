# Qualify authored Arcade sprite lifecycle and larger images on Linux

- Owner: Codex.
- Branch: feat/arcade-aot-sprite-lifecycle.
- Isolated VPS worktree: /mnt/volume1/brickwright-microbit-uart-integration.
- Base: 535076e6.
- Status: CLAIMED.
- Scope: wider sprite art, live kinds and sprite events in the authored
  Linux Arcade probe, plus executable evidence and Cycle 112 reassessment.
- Qualification: headless Linux ELF against pinned PXT, focused tests and
  regression replays. Stack behind the native integration hold.

The batch adds 64 × 64 sprite images and animation frames, live kind
reads and changes, creation and destruction callbacks, overlap dispatch
for multiple actors and same-kind pairs, live kind matching for wall and
tile handlers, and named projectile launches from an edge or another sprite.

Four fixtures compared 26 SDL frames and ordered sprite poses with pinned
MakeCode Arcade. Earlier regression receipts matched 178 frames across 19
fixtures. All 123 focused tests passed. A Linux build with undefined-behavior
and bounds instrumentation observed 289 tile contacts in one frame.

The pinned Cycle 112 rerun preserved all 42 previous smoke passes and added
11. All 11 also compiled with pinned MakeCode Arcade. They rendered static
output under the audit schedule. Oversize artwork as the first blocker fell
from 50 projects to five. Two projects now reach the generated companion
check. The current report, transition list and independent PXT build results
are in /mnt/storage/brickwright-corpora/native-linux-audit under the
2026-12-14-cycle112-sprite-lifecycle prefix.
