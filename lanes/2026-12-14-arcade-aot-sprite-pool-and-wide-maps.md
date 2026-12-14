# Qualify runtime sprite creation and larger Arcade maps on Linux

- Owner: Codex.
- Branch: feat/arcade-aot-sprite-pool-and-wide-maps.
- Status: LOCALLY QUALIFIED. Waiting for the native application integration landing.
- Scope: preserve spawned sprites when a global binding is reassigned, allow
  bounded creation from button and update handlers, and qualify tilemaps wider
  or taller than 64 cells. Rerun Cycle 112 with pinned project validation.
- Landing: retain the cumulative probe branch while the existing native
  application integration hold is active.

## Evidence

- 140 focused tests pass. Twenty-one earlier fixtures retain all 203 frames.
- The PXT replay matches 31 full frames and a separate overlap checkpoint.
  A saturated pool observes all 276 pairs among 24 spawned sprites, and a
  freed slot cannot be used through a stale reference.
- The 128-column JRES map uses tile index 255. The inline replay reaches
  beyond row 64 in a 128-row map.
- Cycle 112 rises from 80 to 93 Linux smoke passes. All 80 previous smoke
  frame hashes are unchanged, and all 13 additions compile with pinned
  MakeCode. The one admitted runtime error is a call to stop an image
  animation on a null sprite.
- VPS results live in `/mnt/storage/brickwright-corpora/native-linux-audit`.
  See `2026-12-14-arcade-spawn-and-maps-final-proof/receipt.json`,
  `2026-12-14-arcade-spawn-and-maps-regression.json`,
  `2026-12-14-cycle112-spawn-and-maps-verified.json` and
  `2026-12-14-cycle112-spawn-and-maps-delta.json` and
  `2026-12-14-cycle112-spawn-and-maps-new-pxt.json`.
