# Qualify Arcade sprite velocity on Linux

- Owner: Codex.
- Branch: feat/arcade-aot-velocity.
- Base: 60808a6a0.
- Status: DONE.
- Scope: Linux probe Fx8 sprite coordinates and integer setVelocity,
  vx and vy for scenes without tilemaps or registered sprite overlaps.
  Owns probe lowering, SDL host, fixtures, focused tests and guide.
  Packaged export and provider integration remain in PR #2759.
- Qualification: execute Linux ELF and compare fractional movement,
  reversal, speed limits and frame timing with pinned PXT. Replay the
  qualified wall, tile, overlap, animation and camera fixtures.
- Evidence: All 102 focused tests passed. Eight new SDL frames matched
  a fresh pinned PXT replay, including exact fractional sprite positions.
  Sixty-two existing replay frames matched recorded PXT pixel hashes and
  sprite poses. The native delay and range checks passed, and Xvfb showed
  automatic movement and a stable stop at the authored threshold. See
  [the reproduction command](../docs/ARCADE-LINUX-AOT-PROBE.md#sprite-velocity).
