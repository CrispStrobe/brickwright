# Qualify authored Arcade music on Linux

- Owner: Codex.
- Branch: feat/arcade-aot-music.
- Status: LOCALLY QUALIFIED. Waiting for the native application integration landing.
- Scope: lower literal melodies and packed Arcade songs, mix playback through
  the Linux SDL host, qualify playback modes and reassess Cycle 112.
- Landing: retain the cumulative probe branch while the native application
  integration hold is active.

## Evidence

- 146 focused tests pass. Twenty-one earlier fixtures retain all 203 frames.
- The music replay matches 20 PXT visual samples, checks emitted melody
  instructions and a packed melodic and drum score, and verifies native
  SDL output through notes, rests, loop boundaries and cancellation.
- Cycle 112 increases from 93 to 107 smoke passes on the same 1,199 projects.
  The original 93 retain all sampled RGB hashes. All 14 additions compile
  with pinned MakeCode. Three archived programs produced audible native PCM.
- GCC and Clang reproduce all 83 native audio trace frames from the melody replay.
- Evidence directory: `/mnt/storage/brickwright-corpora/native-linux-audit`.
- Reports: `2026-12-14-arcade-music-release-proof/receipt.json`,
  `2026-12-14-arcade-music-regression.json`,
  `2026-12-14-cycle112-arcade-music-verified.json` and
  `2026-12-14-cycle112-arcade-music-delta.json`,
  `2026-12-14-cycle112-arcade-music-new-pxt.json` and
  `2026-12-14-arcade-music-archive-qualified/receipt.json`.
- Nested blocking music, full sound-expression modulation and arbitrary
  Playable objects remain outside this slice.
