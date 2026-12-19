# Linux Arcade tile iteration and local sprites

## Acceptance

- Iterate a snapshot of matching tiles in pinned MakeCode's column order.
  Keep break, continue, live tile edits, and cooperative pauses working.
- Create sprites within lexical scopes and pass the live reference to
  movement, overlap, control, animation and tile placement operations.
- Compare a sprite's center and neighboring tiles using TileDirection.
  Keep checks for image contents and transparent pixels.
- Admit top-level numeric enums, fractional coordinate remainder, and
  wildcard controller input.
- Render large sprites up to 160 × 160 with normal scene clipping and
  existing collision bounds.
- Replay against pinned MakeCode, audit all 1,199 Cycle 112 entries,
  recompile each newly passing project and compare prior smoke hashes.
- Support 56 live spawned sprites in addition to the eight fixed slots.
  Exercise collision pairs through slot 63 and retain source diagnostics
  when the pool is full.

## Evidence

- Three new focused fixtures matched 30 RGB frames and sprite-position
  samples. They cover snapshot iteration through tile edits and pauses,
  local sprite creation, directional tile queries, larger images, numeric
  enums, fractional remainder, and wildcard button edges.
- The archived `laliarrelucea/BigProjectP6` now gets past the old 24-sprite
  limit and matches all nine sampled RGB frames and sprite positions.
- Three other archived projects matched nine RGB and sprite-position
  samples each with the larger image limit. `daygamer12/flappy-bird`
  reaches the generated companion check and is still blocked there.
- The full audit raised native Linux smoke coverage from 148 to 152 of
  1,199 archived projects. All 148 earlier passes retained their frame
  hashes, and all four additions compiled with pinned MakeCode. A follow-up
  audit of all 24 projects using wildcard button registration
  reproduced their original corpus outcomes after event ordering was fixed.
- The sprite-pool test observed all 1,540 pairs among 56 spawned sprites
  and verified the source-located diagnostic for the 57th spawn.
- The earlier 21 fixtures retained 203 RGB and state samples. The separate
  gameplay replay retained all 71 RGB and pose samples.
- The relocated provider archive verified and its desktop launcher ran
  the exact relocated ELF through GIO with SDL's dummy drivers. The two
  compiler-cache checks now create a complete isolated compiler fixture
  and pass against the current lowerer. The saved SB3 rebuild test passed
  with a stable compiler tree.

Receipts are under `/mnt/storage/brickwright-corpora/native-linux-audit`.
The full audit is `2026-12-15-cycle112-arcade-tile-iteration-pool.json`
and the wildcard event follow-up is
`2026-12-15-cycle112-arcade-any-button-order.json`. The PXT recompile
report is `2026-12-15-cycle112-arcade-tile-iteration-pool-new-pxt.json`.
The focused, archived and pool-boundary replay receipts are in the
`2026-12-15-arcade-tile-iteration-*` directories.
