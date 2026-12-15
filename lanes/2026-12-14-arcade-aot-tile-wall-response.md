# Qualify Arcade tile wall bounce and destruction on Linux

- Owner: Codex.
- Branch: feat/arcade-aot-tile-wall-response.
- Base: 47eb1f90.
- Status: DONE.
- Scope: Linux Arcade tile wall bounce and DestroyOnWall, including
  remaining substeps, callback order and GhostThroughWalls. Owns the
  probe compiler, SDL host, fixtures, tests and guide. Packaged export
  and editor integration remain in PR #2759.
- Qualification: execute Linux ELF and compare tile wall bounce, wall-hit
  notifications, projectile removal and ghosting against pinned PXT.
- Result: 105 focused tests passed on Linux. Seven new SDL frames and
  sprite poses matched pinned MakeCode Arcade 4.2.1 / PXT 13.2.1.
  Six prior fixtures reproduced 78 recorded frames and poses. Removing
  wall destruction made the projectile survive the frame that detects
  the regression.
