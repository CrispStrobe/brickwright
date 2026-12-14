# Qualify authored Arcade dialogs and game-over controls on Linux

- Owner: Codex.
- Branch: feat/arcade-aot-dialogs-and-game-over.
- Isolated VPS worktree: /mnt/volume1/brickwright-microbit-uart-integration.
- Base: 24464914.
- Status: LOCALLY QUALIFIED. Waiting for the native application integration landing.
- Scope: authored Arcade dialogs, terminal gameplay outcomes and related
  text presentation in the Linux executable, plus Cycle 112 reassessment.
- Qualification: headless Linux ELF against pinned PXT, focused tests and
  regression replays. Stack behind the native integration hold.

## Evidence

- 133 lowering tests pass.
- 16 frames match pinned PXT byte for byte. Five terminal paths pass the
  native result replay. All 203 recorded frames across 21 earlier fixtures
  still match.
- Cycle 112 gains two smoke passes, for 58 of 1,199. Both new projects also
  pass an interactive Linux replay. The 56 previous smoke samples retain
  their RGB hashes.
- Evidence directory: `/mnt/storage/brickwright-corpora/native-linux-audit`.
- Reports: `2026-12-14-cycle112-dialogs-final.json`,
  `2026-12-14-arcade-dialogs-replay/receipt.json`,
  `2026-12-14-arcade-dialogs-archive-replay/receipt.json` and
  `2026-12-14-arcade-dialogs-regression.json`.
- The next dialog work is suspension inside a nested statement, registered
  periodic callback or procedure, including preservation of its local state.
  Terminal presentation still needs MakeCode effects, score persistence and
  restart.
