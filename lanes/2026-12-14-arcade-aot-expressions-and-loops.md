# Qualify Arcade loops and integer expressions on Linux

- Owner: Codex.
- Branch: feat/arcade-aot-expressions-and-loops.
- Isolated VPS worktree: /mnt/volume1/brickwright-microbit-uart-integration.
- Base: a46f7bab.
- Status: CLAIMED.
- Scope: structured loops and iteration control, integer operations and typed
  conditionals in the authored Arcade Linux probe, plus executable evidence.
- Qualification: headless Linux ELF against pinned PXT, focused tests and
  regression replays. Stack behind the native integration hold.

This batch also covers named sprite kinds, direct and deferred startup
sprite declarations, the two bundled Arcade dependencies exercised by
the corpus, and recognised tutorial metadata. It adds corpus screen and
headless run modes without bundling any downloaded sources.

The pinned Arcade differential replay matched all five RGB frames and
sprite poses. Linux replay matched 149 reference frames across 14 older
fixtures. All 122 focused tests passed. Loop exhaustion, zero remainder
divisor and absolute value overflow were checked against authored diagnostics.

All 1,199 Arcade file maps in the pinned Cycle 112 snapshot were audited.
The result was 42 Linux smoke passes, 155 empty programs, 462 project or
asset preparation refusals and 540 source-lowering refusals. The per-project
report and grouped first blockers are saved on the VPS under
/mnt/storage/brickwright-corpora/native-linux-audit. The Linux fixture
binary and receipt are in /tmp/bw-arcade-loops-and-startup-qualified.
