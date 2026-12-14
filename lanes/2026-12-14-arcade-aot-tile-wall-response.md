# Qualify Arcade tile wall bounce and destruction on Linux

- Owner: Codex.
- Branch: feat/arcade-aot-tile-wall-response.
- Base: 47eb1f90.
- Status: CLAIMED.
- Scope: Linux Arcade tile wall bounce and DestroyOnWall, including
  remaining substeps, callback order and GhostThroughWalls. Owns the
  probe compiler, SDL host, fixtures, tests and guide. Packaged export
  and editor integration remain in PR #2759.
- Qualification: execute Linux ELF and compare tile wall bounce, wall-hit
  notifications, projectile removal and ghosting against pinned PXT.
